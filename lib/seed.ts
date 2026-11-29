import type { Business, BusinessState, Client, PaymentMethod, Product, Receipt, ReceiptClient, Rubro } from "./types";
import { addDays, fakeHash, round2, seeded, splitIgv } from "./utils";

export const RUBRO_LABEL: Record<Rubro, string> = {
  ferreteria: "Ferretería",
  gimnasio: "Gimnasio",
  veterinaria: "Veterinaria",
};

/** Textos que cambian según el rubro */
export const RUBRO_COPY: Record<
  Rubro,
  { clients: string; client: string; concept: string; dueLabel: string; renewLabel: string; checkin: string; placeholder: string }
> = {
  ferreteria: {
    clients: "Clientes y créditos",
    client: "Cliente",
    concept: "Condición",
    dueLabel: "Fecha de pago",
    renewLabel: "Cobrar saldo",
    checkin: "Consulta express de cliente",
    placeholder: "DNI, RUC o nombre · ej. 45127890 o Rímac",
  },
  gimnasio: {
    clients: "Socios",
    client: "Socio",
    concept: "Plan",
    dueLabel: "Vence",
    renewLabel: "Renovar plan",
    checkin: "Check-in rápido de socios",
    placeholder: "DNI o nombre · ej. 75432109 o Valeria",
  },
  veterinaria: {
    clients: "Clientes y mascotas",
    client: "Dueño",
    concept: "Próxima atención",
    dueLabel: "Fecha programada",
    renewLabel: "Atender y cobrar",
    checkin: "Ficha rápida: dueño y mascota",
    placeholder: "DNI, dueño o mascota · ej. Max o 47896512",
  },
};

const BUSINESS: Record<Rubro, Business> = {
  ferreteria: { name: "Ferretería El Maestro", ruc: "20512345671", address: "Av. Néstor Gambetta 1250, Callao", phone: "987 123 456", ownerPhone: "987123456" },
  gimnasio: { name: "PowerFit Gym Callao", ruc: "20609876543", address: "Av. Sáenz Peña 830, Callao", phone: "945 678 123", ownerPhone: "945678123" },
  veterinaria: { name: "Veterinaria Patitas", ruc: "20554433221", address: "Jr. Colón 415, Bellavista, Callao", phone: "956 321 789", ownerPhone: "956321789" },
};

