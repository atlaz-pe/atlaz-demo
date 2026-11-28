"use client";

import { Banknote, CreditCard, FileText, Minus, Plus, ReceiptText, Search, ShoppingCart, Smartphone, Sparkles, Trash2, Wallet, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { RUBRO_COPY } from "@/lib/seed";
import { EXAMPLE_DNI, EXAMPLE_RUC, isValidDni, isValidRuc, lookupDocument } from "@/lib/services/lookup";
import { useDemo } from "@/lib/store";
import type { CartLine, DocType, PaymentMethod, Product, Receipt, ReceiptClient } from "@/lib/types";
import { money, round2, splitIgv, stockLevel } from "@/lib/utils";
import { ReceiptModal } from "./ReceiptModal";
import { Badge, Button, Card, EmptyState, Field, Segmented, cn, inputCls } from "./ui";

const BOLETA_DNI_LIMIT = 700; // SUNAT: boletas mayores a S/ 700 requieren identificar al cliente

export function Pos() {
  const { biz, rubro, emit, notify, online } = useDemo();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [docType, setDocType] = useState<DocType>("boleta");
  const [quickSale, setQuickSale] = useState(true);
  const [doc, setDoc] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("yape");
  const [received, setReceived] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState("");

  // Al cambiar de rubro se limpia la venta en curso
  const [lastRubro, setLastRubro] = useState(rubro);
  if (rubro !== lastRubro) {
    setLastRubro(rubro);
    setCart([]);
    setCategory("Todas");
    setQuery("");
  }

  const categories = useMemo(() => ["Todas", ...Array.from(new Set(biz.products.map((p) => p.category)))], [biz.products]);
  const filtered = biz.products.filter((p) => {
    const q = query.trim().toLowerCase();
    const okQ = !q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
    return okQ && (category === "Todas" || p.category === category);
  });

  const lines = cart
    .map((l) => ({ ...l, product: biz.products.find((p) => p.id === l.productId) }))
    .filter((l): l is CartLine & { product: Product } => !!l.product);
  const total = round2(lines.reduce((s, l) => s + l.qty * l.product.price, 0));
  const { subtotal, igv } = splitIgv(total);
  const change = payment === "efectivo" && Number(received) > 0 ? round2(Number(received) - total) : null;

  const add = (p: Product) => {
    setError("");
    setCart((c) => {
      const cur = c.find((l) => l.productId === p.id);
      const next = (cur?.qty ?? 0) + 1;
      if (p.stock !== null && next > p.stock) {
        notify(`Solo quedan ${p.stock} unidades de ${p.name}`);
        return c;
      }
      return cur ? c.map((l) => (l.productId === p.id ? { ...l, qty: next } : l)) : [...c, { productId: p.id, qty: 1 }];
    });
  };
  const setQty = (id: string, qty: number) => {
    const p = biz.products.find((x) => x.id === id);
    if (!p) return;
    if (qty <= 0) return setCart((c) => c.filter((l) => l.productId !== id));
    if (p.stock !== null && qty > p.stock) return notify(`Solo quedan ${p.stock} unidades`);
    setCart((c) => c.map((l) => (l.productId === id ? { ...l, qty } : l)));
  };

  const onDocChange = (v: string) => {
    const clean = v.replace(/\D/g, "").slice(0, docType === "factura" ? 11 : 8);
    setDoc(clean);
    setError("");
    const ok = docType === "factura" ? isValidRuc(clean) : isValidDni(clean);
    if (ok) {
      const r = lookupDocument(clean);
      if (r) {
        setName(r.name);
        if (docType === "factura") setAddress(r.address ?? "");
      }
    }
  };
  const autofill = () => {
    if (docType === "factura") {
      onDocChange(EXAMPLE_RUC);
    } else {
      setQuickSale(false);
      setDoc(EXAMPLE_DNI);
      setName(lookupDocument(EXAMPLE_DNI)?.name ?? "");
    }
  };

  const switchDoc = (t: DocType) => {
    setDocType(t);
    setDoc("");
    setName("");
    setAddress("");
    setError("");
    if (t === "boleta") setQuickSale(true);
  };

  const submit = async () => {
    if (!lines.length) return setError("Agrega al menos un producto o servicio.");
    let client: ReceiptClient = { docType: "-", docNumber: "", name: "Clientes varios" };
    if (docType === "factura") {
      if (!isValidRuc(doc)) return setError("La factura requiere un RUC válido de 11 dígitos (empieza con 10 o 20).");
      if (!name.trim()) return setError("Ingresa la razón social.");
      client = { docType: "RUC", docNumber: doc, name: name.trim(), address: address.trim() || undefined };
    } else if (!quickSale || total > BOLETA_DNI_LIMIT) {
      if (!isValidDni(doc)) return setError(total > BOLETA_DNI_LIMIT ? `Boletas mayores a ${money(BOLETA_DNI_LIMIT)} requieren DNI del cliente.` : "El DNI debe tener 8 dígitos.");
      client = { docType: "DNI", docNumber: doc, name: name.trim() || "Cliente" };
    }
    if (payment === "efectivo" && received && Number(received) < total) return setError("El monto recibido es menor al total.");
    setBusy(true);
    const r = await emit({
      type: docType,
      client,
      payment,
      items: lines.map((l) => ({ productId: l.product.id, name: l.product.name, qty: l.qty, price: l.product.price })),
    });
    setBusy(false);
    setCart([]);
    setReceived("");
    setDoc("");
    setName("");
    setAddress("");
    setQuickSale(true);
    setDocType("boleta");
    setReceipt(r);
    notify(online ? `${r.type === "boleta" ? "Boleta" : "Factura"} emitida y aceptada ✓` : "Venta guardada en cola offline");
  };

  const itemsCount = lines.reduce((s, l) => s + l.qty, 0);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
      {/* Catálogo */}
      <div className="min-w-0 space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Punto de venta</h1>
          <p className="text-sm text-ink-soft">Toca un {RUBRO_COPY[rubro].catalog.toLowerCase().includes("planes") ? "plan o producto" : "producto"} para agregarlo.</p>
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-ink-faint" />
          <input
            className={cn(inputCls, "h-12 pl-10 text-base")}
            placeholder="Buscar por nombre o código…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={cn(
                "h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition",
                category === c ? "bg-ink text-white" : "bg-white text-ink-soft ring-1 ring-line hover:text-ink",
              )}
            >
              {c}
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <Card>
            <EmptyState icon={<Search className="size-6" />} title="Sin resultados" text="Prueba con otro nombre o código." />
          </Card>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {filtered.map((p) => {
              const lvl = stockLevel(p);
              const inCart = cart.find((l) => l.productId === p.id)?.qty ?? 0;
              const out = p.stock !== null && p.stock <= 0;
              return (
                <button
                  key={p.id}
                  onClick={() => add(p)}
                  disabled={out}
                  className={cn(
                    "relative flex min-h-[132px] flex-col rounded-2xl border bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50 disabled:hover:translate-y-0",
                    inCart ? "border-brand ring-2 ring-brand/15" : "border-line",
                  )}
                >
                  {inCart > 0 && <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-brand text-xs font-bold text-white">{inCart}</span>}
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">{p.code}</span>
                  <span className="mt-1 line-clamp-2 pr-5 text-sm font-semibold leading-snug text-ink">{p.name}</span>
                  <span className="mt-auto pt-2 text-lg font-extrabold tabular-nums text-ink">{money(p.price)}</span>
                  <span className="mt-1">
                    {p.stock === null ? (
                      <Badge tone="blue">{p.kind === "plan" ? "Plan" : "Servicio"}</Badge>
                    ) : (
                      <Badge tone={lvl === "critico" ? "red" : lvl === "bajo" ? "amber" : "gray"}>{out ? "Agotado" : `Stock ${p.stock}`}</Badge>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Carrito y comprobante */}
      <Card className="h-fit min-w-0 lg:sticky lg:top-24">
        <div id="carrito" className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
            <ShoppingCart className="size-5" /> Venta actual
          </h2>
          {lines.length > 0 && (
            <button onClick={() => setCart([])} className="text-sm font-semibold text-ink-soft hover:text-red-600">
              Vaciar
            </button>
          )}
        </div>

        <div className="max-h-[300px] overflow-y-auto px-5">
          {lines.length === 0 ? (
            <EmptyState icon={<ShoppingCart className="size-6" />} title="Carrito vacío" text="Busca o toca productos del catálogo para empezar la venta." />
          ) : (
            <ul className="divide-y divide-line">
              {lines.map((l) => (
                <li key={l.productId} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{l.product.name}</p>
                    <p className="text-xs text-ink-soft">{money(l.product.price)} c/u</p>
                  </div>
                  <div className="flex items-center rounded-xl ring-1 ring-line">
                    <button onClick={() => setQty(l.productId, l.qty - 1)} className="grid size-9 place-items-center text-ink-soft hover:text-ink" aria-label="Quitar uno">
                      <Minus className="size-4" />
                    </button>
                    <input
                      value={l.qty}
                      inputMode="numeric"
                      onChange={(e) => setQty(l.productId, Number(e.target.value.replace(/\D/g, "")) || 0)}
                      className="w-9 bg-transparent text-center text-sm font-bold tabular-nums outline-none"
                      aria-label="Cantidad"
                    />
                    <button onClick={() => setQty(l.productId, l.qty + 1)} className="grid size-9 place-items-center text-ink-soft hover:text-ink" aria-label="Agregar uno">
                      <Plus className="size-4" />
                    </button>
                  </div>
                  <p className="w-20 text-right text-sm font-bold tabular-nums text-ink">{money(l.qty * l.product.price)}</p>
                  <button onClick={() => setQty(l.productId, 0)} className="text-ink-faint hover:text-red-600" aria-label="Eliminar">
                    <Trash2 className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-4 border-t border-line px-5 py-4">
          <Segmented<DocType>
            stretch
            value={docType}
            onChange={switchDoc}
            options={[
              { value: "boleta", label: "Boleta B001", icon: <ReceiptText className="size-4" /> },
              { value: "factura", label: "Factura F001", icon: <FileText className="size-4" /> },
            ]}
          />

          {docType === "boleta" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-sm font-medium text-ink">
                  <input type="checkbox" className="size-4 accent-[#F0303A]" checked={quickSale} onChange={(e) => setQuickSale(e.target.checked)} />
                  Venta rápida sin documento
                </label>
                <button onClick={autofill} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                  <Sparkles className="size-3.5" /> Autocompletar ejemplo
                </button>
              </div>
              {(!quickSale || total > BOLETA_DNI_LIMIT) && (
                <div className="grid grid-cols-[130px_1fr] gap-2">
                  <input className={inputCls} inputMode="numeric" placeholder="DNI (8)" value={doc} onChange={(e) => onDocChange(e.target.value)} />
                  <input className={inputCls} placeholder="Nombre del cliente" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
              )}
              {quickSale && total > BOLETA_DNI_LIMIT && <p className="text-xs font-medium text-amber-700">Montos mayores a {money(BOLETA_DNI_LIMIT)} requieren DNI.</p>}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink">Datos de la empresa</span>
                <button onClick={autofill} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                  <Sparkles className="size-3.5" /> Autocompletar ejemplo
                </button>
              </div>
              <input className={inputCls} inputMode="numeric" placeholder="RUC (11 dígitos)" value={doc} onChange={(e) => onDocChange(e.target.value)} />
              <input className={inputCls} placeholder="Razón social" value={name} onChange={(e) => setName(e.target.value)} />
              <input className={inputCls} placeholder="Dirección fiscal" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
          )}

          <Field label="Método de pago">
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  ["yape", "Yape", <Smartphone key="y" className="size-5" />],
                  ["plin", "Plin", <Wallet key="p" className="size-5" />],
                  ["efectivo", "Efectivo", <Banknote key="e" className="size-5" />],
                  ["tarjeta", "Tarjeta", <CreditCard key="t" className="size-5" />],
                ] as [PaymentMethod, string, React.ReactNode][]
              ).map(([v, l, icon]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setPayment(v)}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center gap-1 rounded-xl text-xs font-semibold ring-1 transition",
                    payment === v ? "bg-brand/5 text-brand ring-2 ring-brand" : "bg-white text-ink-soft ring-line hover:text-ink",
                  )}
                >
                  {icon}
                  {l}
                </button>
              ))}
            </div>
          </Field>

          {payment === "efectivo" && (
            <div className="grid grid-cols-2 items-center gap-2">
              <input className={inputCls} inputMode="decimal" placeholder="Recibido S/" value={received} onChange={(e) => setReceived(e.target.value.replace(/[^\d.]/g, ""))} />
              <p className={cn("text-right text-sm font-semibold", change !== null && change < 0 ? "text-red-600" : "text-ink")}>
                Vuelto: {change === null ? "—" : money(Math.max(0, change))}
              </p>
            </div>
          )}

          <div className="space-y-1.5 rounded-2xl bg-soft p-4 text-sm">
            <div className="flex justify-between text-ink-soft">
              <span>Op. Gravada</span>
              <span className="tabular-nums text-ink">{money(subtotal)}</span>
            </div>
            <div className="flex justify-between text-ink-soft">
              <span>IGV (18%)</span>
              <span className="tabular-nums text-ink">{money(igv)}</span>
            </div>
            <div className="flex items-end justify-between border-t border-line pt-2">
              <span className="font-semibold text-ink">Total a pagar</span>
              <span className="text-2xl font-extrabold tabular-nums text-ink">{money(total)}</span>
            </div>
          </div>

          {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">{error}</p>}

          <Button variant="primary" size="lg" className="w-full" onClick={submit} disabled={busy || !lines.length}>
            <Zap className="size-5" />
            {busy ? "Emitiendo…" : `Emitir ${docType === "boleta" ? "Boleta" : "Factura"} · ${money(total)}`}
          </Button>
        </div>
      </Card>

      {/* Barra flotante en celular */}
      {itemsCount > 0 && (
        <a
          href="#carrito"
          className="fixed inset-x-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 flex items-center justify-between rounded-2xl bg-ink px-5 py-3.5 text-white shadow-xl lg:hidden"
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            <ShoppingCart className="size-5" /> {itemsCount} ítem(s) · Ir a cobrar
          </span>
          <span className="text-lg font-extrabold tabular-nums">{money(total)}</span>
        </a>
      )}

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}
