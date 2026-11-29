"use client";

import { AlertOctagon, Boxes, HandCoins, MessageCircle, PackageMinus, Plus, Search, Wallet } from "lucide-react";
import { useState } from "react";
import { useDemo } from "@/lib/store";
import type { Client, Product } from "@/lib/types";
import { clientStatus, daysBetween, formatDate, formatDateTime, margin, money, reminderText, round2, stockLevel, waLink } from "@/lib/utils";
import { PayModal } from "./PayModal";
import { Badge, Button, Card, EmptyState, Field, LinkButton, Modal, Segmented, cn, inputCls } from "./ui";

type Tab = "inventario" | "cobranzas" | "mermas";
const MOTIVOS = ["Producto dañado", "Vencido", "Robo / faltante", "Rotura en traslado", "Uso interno", "Otro"];

export function Inventory() {
  const { biz, role } = useDemo();
  const [tab, setTab] = useState<Tab>("inventario");
  const debtors = biz.clients.filter((c) => c.balance > 0);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Inventario y cobranzas</h1>
          <p className="text-sm text-ink-soft">Controla tu stock, registra mermas y cobra lo que te deben.</p>
        </div>
        {role === "dueno" && (
          <div className="flex gap-3 text-right text-sm">
            <div>
              <p className="text-ink-soft">Valor del inventario (costo)</p>
              <p className="text-lg font-bold tabular-nums text-ink">{money(round2(biz.products.reduce((s, p) => s + (p.stock ?? 0) * p.cost, 0)))}</p>
            </div>
          </div>
        )}
      </div>
      <Segmented<Tab>
        value={tab}
        onChange={setTab}
        className="max-w-full overflow-x-auto"
        options={[
          { value: "inventario", label: "Inventario", icon: <Boxes className="size-4" /> },
          { value: "cobranzas", label: `Cuentas por cobrar (${debtors.length})`, icon: <HandCoins className="size-4" /> },
          { value: "mermas", label: `Mermas (${biz.mermas.length})`, icon: <PackageMinus className="size-4" /> },
        ]}
      />
      {tab === "inventario" && <StockTable />}
      {tab === "cobranzas" && <Receivables />}
      {tab === "mermas" && <MermasLog />}
    </div>
  );
}

