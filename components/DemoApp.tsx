"use client";

import {
  AlertTriangle,
  Bell,
  Boxes,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  CircleX,
  CloudOff,
  Columns2,
  Dog,
  Dumbbell,
  FileJson,
  GitBranch,
  Hammer,
  History as HistoryIcon,
  Lock,
  Maximize2,
  RefreshCw,
  Search,
  Settings,
  ShoppingCart,
  SquareTerminal,
  UserRound,
  Users,
  Wallet,
  Wifi,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { RUBRO_COPY, RUBRO_LABEL } from "@/lib/seed";
import { DemoProvider, useDemo } from "@/lib/store";
import type { Role, Rubro, View } from "@/lib/types";
import { clientStatus, money, round2, stockLevel } from "@/lib/utils";
import { Caja } from "./Caja";
import { Clients } from "./Clients";
import { History } from "./History";
import { Inventory } from "./Inventory";
import { Logo, Signature } from "./Logo";
import { Pos } from "./Pos";
import { Segmented, cn } from "./ui";

export default function DemoApp() {
  return (
    <DemoProvider>
      <Shell />
    </DemoProvider>
  );
}

const MODULES: { id: View; file: string; fn: string; label: string; short: string; icon: React.ReactNode }[] = [
  { id: "pos", file: "pos.tsx", fn: "PuntoDeVenta", label: "Punto de venta", short: "Vender", icon: <ShoppingCart className="size-5" /> },
  { id: "clientes", file: "clientes.tsx", fn: "Clientes", label: "Clientes", short: "Clientes", icon: <Users className="size-5" /> },
  { id: "inventario", file: "inventario.tsx", fn: "Inventario", label: "Inventario y fiados", short: "Stock", icon: <Boxes className="size-5" /> },
  { id: "caja", file: "caja.tsx", fn: "CierreDeCaja", label: "Cierre de caja", short: "Caja", icon: <Wallet className="size-5" /> },
  { id: "historial", file: "comprobantes.tsx", fn: "Comprobantes", label: "Comprobantes", short: "Historial", icon: <HistoryIcon className="size-5" /> },
];

function useAlerts() {
  const { biz, today } = useDemo();
  return useMemo(() => {
    const critical = biz.products.filter((p) => stockLevel(p) === "critico");
    const low = biz.products.filter((p) => stockLevel(p) === "bajo");
    const st = biz.clients.map((c) => ({ c, ...clientStatus(c, today) }));
    const overdue = st.filter((x) => x.status === "vencido");
    const soon = st.filter((x) => x.status === "por_vencer");
    const debt = round2(biz.clients.reduce((s, c) => s + c.balance, 0));
    return { critical, low, overdue, soon, debt, errors: critical.length + overdue.length, warnings: low.length + soon.length };
  }, [biz, today]);
}

function Shell() {
  const { view, setView, toast, compact, panel, setPanel, sidebar, setSidebar } = useDemo();
  const [palette, setPalette] = useState(false);
  const current = MODULES.find((m) => m.id === view) ?? MODULES[0];

  // Atajos de teclado al estilo VS Code
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (e.key === "F1" || (mod && e.shiftKey && k === "p") || (mod && !e.shiftKey && k === "k")) {
        e.preventDefault();
        setPalette(true);
      } else if (mod && k === "b") {
        e.preventDefault();
        setSidebar(!sidebar);
      } else if (mod && (k === "j" || e.key === "`" || k === "ñ")) {
        e.preventDefault();
        setPanel(!panel);
      } else if (mod && /^[1-5]$/.test(e.key)) {
        e.preventDefault();
        setView(MODULES[Number(e.key) - 1].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panel, sidebar, setPanel, setSidebar, setView]);

  const showSidebar = sidebar && !compact;
  const showPanel = panel && !compact;

  return (
    <div className="min-h-dvh bg-canvas lg:flex lg:h-dvh lg:flex-col lg:overflow-hidden">
      <TitleBar onPalette={() => setPalette(true)} />
      <div className="lg:flex lg:min-h-0 lg:flex-1">
        <ActivityBar />
        {showSidebar && <Explorer />}
        <div className="min-w-0 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
          <Tabs />
          <div className="flex h-7 shrink-0 items-center overflow-hidden border-b border-line/60 px-4 font-mono text-[12px] text-ink-soft">
            <span className="truncate">
              atlaz-demo <span className="text-ink-faint">›</span> src <span className="text-ink-faint">›</span> modules <span className="text-ink-faint">›</span>{" "}
              <span className="text-ink">{current.file}</span> <span className="text-ink-faint">›</span> <span className="text-syn-fn">{current.fn}</span>
            </span>
          </div>
          <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto" id="editor">
            <div className="relative">
              <Gutter compact={compact} />
              <main className={cn("min-w-0 px-4 pb-28 pt-5 lg:pb-10", compact ? "lg:px-5" : "lg:pl-[76px] lg:pr-8")}>
                {view === "pos" && <Pos />}
                {view === "clientes" && <Clients />}
                {view === "inventario" && <Inventory />}
                {view === "caja" && <Caja />}
                {view === "historial" && <History />}
                <p className="mt-8 font-mono text-[12.5px] text-ink-soft">{"}"}</p>
                <Signature className="mt-6 text-center text-xs text-ink-faint" />
              </main>
            </div>
          </div>
          {showPanel && <Panel onClose={() => setPanel(false)} />}
        </div>
      </div>
      <StatusBar />

      {/* Barra de actividad inferior en celular */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-activity pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Módulos">
        <div className="grid grid-cols-5">
          {MODULES.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setView(m.id);
                window.scrollTo({ top: 0 });
              }}
              className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold", view === m.id ? "text-ink-strong shadow-[inset_0_2px_0_0_var(--color-accent)]" : "text-ink-faint")}
            >
              {m.icon}
              {m.short}
            </button>
          ))}
        </div>
      </nav>

      {palette && <CommandPalette onClose={() => setPalette(false)} />}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex justify-center px-4 lg:bottom-10 lg:justify-end lg:px-6">
          <div role="status" className="flex max-w-md items-start gap-2 rounded-md border border-line bg-surface px-4 py-3 text-sm text-ink-strong shadow-[0_8px_30px_rgba(0,0,0,.5)]">
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-info" />
            {toast}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Barra de título ---------------- */
