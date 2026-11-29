"use client";

/**
 * Estado global de la demo (100% local, en memoria + localStorage).
 * Todas las operaciones pasan por las funciones de `useDemo()`: para conectar Supabase
 * más adelante, basta con guardar/leer en estas mismas funciones.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { createSeed } from "./seed";
import { billingProvider } from "./services/billing";
import type { Abono, BusinessState, DocType, Expense, Merma, PaymentMethod, Receipt, ReceiptClient, Role, Rubro, SaleItem, View } from "./types";
import { addDays, fakeHash, round2, splitIgv, todayISO, uid } from "./utils";

const STORAGE_KEY = "atlaz-demo-v2-vscode";
const RUBROS: Rubro[] = ["ferreteria", "gimnasio", "veterinaria"];

export type LogLevel = "info" | "ok" | "warn" | "err";
export interface LogLine {
  id: string;
  t: string;
  level: LogLevel;
  msg: string;
}

interface DemoState {
  logs: LogLine[];
  panel: boolean;
  sidebar: boolean;
  today: string;
  rubro: Rubro;
  role: Role;
  online: boolean;
  compact: boolean;
  view: View;
  data: Record<Rubro, BusinessState>;
}

type Action =
  | { type: "set"; patch: Partial<Omit<DemoState, "data">> }
  | { type: "update"; rubro: Rubro; fn: (s: BusinessState) => BusinessState }
  | { type: "replace"; state: DemoState };

function reducer(state: DemoState, action: Action): DemoState {
  switch (action.type) {
    case "set":
      return { ...state, ...action.patch };
    case "update":
      return { ...state, data: { ...state.data, [action.rubro]: action.fn(state.data[action.rubro]) } };
    case "replace":
      return action.state;
  }
}

function freshData() {
  const now = new Date();
  const today = todayISO(now);
  const data = Object.fromEntries(RUBROS.map((r) => [r, createSeed(r, today, now.getHours())])) as Record<Rubro, BusinessState>;
  return { today, data };
}

function freshState(): DemoState {
  const { today, data } = freshData();
  return {
    today,
    rubro: "ferreteria",
    role: "dueno",
    online: true,
    compact: false,
    view: "pos",
    data,
    panel: true,
    sidebar: true,
    logs: [{ id: "boot", t: new Date().toISOString(), level: "ok", msg: "atlaz-demo listo · datos de ejemplo cargados para 3 rubros" }],
  };
}

export interface EmitInput {
  type: DocType;
  client: ReceiptClient;
  items: SaleItem[];
  discount: number;
  payment: PaymentMethod;
  received?: number;
  note?: string;
}

interface DemoContextValue extends DemoState {
  biz: BusinessState;
  toast: string | null;
  notify: (msg: string) => void;
  setRubro: (r: Rubro) => void;
  setRole: (r: Role) => void;
  setOnline: (v: boolean) => void;
  setCompact: (v: boolean) => void;
  setView: (v: View) => void;
  setPanel: (v: boolean) => void;
  setSidebar: (v: boolean) => void;
  log: (level: LogLevel, msg: string) => void;
  emit: (input: EmitInput) => Promise<Receipt>;
  syncQueue: () => Promise<number>;
  voidReceipt: (id: string, reason: string) => Promise<void>;
  addStock: (productId: string, qty: number) => void;
  registerMerma: (productId: string, qty: number, reason: string) => void;
  registerAbono: (clientId: string, amount: number, payment: PaymentMethod) => void;
  renewClient: (clientId: string, payment: PaymentMethod) => Promise<Receipt | null>;
  addExpense: (concept: string, amount: number) => void;
  removeExpense: (id: string) => void;
  closeShift: () => void;
  openShift: (openingCash: number) => void;
  resetDemo: () => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, freshState);
  const [toast, setToast] = useState<string | null>(null);
  const loaded = useRef(false);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Cargar la demo guardada (si es del mismo día) y guardar cada cambio.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as DemoState;
        if (saved.today === todayISO() && saved.data?.ferreteria?.shift && Array.isArray(saved.logs)) {
          stateRef.current = saved;
          dispatch({ type: "replace", state: saved });
        }
      }
    } catch {
      /* sin almacenamiento: seguimos con datos nuevos */
    }
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignorar */
    }
  }, [state]);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  const set = useCallback((patch: Partial<Omit<DemoState, "data">>) => {
    stateRef.current = { ...stateRef.current, ...patch };
    dispatch({ type: "replace", state: stateRef.current });
  }, []);

  const log = useCallback((level: LogLevel, msg: string) => {
    const line: LogLine = { id: uid("log"), t: new Date().toISOString(), level, msg };
    stateRef.current = { ...stateRef.current, logs: [...stateRef.current.logs, line].slice(-80) };
    dispatch({ type: "replace", state: stateRef.current });
  }, []);

  const update = useCallback((fn: (s: BusinessState) => BusinessState, rubro?: Rubro) => {
    const r = rubro ?? stateRef.current.rubro;
    // mantener la referencia al día para operaciones encadenadas en el mismo clic
    stateRef.current = { ...stateRef.current, data: { ...stateRef.current.data, [r]: fn(stateRef.current.data[r]) } };
    dispatch({ type: "replace", state: stateRef.current });
  }, []);

  const emit = useCallback(
    async (input: EmitInput) => {
      const { rubro, online, role, today } = stateRef.current;
      const biz = stateRef.current.data[rubro];
      const gross = round2(input.items.reduce((s, i) => s + i.qty * i.price, 0));
      const discount = round2(Math.min(Math.max(0, input.discount), gross));
      const { subtotal, igv, total } = splitIgv(gross - discount);
      const number = (input.type === "boleta" ? biz.counters.boleta : biz.counters.factura) + 1;
      let receipt: Receipt = {
        id: uid("cpe"),
        type: input.type,
        serie: input.type === "boleta" ? "B001" : "F001",
        number,
        date: new Date().toISOString(),
        client: input.client,
        items: input.items,
        discount,
        subtotal,
        igv,
        total,
        payment: input.payment,
        received: input.received,
        status: "pendiente",
        hash: "",
        cashier: role,
        note: input.note,
      };
      if (online) {
        const res = await billingProvider.emit(receipt, biz.business);
        receipt = { ...receipt, status: res.status === "aceptado" ? "aceptado" : "pendiente", hash: res.hash };
      } else {
        receipt.hash = fakeHash(receipt.id);
      }

      update((s) => {
        const products = s.products.map((p) => {
          const line = input.items.find((i) => i.productId === p.id);
          return line && p.stock !== null ? { ...p, stock: Math.max(0, p.stock - line.qty) } : p;
        });
        const clients = s.clients.map((c) => {
          if (!input.client.docNumber || c.docNumber !== input.client.docNumber) return c;
          const lineDesc = input.items.map((i) => `${i.qty} ${i.name}`).join(" + ");
          let next = { ...c };
          if (c.history) next.history = [{ date: today, detail: lineDesc, total: receipt.total }, ...c.history].slice(0, 6);
          const line = input.items.find((i) => i.productId === c.renewProductId);
          if (line) {
            const prod = s.products.find((p) => p.id === line.productId);
            if (rubro === "gimnasio") {
              const base = c.dueDate > today ? c.dueDate : today;
              next = { ...next, dueDate: addDays(base, (prod?.durationDays ?? 30) * line.qty) };
            }
            if (rubro === "veterinaria")
              next = { ...next, lastService: { name: prod?.name ?? c.concept, date: today }, dueDate: addDays(today, prod?.kind === "producto" ? 365 : 30), concept: `Control · ${prod?.name ?? c.concept}` };
          }
          return next;
        });
        return {
          ...s,
          products,
          clients,
          receipts: [receipt, ...s.receipts],
          counters: input.type === "boleta" ? { ...s.counters, boleta: number } : { ...s.counters, factura: number },
        };
      }, rubro);
      const num = `${receipt.serie}-${String(receipt.number).padStart(5, "0")}`;
      if (receipt.status === "aceptado") log("ok", `${num} emitida · S/ ${receipt.total.toFixed(2)} · ${receipt.payment} · SUNAT: Aceptado`);
      else log("warn", `${num} guardada sin internet · en cola para SUNAT`);
      for (const it of input.items) {
        const p = stateRef.current.data[rubro].products.find((x) => x.id === it.productId);
        if (p && p.stock !== null && p.stock <= p.minStock) log("warn", `Stock bajo: ${p.name} (quedan ${p.stock})`);
      }
      return receipt;
    },
    [update, log],
  );

  const syncQueue = useCallback(async () => {
    const biz = stateRef.current.data[stateRef.current.rubro];
    const pending = biz.receipts.filter((r) => r.status === "pendiente");
    const results = await Promise.all(pending.map((r) => billingProvider.emit(r, biz.business)));
    const byId = new Map(pending.map((r, i) => [r.id, results[i]]));
    update((s) => ({
      ...s,
      receipts: s.receipts.map((r) => {
        const res = byId.get(r.id);
        return res ? { ...r, status: res.status === "aceptado" ? "aceptado" : "pendiente", hash: res.hash } : r;
      }),
    }));
    if (pending.length) log("ok", `Sincronizado: ${pending.length} comprobante(s) enviados a SUNAT`);
    return pending.length;
  }, [update, log]);

  const voidReceipt = useCallback(
    async (id: string, reason: string) => {
      const biz = stateRef.current.data[stateRef.current.rubro];
      const rc = biz.receipts.find((r) => r.id === id);
      if (!rc || rc.status === "anulado") return;
      if (rc.status === "aceptado") await billingProvider.void(rc, biz.business, reason);
      update((s) => ({
        ...s,
        receipts: s.receipts.map((r) => (r.id === id ? { ...r, status: "anulado", note: `Anulado: ${reason}` } : r)),
        products: s.products.map((p) => {
          const line = rc.items.find((i) => i.productId === p.id);
          return line && p.stock !== null ? { ...p, stock: p.stock + line.qty } : p;
        }),
      }));
      log("err", `${rc.serie}-${String(rc.number).padStart(5, "0")} anulado · ${reason} · stock devuelto`);
    },
    [update, log],
  );

  const addStock = useCallback(
    (productId: string, qty: number) => {
      update((s) => ({ ...s, products: s.products.map((p) => (p.id === productId && p.stock !== null ? { ...p, stock: p.stock + qty } : p)) }));
      const p = stateRef.current.data[stateRef.current.rubro].products.find((x) => x.id === productId);
      log("info", `Ingreso de stock: +${qty} ${p?.name ?? ""} (ahora ${p?.stock ?? "-"})`);
    },
    [update, log],
  );

  const registerMerma = useCallback(
    (productId: string, qty: number, reason: string) =>
      update((s) => {
        const p = s.products.find((x) => x.id === productId);
        if (!p || p.stock === null) return s;
        const real = Math.min(qty, p.stock);
        const merma: Merma = { id: uid("mer"), productId, productName: p.name, qty: real, reason, date: new Date().toISOString(), costLoss: round2(real * p.cost), by: stateRef.current.role };
        return { ...s, products: s.products.map((x) => (x.id === productId ? { ...x, stock: (x.stock ?? 0) - real } : x)), mermas: [merma, ...s.mermas] };
      }),
    [update],
  );
  const registerMermaLogged = useCallback(
    (productId: string, qty: number, reason: string) => {
      registerMerma(productId, qty, reason);
      const m = stateRef.current.data[stateRef.current.rubro].mermas[0];
      if (m) log("warn", `Merma registrada: ${m.qty} × ${m.productName} · ${reason}`);
    },
    [registerMerma, log],
  );

  const registerAbono = useCallback(
    (clientId: string, amount: number, payment: PaymentMethod) =>
      update((s) => {
        const c = s.clients.find((x) => x.id === clientId);
        if (!c) return s;
        const paid = round2(Math.min(amount, c.balance));
        const abono: Abono = { id: uid("abo"), clientId, clientName: c.name, amount: paid, payment, date: new Date().toISOString() };
        return { ...s, clients: s.clients.map((x) => (x.id === clientId ? { ...x, balance: round2(x.balance - paid) } : x)), abonos: [abono, ...s.abonos] };
      }),
    [update],
  );
  const registerAbonoLogged = useCallback(
    (clientId: string, amount: number, payment: PaymentMethod) => {
      registerAbono(clientId, amount, payment);
      const a = stateRef.current.data[stateRef.current.rubro].abonos[0];
      if (a) log("ok", `Abono de S/ ${a.amount.toFixed(2)} (${payment}) · ${a.clientName}`);
    },
    [registerAbono, log],
  );

  const renewClient = useCallback(
    async (clientId: string, payment: PaymentMethod) => {
      const biz = stateRef.current.data[stateRef.current.rubro];
      const c = biz.clients.find((x) => x.id === clientId);
      if (!c) return null;
      if (c.balance > 0) registerAbonoLogged(c.id, c.balance, payment);
      const prod = biz.products.find((p) => p.id === c.renewProductId);
      if (!prod) return null;
      return emit({
        type: "boleta",
        client: { docType: c.docType, docNumber: c.docNumber, name: c.name },
        items: [{ productId: prod.id, name: prod.name, qty: 1, price: prod.price }],
        discount: 0,
        payment,
      });
    },
    [emit, registerAbonoLogged],
  );

  const addExpense = useCallback(
    (concept: string, amount: number) => {
      const e: Expense = { id: uid("gas"), concept, amount: round2(amount), date: new Date().toISOString() };
      update((s) => ({ ...s, expenses: [e, ...s.expenses] }));
      log("info", `Gasto registrado: ${concept} · S/ ${e.amount.toFixed(2)}`);
    },
    [update, log],
  );
  const removeExpense = useCallback((id: string) => update((s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== id) })), [update]);

  const closeShift = useCallback(() => {
    update((s) => ({ ...s, shift: { ...s.shift, closedAt: new Date().toISOString() } }));
    log("ok", "Caja cerrada · resumen generado");
  }, [update, log]);
  const openShift = useCallback(
    (openingCash: number) => {
      update((s) => ({ ...s, shift: { openedAt: new Date().toISOString(), openingCash: round2(openingCash) } }));
      log("info", `Nuevo turno abierto con S/ ${openingCash.toFixed(2)} de fondo`);
    },
    [update, log],
  );

  const resetDemo = useCallback(() => {
    const { today, data } = freshData();
    stateRef.current = { ...stateRef.current, today, data };
    dispatch({ type: "replace", state: stateRef.current });
  }, []);

  const value = useMemo<DemoContextValue>(
    () => ({
      ...state,
      biz: state.data[state.rubro],
      toast,
      notify,
      setRubro: (r) => set({ rubro: r }),
      setRole: (r) => set({ role: r }),
      setOnline: (v) => set({ online: v }),
      setCompact: (v) => set({ compact: v }),
      setView: (v) => set({ view: v }),
      setPanel: (v) => set({ panel: v }),
      setSidebar: (v) => set({ sidebar: v }),
      log,
      emit,
      syncQueue,
      voidReceipt,
      addStock,
      registerMerma: registerMermaLogged,
      registerAbono: registerAbonoLogged,
      renewClient,
      addExpense,
      removeExpense,
      closeShift,
      openShift,
      resetDemo,
    }),
    [state, toast, notify, set, log, emit, syncQueue, voidReceipt, addStock, registerMermaLogged, registerAbonoLogged, renewClient, addExpense, removeExpense, closeShift, openShift, resetDemo],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo debe usarse dentro de <DemoProvider>");
  return ctx;
}
