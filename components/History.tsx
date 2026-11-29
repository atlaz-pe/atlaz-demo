"use client";

import { Ban, Eye, FileSpreadsheet, KeyRound, Search, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { useDemo } from "@/lib/store";
import type { Receipt } from "@/lib/types";
import { docNumber, downloadFile, formatDateTime, money, paymentLabel, receiptsToCsv, round2 } from "@/lib/utils";
import { ReceiptModal } from "./ReceiptModal";
import { Badge, Button, Card, EmptyState, Field, Modal, Segmented, cn, inputCls } from "./ui";

const OWNER_PIN = "1234"; // PIN de demostración del dueño

export function History() {
  const { biz, role, voidReceipt, notify, today } = useDemo();
  const [type, setType] = useState<"todos" | "boleta" | "factura">("todos");
  const [q, setQ] = useState("");
  const [view, setView] = useState<Receipt | null>(null);
  const [toVoid, setToVoid] = useState<Receipt | null>(null);
  const [reason, setReason] = useState("Error en el monto");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState(false);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return biz.receipts.filter(
      (r) =>
        (type === "todos" || r.type === type) &&
        (!s || r.client.name.toLowerCase().includes(s) || docNumber(r).toLowerCase().includes(s) || r.client.docNumber.includes(s)),
    );
  }, [biz.receipts, type, q]);

  const valid = rows.filter((r) => r.status !== "anulado");
  const totals = {
    total: round2(valid.reduce((s, r) => s + r.total, 0)),
    igv: round2(valid.reduce((s, r) => s + r.igv, 0)),
    base: round2(valid.reduce((s, r) => s + r.subtotal, 0)),
  };

  const exportCsv = () => {
    downloadFile(`comprobantes-${biz.business.ruc}-${today}.csv`, receiptsToCsv(rows, `${biz.business.name} - RUC ${biz.business.ruc}`));
    notify(`CSV exportado con ${rows.length} comprobantes`);
  };

  const confirmVoid = async () => {
    if (!toVoid) return;
    if (role === "cajero" && pin !== OWNER_PIN) {
      setPinError(true);
      return;
    }
    await voidReceipt(toVoid.id, reason);
    notify(`${docNumber(toVoid)} anulado. Stock devuelto.`);
    setToVoid(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink">Historial de comprobantes</h1>
          <p className="text-sm text-ink-soft">Boletas y facturas emitidas, listas para tu contador.</p>
        </div>
        <Button variant="primary" onClick={exportCsv}>
          <FileSpreadsheet className="size-4" /> Exportar CSV / Resumen contable
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Summary label="Op. Gravada" value={money(totals.base)} />
        <Summary label="IGV (18%)" value={money(totals.igv)} />
        <Summary label="Total" value={money(totals.total)} strong />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={type}
          onChange={setType}
          options={[
            { value: "todos", label: "Todos" },
            { value: "boleta", label: "Boletas" },
            { value: "factura", label: "Facturas" },
          ]}
        />
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-ink-faint" />
          <input className={cn(inputCls, "pl-10")} placeholder="Buscar por cliente, DNI/RUC o número (B001-…)" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState icon={<Search className="size-6" />} title="Sin comprobantes" text="No hay resultados para este filtro." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-soft text-left text-xs font-semibold uppercase tracking-wide text-ink-soft">
                <tr>
                  <th className="px-4 py-3">Número</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Cliente</th>
                  <th className="px-4 py-3">Pago</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Estado SUNAT</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.slice(0, 150).map((r) => (
                  <tr key={r.id} className={cn("hover:bg-soft/50", r.status === "anulado" && "opacity-60")}>
                    <td className="px-4 py-3">
                      <p className="whitespace-nowrap font-mono font-semibold text-ink">{docNumber(r)}</p>
                      <p className="text-xs text-ink-soft">{r.type === "boleta" ? "Boleta" : "Factura"}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-ink-soft">{formatDateTime(r.date)}</td>
                    <td className="px-4 py-3">
                      <p className="max-w-[220px] truncate font-medium text-ink">{r.client.name}</p>
                      <p className="text-xs text-ink-soft">{r.client.docNumber ? `${r.client.docType} ${r.client.docNumber}` : "Sin documento"}</p>
                    </td>
                    <td className="px-4 py-3 text-ink-soft">{paymentLabel[r.payment]}</td>
                    <td className={cn("whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums text-ink", r.status === "anulado" && "line-through")}>{money(r.total)}</td>
                    <td className="px-4 py-3">
                      {r.status === "aceptado" ? <Badge tone="green">Aceptado</Badge> : r.status === "pendiente" ? <Badge tone="amber">En cola</Badge> : <Badge tone="red">Anulado</Badge>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <Button size="sm" onClick={() => setView(r)}>
                          <Eye className="size-4" /> Ver
                        </Button>
                        {r.status !== "anulado" && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => {
                              setToVoid(r);
                              setPin("");
                              setPinError(false);
                              setReason("Error en el monto");
                            }}
                          >
                            {role === "cajero" ? <KeyRound className="size-4" /> : <Ban className="size-4" />} Anular
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {rows.length > 150 && <p className="text-center text-xs text-ink-soft">Mostrando 150 de {rows.length}. El CSV incluye todos.</p>}

      <Modal open={!!toVoid} onClose={() => setToVoid(null)} title={role === "cajero" ? "Autorización requerida" : "Anular comprobante"}>
        {toVoid && (
          <div className="space-y-4">
            {role === "cajero" && (
              <div className="flex gap-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                <ShieldAlert className="size-5 shrink-0" />
                <p>Como cajero no puedes anular directamente. Pide al dueño que ingrese su PIN para autorizar. <b>(PIN demo: 1234)</b></p>
              </div>
            )}
            <p className="text-sm text-ink">
              <b>{docNumber(toVoid)}</b> · {toVoid.client.name} · <b>{money(toVoid.total)}</b>
            </p>
            <Field label="Motivo de anulación">
              <select className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)}>
                <option>Error en el monto</option>
                <option>Error en datos del cliente</option>
                <option>Devolución del producto</option>
                <option>Venta duplicada</option>
              </select>
            </Field>
            {role === "cajero" && (
              <Field label="PIN del dueño">
                <input
                  className={cn(inputCls, pinError && "border-red-400 ring-4 ring-red-100")}
                  inputMode="numeric"
                  type="password"
                  maxLength={4}
                  value={pin}
                  onChange={(e) => (setPin(e.target.value.replace(/\D/g, "")), setPinError(false))}
                  placeholder="••••"
                />
                {pinError && <span className="mt-1 block text-xs font-semibold text-red-600">PIN incorrecto</span>}
              </Field>
            )}
            <p className="text-xs text-ink-soft">Se enviará la comunicación de baja a SUNAT y el stock vendido volverá al inventario.</p>
            <Button variant="primary" size="lg" className="w-full" onClick={confirmVoid}>
              <Ban className="size-5" /> {role === "cajero" ? "Autorizar y anular" : "Anular comprobante"}
            </Button>
          </div>
        )}
      </Modal>

      <ReceiptModal receipt={view} onClose={() => setView(null)} />
    </div>
  );
}

function Summary({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-semibold text-ink-soft">{label}</p>
      <p className={cn("mt-1 font-extrabold tabular-nums text-ink", strong ? "text-xl" : "text-lg")}>{value}</p>
    </Card>
  );
}