function TitleBar({ onPalette }: { onPalette: () => void }) {
  const { rubro, setRubro, role, setRole, online, setOnline, compact, setCompact, biz, notify, log } = useDemo();
  const changeRubro = (r: Rubro) => {
    setRubro(r);
    notify(`Demo cambiada a ${RUBRO_LABEL[r]}`);
    log("info", `Rubro activo: ${RUBRO_LABEL[r]} · ${r}.json cargado`);
  };
  const changeRole = (r: Role) => {
    setRole(r);
    notify(r === "dueno" ? "Modo Dueño: ves ganancias, costos y mermas" : "Modo Cajero: ganancias ocultas y anular requiere clave");
    log("info", `Sesión iniciada como ${r === "dueno" ? "Dueño" : "Cajero"}`);
  };
  const toggleNet = () => {
    setOnline(!online);
    notify(online ? "Sin internet: la caja sigue vendiendo y guarda localmente" : "Conexión restablecida");
    log(online ? "warn" : "ok", online ? "Conexión perdida · modo offline activado" : "Conexión restablecida · SUNAT activo");
  };
  return (
    <header className="relative z-40 bg-titlebar text-[13px] lg:shrink-0">
      <div className="flex h-11 items-center gap-2 px-2 lg:h-[38px]">
        <Logo className="size-6 shrink-0" />
        <nav className="hidden items-center 2xl:flex" aria-label="Menú">
          {["Archivo", "Editar", "Selección", "Ver", "Ir", "Ejecutar", "Terminal", "Ayuda"].map((m) => (
            <span key={m} className="cursor-default rounded px-2 py-1 text-ink hover:bg-white/10">
              {m}
            </span>
          ))}
        </nav>
        <span className="min-w-0 truncate font-semibold text-ink-strong lg:hidden">
          atla<span className="text-atlaz">z</span> <span className="font-normal text-ink-soft">· {biz.business.name}</span>
        </span>

        <button
          onClick={onPalette}
          className="mx-auto hidden h-7 w-full min-w-0 max-w-md items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 text-ink-soft hover:bg-white/10 lg:flex"
          title="Paleta de comandos (Ctrl+Shift+P)"
        >
          <Search className="size-3.5 shrink-0" />
          <span className="truncate">atlaz-demo · {biz.business.name}</span>
          <kbd className="ml-auto hidden rounded bg-black/30 px-1.5 font-mono text-[11px] text-ink-soft xl:inline">Ctrl+Shift+P</kbd>
        </button>

        <div className="ml-auto hidden items-center gap-1.5 lg:flex">
          <Segmented<Rubro>
            size="sm"
            value={rubro}
            onChange={changeRubro}
            options={[
              { value: "ferreteria", label: "Ferretería", icon: <Hammer className="size-3.5" /> },
              { value: "gimnasio", label: "Gimnasio", icon: <Dumbbell className="size-3.5" /> },
              { value: "veterinaria", label: "Veterinaria", icon: <Dog className="size-3.5" /> },
            ]}
          />
          <Segmented<Role>
            size="sm"
            value={role}
            onChange={changeRole}
            options={[
              { value: "dueno", label: "Dueño", icon: <UserRound className="size-3.5" /> },
              { value: "cajero", label: "Cajero", icon: <Lock className="size-3.5" /> },
            ]}
          />
        </div>
        <button
          onClick={toggleNet}
          className={cn(
            "ml-auto inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ring-1 lg:ml-0 lg:h-7",
            online ? "bg-ok/10 text-ok ring-ok/30" : "bg-warn/15 text-warn-text ring-warn/40",
          )}
          title="Simular conexión a internet"
        >
          {online ? <Wifi className="size-3.5" /> : <CloudOff className="size-3.5" />}
          <span className="hidden xl:inline">{online ? "En línea • SUNAT Activo" : "Modo Sin Internet • Guardado Local"}</span>
          <span className="xl:hidden">{online ? "En línea" : "Offline"}</span>
        </button>
        <button
          onClick={() => setCompact(!compact)}
          className={cn("hidden h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold ring-1 lg:inline-flex", compact ? "bg-accent text-white ring-accent" : "text-ink-soft ring-white/15 hover:bg-white/10")}
          title="Modo grabación / pantalla dividida"
          aria-pressed={compact}
        >
          {compact ? <Maximize2 className="size-3.5" /> : <Columns2 className="size-3.5" />}
          <span className="hidden 2xl:inline">{compact ? "Vista normal" : "Modo grabación"}</span>
        </button>
        <button onClick={onPalette} className="grid size-8 shrink-0 place-items-center rounded-md text-ink-soft hover:bg-white/10 lg:hidden" aria-label="Paleta de comandos">
          <Search className="size-4" />
        </button>
        <div className="hidden items-center xl:flex" aria-hidden="true">
          <span className="px-3 text-ink-soft">─</span>
          <span className="px-3 text-ink-soft">☐</span>
          <span className="px-3 text-ink-soft">✕</span>
        </div>
      </div>
      <div className="flex flex-col gap-2 border-t border-black/20 px-3 py-2 sm:flex-row lg:hidden">
        <Segmented<Rubro>
          stretch
          value={rubro}
          onChange={changeRubro}
          options={[
            { value: "ferreteria", label: "Ferretería" },
            { value: "gimnasio", label: "Gimnasio" },
            { value: "veterinaria", label: "Veterinaria" },
          ]}
        />
        <Segmented<Role>
          stretch
          value={role}
          onChange={changeRole}
          options={[
            { value: "dueno", label: "Dueño", icon: <UserRound className="size-3.5" /> },
            { value: "cajero", label: "Cajero", icon: <Lock className="size-3.5" /> },
          ]}
        />
      </div>
      {!online && <div className="bg-warn px-4 py-1 text-center text-xs font-semibold text-black lg:hidden">Sin internet: la caja sigue vendiendo y guarda localmente</div>}
    </header>
  );
}

