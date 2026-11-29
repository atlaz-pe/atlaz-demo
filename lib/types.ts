export type Rubro = "ferreteria" | "gimnasio" | "veterinaria";
export type Role = "dueno" | "cajero";
export type View = "dashboard" | "pos" | "clientes" | "inventario" | "historial";
export type PaymentMethod = "efectivo" | "yape" | "plin" | "tarjeta";
export type DocType = "boleta" | "factura";
export type ItemKind = "producto" | "servicio" | "plan";

export interface Business {
  name: string;
  ruc: string;
  address: string;
  phone: string;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  kind: ItemKind;
  /** Costo unitario (sin IGV) */
  cost: number;
  /** Precio de venta al público (incluye IGV) */
  price: number;
  /** null = no maneja stock (servicios / planes) */
  stock: number | null;
  minStock: number;
  /** Días que extiende la membresía (planes de gimnasio) */
  durationDays?: number;
  /** Fecha de vencimiento del lote (ISO yyyy-mm-dd) */
  expiry?: string;
}

export interface Client {
  id: string;
  name: string;
  docType: "DNI" | "RUC" | "CE" | "-";
  docNumber: string;
  phone: string;
  address?: string;
  /** Plan, crédito o cita según el rubro */
  concept: string;
  /** Producto que se cobra al renovar / atender */
  renewProductId?: string;
  /** Fin de membresía, fecha de cita o fecha límite de pago (ISO) */
  dueDate: string;
  balance: number;
  pet?: { name: string; breed: string };
}

export interface SaleItem {
  productId: string;
  name: string;
  qty: number;
  price: number;
}

export interface ReceiptClient {
  docType: "DNI" | "RUC" | "-";
  docNumber: string;
  name: string;
  address?: string;
}

export type ReceiptStatus = "aceptado" | "pendiente" | "anulado";

export interface Receipt {
  id: string;
  type: DocType;
  serie: string;
  number: number;
  date: string; // ISO con hora
  client: ReceiptClient;
  items: SaleItem[];
  subtotal: number;
  igv: number;
  total: number;
  payment: PaymentMethod;
  status: ReceiptStatus;
  hash: string;
  cashier: Role;
  note?: string;
}

export interface Merma {
  id: string;
  productId: string;
  productName: string;
  qty: number;
  reason: string;
  date: string;
  costLoss: number;
}

/** Abono / cobro de deuda (fiado, crédito o saldo pendiente) */
export interface Abono {
  id: string;
  clientId: string;
  clientName: string;
  amount: number;
  payment: PaymentMethod;
  date: string;
}

export interface BusinessState {
  business: Business;
  products: Product[];
  clients: Client[];
  receipts: Receipt[];
  mermas: Merma[];
  abonos: Abono[];
  counters: { boleta: number; factura: number };
}

export interface CartLine {
  productId: string;
  qty: number;
}
