"use client";

import { MessageCircle } from "lucide-react";
import { useState } from "react";
import { waLink } from "@/lib/utils";
import { LinkButton, Modal, inputCls } from "./ui";

/** Vista previa del mensaje antes de abrir WhatsApp (se puede editar). */
export function WaPreview({
  open,
  onClose,
  name,
  phone,
  message,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
  phone: string;
  message: string;
}) {
  const [text, setText] = useState(message);
  const [last, setLast] = useState(message);
  if (message !== last) {
    setLast(message);
    setText(message);
  }
  const href = waLink(phone, text);
  return (
    <Modal open={open} onClose={onClose} title="Recordatorio por WhatsApp">
      <p className="-mt-1 mb-3 text-sm text-ink-soft">
        Para <b className="text-ink">{name}</b> · +51 {phone.replace(/(\d{3})(\d{3})(\d{3})/, "$1 $2 $3")}
      </p>
      <div className="rounded-xl bg-[#ECE5DD] p-3">
        <textarea
          id="wa-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          className={`${inputCls} h-auto resize-none rounded-lg rounded-tr-none border-0 bg-[#DCF8C6] py-2 leading-relaxed shadow-sm`}
          aria-label="Mensaje"
        />
      </div>
      <p className="mt-2 break-all font-mono text-[11px] text-ink-faint">{href.slice(0, 64)}…</p>
      <LinkButton variant="whatsapp" size="lg" className="mt-4 w-full" href={href} onClick={onClose}>
        <MessageCircle className="size-5" /> Abrir en WhatsApp
      </LinkButton>
    </Modal>
  );
}
