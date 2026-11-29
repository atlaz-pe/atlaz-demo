"use client";

import { CloudOff, Dog, Dumbbell, Hammer, Lock, RefreshCw, RotateCcw, Store, UserRound, Wallet, Wifi } from "lucide-react";
import { useState } from "react";
import { useDemo } from "@/lib/store";
import type { Role, Rubro } from "@/lib/types";
import { CashCloseModal } from "./CashClose";
import { Logo } from "./Logo";
import { Button, Segmented, cn } from "./ui";

export function TopBar() {
  const { rubro, setRubro, role, setRole, online, setOnline, biz, syncQueue, notify, resetDemo } = useDemo();
  const [cashOpen, setCashOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const pending = biz.receipts.filter((r) => r.status === "pendiente").length;

  const sync = async () => {
    setSyncing(true);
    const n = await syncQueue();
    setSyncing(false);
    notify(n ? `${n} comprobante(s) enviados a SUNAT ✓` : "No hay pendientes");
  };

  return (
    <header className="relative z-40 border-b border-line bg-white/90 backdrop-blur lg:sticky lg:top-0">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 lg:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Logo className="h-8 w-8 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold leading-tight text-ink">{biz.business.name}</p>
            <p className="truncate text-xs text-ink-soft">
              RUC {biz.business.ruc} · <span className="font-semibold text-brand">Demo Atlaz</span>
            </p>
          </div>
        </div>

        <div className="order-3 flex w-full flex-col gap-2 sm:flex-row lg:order-2 lg:w-auto">
          <Segmented<Rubro>
            stretch
            value={rubro}
            onChange={(r) => {
              setRubro(r);
              notify(`Rubro cambiado a ${r === "ferreteria" ? "Ferretería" : r === "gimnasio" ? "Gimnasio" : "Veterinaria"}`);
            }}
            options={[
              { value: "ferreteria", label: "Ferretería", icon: <Hammer className="hidden size-4 sm:block" /> },
              { value: "gimnasio", label: "Gimnasio", icon: <Dumbbell className="hidden size-4 sm:block" /> },
              { value: "veterinaria", label: "Veterinaria", icon: <Dog className="hidden size-4 sm:block" /> },
            ]}
          />
          <Segmented<Role>
            stretch
            value={role}
            onChange={(r) => {
              setRole(r);
              notify(r === "dueno" ? "Modo Dueño: ves utilidades y márgenes" : "Modo Cajero: utilidades ocultas, anulación con autorización");
            }}
            options={[
              { value: "dueno", label: "Dueño", icon: <UserRound className="size-4" /> },
              { value: "cajero", label: "Cajero / Recepción", icon: <Lock className="size-4" /> },
            ]}
          />
        </div>

        <div className="order-2 flex items-center gap-2 lg:order-3">
          <button
            onClick={() => {
              setOnline(!online);
              notify(online ? "Modo sin internet: las ventas se guardan en cola" : "Conexión restablecida");
            }}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-xl px-3 text-sm font-semibold ring-1 transition",
              online ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-amber-50 text-amber-800 ring-amber-300",
            )}
            title="Simular conexión"
          >
            {online ? <Wifi className="size-4" /> : <CloudOff className="size-4" />}
            <span className="hidden sm:inline">{online ? "Online" : "Sin internet"}</span>
            {pending > 0 && <span className="rounded-full bg-amber-500 px-1.5 text-xs text-white">{pending}</span>}
          </button>
          {online && pending > 0 && (
            <Button size="sm" variant="success" onClick={sync} disabled={syncing} className="h-10">
              <RefreshCw className={cn("size-4", syncing && "animate-spin")} />
              <span className="hidden sm:inline">Sincronizar</span>
            </Button>
          )}
          <Button variant="primary" size="sm" className="h-10" onClick={() => setCashOpen(true)}>
            <Wallet className="size-4" />
            <span className="hidden sm:inline">Cierre de Caja Hoy</span>
            <span className="sm:hidden">Caja</span>
          </Button>
          <button
            onClick={() => {
              resetDemo();
              notify("Demo reiniciada con datos nuevos");
            }}
            className="hidden h-10 w-10 items-center justify-center rounded-xl text-ink-soft ring-1 ring-line hover:bg-soft md:inline-flex"
            title="Reiniciar demo"
            aria-label="Reiniciar demo"
          >
            <RotateCcw className="size-4" />
          </button>
        </div>
      </div>
      {!online && (
        <div className="flex items-center justify-center gap-2 bg-amber-500 px-4 py-1.5 text-center text-xs font-semibold text-white">
          <Store className="size-3.5" /> Modo sin internet: sigues vendiendo normal. {pending} comprobante(s) en cola para enviar a SUNAT.
        </div>
      )}
      <CashCloseModal open={cashOpen} onClose={() => setCashOpen(false)} />
    </header>
  );
}
