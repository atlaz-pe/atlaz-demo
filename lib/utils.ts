import type { Client, PaymentMethod, Product, Receipt, Rubro } from "./types";

export const IGV_RATE = 0.18;

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function money(n: number) {
  return "S/ " + n.toLocaleString("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Los precios al público incluyen IGV: separa la Op. Gravada y el IGV. */
export function splitIgv(total: number) {
  const t = round2(total);
  const subtotal = round2(t / (1 + IGV_RATE));
  return { subtotal, igv: round2(t - subtotal), total: t };
}

export function todayISO(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(iso: string, days: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return todayISO(dt);
}

export function daysBetween(fromISO: string, toISO: string) {
  const [y1, m1, d1] = fromISO.split("-").map(Number);
  const [y2, m2, d2] = toISO.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

export function formatDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

export function formatDateTime(iso: string) {
  const d = new Date(iso);
  return (
    d.toLocaleDateString("es-PE", { day: "2-digit", month: "2-digit", year: "numeric" }) +
    " " +
    d.toLocaleTimeString("es-PE", { hour: "2-digit", minute: "2-digit" })
  );
}

export const paymentLabel: Record<PaymentMethod, string> = {
  efectivo: "Efectivo",
  yape: "Yape",
  plin: "Plin",
  tarjeta: "Tarjeta / Transferencia",
};

export function docNumber(r: Pick<Receipt, "serie" | "number">) {
  return `${r.serie}-${String(r.number).padStart(5, "0")}`;
}

/** Generador pseudoaleatorio con semilla (datos de ejemplo estables). */
export function seeded(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function fakeHash(s: string) {
  const r = seeded(hashString(s));
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < 28; i++) out += chars[Math.floor(r() * chars.length)];
  return out + "=";
}

export function uid(prefix = "id") {
  return `${prefix}_${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

/* ---------- Estado de clientes ---------- */
export type ClientStatus = "activo" | "por_vencer" | "vencido";

export function clientStatus(c: Client, today: string): { status: ClientStatus; days: number } {
  const days = daysBetween(today, c.dueDate);
  // Rojo: ya pasó la fecha (o debe y vence hoy). Ámbar: vence pronto o tiene deuda aún vigente. Verde: al día.
  if (days < 0 || (c.balance > 0 && days <= 0)) return { status: "vencido", days };
  if (days <= 5 || c.balance > 0) return { status: "por_vencer", days };
  return { status: "activo", days };
}

export const statusLabel: Record<ClientStatus, string> = {
  activo: "Activo",
  por_vencer: "Por vencer",
  vencido: "Vencido / Deuda",
};

/* ---------- Inventario ---------- */
export function stockLevel(p: Product): "ok" | "bajo" | "critico" | "na" {
  if (p.stock === null) return "na";
  if (p.stock <= Math.max(1, Math.floor(p.minStock / 2))) return "critico";
  if (p.stock <= p.minStock) return "bajo";
  return "ok";
}

export function margin(p: Product) {
  const net = p.price / (1 + IGV_RATE);
  return net > 0 ? (net - p.cost) / net : 0;
}

/* ---------- WhatsApp ---------- */
export function waLink(phone: string, text: string) {
  const digits = phone.replace(/\D/g, "");
  const full = digits.startsWith("51") ? digits : `51${digits}`;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export function firstName(name: string) {
  return name.split(" ")[0];
}

export function reminderText(rubro: Rubro, c: Client, businessName: string, today: string) {
  const { status, days } = clientStatus(c, today);
  const n = firstName(c.name);
  if (rubro === "gimnasio") {
    if (status === "vencido")
      return `Hola ${n} 💪, te saluda ${businessName}. Tu plan "${c.concept}" venció el ${formatDate(c.dueDate)} (hace ${Math.abs(days)} día(s))${c.balance > 0 ? ` y tienes un saldo de ${money(c.balance)}` : ""}. Renueva hoy por Yape o Plin y sigue entrenando 🔥`;
    if (status === "por_vencer")
      return `Hola ${n} 💪, te saluda ${businessName}. Tu plan "${c.concept}" vence el ${formatDate(c.dueDate)} (en ${days} día(s)). Renueva a tiempo y no pierdas tu ritmo. ¡Te esperamos! 🏋️`;
    return `Hola ${n} 💪, te saluda ${businessName}. Tu plan está activo hasta el ${formatDate(c.dueDate)}. ¡Nos vemos en el gym! 🔥`;
  }
  if (rubro === "veterinaria") {
    const pet = c.pet ? c.pet.name : "tu mascota";
    if (c.balance > 0)
      return `Hola ${n} 🐾, te saluda ${businessName}. Tienes un saldo pendiente de ${money(c.balance)} por la atención de ${pet}. Puedes pagar por Yape o Plin. ¡Gracias!`;
    if (status === "vencido")
      return `Hola ${n} 🐾, te saluda ${businessName}. ${pet} tenía programado "${c.concept}" el ${formatDate(c.dueDate)}. ¿Te ayudamos a reprogramar la cita? 🐶🐱`;
    return `Hola ${n} 🐾, te saluda ${businessName}. Te recordamos que ${pet} tiene "${c.concept}" el ${formatDate(c.dueDate)}. ¡Te esperamos!`;
  }
  if (c.balance > 0)
    return `Hola ${n} 👷, te saluda ${businessName}. Tienes un saldo pendiente de ${money(c.balance)} (${c.concept}) con fecha de pago ${formatDate(c.dueDate)}. Puedes abonar por Yape, Plin o transferencia. ¡Gracias por tu preferencia!`;
  return `Hola ${n} 👷, te saluda ${businessName}. ¡Gracias por tu compra! Tenemos cemento, fierro y pinturas en stock. Haz tu pedido por aquí y te lo separamos 🧱`;
}

/* ---------- Exportación ---------- */
export function receiptsToCsv(receipts: Receipt[], businessName: string) {
  const header = [
    "Fecha",
    "Tipo",
    "Numero",
    "Doc Cliente",
    "Cliente",
    "Descuento",
    "Op. Gravada",
    "IGV",
    "Total",
    "Metodo de pago",
    "Estado",
    "Detalle",
  ];
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const rows = receipts.map((r) =>
    [
      formatDateTime(r.date),
      r.type === "boleta" ? "Boleta" : "Factura",
      docNumber(r),
      r.client.docNumber || "-",
      r.client.name,
      (r.discount ?? 0).toFixed(2),
      r.subtotal.toFixed(2),
      r.igv.toFixed(2),
      r.total.toFixed(2),
      paymentLabel[r.payment],
      r.status,
      r.items.map((i) => `${i.qty} x ${i.name}`).join(" | "),
    ]
      .map(esc)
      .join(","),
  );
  return `﻿${esc(businessName)}\n${header.map(esc).join(",")}\n${rows.join("\n")}`;
}

export function downloadFile(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
