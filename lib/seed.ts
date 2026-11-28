import type { Business, BusinessState, Client, PaymentMethod, Product, Receipt, ReceiptClient, Rubro } from "./types";
import { addDays, fakeHash, seeded, splitIgv } from "./utils";

export const RUBRO_LABEL: Record<Rubro, string> = {
  ferreteria: "Ferretería",
  gimnasio: "Gimnasio",
  veterinaria: "Veterinaria",
};

/** Textos que cambian según el rubro */
export const RUBRO_COPY: Record<
  Rubro,
  { clients: string; client: string; concept: string; dueLabel: string; renewLabel: string; catalog: string }
> = {
  ferreteria: {
    clients: "Clientes",
    client: "Cliente",
    concept: "Condición / crédito",
    dueLabel: "Fecha de pago",
    renewLabel: "Cobrar saldo",
    catalog: "Productos",
  },
  gimnasio: {
    clients: "Socios",
    client: "Socio",
    concept: "Plan",
    dueLabel: "Vence",
    renewLabel: "Renovar plan",
    catalog: "Planes y productos",
  },
  veterinaria: {
    clients: "Clientes y mascotas",
    client: "Cliente",
    concept: "Próxima atención",
    dueLabel: "Cita",
    renewLabel: "Atender / cobrar",
    catalog: "Servicios y productos",
  },
};

const BUSINESS: Record<Rubro, Business> = {
  ferreteria: {
    name: "Ferretería El Maestro del Norte SAC",
    ruc: "20601234561",
    address: "Av. Túpac Amaru 4520, Comas, Lima",
    phone: "987 123 456",
  },
  gimnasio: {
    name: "PowerFit Gym Callao",
    ruc: "20609876543",
    address: "Av. Sáenz Peña 830, Callao",
    phone: "945 678 123",
  },
  veterinaria: {
    name: "Clínica Veterinaria Patitas Felices",
    ruc: "20554433221",
    address: "Jr. Los Pinos 215, Surco, Lima",
    phone: "956 321 789",
  },
};

