"use client";

import { CalendarCheck, CheckCircle2, MessageCircle, PawPrint, Phone, ScanLine, Search, UserX, Users, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { RUBRO_COPY } from "@/lib/seed";
import { useDemo } from "@/lib/store";
import type { Client, Receipt } from "@/lib/types";
import { clientStatus, formatDate, money, reminderText, statusLabel, waLink, type ClientStatus } from "@/lib/utils";
import { PayModal } from "./PayModal";
import { ReceiptModal } from "./ReceiptModal";
import { Badge, Button, Card, EmptyState, LinkButton, Segmented, cn } from "./ui";

const TONE: Record<ClientStatus, "green" | "amber" | "red"> = { activo: "green", por_vencer: "amber", vencido: "red" };

export function Clients() {
  const { biz, rubro, today, renewClient, registerAbono, notify } = useDemo();
  const copy = RUBRO_COPY[rubro];
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"todos" | ClientStatus>("todos");
  const [payFor, setPayFor] = useState<Client | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);

  const match = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 3) return null;
    return biz.clients.find((c) => c.docNumber === s) ?? biz.clients.find((c) => c.name.toLowerCase().includes(s) || c.pet?.name.toLowerCase().includes(s) || c.docNumber.startsWith(s)) ?? "none";
  }, [q, biz.clients]);

  const rows = biz.clients
    .map((c) => ({ c, ...clientStatus(c, today) }))
    .filter((x) => filter === "todos" || x.status === filter)
    .sort((a, b) => a.days - b.days);

  const counts = biz.clients.reduce(
    (acc, c) => {
      acc[clientStatus(c, today).status]++;
      return acc;
    },
    { activo: 0, por_vencer: 0, vencido: 0 } as Record<ClientStatus, number>,
  );

  const renewPrice = (c: Client) => (biz.products.find((p) => p.id === c.renewProductId)?.price ?? 0) + c.balance;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{copy.clients}</h1>
        <p className="text-sm text-ink-soft">
          {rubro === "gimnasio" ? "Check-in de socios, membresías y renovaciones." : rubro === "veterinaria" ? "Citas, mascotas y recordatorios." : "Clientes, créditos y recordatorios de pago."}
        </p>
      </div>

      {/* Check-in / consulta express */}
      <Card className="overflow-hidden">
        <div className="bg-ink p-5 text-white">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-white/80">
            <ScanLine className="size-4" /> {rubro === "gimnasio" ? "Check-In rápido" : "Consulta express"} por DNI o nombre
          </p>
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-white/50" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={rubro === "gimnasio" ? "Ej. 71234568 o Valeria" : rubro === "veterinaria" ? "Ej. 47896512, Sofía o Toby" : "Ej. 45127890 o Carlos"}
              className="h-14 w-full rounded-2xl bg-white/10 pl-12 pr-4 text-lg text-white outline-none ring-1 ring-white/15 placeholder:text-white/40 focus:ring-2 focus:ring-brand"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="text-white/50">Prueba:</span>
            {biz.clients.slice(0, 3).map((c) => (
              <button key={c.id} onClick={() => setQ(c.docNumber)} className="rounded-full bg-white/10 px-2.5 py-1 font-medium text-white/85 hover:bg-white/20">
                {c.name.split(" ")[0]} · {c.docNumber}
              </button>
            ))}
          </div>
        </div>
        {match === "none" && <p className="px-5 py-4 text-sm text-ink-soft">No se encontró a nadie con “{q}”.</p>}
        {match && match !== "none" && (
          <CheckInCard
            c={match}
            onPay={() => setPayFor(match)}
            onCheckIn={() => notify(`✅ Ingreso registrado: ${match.name}`)}
          />
        )}
      </Card>

      {/* Tabla */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: "todos", label: `Todos (${biz.clients.length})` },
            { value: "activo", label: `Activos (${counts.activo})` },
            { value: "por_vencer", label: `Por vencer (${counts.por_vencer})` },
            { value: "vencido", label: `Vencidos (${counts.vencido})` },
          ]}
          className="max-w-full overflow-x-auto"
        />
      </div>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={<Users className="size-6" />} title="Nadie en este filtro" text="Cambia el filtro para ver más." />
        ) : (
          <>
            {/* Escritorio */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-soft text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                  <tr>
                    <th className="px-4 py-3">Estado</th>
                    <th className="px-4 py-3">{copy.client}</th>
                    <th className="px-4 py-3">Teléfono</th>
                    <th className="px-4 py-3">{copy.concept}</th>
                    <th className="px-4 py-3">{copy.dueLabel}</th>
                    <th className="px-4 py-3 text-right">Saldo</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map(({ c, status, days }) => (
                    <tr key={c.id} className="hover:bg-soft/50">
                      <td className="px-4 py-3">
                        <Badge tone={TONE[status]}>{statusLabel[status]}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink">{c.name}</p>
                        <p className="text-xs text-ink-soft">
                          {c.docType} {c.docNumber}
                          {c.pet && ` · 🐾 ${c.pet.name} (${c.pet.breed})`}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{c.phone.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3")}</td>
                      <td className="px-4 py-3 text-ink">{c.concept}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <p className="text-ink">{formatDate(c.dueDate)}</p>
                        <p className={cn("text-xs", days < 0 ? "text-red-600" : "text-ink-soft")}>{dueText(days)}</p>
                      </td>
                      <td className={cn("px-4 py-3 text-right font-semibold tabular-nums", c.balance > 0 ? "text-red-600" : "text-ink-soft")}>{c.balance > 0 ? money(c.balance) : "—"}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <LinkButton size="sm" variant="whatsapp" href={waLink(c.phone, reminderText(rubro, c, biz.business.name, today))}>
                            <MessageCircle className="size-4" /> Recordatorio
                          </LinkButton>
                          {(c.balance > 0 || c.renewProductId) && (
                            <Button size="sm" onClick={() => setPayFor(c)}>
                              <Wallet className="size-4" /> {c.renewProductId ? copy.renewLabel : "Cobrar"}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Celular */}
            <ul className="divide-y divide-line md:hidden">
              {rows.map(({ c, status, days }) => (
                <li key={c.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{c.name}</p>
                      <p className="text-xs text-ink-soft">
                        {c.docType} {c.docNumber}
                        {c.pet && ` · 🐾 ${c.pet.name}`}
                      </p>
                    </div>
                    <Badge tone={TONE[status]}>{statusLabel[status]}</Badge>
                  </div>
                  <p className="text-sm text-ink">
                    {c.concept} · <span className={days < 0 ? "text-red-600" : "text-ink-soft"}>{dueText(days)}</span>
                    {c.balance > 0 && <span className="font-semibold text-red-600"> · debe {money(c.balance)}</span>}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <LinkButton size="sm" variant="whatsapp" href={waLink(c.phone, reminderText(rubro, c, biz.business.name, today))}>
                      <MessageCircle className="size-4" /> Recordatorio
                    </LinkButton>
                    {c.balance > 0 || c.renewProductId ? (
                      <Button size="sm" onClick={() => setPayFor(c)}>
                        <Wallet className="size-4" /> {c.renewProductId ? copy.renewLabel : "Cobrar"}
                      </Button>
                    ) : (
                      <LinkButton size="sm" href={`tel:${c.phone}`}>
                        <Phone className="size-4" /> Llamar
                      </LinkButton>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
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
          setQ("");
        }}
      />
      <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}

function dueText(days: number) {
  if (days < 0) return `Venció hace ${-days} día(s)`;
  if (days === 0) return "Hoy";
  return `En ${days} día(s)`;
}

function CheckInCard({ c, onPay, onCheckIn }: { c: Client; onPay: () => void; onCheckIn: () => void }) {
  const { rubro, today, biz } = useDemo();
  const { status, days } = clientStatus(c, today);
  const copy = RUBRO_COPY[rubro];
  const ok = status !== "vencido";
  const renewProduct = biz.products.find((p) => p.id === c.renewProductId);
  const due = (renewProduct?.price ?? 0) + c.balance;
  return (
    <div className={cn("flex flex-col gap-4 p-5 sm:flex-row sm:items-center", ok ? (status === "activo" ? "bg-emerald-50" : "bg-amber-50") : "bg-red-50")}>
      <div className={cn("grid size-16 shrink-0 place-items-center rounded-2xl text-white", ok ? (status === "activo" ? "bg-emerald-600" : "bg-amber-500") : "bg-red-600")}>
        {ok ? <CheckCircle2 className="size-8" /> : <UserX className="size-8" />}
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn("text-xs font-bold uppercase tracking-wide", ok ? (status === "activo" ? "text-emerald-700" : "text-amber-700") : "text-red-700")}>
          {ok ? (status === "activo" ? "Vigente / Al día" : "Vigente · por vencer") : "Vencido / Pendiente"}
        </p>
        <p className="text-xl font-extrabold text-ink">{c.name}</p>
        <p className="text-sm text-ink-soft">
          {c.docType} {c.docNumber}
          {c.pet && (
            <>
              {" · "}
              <PawPrint className="inline size-3.5" /> {c.pet.name} ({c.pet.breed})
            </>
          )}
        </p>
        <p className="mt-1 text-sm font-semibold text-ink">
          {c.concept} ·{" "}
          {rubro === "gimnasio"
            ? days >= 0
              ? `${days} día(s) restantes`
              : `venció hace ${-days} día(s)`
            : rubro === "veterinaria"
              ? `próxima cita ${formatDate(c.dueDate)}`
              : `${copy.dueLabel.toLowerCase()} ${formatDate(c.dueDate)}`}
          {c.balance > 0 && <span className="text-red-600"> · saldo {money(c.balance)}</span>}
        </p>
      </div>
      <div className="flex shrink-0 flex-col gap-2 sm:w-52">
        {ok && rubro === "gimnasio" && (
          <Button variant="success" size="lg" onClick={onCheckIn}>
            <CalendarCheck className="size-5" /> Registrar ingreso
          </Button>
        )}
        {(!ok || c.balance > 0 || (rubro !== "gimnasio" && renewProduct)) && (
          <Button variant="primary" size="lg" onClick={onPay}>
            <Wallet className="size-5" /> {renewProduct ? `${copy.renewLabel} ${money(due)}` : `Cobrar ${money(c.balance)}`}
          </Button>
        )}
        {ok && rubro === "gimnasio" && status === "por_vencer" && (
          <Button size="sm" onClick={onPay}>
            Renovar ahora {money(due)}
          </Button>
        )}
      </div>
    </div>
  );
}
