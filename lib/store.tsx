"use client";

/**
 * Estado global de la demo (100% local y reactivo).
 * Todas las operaciones pasan por las funciones de `useDemo()`, así que para conectar
 * Supabase después solo hay que guardar/leer en estas mismas funciones.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { createSeed } from "./seed";
import { billingProvider } from "./services/billing";
import type {
  Abono,
  BusinessState,
  Client,
  DocType,
  Merma,
  PaymentMethod,
  Receipt,
  ReceiptClient,
  Role,
  Rubro,
  SaleItem,
  View,
} from "./types";
import { addDays, fakeHash, round2, splitIgv, todayISO, uid } from "./utils";

const STORAGE_KEY = "atlaz-demo-v1";
const RUBROS: Rubro[] = ["ferreteria", "gimnasio", "veterinaria"];

interface DemoState {
  today: string;
  rubro: Rubro;
  role: Role;
  online: boolean;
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

function freshState(): DemoState {
  const now = new Date();
  const today = todayISO(now);
  const data = Object.fromEntries(RUBROS.map((r) => [r, createSeed(r, today, now.getHours())])) as Record<Rubro, BusinessState>;
  return { today, rubro: "ferreteria", role: "dueno", online: true, view: "dashboard", data };
}

export interface EmitInput {
  type: DocType;
  client: ReceiptClient;
  items: SaleItem[];
  payment: PaymentMethod;
  note?: string;
}

interface DemoContextValue extends DemoState {
  biz: BusinessState;
  toast: string | null;
  notify: (msg: string) => void;
  setRubro: (r: Rubro) => void;
  setRole: (r: Role) => void;
  setOnline: (v: boolean) => void;
  setView: (v: View) => void;
  emit: (input: EmitInput) => Promise<Receipt>;
  syncQueue: () => Promise<number>;
  voidReceipt: (id: string, reason: string) => Promise<void>;
  addStock: (productId: string, qty: number) => void;
  registerMerma: (productId: string, qty: number, reason: string) => void;
  registerAbono: (clientId: string, amount: number, payment: PaymentMethod) => void;
  renewClient: (clientId: string, payment: PaymentMethod) => Promise<Receipt | null>;
  resetDemo: () => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, freshState);
  const [toast, setToast] = useState<string | null>(null);
  const loaded = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Cargar demo guardada (si es del mismo día) y guardar cada cambio en el navegador.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as DemoState;
        if (saved.today === todayISO() && saved.data?.ferreteria?.abonos) dispatch({ type: "replace", state: saved });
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

  const update = useCallback((fn: (s: BusinessState) => BusinessState, rubro?: Rubro) => {
    dispatch({ type: "update", rubro: rubro ?? stateRef.current.rubro, fn });
  }, []);

  const emit = useCallback(
    async (input: EmitInput) => {
      const { rubro, online, role, today } = stateRef.current;
      const biz = stateRef.current.data[rubro];
      const total = round2(input.items.reduce((s, i) => s + i.qty * i.price, 0));
      const { subtotal, igv } = splitIgv(total);
      const number = (input.type === "boleta" ? biz.counters.boleta : biz.counters.factura) + 1;
      let receipt: Receipt = {
        id: uid("cpe"),
        type: input.type,
        serie: input.type === "boleta" ? "B001" : "F001",
        number,
        date: new Date().toISOString(),
        client: input.client,
        items: input.items,
        subtotal,
        igv,
        total,
        payment: input.payment,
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
        // Descontar stock
        const products = s.products.map((p) => {
          const line = input.items.find((i) => i.productId === p.id);
          return line && p.stock !== null ? { ...p, stock: Math.max(0, p.stock - line.qty) } : p;
        });
        // Membresías / citas: si el cliente existe y compró su plan o servicio, se renueva
        const clients = s.clients.map((c) => {
          if (!input.client.docNumber || c.docNumber !== input.client.docNumber) return c;
          const line = input.items.find((i) => i.productId === c.renewProductId);
          if (!line) return c;
          const prod = s.products.find((p) => p.id === line.productId);
          if (rubro === "gimnasio") {
            const base = c.dueDate > today ? c.dueDate : today;
            return { ...c, dueDate: addDays(base, (prod?.durationDays ?? 30) * line.qty) };
          }
          if (rubro === "veterinaria") return { ...c, dueDate: addDays(today, 30), concept: `Control · ${prod?.name ?? c.concept}` };
          return c;
        });
        return {
          ...s,
          products,
          clients,
          receipts: [receipt, ...s.receipts],
          counters: input.type === "boleta" ? { ...s.counters, boleta: number } : { ...s.counters, factura: number },
        };
      }, rubro);
      return receipt;
    },
    [update],
  );

  const syncQueue = useCallback(async () => {
    const { rubro } = stateRef.current;
    const biz = stateRef.current.data[rubro];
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
    return pending.length;
  }, [update]);

  const voidReceipt = useCallback(
    async (id: string, reason: string) => {
      const biz = stateRef.current.data[stateRef.current.rubro];
      const rc = biz.receipts.find((r) => r.id === id);
      if (!rc || rc.status === "anulado") return;
      if (rc.status === "aceptado") await billingProvider.void(rc, biz.business, reason);
      update((s) => ({
        ...s,
        receipts: s.receipts.map((r) => (r.id === id ? { ...r, status: "anulado", note: `Anulado: ${reason}` } : r)),
        // Devolver el stock
        products: s.products.map((p) => {
          const line = rc.items.find((i) => i.productId === p.id);
          return line && p.stock !== null ? { ...p, stock: p.stock + line.qty } : p;
        }),
      }));
    },
    [update],
  );

  const addStock = useCallback(
    (productId: string, qty: number) =>
      update((s) => ({
        ...s,
        products: s.products.map((p) => (p.id === productId && p.stock !== null ? { ...p, stock: p.stock + qty } : p)),
      })),
    [update],
  );

  const registerMerma = useCallback(
    (productId: string, qty: number, reason: string) =>
      update((s) => {
        const p = s.products.find((x) => x.id === productId);
        if (!p || p.stock === null) return s;
        const real = Math.min(qty, p.stock);
        const merma: Merma = {
          id: uid("mer"),
          productId,
          productName: p.name,
          qty: real,
          reason,
          date: new Date().toISOString(),
          costLoss: round2(real * p.cost),
        };
        return {
          ...s,
          products: s.products.map((x) => (x.id === productId ? { ...x, stock: (x.stock ?? 0) - real } : x)),
          mermas: [merma, ...s.mermas],
        };
      }),
    [update],
  );

  const registerAbono = useCallback(
    (clientId: string, amount: number, payment: PaymentMethod) =>
      update((s) => {
        const c = s.clients.find((x) => x.id === clientId);
        if (!c) return s;
        const paid = round2(Math.min(amount, c.balance));
        const abono: Abono = { id: uid("abo"), clientId, clientName: c.name, amount: paid, payment, date: new Date().toISOString() };
        return {
          ...s,
          clients: s.clients.map((x) => (x.id === clientId ? { ...x, balance: round2(x.balance - paid) } : x)),
          abonos: [abono, ...s.abonos],
        };
      }),
    [update],
  );

  const renewClient = useCallback(
    async (clientId: string, payment: PaymentMethod) => {
      const biz = stateRef.current.data[stateRef.current.rubro];
      const c: Client | undefined = biz.clients.find((x) => x.id === clientId);
      if (!c) return null;
      if (c.balance > 0) registerAbono(c.id, c.balance, payment);
      const prod = biz.products.find((p) => p.id === c.renewProductId);
      if (!prod) return null;
      return emit({
        type: "boleta",
        client: { docType: c.docType === "RUC" ? "RUC" : c.docType === "DNI" ? "DNI" : "-", docNumber: c.docNumber, name: c.name },
        items: [{ productId: prod.id, name: prod.name, qty: 1, price: prod.price }],
        payment,
      });
    },
    [emit, registerAbono],
  );

  const resetDemo = useCallback(() => {
    const s = freshState();
    dispatch({ type: "replace", state: { ...s, rubro: stateRef.current.rubro, role: stateRef.current.role } });
  }, []);

  const value = useMemo<DemoContextValue>(
    () => ({
      ...state,
      biz: state.data[state.rubro],
      toast,
      notify,
      setRubro: (r) => dispatch({ type: "set", patch: { rubro: r } }),
      setRole: (r) => dispatch({ type: "set", patch: { role: r } }),
      setOnline: (v) => dispatch({ type: "set", patch: { online: v } }),
      setView: (v) => dispatch({ type: "set", patch: { view: v } }),
      emit,
      syncQueue,
      voidReceipt,
      addStock,
      registerMerma,
      registerAbono,
      renewClient,
      resetDemo,
    }),
    [state, toast, notify, emit, syncQueue, voidReceipt, addStock, registerMerma, registerAbono, renewClient, resetDemo],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo debe usarse dentro de <DemoProvider>");
  return ctx;
}