/* ---------------- Barra de actividad ---------------- */
function ActivityBar() {
  const { view, setView, sidebar, setSidebar, resetDemo, notify, log } = useDemo();
  return (
    <aside className="hidden w-12 shrink-0 flex-col items-center justify-between bg-activity py-1 lg:flex" aria-label="Barra de actividad">
      <div className="flex flex-col">
        {MODULES.map((m, i) => (
          <button
            key={m.id}
            onClick={() => (view === m.id ? setSidebar(!sidebar) : setView(m.id))}
            title={`${m.label} (Ctrl+${i + 1})`}
            className={cn("grid h-12 w-12 place-items-center transition", view === m.id ? "text-ink-strong shadow-[inset_2px_0_0_0_var(--color-ink-strong)]" : "text-ink-faint hover:text-ink-strong")}
          >
            {m.icon}
          </button>
        ))}
      </div>
      <div className="flex flex-col">
        <button title="Cuenta: Atlaz" className="grid h-12 w-12 place-items-center text-ink-faint hover:text-ink-strong">
          <UserRound className="size-5" />
        </button>
        <button
          title="Reiniciar demo"
          onClick={() => {
            resetDemo();
            notify("Demo reiniciada con datos nuevos");
            log("info", "Demo reiniciada · datos de ejemplo recargados");
          }}
          className="grid h-12 w-12 place-items-center text-ink-faint hover:text-ink-strong"
        >
          <Settings className="size-5" />
        </button>
      </div>
    </aside>
  );
}

