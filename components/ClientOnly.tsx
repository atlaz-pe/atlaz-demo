"use client";

import dynamic from "next/dynamic";

// La demo usa fecha/hora y datos del navegador: se renderiza solo en el cliente (sin errores de hidratación).
const DemoApp = dynamic(() => import("./DemoApp"), {
  ssr: false,
  loading: () => (
    <div className="grid min-h-dvh place-items-center bg-canvas text-sm font-semibold text-ink-soft">Cargando demo Atlaz…</div>
  ),
});

export default function ClientOnly() {
  return <DemoApp />;
}
