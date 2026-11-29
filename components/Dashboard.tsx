"use client";

import { AlertTriangle, ArrowRight, CalendarClock, FileText, MessageCircle, PackageX, Plus, Receipt, Smartphone, TrendingUp, Wallet } from "lucide-react";
import { useMemo } from "react";
import { RUBRO_COPY } from "@/lib/seed";
import { useDemo } from "@/lib/store";
import { addDays, clientStatus, daysBetween, formatDate, money, round2, stockLevel, waLink, reminderText, IGV_RATE } from "@/lib/utils";
import { useCashSummary } from "./CashClose";
import { Badge, Button, Card, LinkButton, cn } from "./ui";

function localDate(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function Dashboard() {
  const { biz, today, role, rubro, setView, addStock, notify } = useDemo();
  const cash = useCashSummary();
  const copy = RUBRO_COPY[rubro];

  const data = useMemo(() => {
    const yapePlin = round2(cash.byMethod.yape + cash.byMethod.plin);
    const lowStock = biz.products.filter((p) => ["bajo", "critico"].includes(stockLevel(p)));
    const expiring = biz.products.filter((p) => p.expiry && p.stock && daysBetween(today, p.expiry) <= 15);
    const clientAlerts = biz.clients
      .map((c) => ({ c, ...clientStatus(c, today) }))
      .filter((x) => x.status !== "activo")
      .sort((a, b) => a.days - b.days);
    const debt = round2(biz.clients.reduce((s, c) => s + c.balance, 0));
    const profit = round2(
      cash.valid.reduce(
        (s, r) =>
          s +
          r.items.reduce((t, i) => {
            const p = biz.products.find((x) => x.id === i.productId);
            return t + (i.price / (1 + IGV_RATE) - (p?.cost ?? 0)) * i.qty;
          }, 0),
        0,
      ),
    );
    const days = Array.from({ length: 7 }, (_, k) => addDays(today, k - 6));
    const series = days.map((d) => ({
      date: d,
      total: round2(biz.receipts.filter((r) => r.status !== "anulado" && localDate(r.date) === d).reduce((s, r) => s + r.total, 0)),
    }));
    return { yapePlin, lowStock, expiring, clientAlerts, debt, profit, series };
  }, [biz, today, cash]);

  const alertsCount = data.lowStock.length + data.expiring.length + data.clientAlerts.length;
  const weekTotal = round2(data.series.reduce((s, d) => s + d.total, 0));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink-soft">Resumen del día · {formatDate(today)}</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Hola 👋, así va tu negocio hoy</h1>
        </div>
        <Button variant="primary" size="lg" onClick={() => setView("pos")}>
          <Receipt className="size-5" /> Nueva venta
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={<TrendingUp />} label="Ventas de hoy" value={money(cash.ventas)} sub={role === "dueno" ? `Utilidad estimada ${money(data.profit)}` : `${cash.valid.length} ventas`} accent />
        <Kpi icon={<Smartphone />} label="Cobros Yape + Plin hoy" value={money(data.yapePlin)} sub={`Yape ${money(cash.byMethod.yape)} · Plin ${money(cash.byMethod.plin)}`} />
        <Kpi
          icon={<AlertTriangle />}
          label="Alertas de stock / vencimientos"
          value={String(alertsCount)}
          sub={`${data.lowStock.length} stock bajo · ${data.clientAlerts.length} ${copy.clients.toLowerCase()}`}
          warn={alertsCount > 0}
        />
        <Kpi icon={<FileText />} label="Comprobantes emitidos" value={String(cash.boletas + cash.facturas)} sub={`${cash.boletas} boletas · ${cash.facturas} facturas`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Card className="min-w-0 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-ink">Ventas de los últimos 7 días</h2>
              <p className="text-sm text-ink-soft">Total de la semana: <span className="font-semibold text-ink">{money(weekTotal)}</span></p>
            </div>
            {role === "dueno" && data.debt > 0 && <Badge tone="amber">Por cobrar: {money(data.debt)}</Badge>}
          </div>
          <SalesChart series={data.series} today={today} />
        </Card>

        <Card className="flex min-w-0 flex-col">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-lg font-bold text-ink">Acciones urgentes hoy</h2>
            <Badge tone={alertsCount ? "red" : "green"}>{alertsCount ? `${alertsCount} pendientes` : "Todo al día"}</Badge>
          </div>
          <ul className="divide-y divide-line">
            {data.lowStock.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                <Icon tone={stockLevel(p) === "critico" ? "red" : "amber"}>
                  <PackageX className="size-4" />
                </Icon>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                  <p className="text-xs text-ink-soft">
                    Stock {p.stock} · mínimo {p.minStock}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    addStock(p.id, 10);
                    notify(`+10 unidades de ${p.name}`);
                  }}
                >
                  <Plus className="size-4" />10
                </Button>
              </li>
            ))}
            {data.expiring.map((p) => {
              const d = daysBetween(today, p.expiry!);
              return (
                <li key={`exp-${p.id}`} className="flex items-center gap-3 px-5 py-3">
                  <Icon tone="amber">
                    <CalendarClock className="size-4" />
                  </Icon>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{p.name}</p>
                    <p className="text-xs text-ink-soft">
                      Lote vence {d <= 0 ? "hoy" : `en ${d} días`} ({formatDate(p.expiry!)}) · {p.stock} und.
                    </p>
                  </div>
                  <Badge tone="amber">Vencimiento</Badge>
                </li>
              );
            })}
            {data.clientAlerts.map(({ c, status, days }) => (
              <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                <Icon tone={status === "vencido" ? "red" : "amber"}>
                  {c.balance > 0 ? <Wallet className="size-4" /> : <CalendarClock className="size-4" />}
                </Icon>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {c.name}
                    {c.pet && <span className="font-normal text-ink-soft"> · {c.pet.name}</span>}
                  </p>
                  <p className="truncate text-xs text-ink-soft">
                    {c.concept} · {days < 0 ? `venció hace ${-days} d` : days === 0 ? "hoy" : `en ${days} d`}
                    {c.balance > 0 && <span className="font-semibold text-red-600"> · debe {money(c.balance)}</span>}
                  </p>
                </div>
                <LinkButton size="sm" variant="whatsapp" href={waLink(c.phone, reminderText(rubro, c, biz.business.name, today))} aria-label={`Enviar recordatorio a ${c.name}`}>
                  <MessageCircle className="size-4" />
                </LinkButton>
              </li>
            ))}
            {alertsCount === 0 && <li className="px-5 py-10 text-center text-sm text-ink-soft">Sin pendientes por hoy 🎉</li>}
          </ul>
          <button onClick={() => setView("clientes")} className="mt-auto flex items-center justify-center gap-1 border-t border-line py-3 text-sm font-semibold text-brand hover:bg-soft">
            Ver {copy.clients.toLowerCase()} <ArrowRight className="size-4" />
          </button>
        </Card>
      </div>
    </div>
  );
}