/* ---------------- Explorador ---------------- */
type SectionId = "modules" | "negocios" | "sesion" | "alertas";

function Explorer() {
  const { view, setView, rubro, setRubro, role, setRole, notify } = useDemo();
  const a = useAlerts();
  const [open, setOpen] = useState<Record<SectionId, boolean>>({ modules: true, negocios: true, sesion: true, alertas: true });
  const tsx = <span className="w-5 shrink-0 text-center font-mono text-[9px] font-bold text-[#519aba]">TSX</span>;
  const head = (id: SectionId, title: string) => (
    <button onClick={() => setOpen((o) => ({ ...o, [id]: !o[id] }))} className="flex h-6 w-full items-center gap-1 px-2 text-[11px] font-bold uppercase tracking-wide text-ink hover:bg-hover">
      {open[id] ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
      {title}
    </button>
  );
  return (
    <aside className="hidden w-60 shrink-0 flex-col overflow-y-auto border-r border-black/30 bg-surface lg:flex" aria-label="Explorador">
      <p className="flex h-9 shrink-0 items-center px-4 text-[11px] font-semibold uppercase tracking-wider text-ink-soft">Explorador</p>
      {head("modules", "atlaz-demo · src/modules")}
      {open.modules &&
        MODULES.map((m) => (
          <TreeItem key={m.id} active={view === m.id} onClick={() => setView(m.id)} icon={tsx}>
            {m.file}
          </TreeItem>
        ))}
      {head("negocios", "negocios")}
      {open.negocios &&
        (["ferreteria", "gimnasio", "veterinaria"] as Rubro[]).map((r) => (
          <TreeItem
            key={r}
            active={rubro === r}
            onClick={() => {
              setRubro(r);
              notify(`Demo cambiada a ${RUBRO_LABEL[r]}`);
            }}
            icon={<FileJson className="size-3.5 shrink-0 text-[#cbcb41]" />}
          >
            {r}.json
          </TreeItem>
        ))}
      {head("sesion", "sesión")}
      {open.sesion &&
        (["dueno", "cajero"] as Role[]).map((r) => (
          <TreeItem key={r} active={role === r} onClick={() => setRole(r)} icon={<span className="w-5 shrink-0 text-center font-mono text-[9px] font-bold text-[#e37933]">ENV</span>}>
            rol.{r === "dueno" ? "dueño" : "cajero"}
          </TreeItem>
        ))}
      {head("alertas", "problemas")}
      {open.alertas && (
        <>
          <TreeItem onClick={() => setView("inventario")} icon={<CircleX className="size-3.5 shrink-0 text-err" />} right={a.critical.length}>
            Stock crítico
          </TreeItem>
          <TreeItem onClick={() => setView("inventario")} icon={<AlertTriangle className="size-3.5 shrink-0 text-warn" />} right={a.low.length}>
            Stock bajo
          </TreeItem>
          <TreeItem onClick={() => setView("clientes")} icon={<CircleX className="size-3.5 shrink-0 text-err" />} right={a.overdue.length}>
            {RUBRO_COPY[rubro].clients}: vencidos
          </TreeItem>
          <TreeItem onClick={() => setView("inventario")} icon={<Wallet className="size-3.5 shrink-0 text-warn" />} right={money(a.debt)}>
            Por cobrar
          </TreeItem>
        </>
      )}
      <div className="mt-auto border-t border-line/60 p-3">
        <Signature className="text-[11px] text-ink-faint" />
      </div>
    </aside>
  );
}

function TreeItem({ active, onClick, icon, children, right }: { active?: boolean; onClick?: () => void; icon: React.ReactNode; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn("flex h-[22px] w-full shrink-0 items-center gap-1.5 pl-5 pr-3 text-left text-[13px]", active ? "bg-[#37373d] text-ink-strong outline outline-1 -outline-offset-1 outline-accent" : "text-ink hover:bg-hover")}
    >
      {icon}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {right !== undefined && <span className="text-[11px] text-ink-soft">{right}</span>}
    </button>
  );
}

