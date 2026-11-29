"use client";

import { Banknote, CreditCard, Smartphone, Wallet } from "lucide-react";
import { useState } from "react";
import type { PaymentMethod } from "@/lib/types";
import { money } from "@/lib/utils";
import { Button, Field, Modal, cn, inputCls } from "./ui";

const METHODS: [PaymentMethod, string, React.ReactNode][] = [
  ["yape", "Yape", <Smartphone key="y" className="size-5" />],
  ["plin", "Plin", <Wallet key="p" className="size-5" />],
  ["efectivo", "Efectivo", <Banknote key="e" className="size-5" />],
  ["tarjeta", "Tarjeta", <CreditCard key="t" className="size-5" />],
];

/** Modal para cobrar: elige método de pago y (opcional) edita el monto para abonos parciales. */
export function PayModal({
  open,
  onClose,
  title,
  description,
  amount,
  editableAmount,
  confirmLabel,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  amount: number;
  editableAmount?: boolean;
  confirmLabel: string;
  onConfirm: (payment: PaymentMethod, amount: number) => void;
}) {
  const [payment, setPayment] = useState<PaymentMethod>("yape");
  const [value, setValue] = useState(amount.toFixed(2));
  const [lastAmount, setLastAmount] = useState(amount);
  if (amount !== lastAmount) {
    setLastAmount(amount);
    setValue(amount.toFixed(2));
  }
  const num = Number(value) || 0;
  const invalid = num <= 0 || (editableAmount && num > amount + 0.001);

  return (
    <Modal open={open} onClose={onClose} title={title}>
      {description && <p className="-mt-1 mb-4 text-sm text-ink-soft">{description}</p>}
      {editableAmount ? (
        <Field label="Monto a cobrar" hint={`Saldo pendiente: ${money(amount)}`}>
          <div className="flex gap-2">
            <input id="pay-amount" className={cn(inputCls, "font-mono")} inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ""))} />
            <Button onClick={() => setValue(amount.toFixed(2))}>Total</Button>
            <Button onClick={() => setValue((amount / 2).toFixed(2))}>50%</Button>
          </div>
        </Field>
      ) : (
        <div className="rounded-md bg-canvas p-4 text-center ring-1 ring-line">
          <p className="text-sm text-ink-soft">Total a cobrar</p>
          <p className="font-mono text-3xl font-bold tabular-nums text-ink-strong">{money(amount)}</p>
        </div>
      )}
      <div className="mt-4 grid grid-cols-4 gap-2">
        {METHODS.map(([v, l, icon]) => (
          <button
            key={v}
            onClick={() => setPayment(v)}
            className={cn("flex h-16 flex-col items-center justify-center gap-1 rounded-md text-xs font-semibold ring-1 transition", payment === v ? "bg-accent/15 text-ink-strong ring-2 ring-accent" : "bg-surface-2 text-ink-soft ring-line")}
          >
            {icon}
            {l}
          </button>
        ))}
      </div>
      <Button variant="primary" size="lg" className="mt-5 w-full" disabled={!!invalid} onClick={() => onConfirm(payment, editableAmount ? num : amount)}>
        {confirmLabel} · {money(editableAmount ? num : amount)}
      </Button>
    </Modal>
  );
}
