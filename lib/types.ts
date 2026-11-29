export type Rubro = "ferreteria" | "gimnasio" | "veterinaria";
export type Role = "dueno" | "cajero";
export type View = "pos" | "clientes" | "inventario" | "caja" | "historial";
export type PaymentMethod = "efectivo" | "yape" | "plin" | "tarjeta";
export type DocType = "boleta" | "factura";
export type ItemKind = "producto" | "servicio" | "plan";

export interface Business {
  name: string;
  ruc: string;
  address: string;
  phone: string;
  /** Celular del dueño, para mandarle el cierre de caja */
  ownerPhone: string;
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
}

export interface PurchaseRecord {
  date: string; // ISO yyyy-mm-dd
  detail: string;
  total: number;
}

export interface Client {
  id: string;
  name: string;
  docType: "DNI" | "RUC" | "-";
  docNumber: string;
  phone: string;
  address?: string;
  /** Plan (gimnasio), próxima atención (veterinaria) o condición de crédito (ferretería) */
  concept: string;
  /** Producto que se cobra al renovar / atender */
  renewProductId?: string;
  /** Fin de membresía, próxima cita o fecha límite de pago (ISO yyyy-mm-dd) */
  dueDate: string;
  balance: number;
  /** Veterinaria */
  pet?: { name: string; breed: string; species: "Perro" | "Gato" };
  lastService?: { name: string; date: string };
  /** Ferretería */
  creditLimit?: number;
  history?: PurchaseRecord[];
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
  /** Descuento en soles (sobre el precio con IGV) */
  discount: number;
  subtotal: number;
  igv: number;
  total: number;
  payment: PaymentMethod;
  /** Efectivo recibido (para el vuelto) */
  received?: number;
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
  by: Role;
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

/** Gasto chico pagado con el efectivo de la caja */
export interface Expense {
  id: string;
  concept: string;
  amount: number;
  date: string;
}

export interface Shift {
  openedAt: string;
  openingCash: number;
  closedAt?: string;
}

export interface BusinessState {
  business: Business;
  products: Product[];
  clients: Client[];
  receipts: Receipt[];
  mermas: Merma[];
  abonos: Abono[];
  expenses: Expense[];
  shift: Shift;
  counters: { boleta: number; factura: number };
}

export interface CartLine {
  productId: string;
  qty: number;
}