/* ---------------- Pestañas ---------------- */
function Tabs() {
  const { view, setView } = useDemo();
  return (
    <div className="hidden h-9 shrink-0 overflow-x-auto bg-surface lg:flex" role="tablist">
      {MODULES.map((m) => (
        <button
          key={m.id}
          role="tab"
          aria-selected={view === m.id}
          onClick={() => setView(m.id)}
          className={cn(
            "flex h-full shrink-0 items-center gap-1.5 border-r border-black/30 px-3 text-[13px]",
            view === m.id ? "bg-canvas text-ink-strong shadow-[inset_0_1px_0_0_var(--color-accent)]" : "bg-surface-2 text-ink-soft hover:text-ink",
          )}
        >
          <span className="font-mono text-[9px] font-bold text-[#519aba]">TSX</span>
          {m.file}
          {view === m.id && <X className="size-3.5 text-ink-soft" aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}

/* ---------------- Números de línea ---------------- */
function Gutter({ compact }: { compact: boolean }) {
  if (compact) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 hidden w-14 select-none overflow-hidden pt-5 text-right font-mono text-[12px] leading-[22px] text-[#6e7681] lg:block">
      {Array.from({ length: 420 }, (_, i) => (
        <div key={i} className="pr-4">
          {i + 1}
        </div>
      ))}
    </div>
  );
}

/* ---------------- Panel: Problemas y Terminal ---------------- */
function Panel({ onClose }: { onClose: () => void }) {
  const { logs, setView } = useDemo();
  const a = useAlerts();
  const [tab, setTab] = useState<"terminal" | "problemas">("terminal");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [logs, tab]);
  const color = { info: "text-syn-var", ok: "text-ok", warn: "text-warn-text", err: "text-err-text" } as const;
  const sym = { info: "ℹ", ok: "✓", warn: "⚠", err: "✗" } as const;
  const problems = [
    ...a.critical.map((p) => ({ k: `c${p.id}`, lvl: "err" as const, txt: `Stock crítico: ${p.name} (quedan ${p.stock}, mínimo ${p.minStock})`, go: "inventario" as View })),
    ...a.overdue.map(({ c, days }) => ({ k: `o${c.id}`, lvl: "err" as const, txt: `${c.name}: vencido hace ${Math.abs(days)} día(s)${c.balance > 0 ? ` · debe ${money(c.balance)}` : ""}`, go: "clientes" as View })),
    ...a.low.map((p) => ({ k: `l${p.id}`, lvl: "warn" as const, txt: `Stock bajo: ${p.name} (quedan ${p.stock}, mínimo ${p.minStock})`, go: "inventario" as View })),
    ...a.soon.map(({ c, days }) => ({ k: `s${c.id}`, lvl: "warn" as const, txt: `${c.name}: ${c.balance > 0 ? `debe ${money(c.balance)}` : `vence en ${days} día(s)`}`, go: "clientes" as View })),
  ];
  return (
    <section className="hidden h-48 shrink-0 flex-col border-t border-line bg-canvas lg:flex" aria-label="Panel">
      <div className="flex h-9 shrink-0 items-center gap-5 px-4 text-[11px] font-semibold uppercase tracking-wide">
        <button onClick={() => setTab("problemas")} className={cn("flex h-full items-center gap-1.5", tab === "problemas" ? "text-ink-strong shadow-[inset_0_-1px_0_0_var(--color-ink-strong)]" : "text-ink-soft hover:text-ink")}>
          Problemas <span className="rounded-full bg-[#4d4d4d] px-1.5 text-[10px] text-ink-strong">{problems.length}</span>
        </button>
        <button onClick={() => setTab("terminal")} className={cn("flex h-full items-center", tab === "terminal" ? "text-ink-strong shadow-[inset_0_-1px_0_0_var(--color-ink-strong)]" : "text-ink-soft hover:text-ink")}>
          Terminal
        </button>
        <span className="ml-auto flex items-center gap-2 normal-case tracking-normal text-ink-soft">
          <SquareTerminal className="size-3.5" /> atlaz
          <button onClick={onClose} className="rounded p-0.5 hover:bg-hover hover:text-ink-strong" title="Ocultar panel (Ctrl+J)" aria-label="Ocultar panel">
            <X className="size-3.5" />
          </button>
        </span>
      </div>
      <div ref={box} className="min-h-0 flex-1 overflow-y-auto px-4 pb-2 font-mono text-[12.5px] leading-[20px]">
        {tab === "terminal" ? (
          <>
            {logs.map((l) => (
              <div key={l.id} className="whitespace-pre-wrap">
                <span className="text-ink-faint">[{new Date(l.t).toLocaleTimeString("es-PE", { hour12: false })}]</span> <span className={color[l.level]}>{sym[l.level]}</span>{" "}
                <span className={l.level === "info" ? "text-ink" : color[l.level]}>{l.msg}</span>
              </div>
            ))}
            <div>
              <span className="text-ok">PS</span> <span className="text-syn-var">C:\atlaz-demo</span>
              <span className="text-ink">&gt; </span>
              <span className="inline-block h-[14px] w-[7px] translate-y-[2px] bg-ink motion-safe:animate-pulse" />
            </div>
          </>
        ) : (
          problems.map((p) => (
            <button key={p.k} onClick={() => setView(p.go)} className="flex w-full items-center gap-2 rounded px-1 text-left hover:bg-hover">
              {p.lvl === "err" ? <CircleX className="size-3.5 shrink-0 text-err" /> : <AlertTriangle className="size-3.5 shrink-0 text-warn" />}
              <span className="text-ink">{p.txt}</span>
            </button>
          ))
        )}
      </div>
    </section>
  );
}

/* ---------------- Barra de estado ---------------- */
function StatusBar() {
  const { online, setOnline, role, setRole, rubro, biz, syncQueue, notify, panel, setPanel, log } = useDemo();
  const a = useAlerts();
  const pending = biz.receipts.filter((r) => r.status === "pendiente").length;
  const [syncing, setSyncing] = useState(false);
  const item = "flex h-full items-center gap-1 px-2 hover:bg-white/15";
  return (
    <footer className={cn("hidden h-6 shrink-0 items-center justify-between text-[12px] text-white lg:flex", online ? "bg-accent" : "bg-[#cc6633]")}>
      <div className="flex h-full items-center">
        <span className="flex h-full items-center bg-[#16825d] px-2.5" title="Atlaz">
          <Logo className="size-3.5" />
        </span>
        <span className={item} title="Rama">
          <GitBranch className="size-3.5" /> main
        </span>
        <button
          className={item}
          title={pending ? "Sincronizar con SUNAT" : "Todo sincronizado"}
          onClick={async () => {
            if (!online || !pending) return;
            setSyncing(true);
            const n = await syncQueue();
            setSyncing(false);
            notify(`${n} comprobante(s) enviados a SUNAT ✓`);
          }}
        >
          <RefreshCw className={cn("size-3.5", syncing && "animate-spin")} /> {pending ? `${pending}↑` : <CheckCheck className="size-3.5" />}
        </button>
        <button className={item} title="Problemas (Ctrl+J)" onClick={() => setPanel(!panel)}>
          <CircleX className="size-3.5" /> {a.errors} <AlertTriangle className="ml-1 size-3.5" /> {a.warnings}
        </button>
      </div>
      <div className="flex h-full items-center">
        <button className={item} title="Cambiar rol" onClick={() => setRole(role === "dueno" ? "cajero" : "dueno")}>
          {role === "dueno" ? <UserRound className="size-3.5" /> : <Lock className="size-3.5" />} {role === "dueno" ? "Dueño" : "Cajero"}
        </button>
        <span className={item}>{RUBRO_LABEL[rubro]}</span>
        <button
          className={item}
          title="Simular conexión"
          onClick={() => {
            setOnline(!online);
            log(online ? "warn" : "ok", online ? "Conexión perdida · modo offline activado" : "Conexión restablecida · SUNAT activo");
          }}
        >
          {online ? <Wifi className="size-3.5" /> : <CloudOff className="size-3.5" />} {online ? "SUNAT Activo" : "Guardado Local"}
        </button>
        <span className={item}>UTF-8</span>
        <span className={item}>
          <span className="font-mono">{"{ }"}</span> TypeScript React
        </span>
        <span className={item} title="Notificaciones">
          <Bell className="size-3.5" />
        </span>
      </div>
    </footer>
  );
}

/* ---------------- Paleta de comandos ---------------- */
function CommandPalette({ onClose }: { onClose: () => void }) {
  const d = useDemo();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const commands = [
    ...MODULES.map((m, i) => ({ id: `go-${m.id}`, label: `Ir a: ${m.label}`, hint: `Ctrl+${i + 1}`, run: () => d.setView(m.id) })),
    ...(["ferreteria", "gimnasio", "veterinaria"] as Rubro[]).map((r) => ({ id: `r-${r}`, label: `Rubro: ${RUBRO_LABEL[r]}`, hint: `${r}.json`, run: () => d.setRubro(r) })),
    { id: "role-d", label: "Rol: Dueño", hint: "ver ganancias", run: () => d.setRole("dueno") },
    { id: "role-c", label: "Rol: Cajero", hint: "ocultar ganancias", run: () => d.setRole("cajero") },
    { id: "net", label: d.online ? "Red: Simular sin internet" : "Red: Volver a conectar", hint: "offline", run: () => d.setOnline(!d.online) },
    { id: "rec", label: d.compact ? "Vista: Salir de modo grabación" : "Vista: Modo grabación / pantalla dividida", hint: "", run: () => d.setCompact(!d.compact) },
    { id: "panel", label: "Ver: Mostrar u ocultar terminal", hint: "Ctrl+J", run: () => d.setPanel(!d.panel) },
    { id: "side", label: "Ver: Mostrar u ocultar explorador", hint: "Ctrl+B", run: () => d.setSidebar(!d.sidebar) },
    { id: "reset", label: "Demo: Reiniciar datos de ejemplo", hint: "", run: () => d.resetDemo() },
  ];
  const term = q.replace(/^>\s*/, "").toLowerCase();
  const list = commands.filter((c) => c.label.toLowerCase().includes(term));
  const run = (i: number) => {
    const c = list[i];
    if (!c) return;
    c.run();
    d.log("info", `Comando ejecutado: ${c.label}`);
    onClose();
  };
  return (
    <div className="fixed inset-0 z-[90] flex justify-center bg-black/30 px-3 pt-14 lg:pt-12" onClick={onClose}>
      <div className="h-fit w-full max-w-xl overflow-hidden rounded-md border border-line bg-surface shadow-[0_8px_40px_rgba(0,0,0,.6)]" onClick={(e) => e.stopPropagation()}>
        <div className="p-1.5">
          <input
            id="palette"
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setIdx((i) => Math.min(i + 1, list.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setIdx((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter") run(idx);
              else if (e.key === "Escape") onClose();
            }}
            placeholder="> Escribe un comando (rubro, cajero, caja…)"
            className="h-8 w-full rounded border border-accent bg-input px-2 text-[13px] text-ink-strong outline-none placeholder:text-ink-faint"
          />
        </div>
        <ul className="max-h-80 overflow-y-auto pb-1.5">
          {list.map((c, i) => (
            <li key={c.id}>
              <button onMouseEnter={() => setIdx(i)} onClick={() => run(i)} className={cn("flex h-7 w-full items-center justify-between px-3 text-left text-[13px]", i === idx ? "bg-[#04395e] text-ink-strong" : "text-ink")}>
                <span className="truncate">{c.label}</span>
                {c.hint && <span className="ml-3 shrink-0 font-mono text-[11px] text-ink-soft">{c.hint}</span>}
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="px-3 py-2 text-[13px] text-ink-soft">No hay comandos con ese nombre</li>}
        </ul>
      </div>
    </div>
  );
}