function products(rubro: Rubro): Product[] {
  if (rubro === "ferreteria")
    return [
      { id: "f1", code: "CEM-SOL", name: "Cemento Sol 42.5kg", category: "Construcción", kind: "producto", cost: 24.8, price: 31.5, stock: 12, minStock: 25 },
      { id: "f2", code: "PVC-PAV", name: 'Tubo PVC Pavco 1/2" x 5m', category: "Gasfitería", kind: "producto", cost: 7.2, price: 11.9, stock: 48, minStock: 20 },
      { id: "f3", code: "PIN-VEN", name: "Pintura Látex Vencedor 4L", category: "Pinturas", kind: "producto", cost: 38, price: 59.9, stock: 3, minStock: 8 },
      { id: "f4", code: "HER-BOS", name: "Taladro Percutor Bosch 650W", category: "Herramientas", kind: "producto", cost: 185, price: 289, stock: 4, minStock: 3 },
      { id: "f5", code: "TOR-002", name: 'Caja de Tornillos 2" (100 und)', category: "Ferretería", kind: "producto", cost: 6.5, price: 12, stock: 35, minStock: 15 },
      { id: "f6", code: "FIE-012", name: 'Fierro Corrugado 1/2" x 9m', category: "Construcción", kind: "producto", cost: 29, price: 39.5, stock: 60, minStock: 30 },
      { id: "f7", code: "ARE-GRU", name: "Arena Gruesa (saco 40kg)", category: "Construcción", kind: "producto", cost: 3.5, price: 6.5, stock: 18, minStock: 20 },
      { id: "f8", code: "ELE-THW", name: "Cable Indeco THW 14 AWG (m)", category: "Electricidad", kind: "producto", cost: 1.2, price: 2.4, stock: 280, minStock: 100 },
      { id: "f9", code: "ELE-CIN", name: "Cinta Aislante 3M", category: "Electricidad", kind: "producto", cost: 2.2, price: 4.5, stock: 52, minStock: 20 },
      { id: "f10", code: "HER-DIS", name: 'Disco de Corte 4.5"', category: "Herramientas", kind: "producto", cost: 3, price: 6, stock: 40, minStock: 20 },
    ];
  if (rubro === "gimnasio")
    return [
      { id: "g1", code: "PLN-MES", name: "Mensualidad Full", category: "Planes", kind: "plan", cost: 0, price: 120, stock: null, minStock: 0, durationDays: 30 },
      { id: "g2", code: "PLN-TRI", name: "Trimestral Promo", category: "Planes", kind: "plan", cost: 0, price: 299, stock: null, minStock: 0, durationDays: 90 },
      { id: "g3", code: "PLN-DIA", name: "Pase Diario", category: "Planes", kind: "plan", cost: 0, price: 15, stock: null, minStock: 0, durationDays: 1 },
      { id: "g4", code: "SUP-WHE", name: "Proteína Whey 1lb", category: "Suplementos", kind: "producto", cost: 58, price: 89.9, stock: 4, minStock: 6 },
      { id: "g5", code: "BEB-650", name: "Agua Mineral 650ml", category: "Bebidas", kind: "producto", cost: 1.1, price: 2.5, stock: 60, minStock: 24 },
      { id: "g6", code: "ACC-GUA", name: "Guantes de Entrenamiento", category: "Accesorios", kind: "producto", cost: 22, price: 45, stock: 2, minStock: 5 },
      { id: "g7", code: "BEB-ISO", name: "Bebida Isotónica 500ml", category: "Bebidas", kind: "producto", cost: 2.2, price: 4.5, stock: 30, minStock: 12 },
      { id: "g8", code: "SUP-CRE", name: "Creatina 300g", category: "Suplementos", kind: "producto", cost: 55, price: 95, stock: 7, minStock: 4 },
      { id: "g9", code: "ACC-TOA", name: "Toalla PowerFit", category: "Accesorios", kind: "producto", cost: 9, price: 19.9, stock: 15, minStock: 5 },
    ];
  return [
    { id: "v1", code: "SRV-CON", name: "Consulta General", category: "Servicios", kind: "servicio", cost: 0, price: 45, stock: null, minStock: 0 },
    { id: "v2", code: "VAC-SEX", name: "Vacuna Séxtuple", category: "Vacunas", kind: "producto", cost: 26, price: 70, stock: 8, minStock: 5 },
    { id: "v3", code: "SRV-BAN", name: "Baño Medicado + Corte", category: "Estética", kind: "servicio", cost: 12, price: 60, stock: null, minStock: 0 },
    { id: "v4", code: "ALI-RIC", name: "Alimento Ricocan 15kg", category: "Alimentos", kind: "producto", cost: 98, price: 139.9, stock: 3, minStock: 5 },
    { id: "v5", code: "FAR-BRA", name: "Antipulgas Bravecto", category: "Farmacia", kind: "producto", cost: 105, price: 159, stock: 1, minStock: 4 },
    { id: "v6", code: "SRV-DES", name: "Desparasitación", category: "Servicios", kind: "servicio", cost: 5, price: 25, stock: null, minStock: 0 },
    { id: "v7", code: "VAC-RAB", name: "Vacuna Antirrábica", category: "Vacunas", kind: "producto", cost: 12, price: 35, stock: 10, minStock: 5 },
    { id: "v8", code: "ACC-COL", name: "Collar Isabelino M", category: "Accesorios", kind: "producto", cost: 8, price: 18, stock: 6, minStock: 3 },
    { id: "v9", code: "FAR-SHA", name: "Shampoo Medicado 250ml", category: "Farmacia", kind: "producto", cost: 14, price: 29.9, stock: 9, minStock: 4 },
  ];
}

