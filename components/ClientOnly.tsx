"use client";

import dynamic from "next/dynamic";

// La demo usa fecha/hora y datos del navegador: se renderiza solo en el cliente (sin errores de hidratación).
const DemoApp = dynamic(() => import("./DemoApp"), {
  ssr: false,
  loading: () => (
    <div className="grid min-h-dvh place-items-center bg-canvas font-mono text-sm text-ink-soft">&gt; cargando atlaz-demo…</div>
  ),
});

export default function ClientOnly() {
  return <DemoApp />;
}
