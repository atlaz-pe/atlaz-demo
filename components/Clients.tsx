"use client";

import { CalendarCheck, CheckCircle2, Clock, CreditCard, MessageCircle, PawPrint, ScanLine, Search, Stethoscope, UserX, Users, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { RUBRO_COPY } from "@/lib/seed";
import { useDemo } from "@/lib/store";
import type { Client, Receipt } from "@/lib/types";
import { clientStatus, formatDate, money, reminderText, round2, statusLabel, type ClientStatus } from "@/lib/utils";
import { PayModal } from "./PayModal";
import { ReceiptModal } from "./ReceiptModal";
import { WaPreview } from "./WaPreview";
import { Badge, Button, Card, EmptyState, ModuleHeader, Segmented, cn, inputCls, type Tone } from "./ui";

const TONE: Record<ClientStatus, Tone> = { activo: "green", por_vencer: "amber", vencido: "red" };

export function Clients() {
  const { biz, rubro, today, renewClient, registerAbono, notify } = useDemo();
  const copy = RUBRO_COPY[rubro];
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [filter, setFilter] = useState<"todos" | ClientStatus>("todos");
  const [payFor, setPayFor] = useState<Client | null>(null);
  const [waFor, setWaFor] = useState<Client | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const [lastRubro, setLastRubro] = useState(rubro);
  if (rubro !== lastRubro) {
    setLastRubro(rubro);
    setQ("");
    setSelected(null);
  }

  const match = useMemo(() => {
    if (selected) return biz.clients.find((c) => c.id === selected) ?? null;
    const s = q.trim().toLowerCase();
    if (s.length < 3) return null;
    return (
      biz.clients.find((c) => c.docNumber === s) ??
      biz.clients.find((c) => c.name.toLowerCase().includes(s) || c.pet?.name.toLowerCase().includes(s) || c.docNumber.startsWith(s)) ??
      "none"
    );
  }, [q, selected, biz.clients]);

  const rows = biz.clients
    .map((c) => ({ c, ...clientStatus(c, today) }))
    .filter((x) => filter === "todos" || x.status === filter)
    .sort((a, b) => ({ vencido: 0, por_vencer: 1, activo: 2 })[a.status] - ({ vencido: 0, por_vencer: 1, activo: 2 })[b.status] || a.days - b.days);
  const counts = biz.clients.reduce((acc, c) => (acc[clientStatus(c, today).status]++, acc), { activo: 0, por_vencer: 0, vencido: 0 } as Record<ClientStatus, number>);
  const renewPrice = (c: Client) => (biz.products.find((p) => p.id === c.renewProductId)?.price ?? 0) + c.balance;
  const pick = (c: Client) => {
    setSelected(c.id);
    setQ(c.docNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.getElementById("editor")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="space-y-5">
      <ModuleHeader
        fn="Clientes"
        comment="Módulo 2 · Clientes, check-in express y recordatorios WhatsApp"
        title={copy.clients}
        subtitle={rubro === "gimnasio" ? "Check-in por DNI, membresías y renovaciones." : rubro === "veterinaria" ? "Fichas de dueño y mascota, citas y vacunas." : "Historial de compras, líneas de crédito y cobranzas."}
      />

      {/* Check-in / consulta express */}
      <Card className="overflow-hidden">
        <div className="border-b border-line bg-canvas p-4">
          <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
            <ScanLine className="size-4" /> {copy.checkin}
          </p>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-ink-faint" />
            <input
              id="checkin"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setSelected(null);
              }}
              placeholder={copy.placeholder}
              className={cn(inputCls, "h-12 pl-11 text-lg")}
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            <span className="py-1 text-ink-faint">Prueba:</span>
            {rows.slice(0, 3).map(({ c }) => (
              <button key={c.id} onClick={() => pick(c)} className="rounded border border-dashed border-line px-2 py-1 font-medium text-ink-soft hover:border-accent hover:text-ink-strong">
                {c.pet ? c.pet.name : c.name.split(" ")[0]} · {c.docNumber}
              </button>
            ))}
          </div>
        </div>
        {match === "none" && <p className="px-4 py-4 text-sm text-ink-soft">No se encontró a nadie con “{q}”.</p>}
        {match && match !== "none" && <CheckInCard c={match} onPay={() => setPayFor(match)} onWa={() => setWaFor(match)} renewPrice={renewPrice(match)} />}
      </Card>

      <Segmented
        value={filter}
        onChange={setFilter}
        className="max-w-full overflow-x-auto"
        options={[
          { value: "todos", label: `Todos (${biz.clients.length})` },
          { value: "activo", label: `Al día (${counts.activo})` },
          { value: "por_vencer", label: `Por vencer (${counts.por_vencer})` },
          { value: "vencido", label: `Vencidos (${counts.vencido})` },
        ]}
      />

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={<Users className="size-6" />} title="Nadie en este filtro" text="Cambia el filtro para ver más." />
        ) : (
          <ul className="divide-y divide-line">
            {rows.map(({ c, status, days }) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 px-4 py-3 hover:bg-hover">
                <span className={cn("h-9 w-1 shrink-0 rounded-full", status === "activo" ? "bg-ok" : status === "por_vencer" ? "bg-warn" : "bg-err")} aria-hidden="true" />
                <button onClick={() => pick(c)} className="min-w-[180px] flex-1 text-left">
                  <p className="font-semibold text-ink-strong">
                    {c.name}
                    {c.pet && <span className="font-normal text-ink-soft"> · 🐾 {c.pet.name}</span>}
                  </p>
                  <p className="text-xs text-ink-soft">
                    <span className="font-mono">
                      {c.docType} {c.docNumber}
                    </span>{" "}
                    · {c.concept} · <span className={days < 0 ? "text-err-text" : ""}>{dueText(days)}</span>
                    {c.balance > 0 && <span className="font-semibold text-err-text"> · debe {money(c.balance)}</span>}
                  </p>
                </button>
                <Badge tone={TONE[status]}>{statusLabel[status]}</Badge>
                <div className="flex w-full gap-2 sm:w-auto">
                  {status !== "activo" && (
                    <Button size="sm" variant="whatsapp" className="flex-1 sm:flex-none" onClick={() => setWaFor(c)}>
                      <MessageCircle className="size-4" /> Enviar Recordatorio WhatsApp
                    </Button>
                  )}
                  {(c.balance > 0 || c.renewProductId) && (
                    <Button size="sm" className="flex-1 sm:flex-none" onClick={() => setPayFor(c)}>
                      <Wallet className="size-4" /> {c.renewProductId ? copy.renewLabel : "Cobrar"}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <PayModal
        open={!!payFor}
        onClose={() => setPayFor(null)}
        title={payFor?.renewProductId ? copy.renewLabel : "Cobrar saldo"}
        description={
          payFor
            ? payFor.renewProductId
              ? `${payFor.name} · ${biz.products.find((p) => p.id === payFor.renewProductId)?.name}${payFor.balance > 0 ? ` + deuda ${money(payFor.balance)}` : ""}`
              : `${payFor.name} · ${payFor.concept}`
            : ""
        }
        amount={payFor ? (payFor.renewProductId ? renewPrice(payFor) : payFor.balance) : 0}
        editableAmount={!!payFor && !payFor.renewProductId}
        confirmLabel={payFor?.renewProductId ? "Cobrar y emitir boleta" : "Registrar pago"}
        onConfirm={async (payment, amount) => {
          const c = payFor!;
          setPayFor(null);
          if (c.renewProductId) {
            const r = await renewClient(c.id, payment);
            if (r) setReceipt(r);
            notify(rubro === "gimnasio" ? "Plan renovado ✓" : "Atención cobrada ✓");
          } else {
            registerAbono(c.id, amount, payment);
            notify(`Abono de ${money(amount)} registrado ✓`);
          }
        }}
      />
      <WaPreview open={!!waFor} onClose={() => setWaFor(null)} name={waFor?.name ?? ""} phone={waFor?.phone ?? ""} message={waFor ? reminderText(rubro, waFor, biz.business.name, today) : ""} />
      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}

function dueText(days: number) {
  if (days < 0) return `venció hace ${-days} día(s)`;
  if (days === 0) return "vence hoy";
  return `en ${days} día(s)`;
}

function CheckInCard({ c, onPay, onWa, renewPrice }: { c: Client; onPay: () => void; onWa: () => void; renewPrice: number }) {
  const { rubro, today, notify, log } = useDemo();
  const { status, days } = clientStatus(c, today);
  const tone = status === "activo" ? "ok" : status === "por_vencer" ? "warn" : "err";
  const box = { ok: "bg-ok/10 ring-ok/30", warn: "bg-warn/10 ring-warn/35", err: "bg-err/10 ring-err/35" }[tone];
  const txt = { ok: "text-ok", warn: "text-warn-text", err: "text-err-text" }[tone];
  const icon = { ok: <CheckCircle2 className="size-9" />, warn: <Clock className="size-9" />, err: <UserX className="size-9" /> }[tone];

  let headline = "";
  if (rubro === "gimnasio")
    headline = status === "activo" ? `Membresía Activa · quedan ${days} días` : status === "por_vencer" ? `Vence en ${days} día(s)` : `Membresía Vencida hace ${Math.abs(days)} día(s) · Cobrar renovación`;
  else if (rubro === "veterinaria")
    headline = status === "vencido" ? `Atención pendiente desde el ${formatDate(c.dueDate)}` : status === "por_vencer" ? `Próxima atención en ${days} día(s)` : "Al día";
  else headline = c.balance > 0 ? (status === "vencido" ? `Deuda vencida hace ${Math.abs(days)} día(s)` : `Saldo pendiente · paga el ${formatDate(c.dueDate)}`) : "Sin deudas · al día";

  return (
    <div className="p-4">
      <div className={cn("flex flex-col gap-4 rounded-lg p-4 ring-1 sm:flex-row sm:items-center", box)}>
        <div className={cn("shrink-0", txt)}>{icon}</div>
        <div className="min-w-0 flex-1">
          <p className={cn("text-[13px] font-bold uppercase tracking-wide", txt)}>{headline}</p>
          <p className="text-2xl font-bold text-ink-strong">{c.name}</p>
          <p className="font-mono text-xs text-ink-soft">
            {c.docType} {c.docNumber} · +51 {c.phone}
          </p>
          {rubro === "gimnasio" && (
            <p className="mt-1 text-sm text-ink">
              Plan <b className="text-ink-strong">{c.concept}</b> · vence el <b className="text-ink-strong">{formatDate(c.dueDate)}</b>
              {c.balance > 0 && <span className="text-err-text"> · debe {money(c.balance)}</span>}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:w-56">
          {rubro === "gimnasio" && status !== "vencido" && (
            <Button
              variant="success"
              size="lg"
              onClick={() => {
                notify(`✅ Ingreso registrado: ${c.name}`);
                log("ok", `Check-in: ${c.name} · ${c.concept}`);
              }}
            >
              <CalendarCheck className="size-5" /> Registrar ingreso
            </Button>
          )}
          {(status !== "activo" || rubro === "veterinaria") && (c.renewProductId || c.balance > 0) && (
            <Button variant="primary" size="lg" onClick={onPay}>
              <Wallet className="size-5" /> {c.renewProductId ? `${RUBRO_COPY[rubro].renewLabel} ${money(renewPrice)}` : `Cobrar ${money(c.balance)}`}
            </Button>
          )}
          {status !== "activo" && (
            <Button variant="whatsapp" size="sm" onClick={onWa}>
              <MessageCircle className="size-4" /> Enviar Recordatorio WhatsApp
            </Button>
          )}
        </div>
      </div>

      {/* Ficha veterinaria */}
      {rubro === "veterinaria" && c.pet && (
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Info icon={<PawPrint className="size-4" />} label="Mascota" value={`${c.pet.name} · ${c.pet.breed}`} sub={c.pet.species} />
          <Info icon={<Stethoscope className="size-4" />} label="Última atención" value={c.lastService?.name ?? "—"} sub={c.lastService ? formatDate(c.lastService.date) : ""} />
          <Info icon={<CalendarCheck className="size-4" />} label="Próxima programada" value={c.concept} sub={formatDate(c.dueDate)} tone={txt} />
        </div>
      )}

      {/* Ficha ferretería */}
      {rubro === "ferreteria" && (
        <div className="mt-3 grid gap-3 md:grid-cols-[1fr_1.4fr]">
          {c.creditLimit ? (
            <div className="rounded-lg border border-line bg-canvas p-3">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-soft">
                <CreditCard className="size-4" /> Línea de crédito
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-ink-strong">
                {money(round2(c.creditLimit - c.balance))} <span className="text-xs font-normal text-ink-soft">disponible de {money(c.creditLimit)}</span>
              </p>
              <div className="mt-2 h-2 rounded-full bg-surface-2">
                <div className={cn("h-full rounded-full", c.balance / c.creditLimit > 0.7 ? "bg-err" : c.balance > 0 ? "bg-warn" : "bg-ok")} style={{ width: `${Math.max(2, (c.balance / c.creditLimit) * 100)}%` }} />
              </div>
              <p className="mt-1.5 text-xs text-ink-soft">
                Usado: <b className={c.balance > 0 ? "text-err-text" : "text-ink"}>{money(c.balance)}</b> · {c.concept}
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-line bg-canvas p-3 text-sm text-ink-soft">Cliente al contado · sin línea de crédito.</div>
          )}
          <div className="rounded-lg border border-line bg-canvas p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Historial de compras</p>
            <ul className="mt-1 divide-y divide-line text-sm">
              {(c.history ?? []).slice(0, 4).map((h, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-1.5">
                  <span className="min-w-0 truncate text-ink">
                    <span className="font-mono text-xs text-ink-soft">{formatDate(h.date)}</span> · {h.detail}
                  </span>
                  <span className="shrink-0 font-mono font-semibold text-ink-strong">{money(h.total)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function Info({ icon, label, value, sub, tone }: { icon: React.ReactNode; label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-line bg-canvas p-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-soft">
        {icon} {label}
      </p>
      <p className="mt-1 font-semibold text-ink-strong">{value}</p>
      {sub && <p className={cn("font-mono text-xs text-ink-soft", tone)}>{sub}</p>}
    </div>
  );
}