function clients(rubro: Rubro, t: string): Client[] {
  const d = (n: number) => addDays(t, n);
  if (rubro === "ferreteria")
    return [
      { id: "c1", name: "Constructora Rímac SAC", docType: "RUC", docNumber: "20601234561", phone: "987654321", address: "Av. Elmer Faucett 2850, Callao", concept: "Crédito 30 días · Obra Bellavista", dueDate: d(6), balance: 1850, creditLimit: 5000,
        history: [{ date: d(-3), detail: "40 Cemento Sol + 20 Fierro 1/2\"", total: 2050 }, { date: d(-12), detail: "Taladro Bosch + 5 Cajas de tornillos", total: 349 }, { date: d(-25), detail: "60 Cemento Sol", total: 1890 }] },
      { id: "c2", name: "María Torres Huamán", docType: "DNI", docNumber: "45891234", phone: "912345678", concept: "Cliente frecuente", dueDate: d(30), balance: 0,
        history: [{ date: d(-2), detail: "Pintura Vencedor 4L x2", total: 119.8 }, { date: d(-15), detail: "Tubo PVC x4 + Cinta 3M", total: 52.1 }] },
      { id: "c3", name: "Carlos Quispe Mamani", docType: "DNI", docNumber: "45127890", phone: "923456781", concept: "Crédito 15 días", dueDate: d(-3), balance: 386.5, creditLimit: 800,
        history: [{ date: d(-18), detail: "10 Cemento Sol + 5 Arena gruesa", total: 347.5 }, { date: d(-20), detail: "Disco de corte x6", total: 36 }] },
      { id: "c4", name: "Inversiones Gambetta EIRL", docType: "RUC", docNumber: "20605544332", phone: "998877665", address: "Av. Néstor Gambetta 3100, Callao", concept: "Crédito 15 días", dueDate: d(12), balance: 0, creditLimit: 3000,
        history: [{ date: d(-5), detail: "Cable THW 100m + Cinta 3M x10", total: 285 }] },
      { id: "c5", name: "Pedro Chávez Ríos", docType: "DNI", docNumber: "70112233", phone: "934567812", concept: "Fiado semanal · maestro de obra", dueDate: d(2), balance: 145, creditLimit: 400,
        history: [{ date: d(-4), detail: "Fierro 1/2\" x3 + Clavos", total: 145 }] },
      { id: "c6", name: "José Huamán Flores", docType: "DNI", docNumber: "41236587", phone: "945612378", concept: "Fiado semanal", dueDate: d(-6), balance: 92, creditLimit: 300,
        history: [{ date: d(-13), detail: "Tubo PVC x5 + accesorios", total: 92 }] },
      { id: "c7", name: "Rosa Ccama Inga", docType: "DNI", docNumber: "43567891", phone: "956781234", concept: "Cliente frecuente", dueDate: d(30), balance: 0,
        history: [{ date: d(-1), detail: "Cinta aislante x3", total: 13.5 }] },
      { id: "c8", name: "Luis Paredes Soto (gasfitero)", docType: "DNI", docNumber: "46782345", phone: "967812345", concept: "Crédito 7 días", dueDate: d(1), balance: 240, creditLimit: 500,
        history: [{ date: d(-6), detail: "Tubo PVC Pavco x20", total: 238 }] },
      { id: "c9", name: "Servicios Generales Bocanegra SAC", docType: "RUC", docNumber: "20609988771", phone: "978123456", address: "Av. Bocanegra 560, Callao", concept: "Crédito 30 días", dueDate: d(25), balance: 0, creditLimit: 4000,
        history: [{ date: d(-9), detail: "Pintura Vencedor x10", total: 599 }] },
    ];
  if (rubro === "gimnasio")
    return [
      { id: "c1", name: "Luis Mendoza Paz", docType: "DNI", docNumber: "44221199", phone: "987001122", concept: "Mensualidad Full", renewProductId: "g1", dueDate: d(18), balance: 0 },
      { id: "c2", name: "Valeria Torres Díaz", docType: "DNI", docNumber: "71234568", phone: "956112233", concept: "Mensualidad Full", renewProductId: "g1", dueDate: d(2), balance: 0 },
      { id: "c3", name: "Diego Ramos Cruz", docType: "DNI", docNumber: "72345671", phone: "945223344", concept: "Trimestral Promo", renewProductId: "g2", dueDate: d(-4), balance: 0 },
      { id: "c4", name: "Ana Lucía Rojas", docType: "DNI", docNumber: "46578912", phone: "934334455", concept: "Trimestral Promo", renewProductId: "g2", dueDate: d(54), balance: 0 },
      { id: "c5", name: "Kevin Salazar Ñique", docType: "DNI", docNumber: "75432109", phone: "923445566", concept: "Mensualidad Full", renewProductId: "g1", dueDate: d(-10), balance: 60 },
      { id: "c6", name: "Camila Vargas León", docType: "DNI", docNumber: "74125896", phone: "912556677", concept: "Mensualidad Full", renewProductId: "g1", dueDate: d(5), balance: 0 },
      { id: "c7", name: "Jhon Cárdenas Vera", docType: "DNI", docNumber: "70985432", phone: "987667788", concept: "Mensualidad Full", renewProductId: "g1", dueDate: d(23), balance: 0 },
      { id: "c8", name: "Milagros Quispe Rojas", docType: "DNI", docNumber: "72456789", phone: "956778899", concept: "Mensualidad Full", renewProductId: "g1", dueDate: d(-1), balance: 0 },
      { id: "c9", name: "Renzo Alvarado Lima", docType: "DNI", docNumber: "73214568", phone: "945889900", concept: "Trimestral Promo", renewProductId: "g2", dueDate: d(80), balance: 0 },
      { id: "c10", name: "Fiorella Castro Ruiz", docType: "DNI", docNumber: "76987123", phone: "934990011", concept: "Mensualidad Full", renewProductId: "g1", dueDate: d(12), balance: 0 },
    ];
  return [
    { id: "c1", name: "Sofía Paredes Lima", docType: "DNI", docNumber: "47896512", phone: "987667711", concept: "Refuerzo Vacuna Séxtuple", renewProductId: "v2", dueDate: d(3), balance: 0, pet: { name: "Max", breed: "Golden Retriever", species: "Perro" }, lastService: { name: "Vacuna Séxtuple", date: d(-330) } },
    { id: "c2", name: "Jorge Castillo Vega", docType: "DNI", docNumber: "43215678", phone: "956778822", concept: "Control post esterilización", renewProductId: "v1", dueDate: d(-1), balance: 0, pet: { name: "Luna", breed: "Mestiza", species: "Gato" }, lastService: { name: "Esterilización", date: d(-9) } },
    { id: "c3", name: "Rosa Flores Ccama", docType: "DNI", docNumber: "40987654", phone: "945889933", concept: "Baño Medicado + Corte", renewProductId: "v3", dueDate: d(2), balance: 60, pet: { name: "Rocky", breed: "Schnauzer", species: "Perro" }, lastService: { name: "Baño Medicado + Corte", date: d(-28) } },
    { id: "c4", name: "Martín Gutiérrez Soto", docType: "DNI", docNumber: "72589631", phone: "934990044", concept: "Consulta de control", renewProductId: "v1", dueDate: d(14), balance: 0, pet: { name: "Toby", breed: "Pug", species: "Perro" }, lastService: { name: "Consulta General", date: d(-20) } },
    { id: "c5", name: "Lucía Herrera Campos", docType: "DNI", docNumber: "76543219", phone: "923001155", concept: "Desparasitación trimestral", renewProductId: "v6", dueDate: t, balance: 0, pet: { name: "Michi", breed: "Persa", species: "Gato" }, lastService: { name: "Desparasitación", date: d(-90) } },
    { id: "c6", name: "Carmen Rojas Díaz", docType: "DNI", docNumber: "45678912", phone: "912334466", concept: "Vacuna Antirrábica anual", renewProductId: "v7", dueDate: d(-5), balance: 0, pet: { name: "Bruno", breed: "Labrador", species: "Perro" }, lastService: { name: "Vacuna Antirrábica", date: d(-370) } },
    { id: "c7", name: "Andrés Villanueva Paz", docType: "DNI", docNumber: "70123456", phone: "987445577", concept: "Baño Medicado + Corte", renewProductId: "v3", dueDate: d(20), balance: 0, pet: { name: "Nala", breed: "Shih Tzu", species: "Perro" }, lastService: { name: "Baño Medicado + Corte", date: d(-10) } },
    { id: "c8", name: "Patricia Núñez Ramos", docType: "DNI", docNumber: "41239876", phone: "956556688", concept: "Control dermatológico", renewProductId: "v1", dueDate: d(12), balance: 0, pet: { name: "Simba", breed: "Naranja común", species: "Gato" }, lastService: { name: "Consulta General", date: d(-2) } },
    { id: "c9", name: "Gabriel Soto Medina", docType: "DNI", docNumber: "73456128", phone: "945667799", concept: "Refuerzo Vacuna Séxtuple", renewProductId: "v2", dueDate: d(-2), balance: 45, pet: { name: "Coco", breed: "Beagle", species: "Perro" }, lastService: { name: "Consulta General", date: d(-40) } },
  ];
}

