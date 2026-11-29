/** Símbolo de Atlaz (la Z con la barra roja). */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-label="Atlaz" role="img">
      <rect width="64" height="64" rx="14" fill="#0A0A0B" />
      <g transform="translate(9 9) scale(0.885) translate(-6 -6)">
        <polygon fill="#FFFFFF" points="40,19 58,19 58,20 24,44 58,44 58,58 12,58 6,52 6,44 40,20" />
        <polygon fill="#F0303A" points="6,6 52,6 58,12 58,20 6,20" />
      </g>
    </svg>
  );
}

/** Firma discreta para pie de página y comprobantes. */
export function Signature({ className }: { className?: string }) {
  return (
    <p className={className}>
      Sistema desarrollado por <span className="font-semibold text-ink-strong">atla</span>
      <span className="font-semibold text-atlaz">z</span>
    </p>
  );
}