function Icon({ tone, children }: { tone: "red" | "amber"; children: React.ReactNode }) {
  return <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tone === "red" ? "bg-red-50 text-red-600" : "bg-amber-50 text-amber-600")}>{children}</span>;
}

function Kpi({ icon, label, value, sub, accent, warn }: { icon: React.ReactNode; label: string; value: string; sub: string; accent?: boolean; warn?: boolean }) {
  return (
    <Card className={cn("p-4 sm:p-5", accent && "border-brand/30 bg-gradient-to-br from-brand to-brand-dark text-white")}>
      <div className={cn("mb-3 grid size-9 place-items-center rounded-xl [&>svg]:size-5", accent ? "bg-white/15" : warn ? "bg-amber-50 text-amber-600" : "bg-soft text-ink")}>{icon}</div>
      <p className={cn("text-xs font-semibold sm:text-sm", accent ? "text-white/85" : "text-ink-soft")}>{label}</p>
      <p className={cn("mt-1 text-xl font-extrabold tabular-nums tracking-tight sm:text-2xl", !accent && "text-ink")}>{value}</p>
      <p className={cn("mt-1 truncate text-xs", accent ? "text-white/80" : "text-ink-soft")}>{sub}</p>
    </Card>
  );
}

const DAY_NAMES = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

function SalesChart({ series, today }: { series: { date: string; total: number }[]; today: string }) {
  const W = 640;
  const H = 240;
  const pad = { l: 56, r: 12, t: 16, b: 32 };
  const max = Math.max(100, ...series.map((s) => s.total));
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(top * f));
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const bw = (iw / series.length) * 0.56;
  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[420px]" role="img" aria-label="Ventas de los últimos 7 días">
        {ticks.map((t) => {
          const y = pad.t + ih - (t / top) * ih;
          return (
            <g key={t}>
              <line x1={pad.l} x2={W - pad.r} y1={y} y2={y} stroke="#ECECEF" />
              <text x={pad.l - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#7A7A85">
                {t >= 1000 ? `${(t / 1000).toFixed(t % 1000 ? 1 : 0)}k` : t}
              </text>
            </g>
          );
        })}
        {series.map((s, i) => {
          const x = pad.l + (iw / series.length) * i + (iw / series.length - bw) / 2;
          const h = (s.total / top) * ih;
          const y = pad.t + ih - h;
          const isToday = s.date === today;
          const [yy, mm, dd] = s.date.split("-").map(Number);
          const dow = new Date(yy, mm - 1, dd).getDay();
          return (
            <g key={s.date}>
              <rect x={x} y={y} width={bw} height={Math.max(h, 2)} rx={6} fill={isToday ? "#F0303A" : "#F6B9BD"} />
              <text x={x + bw / 2} y={y - 6} textAnchor="middle" fontSize="11" fontWeight={600} fill="#2A2A30">
                {s.total >= 1000 ? `${(s.total / 1000).toFixed(1)}k` : Math.round(s.total)}
              </text>
              <text x={x + bw / 2} y={H - 10} textAnchor="middle" fontSize="12" fontWeight={isToday ? 700 : 500} fill={isToday ? "#F0303A" : "#7A7A85"}>
                {isToday ? "Hoy" : `${DAY_NAMES[dow]} ${dd}`}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