const COMPANY_FOR_FACTURA: ReceiptClient = {
  docType: "RUC",
  docNumber: "20601122334",
  name: "Inversiones Kallpa SAC",
  address: "Av. La Marina 2450, San Miguel, Lima",
};

function pickPayment(r: () => number): PaymentMethod {
  const x = r();
  if (x < 0.36) return "yape";
  if (x < 0.5) return "plin";
  if (x < 0.85) return "efectivo";
  return "tarjeta";
}

/** Correlativo siguiente que mostrará la demo: B001-00482 y F001-00129 */
const NEXT_BOLETA = 482;
const NEXT_FACTURA = 129;

/** Ventas de los últimos días (las de hoy forman el turno actual de caja). */
function receipts(rubro: Rubro, prods: Product[], cls: Client[], today: string, nowHour: number) {
  const r = seeded({ ferreteria: 11, gimnasio: 23, veterinaria: 37 }[rubro]);
  const list: Receipt[] = [];
  const facturaClients: ReceiptClient[] =
    rubro === "ferreteria"
      ? cls.filter((c) => c.docType === "RUC").map((c) => ({ docType: "RUC", docNumber: c.docNumber, name: c.name, address: c.address }))
      : [COMPANY_FOR_FACTURA];
  const dniClients = cls.filter((c) => c.docType === "DNI");

  for (let day = -6; day <= 0; day++) {
    const date = addDays(today, day);
    const count = day === 0 ? 6 + Math.floor(r() * 3) : 6 + Math.floor(r() * 7);
    // Hoy: solo ventas entre la apertura del turno y la hora actual
    const startHour = day === 0 ? shiftStartHour(nowHour) : 8;
    const maxHour = day === 0 ? Math.max(startHour, Math.min(nowHour, 21)) : 20;
    for (let k = 0; k < count; k++) {
      const hour = startHour + Math.floor(r() * (maxHour - startHour + 1));
      const minute = Math.floor(r() * 60);
      const isFactura = r() < (rubro === "ferreteria" ? 0.2 : 0.06);
      const nItems = 1 + Math.floor(r() * (rubro === "ferreteria" ? 3 : 2));
      const items: Receipt["items"] = [];
      for (let i = 0; i < nItems; i++) {
        const p = prods[Math.floor(r() * prods.length)];
        if (items.some((x) => x.productId === p.id)) continue;
        const qty = p.kind === "producto" ? 1 + Math.floor(r() * (rubro === "ferreteria" ? 5 : 2)) : 1;
        items.push({ productId: p.id, name: p.name, qty, price: p.price });
      }
      const total = round2(items.reduce((s, i) => s + i.qty * i.price, 0));
      const { subtotal, igv } = splitIgv(total);
      let client: ReceiptClient = { docType: "-", docNumber: "", name: "Cliente General" };
      if (isFactura) client = facturaClients[Math.floor(r() * facturaClients.length)];
      else if (r() < 0.5 && dniClients.length) {
        const c = dniClients[Math.floor(r() * dniClients.length)];
        client = { docType: "DNI", docNumber: c.docNumber, name: c.name };
      }
      const when = new Date(`${date}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00`);
      const iso = new Date(Math.min(when.getTime(), Date.now() - 2 * 60_000)).toISOString();
      list.push({
        id: `seed_${rubro}_${day}_${k}`,
        type: isFactura ? "factura" : "boleta",
        serie: isFactura ? "F001" : "B001",
        number: 0,
        date: iso,
        client,
        items,
        discount: 0,
        subtotal,
        igv,
        total,
        payment: pickPayment(r),
        status: "aceptado",
        hash: fakeHash(`${rubro}${iso}${k}`),
        cashier: "cajero",
      });
    }
  }
  // Correlativos: el más reciente es B001-00481 / F001-00128
  list.sort((a, b) => b.date.localeCompare(a.date));
  let nb = NEXT_BOLETA;
  let nf = NEXT_FACTURA;
  for (const rc of list) rc.number = rc.type === "boleta" ? --nb : --nf;
  return list;
}

/** El turno abre a las 8:00; si la demo se usa de madrugada, abre a medianoche. */
function shiftStartHour(nowHour: number) {
  return nowHour >= 8 ? 8 : 0;
}

export function createSeed(rubro: Rubro, today: string, nowHour: number): BusinessState {
  const prods = products(rubro);
  const cls = clients(rubro, today);
  const start = shiftStartHour(nowHour);
  const opened = new Date(`${today}T${String(start).padStart(2, "0")}:00:00`).toISOString();
  const expenseAt = new Date(Math.min(new Date(opened).getTime() + 30 * 60_000, Date.now() - 60_000)).toISOString();
  return {
    business: BUSINESS[rubro],
    products: prods,
    clients: cls,
    receipts: receipts(rubro, prods, cls, today, nowHour),
    mermas: [],
    abonos: [],
    expenses: [{ id: `exp_seed_${rubro}`, concept: "Útiles de limpieza", amount: 12.5, date: expenseAt }],
    shift: { openedAt: opened, openingCash: 100 },
    counters: { boleta: NEXT_BOLETA - 1, factura: NEXT_FACTURA - 1 },
  };
}