function StockTable() {
  const { biz, role, today, addStock, registerMerma, notify } = useDemo();
  const [q, setQ] = useState("");
  const [merma, setMerma] = useState<Product | null>(null);
  const [qty, setQty] = useState("1");
  const [motivo, setMotivo] = useState(MOTIVOS[0]);
  const owner = role === "dueno";
  const rows = biz.products.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase()) || p.code.toLowerCase().includes(q.toLowerCase()));

  const levelBadge = (p: Product) => {
    const l = stockLevel(p);
    if (l === "na") return <Badge tone="blue">Servicio / plan</Badge>;
    if (l === "critico") return <Badge tone="red">Crítico</Badge>;
    if (l === "bajo") return <Badge tone="amber">Stock bajo</Badge>;
    return <Badge tone="green">OK</Badge>;
  };

  return (
    <>
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-ink-faint" />
        <input className={cn(inputCls, "pl-10")} placeholder="Buscar producto o código…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-soft text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
              <tr>
                <th className="px-4 py-3">Código</th>
                <th className="px-4 py-3">Producto</th>
                {owner && <th className="px-4 py-3 text-right">Costo</th>}
                <th className="px-4 py-3 text-right">Precio</th>
                {owner && <th className="px-4 py-3 text-right">Margen</th>}
                <th className="px-4 py-3 text-center">Stock</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => {
                const lvl = stockLevel(p);
                const pct = p.stock === null ? 0 : Math.min(100, (p.stock / Math.max(1, p.minStock * 2)) * 100);
                const exp = p.expiry ? daysBetween(today, p.expiry) : null;
                return (
                  <tr key={p.id} className="hover:bg-soft/50">
                    <td className="px-4 py-3 font-mono text-xs text-ink-soft">{p.code}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{p.name}</p>
                      <p className="text-xs text-ink-soft">
                        {p.category}
                        {exp !== null && <span className={cn(exp <= 15 && "font-semibold text-amber-700")}> · vence {formatDate(p.expiry!)}</span>}
                      </p>
                    </td>
                    {owner && <td className="px-4 py-3 text-right tabular-nums text-ink-soft">{p.cost ? money(p.cost) : "—"}</td>}
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-ink">{money(p.price)}</td>
                    {owner && <td className="px-4 py-3 text-right tabular-nums text-ink">{p.cost ? `${Math.round(margin(p) * 100)}%` : "—"}</td>}
                    <td className="px-4 py-3">
                      {p.stock === null ? (
                        <p className="text-center text-ink-faint">∞</p>
                      ) : (
                        <div className="mx-auto w-24">
                          <p className="text-center font-bold tabular-nums text-ink">
                            {p.stock} <span className="text-xs font-normal text-ink-soft">/ mín {p.minStock}</span>
                          </p>
                          <div className="mt-1 h-1.5 rounded-full bg-soft">
                            <div className={cn("h-full rounded-full", lvl === "critico" ? "bg-red-500" : lvl === "bajo" ? "bg-amber-500" : "bg-emerald-500")} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">{levelBadge(p)}</td>
                    <td className="px-4 py-3">
                      {p.stock !== null && (
                        <div className="flex justify-end gap-1.5">
                          <Button size="sm" onClick={() => (addStock(p.id, 5), notify(`+5 ${p.name}`))}>
                            <Plus className="size-3.5" />5
                          </Button>
                          <Button size="sm" onClick={() => (addStock(p.id, 10), notify(`+10 ${p.name}`))}>
                            <Plus className="size-3.5" />10
                          </Button>
                          <Button size="sm" variant="danger" onClick={() => (setMerma(p), setQty("1"), setMotivo(MOTIVOS[0]))} disabled={!p.stock}>
                            <AlertOctagon className="size-3.5" /> Merma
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
      </Card>

      <Modal open={!!merma} onClose={() => setMerma(null)} title="Registrar merma / daño">
        {merma && (
          <div className="space-y-4">
            <p className="text-sm text-ink-soft">
              {merma.name} · stock actual <b className="text-ink">{merma.stock}</b>
            </p>
            <Field label="Unidades perdidas">
              <input className={inputCls} inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} />
            </Field>
            <Field label="Motivo">
              <div className="grid grid-cols-2 gap-2">
                {MOTIVOS.map((m) => (
                  <button
                    key={m}
                    onClick={() => setMotivo(m)}
                    className={cn("h-11 rounded-xl px-3 text-sm font-semibold ring-1", motivo === m ? "bg-brand/5 text-brand ring-2 ring-brand" : "text-ink-soft ring-line")}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </Field>
            {role === "dueno" && Number(qty) > 0 && <p className="text-sm text-ink-soft">Pérdida estimada: <b className="text-red-600">{money(round2(Number(qty) * merma.cost))}</b></p>}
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
  const debtors = biz.clients.filter((c) => c.balance > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const total = round2(debtors.reduce((s, c) => s + c.balance, 0));
  const todayAbonos = biz.abonos.filter((a) => a.date.slice(0, 10) <= today);

  return (
    <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-bold text-ink">Saldos pendientes</h2>
          <Badge tone={total ? "red" : "green"}>Total por cobrar: {money(total)}</Badge>
        </div>
        {debtors.length === 0 ? (
          <EmptyState icon={<HandCoins className="size-6" />} title="Nadie te debe 🎉" text="Cuando vendas al crédito o fiado, aparecerá aquí." />
        ) : (
          <ul className="divide-y divide-line">
            {debtors.map((c) => {
              const { days } = clientStatus(c, today);
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{c.name}</p>
                    <p className="text-xs text-ink-soft">
                      {c.concept} · pago {formatDate(c.dueDate)}{" "}
                      <span className={days < 0 ? "font-semibold text-red-600" : ""}>({days < 0 ? `vencido hace ${-days} d` : days === 0 ? "hoy" : `en ${days} d`})</span>
                    </p>
                  </div>
                  <p className="text-lg font-extrabold tabular-nums text-red-600">{money(c.balance)}</p>
                  <div className="flex w-full gap-2 sm:w-auto">
                    <LinkButton size="sm" variant="whatsapp" className="flex-1" href={waLink(c.phone, reminderText(rubro, c, biz.business.name, today))}>
                      <MessageCircle className="size-4" /> Recordar
                    </LinkButton>
                    <Button size="sm" variant="primary" className="flex-1" onClick={() => setPayFor(c)}>
                      <Wallet className="size-4" /> Registrar abono
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <Card className="overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-bold text-ink">Abonos recibidos</h2>
        </div>
        {todayAbonos.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-ink-soft">Aún no registras abonos.</p>
        ) : (
          <ul className="divide-y divide-line">
            {todayAbonos.map((a) => (
              <li key={a.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <div>
                  <p className="font-semibold text-ink">{a.clientName}</p>
                  <p className="text-xs text-ink-soft">
                    {formatDateTime(a.date)} · {a.payment}
                  </p>
                </div>
                <p className="font-bold tabular-nums text-emerald-700">+{money(a.amount)}</p>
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
        confirmLabel="Registrar pago"
        onConfirm={(payment, amount) => {
          registerAbono(payFor!.id, amount, payment);
          notify(`Abono de ${money(amount)} registrado ✓`);
          setPayFor(null);
        }}
      />
    </div>
  );
}

function MermasLog() {
  const { biz, role } = useDemo();
  const total = round2(biz.mermas.reduce((s, m) => s + m.costLoss, 0));
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="font-bold text-ink">Registro de mermas</h2>
        {role === "dueno" && <Badge tone={total ? "red" : "gray"}>Pérdida total: {money(total)}</Badge>}
      </div>
      {biz.mermas.length === 0 ? (
        <EmptyState icon={<PackageMinus className="size-6" />} title="Sin mermas registradas" text="Usa el botón “Merma” en el inventario cuando un producto se dañe o se pierda." />
      ) : (
        <ul className="divide-y divide-line">
          {biz.mermas.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-semibold text-ink">
                  {m.qty} × {m.productName}
                </p>
                <p className="text-xs text-ink-soft">
                  {m.reason} · {formatDateTime(m.date)}
                </p>
              </div>
              {role === "dueno" && <p className="font-semibold tabular-nums text-red-600">−{money(m.costLoss)}</p>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