function products(rubro: Rubro, today: string): Product[] {
  if (rubro === "ferreteria")
    return [
      { id: "f1", code: "CEM-001", name: "Cemento Portland Tipo I 42.5kg", category: "Construcción", kind: "producto", cost: 24.5, price: 32.9, stock: 8, minStock: 20 },
      { id: "f2", code: "PVC-012", name: 'Tubo PVC Agua 1/2" x 5m', category: "Gasfitería", kind: "producto", cost: 6.8, price: 10.5, stock: 46, minStock: 20 },
      { id: "f3", code: "DIS-045", name: 'Disco Corte Metal 4.5"', category: "Herramientas", kind: "producto", cost: 2.9, price: 5.5, stock: 4, minStock: 15 },
      { id: "f4", code: "PIN-110", name: "Pintura Látex Lavable Galón", category: "Pinturas", kind: "producto", cost: 28, price: 45.9, stock: 18, minStock: 10 },
      { id: "f5", code: "ELE-033", name: "Cinta Aislante 3M", category: "Electricidad", kind: "producto", cost: 2.2, price: 4.5, stock: 60, minStock: 20 },
      { id: "f6", code: "FIE-012", name: 'Fierro Corrugado 1/2" x 9m', category: "Construcción", kind: "producto", cost: 28, price: 38.5, stock: 35, minStock: 20 },
      { id: "f7", code: "CLA-002", name: 'Clavos 2" (kg)', category: "Construcción", kind: "producto", cost: 4.5, price: 7.9, stock: 25, minStock: 10 },
      { id: "f8", code: "ELE-014", name: "Cable THW 14 AWG (metro)", category: "Electricidad", kind: "producto", cost: 1.1, price: 2.2, stock: 300, minStock: 100 },
      { id: "f9", code: "HER-201", name: 'Llave Stillson 14"', category: "Herramientas", kind: "producto", cost: 32, price: 54.9, stock: 6, minStock: 3 },
      { id: "f10", code: "ARE-001", name: "Arena Gruesa (saco)", category: "Construcción", kind: "producto", cost: 3.2, price: 6, stock: 40, minStock: 15 },
    ];
  if (rubro === "gimnasio")
    return [
      { id: "g1", code: "PLN-MES", name: "Mensualidad Full Access", category: "Planes", kind: "plan", cost: 0, price: 120, stock: null, minStock: 0, durationDays: 30 },
      { id: "g2", code: "PLN-DIA", name: "Pase Diario", category: "Planes", kind: "plan", cost: 0, price: 15, stock: null, minStock: 0, durationDays: 1 },
      { id: "g3", code: "PLN-F12", name: "Pack 12 Clases Funcional", category: "Clases", kind: "plan", cost: 0, price: 180, stock: null, minStock: 0, durationDays: 30 },
      { id: "g4", code: "PLN-TRI", name: "Trimestral Full Access", category: "Planes", kind: "plan", cost: 0, price: 320, stock: null, minStock: 0, durationDays: 90 },
      { id: "g5", code: "SUP-001", name: "Proteína Whey 2lb", category: "Suplementos", kind: "producto", cost: 85, price: 139.9, stock: 5, minStock: 6, expiry: addDays(today, 60) },
      { id: "g6", code: "BEB-625", name: "Agua Mineral 625ml", category: "Bebidas", kind: "producto", cost: 0.9, price: 2.5, stock: 48, minStock: 24 },
      { id: "g7", code: "BEB-ISO", name: "Bebida Isotónica 500ml", category: "Bebidas", kind: "producto", cost: 2.1, price: 4.5, stock: 10, minStock: 12, expiry: addDays(today, 12) },
      { id: "g8", code: "ACC-TOA", name: "Toalla de Gym", category: "Accesorios", kind: "producto", cost: 9, price: 19.9, stock: 12, minStock: 5 },
    ];
  return [
    { id: "v1", code: "SRV-CON", name: "Consulta Médica General", category: "Servicios", kind: "servicio", cost: 0, price: 50, stock: null, minStock: 0 },
    { id: "v2", code: "VAC-SEX", name: "Vacuna Séxtuple Canina", category: "Vacunas", kind: "producto", cost: 28, price: 75, stock: 6, minStock: 5, expiry: addDays(today, 25) },
    { id: "v3", code: "SRV-BAN", name: "Baño Medicado + Corte", category: "Estética", kind: "servicio", cost: 15, price: 65, stock: null, minStock: 0 },
    { id: "v4", code: "ALI-C15", name: "Alimento Cachorro 15kg", category: "Alimentos", kind: "producto", cost: 165, price: 239.9, stock: 3, minStock: 4 },
    { id: "v5", code: "ANT-CHW", name: "Antipulgas Chew", category: "Farmacia", kind: "producto", cost: 42, price: 69.9, stock: 14, minStock: 6, expiry: addDays(today, 200) },
    { id: "v6", code: "SRV-DES", name: "Desparasitación Interna", category: "Servicios", kind: "servicio", cost: 6, price: 25, stock: null, minStock: 0 },
    { id: "v7", code: "VAC-RAB", name: "Vacuna Antirrábica", category: "Vacunas", kind: "producto", cost: 14, price: 40, stock: 9, minStock: 5, expiry: addDays(today, 8) },
    { id: "v8", code: "ACC-COL", name: "Collar Isabelino M", category: "Accesorios", kind: "producto", cost: 8, price: 18, stock: 7, minStock: 3 },
  ];
}

