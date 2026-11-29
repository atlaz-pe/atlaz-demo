"use client";

import { AlertOctagon, Boxes, HandCoins, Lock, MessageCircle, PackageMinus, Plus, Search, ShieldCheck, Wallet } from "lucide-react";
import { useState } from "react";
import { useDemo } from "@/lib/store";
import type { Client, Product } from "@/lib/types";
import { clientStatus, formatDate, formatDateTime, margin, money, reminderText, round2, stockLevel } from "@/lib/utils";
import { PayModal } from "./PayModal";
import { WaPreview } from "./WaPreview";
import { Badge, Button, Card, EmptyState, Field, Modal, ModuleHeader, Segmented, cn, inputCls } from "./ui";

type Filter = "todos" | "bajo" | "fiados";
const MOTIVOS = ["Producto dañado", "Vencido", "Uso interno", "Robo / faltante", "Rotura en traslado", "Otro"];

export function Inventory() {
  const { biz, role } = useDemo();
  const [filter, setFilter] = useState<Filter>("todos");
  const low = biz.products.filter((p) => ["bajo", "critico"].includes(stockLevel(p))).length;
  const debtors = biz.clients.filter((c) => c.balance > 0);
  return (
    <div className="space-y-5">
      <ModuleHeader
        fn="Inventario"
        comment="Módulo 3 · Inventario, alertas de stock, mermas y fiados"
        title="Inventario y fiados"
        subtitle="Controla tu stock, registra mermas y cobra lo que te deben."
        actions={
          role === "dueno" ? (
            <div className="text-right">
              <p className="text-xs text-ink-soft">Valor del inventario (a costo)</p>
              <p className="font-mono text-lg font-bold text-ink-strong">{money(round2(biz.products.reduce((s, p) => s + (p.stock ?? 0) * p.cost, 0)))}</p>
            </div>
          ) : undefined
        }
      />
      <Segmented<Filter>
        value={filter}
        onChange={setFilter}
        className="max-w-full overflow-x-auto"
        options={[
          { value: "todos", label: "Todos", icon: <Boxes className="size-4" /> },
          { value: "bajo", label: `Stock bajo / crítico (${low})`, icon: <AlertOctagon className="size-4" /> },
          { value: "fiados", label: `Cuentas por cobrar (${debtors.length})`, icon: <HandCoins className="size-4" /> },
        ]}
      />
      {filter === "fiados" ? <Receivables /> : <StockTable onlyLow={filter === "bajo"} />}
      <MermaAudit />
    </div>
  );
}

