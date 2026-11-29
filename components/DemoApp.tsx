"use client";

import { Boxes, History as HistoryIcon, LayoutDashboard, ShoppingCart, Users } from "lucide-react";
import { RUBRO_COPY } from "@/lib/seed";
import { DemoProvider, useDemo } from "@/lib/store";
import type { View } from "@/lib/types";
import { Clients } from "./Clients";
import { Dashboard } from "./Dashboard";
import { History } from "./History";
import { Inventory } from "./Inventory";
import { Pos } from "./Pos";
import { TopBar } from "./TopBar";
import { cn } from "./ui";

export default function DemoApp() {
  return (
    <DemoProvider>
      <Shell />
    </DemoProvider>
  );
}

function Shell() {
  const { view, setView, rubro, toast } = useDemo();
  const nav: { id: View; label: string; short: string; icon: React.ReactNode }[] = [
    { id: "dashboard", label: "Resumen del día", short: "Inicio", icon: <LayoutDashboard className="size-5" /> },
    { id: "pos", label: "Vender / Facturar", short: "Vender", icon: <ShoppingCart className="size-5" /> },
    { id: "clientes", label: RUBRO_COPY[rubro].clients, short: rubro === "gimnasio" ? "Socios" : "Clientes", icon: <Users className="size-5" /> },
    { id: "inventario", label: "Inventario y cobranzas", short: "Stock", icon: <Boxes className="size-5" /> },
    { id: "historial", label: "Comprobantes", short: "Historial", icon: <HistoryIcon className="size-5" /> },
  ];

  return (
    <div className="min-h-dvh overflow-x-clip bg-canvas">
      <TopBar />
      <div className="mx-auto flex max-w-[1400px] gap-6 px-4 pb-28 pt-6 lg:px-6 lg:pb-10">
        <aside className="sticky top-24 hidden h-fit w-56 shrink-0 lg:block">
          <nav className="space-y-1">
            {nav.map((n) => (
              <button
                key={n.id}
                onClick={() => setView(n.id)}
                className={cn(
                  "flex h-12 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold transition",
                  view === n.id ? "bg-white text-brand shadow-sm ring-1 ring-line" : "text-ink-soft hover:bg-white hover:text-ink",
                )}
              >
                {n.icon}
                {n.label}
              </button>
            ))}
          </nav>
          <div className="mt-6 rounded-2xl border border-dashed border-line p-4 text-xs leading-relaxed text-ink-soft">
            <p className="font-semibold text-ink">Modo demo</p>
            Datos de ejemplo guardados solo en este navegador. Prueba cambiar de rubro, de rol o quitar el internet.
          </div>
        </aside>
        <main className="min-w-0 flex-1">
          {view === "dashboard" && <Dashboard />}
          {view === "pos" && <Pos />}
          {view === "clientes" && <Clients />}
          {view === "inventario" && <Inventory />}
          {view === "historial" && <History />}
        </main>
      </div>

      {/* Navegación inferior en celular */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {nav.map((n) => (
            <button
              key={n.id}
              onClick={() => {
                setView(n.id);
                window.scrollTo({ top: 0 });
              }}
              className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold", view === n.id ? "text-brand" : "text-ink-soft")}
            >
              {n.icon}
              {n.short}
            </button>
          ))}
        </div>
      </nav>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 lg:bottom-8">
          <div role="status" className="max-w-md rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-2xl">
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}
