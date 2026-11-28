/** Convierte un monto a letras, como en los comprobantes peruanos: "CIENTO VEINTE CON 50/100 SOLES". */
const U = ["", "UNO", "DOS", "TRES", "CUATRO", "CINCO", "SEIS", "SIETE", "OCHO", "NUEVE", "DIEZ", "ONCE", "DOCE", "TRECE", "CATORCE", "QUINCE", "DIECISÉIS", "DIECISIETE", "DIECIOCHO", "DIECINUEVE", "VEINTE"];
const D = ["", "", "VEINTI", "TREINTA", "CUARENTA", "CINCUENTA", "SESENTA", "SETENTA", "OCHENTA", "NOVENTA"];
const C = ["", "CIENTO", "DOSCIENTOS", "TRESCIENTOS", "CUATROCIENTOS", "QUINIENTOS", "SEISCIENTOS", "SETECIENTOS", "OCHOCIENTOS", "NOVECIENTOS"];

function under100(n: number): string {
  if (n <= 20) return U[n];
  const d = Math.floor(n / 10);
  const u = n % 10;
  if (d === 2) return u ? `VEINTI${U[u]}` : "VEINTE";
  return u ? `${D[d]} Y ${U[u]}` : D[d];
}

function under1000(n: number): string {
  if (n === 100) return "CIEN";
  const c = Math.floor(n / 100);
  const rest = n % 100;
  return [C[c], under100(rest)].filter(Boolean).join(" ");
}

export function numberToWords(amount: number): string {
  const entero = Math.floor(amount);
  const cents = Math.round((amount - entero) * 100);
  let words: string;
  if (entero === 0) words = "CERO";
  else {
    const miles = Math.floor(entero / 1000);
    const resto = entero % 1000;
    const milesTxt = miles === 0 ? "" : miles === 1 ? "MIL" : `${under1000(miles)} MIL`;
    words = [milesTxt, under1000(resto)].filter(Boolean).join(" ");
  }
  return `${words.replace(/UNO$/, "UN")} CON ${String(cents).padStart(2, "0")}/100 SOLES`;
}
