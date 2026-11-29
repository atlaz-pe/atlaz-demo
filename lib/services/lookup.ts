/**
 * Consulta de DNI / RUC de prueba (sin internet).
 * En producción reemplaza `lookupDocument` por una llamada a tu API de consulta RENIEC/SUNAT.
 */
import { hashString, seeded } from "../utils";

export interface LookupResult {
  name: string;
  address?: string;
}

const DNI: Record<string, string> = {
  "45891234": "María Torres Huamán",
  "43567891": "Rosa Ccama Inga",
  "46782345": "Luis Paredes Soto",
  "70985432": "Jhon Cárdenas Vera",
  "72456789": "Milagros Quispe Rojas",
  "73214568": "Renzo Alvarado Lima",
  "76987123": "Fiorella Castro Ruiz",
  "45678912": "Carmen Rojas Díaz",
  "70123456": "Andrés Villanueva Paz",
  "41239876": "Patricia Núñez Ramos",
  "73456128": "Gabriel Soto Medina",
  "45127890": "Carlos Quispe Mamani",
  "41236587": "María Huamán Torres",
  "70112233": "Pedro Chávez Ríos",
  "44221199": "Luis Mendoza Paz",
  "71234568": "Valeria Torres Díaz",
  "72345671": "Diego Ramos Cruz",
  "46578912": "Ana Lucía Rojas",
  "75432109": "Kevin Salazar Ñique",
  "74125896": "Camila Vargas León",
  "47896512": "Sofía Paredes Lima",
  "43215678": "Jorge Castillo Vega",
  "40987654": "Rosa Flores Ccama",
  "72589631": "Martín Gutiérrez Soto",
  "76543219": "Lucía Herrera Campos",
};

const RUC: Record<string, LookupResult> = {
  "20601234561": { name: "Constructora Rímac SAC", address: "Av. Elmer Faucett 2850, Callao" },
  "20609988771": { name: "Servicios Generales Bocanegra SAC", address: "Av. Bocanegra 560, Callao" },
  "20512345678": { name: "Constructora Los Andes EIRL", address: "Av. Universitaria 1520, Comas, Lima" },
  "20605544332": { name: "Inversiones Gambetta EIRL", address: "Av. Néstor Gambetta 3100, Callao" },
  "20601122334": { name: "Inversiones Kallpa SAC", address: "Av. Javier Prado Este 2450, San Borja, Lima" },
  "20100047218": { name: "Distribuidora Andina del Perú SAC", address: "Av. Argentina 3250, Callao" },
};

const NOMBRES = ["José", "Rosa", "Juan", "Carmen", "Luis", "Milagros", "Miguel", "Patricia", "Jorge", "Elena"];
const APELLIDOS = ["Quispe", "Flores", "Sánchez", "Rodríguez", "Mamani", "García", "Huamán", "Chávez", "Ramírez", "Torres"];
const GIROS = ["Comercial", "Inversiones", "Distribuidora", "Servicios Generales", "Corporación"];
const NOMBRES_EMPRESA = ["San Martín", "Los Olivos", "Pacífico", "Del Sur", "Inti", "Amazonas", "Santa Rosa"];
const DISTRITOS = ["Los Olivos", "San Juan de Lurigancho", "Ate", "Surco", "Callao", "Chorrillos"];

export const isValidDni = (v: string) => /^\d{8}$/.test(v);
export const isValidRuc = (v: string) => /^(10|15|17|20)\d{9}$/.test(v);

export function lookupDocument(doc: string): LookupResult | null {
  if (isValidDni(doc)) {
    if (DNI[doc]) return { name: DNI[doc] };
    const r = seeded(hashString(doc));
    const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
    return { name: `${pick(NOMBRES)} ${pick(APELLIDOS)} ${pick(APELLIDOS)}` };
  }
  if (isValidRuc(doc)) {
    if (RUC[doc]) return RUC[doc];
    const r = seeded(hashString(doc));
    const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
    const persona = doc.startsWith("10");
    return {
      name: persona ? `${pick(NOMBRES)} ${pick(APELLIDOS)} ${pick(APELLIDOS)}` : `${pick(GIROS)} ${pick(NOMBRES_EMPRESA)} SAC`,
      address: `Av. Los Próceres ${100 + Math.floor(r() * 900)}, ${pick(DISTRITOS)}, Lima`,
    };
  }
  return null;
}

/** Botones de prueba rápida del punto de venta */
export const QUICK_CLIENTS = [
  { label: "Cliente General", doc: "" },
  { label: "Constructora Rímac SAC", doc: "20601234561" },
  { label: "María Torres", doc: "45891234" },
] as const;