function clients(rubro: Rubro, today: string): Client[] {
  if (rubro === "ferreteria")
    return [
      { id: "c1", name: "Constructora Los Andes EIRL", docType: "RUC", docNumber: "20512345678", phone: "987654321", address: "Av. Universitaria 1520, Comas, Lima", concept: "Crédito 15 días · Obra Comas", dueDate: addDays(today, 4), balance: 1250 },
      { id: "c2", name: "Carlos Quispe Mamani", docType: "DNI", docNumber: "45127890", phone: "912345678", concept: "Crédito 7 días", dueDate: addDays(today, -2), balance: 186.4 },
      { id: "c3", name: "María Huamán Torres", docType: "DNI", docNumber: "41236587", phone: "934567812", concept: "Cliente frecuente", dueDate: addDays(today, 30), balance: 0 },
      { id: "c4", name: "Inversiones Rímac SAC", docType: "RUC", docNumber: "20605544332", phone: "998877665", address: "Jr. Huánuco 455, Rímac, Lima", concept: "Cuenta corriente", dueDate: addDays(today, 20), balance: 0 },
      { id: "c5", name: "Pedro Chávez Ríos", docType: "DNI", docNumber: "70112233", phone: "923456781", concept: "Crédito 7 días", dueDate: addDays(today, 1), balance: 320 },
    ];
  if (rubro === "gimnasio")
    return [
      { id: "c1", name: "Luis Mendoza Paz", docType: "DNI", docNumber: "44221199", phone: "987001122", concept: "Mensualidad Full Access", renewProductId: "g1", dueDate: addDays(today, 18), balance: 0 },
      { id: "c2", name: "Valeria Torres Díaz", docType: "DNI", docNumber: "71234568", phone: "956112233", concept: "Mensualidad Full Access", renewProductId: "g1", dueDate: addDays(today, -3), balance: 0 },
      { id: "c3", name: "Diego Ramos Cruz", docType: "DNI", docNumber: "72345671", phone: "945223344", concept: "Pack 12 Clases Funcional", renewProductId: "g3", dueDate: addDays(today, 2), balance: 0 },
      { id: "c4", name: "Ana Lucía Rojas", docType: "DNI", docNumber: "46578912", phone: "934334455", concept: "Trimestral Full Access", renewProductId: "g4", dueDate: addDays(today, 60), balance: 0 },
      { id: "c5", name: "Kevin Salazar Ñique", docType: "DNI", docNumber: "75432109", phone: "923445566", concept: "Mensualidad Full Access", renewProductId: "g1", dueDate: addDays(today, -10), balance: 60 },
      { id: "c6", name: "Camila Vargas León", docType: "DNI", docNumber: "74125896", phone: "912556677", concept: "Mensualidad Full Access", renewProductId: "g1", dueDate: addDays(today, 5), balance: 0 },
    ];
  return [
    { id: "c1", name: "Sofía Paredes Lima", docType: "DNI", docNumber: "47896512", phone: "987667788", concept: "Vacuna Séxtuple (refuerzo)", renewProductId: "v2", dueDate: addDays(today, 2), balance: 0, pet: { name: "Toby", breed: "Golden Retriever" } },
    { id: "c2", name: "Jorge Castillo Vega", docType: "DNI", docNumber: "43215678", phone: "956778899", concept: "Control post esterilización", renewProductId: "v1", dueDate: addDays(today, -1), balance: 0, pet: { name: "Luna", breed: "Gata mestiza" } },
    { id: "c3", name: "Rosa Flores Ccama", docType: "DNI", docNumber: "40987654", phone: "945889900", concept: "Baño Medicado + Corte", renewProductId: "v3", dueDate: addDays(today, 9), balance: 85, pet: { name: "Rocky", breed: "Schnauzer" } },
    { id: "c4", name: "Martín Gutiérrez Soto", docType: "DNI", docNumber: "72589631", phone: "934990011", concept: "Consulta General", renewProductId: "v1", dueDate: addDays(today, 14), balance: 0, pet: { name: "Max", breed: "Pug" } },
    { id: "c5", name: "Lucía Herrera Campos", docType: "DNI", docNumber: "76543219", phone: "923001122", concept: "Desparasitación Interna", renewProductId: "v6", dueDate: today, balance: 0, pet: { name: "Michi", breed: "Gato persa" } },
  ];
}

const COMPANY_FOR_FACTURA: ReceiptClient = {
  docType: "RUC",
  docNumber: "20601122334",
  name: "Inversiones Kallpa SAC",
  address: "Av. Javier Prado Este 2450, San Borja, Lima",
};

function pickPayment(r: () => number): PaymentMethod {
  const x = r();
  if (x < 0.36) return "yape";
  if (x < 0.5) return "plin";
  if (x < 0.85) return "efectivo";
  return "tarjeta";
}

