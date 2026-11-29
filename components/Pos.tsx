"use client";

import { Banknote, CreditCard, FileText, Loader2, Minus, Plus, ReceiptText, Search, ShoppingCart, Smartphone, Trash2, Wallet, Zap } from "lucide-react";
import { useMemo, useState } from "react";
import { QUICK_CLIENTS, isValidDni, isValidRuc, lookupDocument } from "@/lib/services/lookup";
import { useDemo } from "@/lib/store";
import type { CartLine, DocType, PaymentMethod, Product, Receipt, ReceiptClient } from "@/lib/types";
import { docNumber, money, round2, splitIgv, stockLevel } from "@/lib/utils";
import { ReceiptModal } from "./ReceiptModal";
import { Badge, Button, Card, EmptyState, ModuleHeader, Segmented, cn, inputCls } from "./ui";

const BOLETA_DNI_LIMIT = 700; // SUNAT: boletas mayores a S/ 700 requieren identificar al cliente
const PAYMENTS: [PaymentMethod, string, React.ReactNode][] = [
  ["yape", "Yape", <Smartphone key="y" className="size-5" />],
  ["plin", "Plin", <Wallet key="p" className="size-5" />],
  ["efectivo", "Efectivo", <Banknote key="e" className="size-5" />],
  ["tarjeta", "Tarjeta", <CreditCard key="t" className="size-5" />],
];

