"use client";

import { Banknote, Copy, CreditCard, Download, Smartphone, Wallet } from "lucide-react";
import { useMemo } from "react";
import { useDemo } from "@/lib/store";
import type { PaymentMethod } from "@/lib/types";
import { copyText, downloadFile, formatDate, money, paymentLabel, round2 } from "@/lib/utils";
import { Button, Modal } from "./ui";

const ICONS: Record<PaymentMethod, React.ReactNode> = {
  efectivo: <Banknote className="size-5" />,
  yape: <Smartphone className="size-5" />,
  plin: <Wallet className="size-5" />,
  tarjeta: <CreditCard className="size-5" />,
};
const ORDER: PaymentMethod[] = ["efectivo", "yape", "plin", "tarjeta"];

export function useCashSummary() {
  const { biz, today } = useDemo();
  return useMemo(() => {
    const isToday = (iso: string) => {
      const d = new Date(iso);
      const local = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return local === today;
    };
    const receipts = biz.receipts.filter((r) => isToday(r.date));
    const valid = receipts.filter((r) => r.status !== "anulado");
    const abonos = biz.abonos.filter((a) => isToday(a.date));
    const byMethod = Object.fromEntries(ORDER.map((m) => [m, 0])) as Record<PaymentMethod, number>;
    valid.forEach((r) => (byMethod[r.payment] += r.total));
    abonos.forEach((a) => (byMethod[a.payment] += a.amount));
    ORDER.forEach((m) => (byMethod[m] = round2(byMethod[m])));
    const ventas = round2(valid.reduce((s, r) => s + r.total, 0));
    const cobranzas = round2(abonos.reduce((s, a) => s + a.amount, 0));
    return {
      receipts,
      valid,
      byMethod,
      ventas,
      cobranzas,
      total: round2(ventas + cobranzas),
      boletas: valid.filter((r) => r.type === "boleta").length,
      facturas: valid.filter((r) => r.type === "factura").length,
      anulados: receipts.filter((r) => r.status === "anulado").length,
      pendientes: receipts.filter((r) => r.status === "pendiente").length,
      igv: round2(valid.reduce((s, r) => s + r.igv, 0)),
    };
  }, [biz, today]);
}

export function CashCloseModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { biz, today, notify, role } = useDemo();
  const s = useCashSummary();

  const reportText = [
    `CIERRE DE CAJA · ${biz.business.name}`,
    `RUC ${biz.business.ruc} · ${formatDate(today)}`,
    `Turno: ${role === "dueno" ? "Dueño" : "Cajero / Recepción"}`,
    "",
    ...ORDER.map((m) => `${paymentLabel[m]}: ${money(s.byMethod[m])}`),
    "",
    `Ventas (comprobantes): ${money(s.ventas)}`,
    `Cobranzas / abonos: ${money(s.cobranzas)}`,
    `TOTAL EN CAJA: ${money(s.total)}`,
    "",
    `Boletas: ${s.boletas} · Facturas: ${s.facturas} · Anulados: ${s.anulados}`,
    s.pendientes ? `Pendientes de envío a SUNAT: ${s.pendientes}` : "Todos los comprobantes enviados a SUNAT",
    `IGV del día: ${money(s.igv)}`,
  ].join("\n");

  return (
    <Modal open={open} onClose={onClose} title="Cierre de Caja Hoy">
      <p className="-mt-1 mb-4 text-sm text-ink-soft">
        {biz.business.name} · {formatDate(today)}
      </p>
      <div className="grid grid-cols-2 gap-3">
        {ORDER.map((m) => (
          <div key={m} className="rounded-2xl border border-line p-3">
            <div className="flex items-center gap-2 text-ink-soft">
              {ICONS[m]}
              <span className="text-xs font-semibold">{paymentLabel[m]}</span>
            </div>
            <p className="mt-1 text-lg font-bold tabular-nums text-ink">{money(s.byMethod[m])}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 space-y-2 rounded-2xl bg-soft p-4 text-sm">
        <Row label="Ventas (comprobantes)" value={money(s.ventas)} />
        <Row label="Cobranzas / abonos" value={money(s.cobranzas)} />
        <div className="flex items-center justify-between border-t border-line pt-2 text-base font-bold text-ink">
          <span>Total en caja</span>
          <span className="tabular-nums">{money(s.total)}</span>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
        <Stat n={s.boletas} label="Boletas" />
        <Stat n={s.facturas} label="Facturas" />
        <Stat n={s.anulados} label="Anulados" />
      </div>
      {s.pendientes > 0 && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">
          {s.pendientes} comprobante(s) pendiente(s) de envío a SUNAT. Sincroniza cuando vuelva el internet.
        </p>
      )}
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button
          onClick={async () => notify((await copyText(reportText)) ? "Reporte copiado. Pégalo en WhatsApp." : "No se pudo copiar")}
        >
          <Copy className="size-4" /> Copiar reporte
        </Button>
        <Button variant="primary" onClick={() => downloadFile(`cierre-caja-${today}.txt`, reportText, "text/plain;charset=utf-8")}>
          <Download className="size-4" /> Exportar
        </Button>
      </div>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-ink-soft">
      <span>{label}</span>
      <span className="font-semibold tabular-nums text-ink">{value}</span>
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-xl border border-line py-2">
      <p className="text-lg font-bold text-ink">{n}</p>
      <p className="text-xs text-ink-soft">{label}</p>
    </div>
  );
}
