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
  "20512345678": { name: "Constructora Los Andes EIRL", address: "Av. Universitaria 1520, Comas, Lima" },
  "20605544332": { name: "Inversiones Rímac SAC", address: "Jr. Huánuco 455, Rímac, Lima" },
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

export const EXAMPLE_DNI = "45127890";
export const EXAMPLE_RUC = "20512345678";
