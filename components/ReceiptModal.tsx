"use client";

import { CheckCircle2, Clock, MessageCircle, Printer, XCircle } from "lucide-react";
import { useState } from "react";
import { numberToWords } from "@/lib/numberToWords";
import { useDemo } from "@/lib/store";
import type { Receipt } from "@/lib/types";
import { docNumber, formatDateTime, money, paymentLabel, round2, waLink } from "@/lib/utils";
import { Qr } from "./Qr";
import { Button, LinkButton, Modal, inputCls } from "./ui";

export function ReceiptModal({ receipt, onClose }: { receipt: Receipt | null; onClose: () => void }) {
  const { biz } = useDemo();
  const known = receipt ? biz.clients.find((c) => c.docNumber && c.docNumber === receipt.client.docNumber) : undefined;
  const [phone, setPhone] = useState("");
  const [lastId, setLastId] = useState<string | null>(null);
  if (receipt && receipt.id !== lastId) {
    setLastId(receipt.id);
    setPhone(known?.phone ?? "");
  }
  if (!receipt) return null;

  const live = biz.receipts.find((r) => r.id === receipt.id) ?? receipt;
  const isFactura = live.type === "factura";
  const number = docNumber(live);
  const gross = round2(live.items.reduce((s, i) => s + i.qty * i.price, 0));
  const qrValue = `${biz.business.ruc}|${isFactura ? "01" : "03"}|${live.serie}|${live.number}|${live.igv.toFixed(2)}|${live.total.toFixed(2)}|${live.date.slice(0, 10)}|${live.client.docNumber}`;
  const firstName = live.client.name === "Cliente General" ? "" : ` ${live.client.name.split(" ")[0]}`;

  const waText = [
    `Hola${firstName} 👋, gracias por tu compra en *${biz.business.name}*.`,
    ``,
    `🧾 *${isFactura ? "Factura" : "Boleta"} Electrónica ${number}*`,
    ...live.items.map((i) => `• ${i.qty} x ${i.name} — ${money(i.qty * i.price)}`),
    ...(live.discount > 0 ? [`Descuento: − ${money(live.discount)}`] : []),
    ``,
    `Op. Gravada: ${money(live.subtotal)}`,
    `IGV (18%): ${money(live.igv)}`,
    `*Total: ${money(live.total)}* (${paymentLabel[live.payment]})`,
    ``,
    `Comprobante electrónico · RUC ${biz.business.ruc}`,
    `Sistema desarrollado por Atlaz`,
  ].join("\n");

  return (
    <Modal open={!!receipt} onClose={onClose} title={`Comprobante electrónico · ${number}`}>
      <StatusBanner status={live.status} />
      <div id="ticket" className="mx-auto mt-4 w-full max-w-[330px] rounded-md bg-white px-5 py-6 font-mono text-[12.5px] leading-relaxed text-[#111] shadow-[0_6px_24px_rgba(0,0,0,.45)]">
        <div className="text-center">
          <p className="font-sans text-[15px] font-extrabold leading-tight">{biz.business.name}</p>
          <p>RUC {biz.business.ruc}</p>
          <p className="text-[11.5px] text-[#555]">{biz.business.address}</p>
          <p className="text-[11.5px] text-[#555]">Tel. {biz.business.phone}</p>
          <div className="my-3 border-y border-dashed border-[#bbb] py-2">
            <p className="font-sans text-[13px] font-bold">{isFactura ? "FACTURA ELECTRÓNICA" : "BOLETA DE VENTA ELECTRÓNICA"}</p>
            <p className="text-[15px] font-bold">{number}</p>
          </div>
        </div>
        <Line label="Fecha" value={formatDateTime(live.date)} />
        <Line label={live.client.docType === "RUC" ? "RUC" : live.client.docType === "DNI" ? "DNI" : "Doc."} value={live.client.docNumber || "—"} />
        <p className="truncate">
          <span className="text-[#555]">{isFactura ? "Razón social: " : "Cliente: "}</span>
          {live.client.name}
        </p>
        {live.client.address && (
          <p>
            <span className="text-[#555]">Dirección: </span>
            {live.client.address}
          </p>
        )}
        <div className="my-3 border-t border-dashed border-[#bbb]" />
        <div className="flex justify-between text-[11px] font-bold text-[#555]">
          <span>CANT. DESCRIPCIÓN</span>
          <span>IMPORTE</span>
        </div>
        {live.items.map((i) => (
          <div key={i.productId} className="mt-1">
            <p>
              {i.qty} x {i.name}
            </p>
            <div className="flex justify-between text-[#555]">
              <span className="pl-4">P.U. {i.price.toFixed(2)}</span>
              <span className="text-[#111]">{(i.qty * i.price).toFixed(2)}</span>
            </div>
          </div>
        ))}
        <div className="my-3 border-t border-dashed border-[#bbb]" />
        {live.discount > 0 && (
          <>
            <Line label="Importe" value={money(gross)} />
            <Line label="Descuento" value={`− ${money(live.discount)}`} />
          </>
        )}
        <Line label="Op. Gravada" value={money(live.subtotal)} />
        <Line label="IGV (18%)" value={money(live.igv)} />
        <div className="mt-1 flex justify-between font-sans text-[15px] font-extrabold">
          <span>TOTAL</span>
          <span>{money(live.total)}</span>
        </div>
        <p className="mt-2 text-[11px]">SON: {numberToWords(live.total)}</p>
        <Line label="Forma de pago" value={paymentLabel[live.payment]} />
        {live.payment === "efectivo" && live.received ? (
          <>
            <Line label="Recibido" value={money(live.received)} />
            <Line label="Vuelto" value={money(Math.max(0, live.received - live.total))} />
          </>
        ) : null}
        <div className="mt-4 flex flex-col items-center gap-2">
          <Qr value={qrValue} />
          <p className="break-all text-center text-[10px] text-[#666]">Hash: {live.hash}</p>
          <p className="text-center text-[10.5px] text-[#666]">Representación impresa de la {isFactura ? "Factura" : "Boleta de Venta"} Electrónica.</p>
          {live.note && <p className="text-center text-[11px] font-bold text-[#c81e28]">{live.note}</p>}
          <p className="mt-1 border-t border-dashed border-[#bbb] pt-2 text-center font-sans text-[10.5px] text-[#666]">
            Sistema desarrollado por <b className="text-[#111]">atla</b>
            <b className="text-[#F0303A]">z</b>
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-ink-soft">Celular del cliente (WhatsApp)</span>
          <input id="receipt-phone" className={inputCls} inputMode="numeric" placeholder="Ej. 987654321" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))} />
        </label>
        <LinkButton variant="whatsapp" size="lg" className="w-full" href={phone.length >= 9 ? waLink(phone, waText) : `https://wa.me/?text=${encodeURIComponent(waText)}`}>
          <MessageCircle className="size-5" /> Enviar comprobante por WhatsApp
        </LinkButton>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => window.print()}>
            <Printer className="size-4" /> Imprimir
          </Button>
          <Button variant="primary" onClick={onClose}>
            Nueva venta
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-[#555]">{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

function StatusBanner({ status }: { status: Receipt["status"] }) {
  if (status === "aceptado")
    return (
      <div className="flex items-center gap-2 rounded-md bg-ok/10 px-3 py-2.5 text-sm font-semibold text-ok ring-1 ring-ok/25">
        <CheckCircle2 className="size-5" /> Aceptado por SUNAT (demo) · stock descontado
      </div>
    );
  if (status === "pendiente")
    return (
      <div className="flex items-center gap-2 rounded-md bg-warn/15 px-3 py-2.5 text-sm font-semibold text-warn-text ring-1 ring-warn/30">
        <Clock className="size-5" /> Guardado sin internet · se enviará a SUNAT al sincronizar
      </div>
    );
  return (
    <div className="flex items-center gap-2 rounded-md bg-err/15 px-3 py-2.5 text-sm font-semibold text-err-text ring-1 ring-err/30">
      <XCircle className="size-5" /> Comprobante anulado
    </div>
  );
}