export function Pos() {
  const { biz, rubro, emit, notify, online } = useDemo();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Todas");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [docType, setDocType] = useState<DocType>("boleta");
  const [doc, setDoc] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [looking, setLooking] = useState(false);
  const [found, setFound] = useState(false);
  const [discountPct, setDiscountPct] = useState(0);
  const [discountSoles, setDiscountSoles] = useState("");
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
    return (!q || p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q)) && (category === "Todas" || p.category === category);
  });

  const lines = cart.map((l) => ({ ...l, product: biz.products.find((p) => p.id === l.productId) })).filter((l): l is CartLine & { product: Product } => !!l.product);
  const gross = round2(lines.reduce((s, l) => s + l.qty * l.product.price, 0));
  const discount = round2(Math.min(gross, discountSoles ? Number(discountSoles) || 0 : (gross * discountPct) / 100));
  const { subtotal, igv, total } = splitIgv(gross - discount);
  const cash = Number(received) || 0;
  const change = payment === "efectivo" && cash > 0 ? round2(cash - total) : null;
  const nextNumber = docNumber({ serie: docType === "boleta" ? "B001" : "F001", number: (docType === "boleta" ? biz.counters.boleta : biz.counters.factura) + 1 });

  const add = (p: Product) => {
    setError("");
    const cur = cart.find((l) => l.productId === p.id);
    const next = (cur?.qty ?? 0) + 1;
    if (p.stock !== null && next > p.stock) return notify(`Solo quedan ${p.stock} unidades de ${p.name}`);
    setCart(cur ? cart.map((l) => (l.productId === p.id ? { ...l, qty: next } : l)) : [...cart, { productId: p.id, qty: 1 }]);
  };
  const setQty = (id: string, qty: number) => {
    const p = biz.products.find((x) => x.id === id);
    if (!p) return;
    if (qty <= 0) return setCart((c) => c.filter((l) => l.productId !== id));
    if (p.stock !== null && qty > p.stock) return notify(`Solo quedan ${p.stock} unidades`);
    setCart((c) => c.map((l) => (l.productId === id ? { ...l, qty } : l)));
  };

  const applyLookup = (value: string) => {
    const r = lookupDocument(value);
    if (r) {
      setName(r.name);
      setAddress(r.address ?? "");
      setFound(true);
      if (isValidRuc(value)) setDocType("factura");
    }
    return r;
  };
  const search = async () => {
    setError("");
    if (!isValidDni(doc) && !isValidRuc(doc)) return setError("Ingresa un DNI de 8 dígitos o un RUC de 11 dígitos.");
    setLooking(true);
    await new Promise((res) => setTimeout(res, 550));
    setLooking(false);
    if (!applyLookup(doc)) setError("No se encontró el documento.");
    else notify(`${isValidRuc(doc) ? "SUNAT" : "RENIEC"}: datos encontrados ✓`);
  };
  const quick = (d: string) => {
    setError("");
    if (!d) {
      setDoc("");
      setName("");
      setAddress("");
      setFound(false);
      setDocType("boleta");
      return;
    }
    setDoc(d);
    applyLookup(d);
    if (isValidDni(d)) setDocType("boleta");
  };

  const reset = () => {
    setCart([]);
    setReceived("");
    setDoc("");
    setName("");
    setAddress("");
    setFound(false);
    setDiscountPct(0);
    setDiscountSoles("");
    setDocType("boleta");
  };

  const submit = async () => {
    if (!lines.length) return setError("Agrega al menos un producto o servicio.");
    let client: ReceiptClient = { docType: "-", docNumber: "", name: "Cliente General" };
    if (docType === "factura") {
      if (!isValidRuc(doc)) return setError("La factura requiere un RUC válido de 11 dígitos.");
      if (!name.trim()) return setError("Busca el RUC o escribe la razón social.");
      client = { docType: "RUC", docNumber: doc, name: name.trim(), address: address.trim() || undefined };
    } else if (doc) {
      if (!isValidDni(doc)) return setError("El DNI debe tener 8 dígitos.");
      client = { docType: "DNI", docNumber: doc, name: name.trim() || "Cliente" };
    } else if (total > BOLETA_DNI_LIMIT) return setError(`Boletas mayores a ${money(BOLETA_DNI_LIMIT)} requieren el DNI del cliente.`);
    if (payment === "efectivo" && received && cash < total) return setError("El efectivo recibido es menor al total.");
    setBusy(true);
    const r = await emit({
      type: docType,
      client,
      payment,
      discount,
      received: payment === "efectivo" && cash ? cash : undefined,
      items: lines.map((l) => ({ productId: l.product.id, name: l.product.name, qty: l.qty, price: l.product.price })),
    });
    setBusy(false);
    reset();
    setReceipt(r);
    notify(online ? `${r.type === "boleta" ? "Boleta" : "Factura"} ${docNumber(r)} aceptada por SUNAT ✓` : "Venta guardada sin internet · se enviará al reconectar");
  };

  const itemsCount = lines.reduce((s, l) => s + l.qty, 0);

  return (
    <div className="space-y-5">
      <ModuleHeader fn="PuntoDeVenta" comment="Módulo 1 · Punto de venta y facturación SUNAT" title="Punto de venta" subtitle="Toca un producto para agregarlo a la venta." />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        {/* Catálogo */}
        <div className="min-w-0 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
            <input className={cn(inputCls, "h-11 pl-9")} placeholder="Buscar por nombre o código (ej. CEM-SOL)…" value={query} onChange={(e) => setQuery(e.target.value)} id="pos-search" />
          </div>
          <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={cn("h-8 shrink-0 rounded-md px-3 text-[13px] font-semibold transition", category === c ? "bg-[#37373d] text-ink-strong ring-1 ring-accent" : "bg-surface-2 text-ink-soft ring-1 ring-line hover:text-ink-strong")}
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
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 2xl:grid-cols-4">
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
                      "relative flex min-h-[126px] flex-col rounded-lg border bg-surface p-3 text-left transition hover:border-accent/70 hover:bg-hover disabled:opacity-40",
                      inCart ? "border-accent ring-1 ring-accent" : "border-line",
                    )}
                  >
                    {inCart > 0 && <span className="absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-accent text-xs font-bold text-white">{inCart}</span>}
                    <span className="font-mono text-[11px] text-syn-type">{p.code}</span>
                    <span className="mt-1 line-clamp-2 pr-6 text-[13.5px] font-semibold leading-snug text-ink-strong">{p.name}</span>
                    <span className="mt-auto pt-2 font-mono text-lg font-bold tabular-nums text-syn-num">{money(p.price)}</span>
                    <span className="mt-1">
                      {p.stock === null ? (
                        <Badge tone="blue">{p.kind === "plan" ? "Plan" : "Servicio"}</Badge>
                      ) : (
                        <Badge tone={lvl === "critico" ? "red" : lvl === "bajo" ? "amber" : "green"}>{out ? "Agotado" : `Stock ${p.stock}`}</Badge>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Venta actual */}
        <Card className="h-fit min-w-0 xl:sticky xl:top-2">
          <div id="carrito" className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-strong">
              <ShoppingCart className="size-4" /> Venta actual
            </h2>
            <span className="font-mono text-xs text-ink-soft">{nextNumber}</span>
          </div>

          <div className="max-h-[240px] overflow-y-auto px-4">
            {lines.length === 0 ? (
              <EmptyState icon={<ShoppingCart className="size-6" />} title="Carrito vacío" text="Toca productos del catálogo para empezar." />
            ) : (
              <ul className="divide-y divide-line">
                {lines.map((l) => (
                  <li key={l.productId} className="flex items-center gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-ink-strong">{l.product.name}</p>
                      <p className="font-mono text-xs text-ink-soft">{money(l.product.price)} c/u</p>
                    </div>
                    <div className="flex items-center rounded-md bg-input">
                      <button onClick={() => setQty(l.productId, l.qty - 1)} className="grid size-8 place-items-center text-ink-soft hover:text-ink-strong" aria-label="Quitar uno">
                        <Minus className="size-3.5" />
                      </button>
                      <input
                        value={l.qty}
                        inputMode="numeric"
                        onChange={(e) => setQty(l.productId, Number(e.target.value.replace(/\D/g, "")) || 0)}
                        className="w-8 bg-transparent text-center font-mono text-sm font-bold text-ink-strong outline-none"
                        aria-label="Cantidad"
                      />
                      <button onClick={() => setQty(l.productId, l.qty + 1)} className="grid size-8 place-items-center text-ink-soft hover:text-ink-strong" aria-label="Agregar uno">
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                    <p className="w-20 text-right font-mono text-sm font-bold tabular-nums text-ink-strong">{money(l.qty * l.product.price)}</p>
                    <button onClick={() => setQty(l.productId, 0)} className="text-ink-faint hover:text-err-text" aria-label="Eliminar">
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-4 border-t border-line px-4 py-4">
            <Segmented<DocType>
              stretch
              value={docType}
              onChange={(t) => {
                setDocType(t);
                setError("");
              }}
              options={[
                { value: "boleta", label: "Boleta (B001)", icon: <ReceiptText className="size-4" /> },
                { value: "factura", label: "Factura (F001)", icon: <FileText className="size-4" /> },
              ]}
            />

            {/* Cliente */}
            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  id="pos-doc"
                  className={inputCls}
                  inputMode="numeric"
                  placeholder={docType === "factura" ? "RUC (11 dígitos)" : "DNI (8) o RUC (11)"}
                  value={doc}
                  onChange={(e) => {
                    setDoc(e.target.value.replace(/\D/g, "").slice(0, 11));
                    setFound(false);
                    setError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && search()}
                />
                <Button onClick={search} disabled={looking} className="shrink-0">
                  {looking ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                  <span className="hidden sm:inline">Buscar SUNAT/RENIEC</span>
                  <span className="sm:hidden">Buscar</span>
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_CLIENTS.map((c) => (
                  <button key={c.label} onClick={() => quick(c.doc)} className="rounded border border-dashed border-line px-2 py-1 text-xs font-medium text-ink-soft hover:border-accent hover:text-ink-strong">
                    {c.label}
                  </button>
                ))}
              </div>
              {(found || docType === "factura") && (
                <div className="space-y-2 rounded-md border border-line bg-canvas p-2.5">
                  <input className={inputCls} placeholder={docType === "factura" ? "Razón social" : "Nombre del cliente"} value={name} onChange={(e) => setName(e.target.value)} id="pos-name" />
                  {docType === "factura" && <input className={inputCls} placeholder="Dirección fiscal" value={address} onChange={(e) => setAddress(e.target.value)} id="pos-address" />}
                  {found && <p className="text-xs font-semibold text-ok">✓ Datos validados {isValidRuc(doc) ? "en SUNAT" : "en RENIEC"} (demo)</p>}
                </div>
              )}
            </div>

            {/* Descuento */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-ink-soft">Descuento</span>
              {[0, 5, 10].map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    setDiscountPct(p);
                    setDiscountSoles("");
                  }}
                  className={cn("h-7 rounded px-2.5 text-xs font-semibold ring-1", !discountSoles && discountPct === p ? "bg-[#37373d] text-ink-strong ring-accent" : "text-ink-soft ring-line hover:text-ink-strong")}
                >
                  {p === 0 ? "Sin desc." : `${p}%`}
                </button>
              ))}
              <input
                id="pos-discount"
                inputMode="decimal"
                placeholder="S/ monto"
                value={discountSoles}
                onChange={(e) => setDiscountSoles(e.target.value.replace(/[^\d.]/g, ""))}
                className="h-7 w-24 rounded border border-input bg-input px-2 font-mono text-xs text-ink-strong outline-none focus:border-accent"
              />
            </div>

            {/* Pago */}
            <div className="grid grid-cols-4 gap-2">
              {PAYMENTS.map(([v, l, icon]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setPayment(v)}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center gap-1 rounded-md text-xs font-semibold ring-1 transition",
                    payment === v ? "bg-accent/15 text-ink-strong ring-2 ring-accent" : "bg-surface-2 text-ink-soft ring-line hover:text-ink-strong",
                  )}
                >
                  {icon}
                  {l}
                </button>
              ))}
            </div>

            {payment === "efectivo" && (
              <div className="space-y-2 rounded-md border border-line bg-canvas p-2.5">
                <div className="flex gap-2">
                  <input id="pos-received" className={cn(inputCls, "font-mono")} inputMode="decimal" placeholder="Recibido S/" value={received} onChange={(e) => setReceived(e.target.value.replace(/[^\d.]/g, ""))} />
                  <div className="flex min-w-[120px] flex-col items-end justify-center">
                    <span className="text-[11px] font-semibold uppercase text-ink-soft">Vuelto</span>
                    <span className={cn("font-mono text-lg font-bold tabular-nums", change !== null && change < 0 ? "text-err-text" : "text-ok")}>{change === null ? "—" : money(Math.max(0, change))}</span>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[total, 20, 50, 100, 200]
                    .filter((v, i) => i === 0 || v >= total)
                    .slice(0, 4)
                    .map((v, i) => (
                      <button key={i} onClick={() => setReceived(v.toFixed(2))} className="h-7 flex-1 rounded bg-surface-2 font-mono text-xs text-ink ring-1 ring-line hover:text-ink-strong">
                        {i === 0 ? "Exacto" : `S/ ${v}`}
                      </button>
                    ))}
                </div>
              </div>
            )}

            <div className="space-y-1 rounded-md bg-canvas p-3 font-mono text-[13px]">
              {discount > 0 && <Row label="Importe" value={money(gross)} />}
              {discount > 0 && <Row label="Descuento" value={`− ${money(discount)}`} tone="text-warn-text" />}
              <Row label="Subtotal (Op. Gravada)" value={money(subtotal)} />
              <Row label="IGV (18%)" value={money(igv)} />
              <div className="flex items-end justify-between border-t border-line pt-2">
                <span className="font-sans font-semibold text-ink-strong">Total a pagar</span>
                <span className="text-2xl font-bold tabular-nums text-ink-strong">{money(total)}</span>
              </div>
            </div>

            {error && <p className="rounded-md bg-err/15 px-3 py-2 text-sm font-medium text-err-text">{error}</p>}

            <Button variant="primary" size="lg" className="w-full" onClick={submit} disabled={busy || !lines.length}>
              {busy ? <Loader2 className="size-5 animate-spin" /> : <Zap className="size-5" />}
              {busy ? "Enviando a SUNAT…" : `Cobrar ${money(total)} · ${docType === "boleta" ? "Boleta" : "Factura"}`}
            </Button>
          </div>
        </Card>
      </div>

      {itemsCount > 0 && (
        <a href="#carrito" className="fixed inset-x-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 flex items-center justify-between rounded-lg bg-brand px-5 py-3.5 text-white shadow-xl lg:hidden">
          <span className="flex items-center gap-2 text-sm font-semibold">
            <ShoppingCart className="size-5" /> {itemsCount} ítem(s) · Ir a cobrar
          </span>
          <span className="font-mono text-lg font-bold tabular-nums">{money(total)}</span>
        </a>
      )}

      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex justify-between text-ink-soft">
      <span className="font-sans">{label}</span>
      <span className={cn("tabular-nums text-ink", tone)}>{value}</span>
    </div>
  );
}
