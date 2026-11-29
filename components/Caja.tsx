"use client";

import { Banknote, Copy, CreditCard, FileText, Lock, MessageCircle, Plus, Receipt as ReceiptIcon, Smartphone, Trash2, TrendingUp, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { useDemo } from "@/lib/store";
import type { PaymentMethod } from "@/lib/types";
import { copyText, formatDate, IGV_RATE, money, paymentLabel, round2, waLink } from "@/lib/utils";
import { Badge, Button, Card, Field, LinkButton, Modal, ModuleHeader, cn, inputCls } from "./ui";

const ORDER: PaymentMethod[] = ["efectivo", "yape", "plin", "tarjeta"];
const ICONS: Record<PaymentMethod, React.ReactNode> = {
  efectivo: <Banknote className="size-5" />,
  yape: <Smartphone className="size-5" />,
  plin: <Wallet className="size-5" />,
  tarjeta: <CreditCard className="size-5" />,
};
const GASTOS = ["Movilidad", "Limpieza", "Útiles", "Almuerzo", "Delivery", "Otro"];
const time = (iso: string) => new Date(iso).toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" });

export function useShiftSummary() {
  const { biz } = useDemo();
  return useMemo(() => {
    const from = biz.shift.openedAt;
    const to = biz.shift.closedAt ?? "9999";
    const inShift = (iso: string) => iso >= from && iso <= to;
    const receipts = biz.receipts.filter((r) => inShift(r.date));
    const valid = receipts.filter((r) => r.status !== "anulado");
    const abonos = biz.abonos.filter((a) => inShift(a.date));
    const expenses = biz.expenses.filter((e) => inShift(e.date));
    const mermas = biz.mermas.filter((m) => inShift(m.date));
    const byMethod = Object.fromEntries(ORDER.map((m) => [m, 0])) as Record<PaymentMethod, number>;
    valid.forEach((r) => (byMethod[r.payment] += r.total));
    abonos.forEach((a) => (byMethod[a.payment] += a.amount));
    ORDER.forEach((m) => (byMethod[m] = round2(byMethod[m])));
    const ventas = round2(valid.reduce((s, r) => s + r.total, 0));
    const cobranzas = round2(abonos.reduce((s, a) => s + a.amount, 0));
    const gastos = round2(expenses.reduce((s, e) => s + e.amount, 0));
    const perdidas = round2(mermas.reduce((s, m) => s + m.costLoss, 0));
    const ventaNeta = round2(valid.reduce((s, r) => s + r.subtotal, 0));
    const costo = round2(
      valid.reduce((s, r) => s + r.items.reduce((t, i) => t + (biz.products.find((p) => p.id === i.productId)?.cost ?? 0) * i.qty, 0), 0),
    );
    const utilidadBruta = round2(ventaNeta - costo);
    const gananciaNeta = round2(utilidadBruta - gastos / (1 + IGV_RATE) - perdidas);
    const efectivoEsperado = round2(biz.shift.openingCash + byMethod.efectivo - gastos);
    return {
      receipts,
      valid,
      expenses,
      byMethod,
      ventas,
      cobranzas,
      gastos,
      perdidas,
      costo,
      ventaNeta,
      utilidadBruta,
      gananciaNeta,
      efectivoEsperado,
      digital: round2(byMethod.yape + byMethod.plin + byMethod.tarjeta),
      boletas: valid.filter((r) => r.type === "boleta").length,
      facturas: valid.filter((r) => r.type === "factura").length,
      anulados: receipts.filter((r) => r.status === "anulado").length,
      pendientes: receipts.filter((r) => r.status === "pendiente").length,
    };
  }, [biz]);
}

export function Caja() {
  const { biz, role, today, addExpense, removeExpense, closeShift, openShift, notify } = useDemo();
  const s = useShiftSummary();
  const owner = role === "dueno";
  const closed = !!biz.shift.closedAt;
  const [gastoOpen, setGastoOpen] = useState(false);
  const [concept, setConcept] = useState(GASTOS[0]);
  const [amount, setAmount] = useState("15.00");
  const [counted, setCounted] = useState("");
  const [report, setReport] = useState(false);
  const [fondo, setFondo] = useState("100.00");
  const diff = counted ? round2((Number(counted) || 0) - s.efectivoEsperado) : null;

  const reportText = [
    `*CIERRE DE CAJA · ${biz.business.name}*`,
    `RUC ${biz.business.ruc} · ${formatDate(today)}`,
    `Turno: ${time(biz.shift.openedAt)} – ${biz.shift.closedAt ? time(biz.shift.closedAt) : "en curso"} · ${owner ? "Dueño" : "Cajero"}`,
    ``,
    `💵 Efectivo: ${money(s.byMethod.efectivo)}`,
    `📱 Yape: ${money(s.byMethod.yape)}`,
    `📲 Plin: ${money(s.byMethod.plin)}`,
    `💳 Tarjeta / transf.: ${money(s.byMethod.tarjeta)}`,
    ``,
    `Ventas (comprobantes): ${money(s.ventas)}`,
    `Cobranzas / abonos: ${money(s.cobranzas)}`,
    `Gastos del día: − ${money(s.gastos)}`,
    `*Efectivo que debe haber en caja: ${money(s.efectivoEsperado)}* (incluye fondo de ${money(biz.shift.openingCash)})`,
    ...(diff !== null ? [`Efectivo contado: ${money(Number(counted) || 0)} → ${diff === 0 ? "cuadra ✅" : diff > 0 ? `sobra ${money(diff)}` : `falta ${money(-diff)} ⚠️`}`] : []),
    ``,
    `Boletas: ${s.boletas} · Facturas: ${s.facturas} · Anulados: ${s.anulados}`,
    s.pendientes ? `⚠️ ${s.pendientes} comprobante(s) pendientes de envío a SUNAT` : `✅ Todo enviado a SUNAT`,
    ...(owner ? [``, `Ganancia neta estimada: ${money(s.gananciaNeta)}`] : []),
    ``,
    `Sistema desarrollado por Atlaz`,
  ].join("\n");

  return (
    <div className="space-y-5">
      <ModuleHeader
        fn="CierreDeCaja"
        comment="Módulo 4 · Cierre de caja diario, cuadre al centavo"
        title="Cierre de caja"
        subtitle={`Turno desde las ${time(biz.shift.openedAt)}${closed ? ` · cerrado a las ${time(biz.shift.closedAt!)}` : " · en curso"} · fondo inicial ${money(biz.shift.openingCash)}`}
        actions={
          closed ? (
            <Badge tone="gray">
              <Lock className="size-3.5" /> Caja cerrada
            </Badge>
          ) : (
            <Badge tone="green">● Turno abierto</Badge>
          )
        }
      />

      {/* Totales */}
      <div className="grid gap-3 lg:grid-cols-[1.2fr_2fr]">
        <Card className="p-5">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
            <TrendingUp className="size-4" /> Total vendido hoy
          </p>
          <p className="mt-2 font-mono text-4xl font-bold tabular-nums text-ink-strong">{money(s.ventas)}</p>
          <p className="mt-1 text-sm text-ink-soft">
            {s.valid.length} ventas · + {money(s.cobranzas)} en cobranzas
          </p>
          {owner ? (
            <div className="mt-4 space-y-1 rounded-md bg-canvas p-3 font-mono text-[13px] ring-1 ring-line">
              <Row label="Venta neta (sin IGV)" value={money(s.ventaNeta)} />
              <Row label="Costo de lo vendido" value={`− ${money(s.costo)}`} />
              <Row label="Gastos (sin IGV)" value={`− ${money(round2(s.gastos / (1 + IGV_RATE)))}`} />
              <Row label="Mermas" value={`− ${money(s.perdidas)}`} />
              <div className="flex justify-between border-t border-line pt-1.5 font-sans">
                <span className="font-semibold text-ink-strong">Ganancia neta estimada</span>
                <span className={cn("font-mono font-bold", s.gananciaNeta >= 0 ? "text-ok" : "text-err-text")}>{money(s.gananciaNeta)}</span>
              </div>
            </div>
          ) : (
            <p className="mt-4 flex items-center gap-2 rounded-md bg-canvas p-3 text-xs text-ink-soft ring-1 ring-line">
              <Lock className="size-3.5" /> Ganancias y costos visibles solo para el Dueño.
            </p>
          )}
        </Card>

        <div className="grid grid-cols-2 gap-3">
          {ORDER.map((m) => (
            <Card key={m} className={cn("p-4", m === "efectivo" && "ring-1 ring-ok/30")}>
              <div className="flex items-center gap-2 text-ink-soft">
                {ICONS[m]}
                <span className="text-xs font-semibold uppercase tracking-wide">{paymentLabel[m]}</span>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-ink-strong">{money(s.byMethod[m])}</p>
              <p className="text-xs text-ink-soft">{m === "efectivo" ? "Billetes y monedas en caja" : m === "tarjeta" ? "POS / transferencias" : "Va directo a tu cuenta"}</p>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        {/* Gastos */}
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="font-semibold text-ink-strong">Egresos / gastos chicos</h2>
            <Button size="sm" onClick={() => setGastoOpen(true)} disabled={closed}>
              <Plus className="size-4" /> Registrar gasto
            </Button>
          </div>
          {s.expenses.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-ink-soft">Sin gastos en este turno.</p>
          ) : (
            <ul className="divide-y divide-line">
              {s.expenses.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span className="text-ink">
                    <span className="font-mono text-xs text-ink-faint">{time(e.date)}</span> · {e.concept}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-err-text">− {money(e.amount)}</span>
                    {!closed && (
                      <button onClick={() => removeExpense(e.id)} className="text-ink-faint hover:text-err-text" aria-label="Quitar gasto">
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex justify-between border-t border-line px-4 py-2.5 text-sm">
            <span className="text-ink-soft">Total gastos</span>
            <span className="font-mono font-bold text-ink-strong">− {money(s.gastos)}</span>
          </div>
        </Card>

        {/* Cuadre de efectivo */}
        <Card className="p-4">
          <h2 className="font-semibold text-ink-strong">Cuadre de efectivo al centavo</h2>
          <div className="mt-3 space-y-1 font-mono text-[13px]">
            <Row label="Fondo inicial" value={money(biz.shift.openingCash)} />
            <Row label="+ Ventas y abonos en efectivo" value={money(s.byMethod.efectivo)} />
            <Row label="− Gastos pagados con caja" value={money(s.gastos)} />
            <div className="flex justify-between border-t border-line pt-1.5 font-sans text-[15px]">
              <span className="font-semibold text-ink-strong">Debe haber en caja</span>
              <span className="font-mono font-bold text-ink-strong">{money(s.efectivoEsperado)}</span>
            </div>
            <p className="pt-1 font-sans text-xs text-ink-soft">
              Yape, Plin y tarjeta ({money(s.digital)}) no se mezclan con el efectivo.
            </p>
          </div>
          <div className="mt-3 flex items-end gap-3">
            <Field label="Efectivo contado">
              <input id="caja-contado" className={cn(inputCls, "w-40 font-mono")} inputMode="decimal" placeholder="S/ 0.00" value={counted} onChange={(e) => setCounted(e.target.value.replace(/[^\d.]/g, ""))} />
            </Field>
            {diff !== null && (
              <Badge tone={diff === 0 ? "green" : diff > 0 ? "amber" : "red"} className="mb-2.5 text-[13px]">
                {diff === 0 ? "✓ Cuadra exacto" : diff > 0 ? `Sobra ${money(diff)}` : `Falta ${money(-diff)}`}
              </Badge>
            )}
          </div>
        </Card>
      </div>

      {/* Comprobantes y cierre */}
      <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-wrap gap-5 text-sm">
          <Stat icon={<ReceiptIcon className="size-4" />} n={s.boletas} label="Boletas" />
          <Stat icon={<FileText className="size-4" />} n={s.facturas} label="Facturas" />
          <Stat icon={<Trash2 className="size-4" />} n={s.anulados} label="Anulados" />
          {s.pendientes > 0 && <Badge tone="amber">{s.pendientes} pendientes de SUNAT</Badge>}
        </div>
        {closed ? (
          <div className="flex flex-wrap items-end gap-2">
            <Button onClick={() => setReport(true)}>
              <FileText className="size-4" /> Ver resumen
            </Button>
            <input id="caja-fondo" className={cn(inputCls, "h-10 w-28 font-mono")} inputMode="decimal" value={fondo} onChange={(e) => setFondo(e.target.value.replace(/[^\d.]/g, ""))} aria-label="Fondo inicial" />
            <Button
              variant="primary"
              onClick={() => {
                openShift(Number(fondo) || 0);
                setCounted("");
                notify("Nuevo turno abierto");
              }}
            >
              Abrir nuevo turno
            </Button>
          </div>
        ) : (
          <Button
            variant="primary"
            size="lg"
            onClick={() => {
              closeShift();
              setReport(true);
            }}
          >
            <Lock className="size-5" /> Cerrar Caja y Generar Resumen
          </Button>
        )}
      </Card>

      <Modal open={gastoOpen} onClose={() => setGastoOpen(false)} title="Registrar gasto del día">
        <div className="space-y-4">
          <Field label="Concepto">
            <div className="grid grid-cols-3 gap-2">
              {GASTOS.map((g) => (
                <button key={g} onClick={() => setConcept(g)} className={cn("h-10 rounded-md text-sm font-semibold ring-1", concept === g ? "bg-accent/15 text-ink-strong ring-2 ring-accent" : "text-ink-soft ring-line hover:text-ink-strong")}>
                  {g}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Monto (S/)">
            <input id="gasto-monto" className={cn(inputCls, "font-mono")} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))} />
          </Field>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            disabled={!(Number(amount) > 0)}
            onClick={() => {
              addExpense(concept, Number(amount));
              notify(`Gasto registrado: ${concept} ${money(Number(amount))}`);
              setGastoOpen(false);
            }}
          >
            Registrar {concept} · {money(Number(amount) || 0)}
          </Button>
        </div>
      </Modal>

      <Modal open={report} onClose={() => setReport(false)} title="Resumen de cierre de caja">
        <pre className="max-h-[50dvh] overflow-auto whitespace-pre-wrap rounded-md bg-canvas p-3 font-mono text-[12.5px] leading-relaxed text-ink ring-1 ring-line">{reportText}</pre>
        <div className="mt-4 grid gap-2">
          <LinkButton variant="whatsapp" size="lg" href={waLink(biz.business.ownerPhone, reportText)}>
            <MessageCircle className="size-5" /> Enviar al WhatsApp del dueño
          </LinkButton>
          <Button onClick={async () => notify((await copyText(reportText)) ? "Resumen copiado ✓" : "No se pudo copiar: selecciona el texto")}>
            <Copy className="size-4" /> Copiar resumen
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-ink-soft">
      <span className="font-sans">{label}</span>
      <span className="tabular-nums text-ink">{value}</span>
    </div>
  );
}

function Stat({ icon, n, label }: { icon: React.ReactNode; n: number; label: string }) {
  return (
    <span className="flex items-center gap-2 text-ink-soft">
      {icon}
      <b className="font-mono text-lg text-ink-strong">{n}</b> {label}
    </span>
  );
}