/** Ventas de los últimos 7 días para el gráfico y el historial. */
function receipts(rubro: Rubro, prods: Product[], cls: Client[], today: string, nowHour: number) {
  const seedBase = { ferreteria: 11, gimnasio: 23, veterinaria: 37 }[rubro];
  const r = seeded(seedBase);
  const list: Receipt[] = [];
  let b = { ferreteria: 1240, gimnasio: 3180, veterinaria: 870 }[rubro];
  let f = { ferreteria: 312, gimnasio: 41, veterinaria: 58 }[rubro];
  const facturaClients: ReceiptClient[] =
    rubro === "ferreteria"
      ? cls.filter((c) => c.docType === "RUC").map((c) => ({ docType: "RUC", docNumber: c.docNumber, name: c.name, address: c.address }))
      : [COMPANY_FOR_FACTURA];
  const dniClients = cls.filter((c) => c.docType === "DNI");

  for (let d = -6; d <= 0; d++) {
    const date = addDays(today, d);
    const count = d === 0 ? 5 + Math.floor(r() * 3) : 6 + Math.floor(r() * 7);
    const maxHour = d === 0 ? Math.max(9, nowHour) : 20;
    for (let k = 0; k < count; k++) {
      const hour = 8 + Math.floor((r() * (maxHour - 8 + 1)));
      const minute = Math.floor(r() * 60);
      const isFactura = r() < (rubro === "ferreteria" ? 0.18 : 0.06);
      const nItems = 1 + Math.floor(r() * (rubro === "ferreteria" ? 3 : 2));
      const items = [];
      const used = new Set<string>();
      for (let i = 0; i < nItems; i++) {
        const p = prods[Math.floor(r() * prods.length)];
        if (used.has(p.id)) continue;
        used.add(p.id);
        const qty = p.kind === "producto" ? 1 + Math.floor(r() * (rubro === "ferreteria" ? 5 : 2)) : 1;
        items.push({ productId: p.id, name: p.name, qty, price: p.price });
      }
      const total = items.reduce((s, i) => s + i.qty * i.price, 0);
      const { subtotal, igv } = splitIgv(total);
      let client: ReceiptClient = { docType: "-", docNumber: "", name: "Clientes varios" };
      if (isFactura) client = facturaClients[Math.floor(r() * facturaClients.length)];
      else if (r() < 0.5 && dniClients.length) {
        const c = dniClients[Math.floor(r() * dniClients.length)];
        client = { docType: "DNI", docNumber: c.docNumber, name: c.name };
      }
      const type = isFactura ? "factura" : "boleta";
      const number = isFactura ? ++f : ++b;
      const iso = `${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`;
      list.push({
        id: `seed_${rubro}_${d}_${k}`,
        type,
        serie: isFactura ? "F001" : "B001",
        number,
        date: new Date(iso).toISOString(),
        client,
        items,
        subtotal,
        igv,
        total: Math.round(total * 100) / 100,
        payment: pickPayment(r),
        status: "aceptado",
        hash: fakeHash(`${rubro}${number}${iso}`),
        cashier: "cajero",
      });
    }
  }
  // Correlativos en orden cronológico
  list.sort((a, b2) => a.date.localeCompare(b2.date));
  let nb = { ferreteria: 1240, gimnasio: 3180, veterinaria: 870 }[rubro];
  let nf = { ferreteria: 312, gimnasio: 41, veterinaria: 58 }[rubro];
  for (const rc of list) rc.number = rc.type === "boleta" ? ++nb : ++nf;
  return { list: list.reverse(), b: nb, f: nf };
}

export function createSeed(rubro: Rubro, today: string, nowHour: number): BusinessState {
  const prods = products(rubro, today);
  const cls = clients(rubro, today);
  const rc = receipts(rubro, prods, cls, today, nowHour);
  return {
    business: BUSINESS[rubro],
    products: prods,
    clients: cls,
    receipts: rc.list,
    mermas: [],
    abonos: [],
    counters: { boleta: rc.b, factura: rc.f },
  };
}