function StockTable({ onlyLow }: { onlyLow: boolean }) {
  const { biz, role, addStock, registerMerma, notify } = useDemo();
  const [q, setQ] = useState("");
  const [merma, setMerma] = useState<Product | null>(null);
  const [qty, setQty] = useState("1");
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const owner = role === "dueno";
  const rows = biz.products
    .filter((p) => !onlyLow || ["bajo", "critico"].includes(stockLevel(p)))
    .filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || p.code.toLowerCase().includes(q.toLowerCase()));

  const badge = (p: Product) => {
    const l = stockLevel(p);
    if (l === "na") return <Badge tone="blue">Servicio / plan</Badge>;
    if (l === "critico") return <Badge tone="red">Crítico</Badge>;
    if (l === "bajo") return <Badge tone="amber">Stock bajo</Badge>;
    return <Badge tone="green">Stock OK</Badge>;
  };

  return (
    <>
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
        <input id="inv-search" className={cn(inputCls, "pl-9")} placeholder="Buscar producto o código…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={<Boxes className="size-6" />} title="Todo en orden" text="No hay productos con stock bajo." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-surface-2 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="px-4 py-2.5">Código</th>
                  <th className="px-4 py-2.5">Producto</th>
                  {owner && <th className="px-4 py-2.5 text-right">Costo</th>}
                  <th className="px-4 py-2.5 text-right">Precio</th>
                  {owner && <th className="px-4 py-2.5 text-right">Margen</th>}
                  <th className="px-4 py-2.5">Stock vs. mínimo</th>
                  <th className="px-4 py-2.5">Estado</th>
                  <th className="px-4 py-2.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((p) => {
                  const lvl = stockLevel(p);
                  const pct = p.stock === null ? 0 : Math.min(100, (p.stock / Math.max(1, p.minStock * 2)) * 100);
                  return (
                    <tr key={p.id} className="hover:bg-hover">
                      <td className="px-4 py-2.5 font-mono text-xs text-syn-type">{p.code}</td>
                      <td className="px-4 py-2.5">
                        <p className="font-semibold text-ink-strong">{p.name}</p>
                        <p className="text-xs text-ink-soft">{p.category}</p>
                      </td>
                      {owner && <td className="px-4 py-2.5 text-right font-mono text-ink-soft">{p.cost ? money(p.cost) : "—"}</td>}
                      <td className="px-4 py-2.5 text-right font-mono font-semibold text-syn-num">{money(p.price)}</td>
                      {owner && <td className="px-4 py-2.5 text-right font-mono text-ink">{p.cost ? `${Math.round(margin(p) * 100)}%` : "—"}</td>}
                      <td className="px-4 py-2.5">
                        {p.stock === null ? (
                          <span className="text-ink-faint">∞</span>
                        ) : (
                          <div className="w-32">
                            <p className="font-mono text-sm font-bold text-ink-strong">
                              {p.stock} <span className="text-xs font-normal text-ink-soft">/ mín {p.minStock}</span>
                            </p>
                            <div className="mt-1 h-1.5 rounded-full bg-surface-2">
                              <div className={cn("h-full rounded-full", lvl === "critico" ? "bg-err" : lvl === "bajo" ? "bg-warn" : "bg-ok")} style={{ width: `${Math.max(3, pct)}%` }} />
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5">{badge(p)}</td>
                      <td className="px-4 py-2.5">
                        {p.stock !== null && (
                          <div className="flex justify-end gap-1.5">
                            <Button size="sm" onClick={() => (addStock(p.id, 5), notify(`+5 ${p.name}`))}>
                              <Plus className="size-3.5" />5
                            </Button>
                            <Button size="sm" onClick={() => (addStock(p.id, 10), notify(`+10 ${p.name}`))}>
                              <Plus className="size-3.5" />10
                            </Button>
                            <Button size="sm" variant="danger" onClick={() => (setMerma(p), setQty("1"), setMotivo(MOTIVOS[0]))} disabled={!p.stock}>
                              <PackageMinus className="size-3.5" /> Merma
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={!!merma} onClose={() => setMerma(null)} title="Registrar merma / salida interna">
        {merma && (
          <div className="space-y-4">
            <p className="text-sm text-ink-soft">
              {merma.name} · stock actual <b className="text-ink-strong">{merma.stock}</b>
            </p>
            <Field label="Unidades">
              <input id="merma-qty" className={cn(inputCls, "font-mono")} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} />
            </Field>
            <Field label="Motivo">
              <div className="grid grid-cols-2 gap-2">
                {MOTIVOS.map((m) => (
                  <button key={m} onClick={() => setMotivo(m)} className={cn("h-10 rounded-md px-3 text-sm font-semibold ring-1", motivo === m ? "bg-accent/15 text-ink-strong ring-2 ring-accent" : "text-ink-soft ring-line hover:text-ink-strong")}>
                    {m}
                  </button>
                ))}
              </div>
            </Field>
            {role === "dueno" && Number(qty) > 0 && (
              <p className="text-sm text-ink-soft">
                Pérdida estimada: <b className="font-mono text-err-text">{money(round2(Number(qty) * merma.cost))}</b>
              </p>
            )}
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              disabled={!Number(qty) || Number(qty) > (merma.stock ?? 0)}
              onClick={() => {
                registerMerma(merma.id, Number(qty), motivo);
                notify(`Merma registrada: ${qty} und. (${motivo})`);
                setMerma(null);
              }}
            >
              Descontar {qty || 0} unidad(es)
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}

function Receivables() {
  const { biz, rubro, today, registerAbono, notify } = useDemo();
  const [payFor, setPayFor] = useState<Client | null>(null);
  const [waFor, setWaFor] = useState<Client | null>(null);
  const debtors = biz.clients.filter((c) => c.balance > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const total = round2(debtors.reduce((s, c) => s + c.balance, 0));
  const abonos = biz.abonos.slice(0, 8);

  return (
    <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
      <Card className="min-w-0 overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 className="font-semibold text-ink-strong">Fiados y saldos pendientes</h2>
          <Badge tone={total ? "red" : "green"}>Por cobrar: {money(total)}</Badge>
        </div>
        {debtors.length === 0 ? (
          <EmptyState icon={<HandCoins className="size-6" />} title="Nadie te debe 🎉" text="Cuando vendas fiado o al crédito, aparecerá aquí." />
        ) : (
          <ul className="divide-y divide-line">
            {debtors.map((c) => {
              const { status, days } = clientStatus(c, today);
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className={cn("h-9 w-1 shrink-0 rounded-full", status === "vencido" ? "bg-err" : "bg-warn")} aria-hidden="true" />
                  <div className="min-w-[160px] flex-1">
                    <p className="font-semibold text-ink-strong">{c.name}</p>
                    <p className="text-xs text-ink-soft">
                      {c.concept} · paga el {formatDate(c.dueDate)}{" "}
                      <span className={days < 0 ? "font-semibold text-err-text" : "text-warn-text"}>({days < 0 ? `vencido hace ${-days} d` : days === 0 ? "hoy" : `en ${days} d`})</span>
                    </p>
                  </div>
                  <p className="font-mono text-lg font-bold tabular-nums text-err-text">{money(c.balance)}</p>
                  <div className="flex w-full gap-2 sm:w-auto">
                    <Button size="sm" variant="whatsapp" className="flex-1" onClick={() => setWaFor(c)}>
                      <MessageCircle className="size-4" /> Cobrar por WhatsApp
                    </Button>
                    <Button size="sm" variant="primary" className="flex-1" onClick={() => setPayFor(c)}>
                      <Wallet className="size-4" /> Registrar Abono
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <Card className="min-w-0 overflow-hidden">
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-semibold text-ink-strong">Abonos recibidos</h2>
        </div>
        {abonos.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-ink-soft">Aún no registras abonos hoy.</p>
        ) : (
          <ul className="divide-y divide-line">
            {abonos.map((a) => (
              <li key={a.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-ink-strong">{a.clientName}</p>
                  <p className="font-mono text-xs text-ink-soft">
                    {formatDateTime(a.date)} · {a.payment}
                  </p>
                </div>
                <p className="font-mono font-bold text-ok">+{money(a.amount)}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <PayModal
        open={!!payFor}
        onClose={() => setPayFor(null)}
        title="Registrar abono"
        description={payFor ? `${payFor.name} · ${payFor.concept}` : ""}
        amount={payFor?.balance ?? 0}
        editableAmount
        confirmLabel="Registrar abono"
        onConfirm={(payment, amount) => {
          registerAbono(payFor!.id, amount, payment);
          notify(`Abono de ${money(amount)} registrado ✓`);
          setPayFor(null);
        }}
      />
      <WaPreview open={!!waFor} onClose={() => setWaFor(null)} name={waFor?.name ?? ""} phone={waFor?.phone ?? ""} message={waFor ? reminderText(rubro, waFor, biz.business.name, today) : ""} />
    </div>
  );
}

function MermaAudit() {
  const { biz, role } = useDemo();
  if (role !== "dueno")
    return (
      <p className="flex items-center gap-2 text-xs text-ink-faint">
        <Lock className="size-3.5" /> La auditoría de mermas y pérdidas solo la ve el Dueño.
      </p>
    );
  const total = round2(biz.mermas.reduce((s, m) => s + m.costLoss, 0));
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="flex items-center gap-2 font-semibold text-ink-strong">
          <ShieldCheck className="size-4 text-info" /> Auditoría de mermas (solo Dueño)
        </h2>
        <Badge tone={total ? "red" : "gray"}>Pérdida: {money(total)}</Badge>
      </div>
      {biz.mermas.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-ink-soft">Sin mermas registradas. Usa el botón “Merma” cuando algo se dañe o se use internamente.</p>
      ) : (
        <ul className="divide-y divide-line font-mono text-[13px]">
          {biz.mermas.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
              <span className="text-ink">
                <span className="text-ink-faint">{formatDateTime(m.date)}</span> · {m.qty} × {m.productName} · <span className="text-warn-text">{m.reason}</span> ·{" "}
                <span className="text-ink-soft">por {m.by === "dueno" ? "Dueño" : "Cajero"}</span>
              </span>
              <span className="font-bold text-err-text">−{money(m.costLoss)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
