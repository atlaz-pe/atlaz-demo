/**
 * Capa de facturación electrónica.
 *
 * Hoy usa DemoBillingProvider (simula la respuesta de SUNAT sin internet ni claves).
 * Para producción, crea una clase que implemente BillingProvider y llame a tu PSE/OSE
 * (por ejemplo desde una Route Handler en app/api/billing/route.ts para no exponer el token),
 * y cámbiala en `billingProvider` al final de este archivo.
 */
import type { Business, Receipt } from "../types";
import { fakeHash } from "../utils";

export interface EmitResult {
  status: "aceptado" | "rechazado";
  hash: string;
  message: string;
}

export interface BillingProvider {
  /** Envía el comprobante al PSE/OSE y devuelve la respuesta (CDR) de SUNAT. */
  emit(receipt: Receipt, issuer: Business): Promise<EmitResult>;
  /** Comunicación de baja / resumen diario para anular. */
  void(receipt: Receipt, issuer: Business, reason: string): Promise<{ ok: boolean; message: string }>;
}

export class DemoBillingProvider implements BillingProvider {
  async emit(receipt: Receipt, issuer: Business): Promise<EmitResult> {
    return {
      status: "aceptado",
      hash: fakeHash(`${issuer.ruc}|${receipt.serie}|${receipt.number}|${receipt.total}`),
      message: "Aceptado (Demo SUNAT)",
    };
  }
  async void(): Promise<{ ok: boolean; message: string }> {
    return { ok: true, message: "Baja registrada (Demo SUNAT)" };
  }
}

/*
// Ejemplo de proveedor real (esqueleto):
export class PseBillingProvider implements BillingProvider {
  async emit(receipt: Receipt, issuer: Business) {
    const res = await fetch("/api/billing", { method: "POST", body: JSON.stringify({ receipt, issuer }) });
    const data = await res.json();
    return { status: data.aceptada ? "aceptado" : "rechazado", hash: data.codigo_hash, message: data.sunat_description };
  }
  async void(receipt: Receipt, issuer: Business, reason: string) {
    const res = await fetch("/api/billing/void", { method: "POST", body: JSON.stringify({ receipt, issuer, reason }) });
    return res.json();
  }
}
*/

export const billingProvider: BillingProvider = new DemoBillingProvider();
