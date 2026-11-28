import { hashString, seeded } from "@/lib/utils";

/**
 * QR visual de demostración (deterministico a partir del texto).
 * En producción usa la cadena oficial del CPE con una librería como `qrcode`.
 */
export function Qr({ value, size = 132 }: { value: string; size?: number }) {
  const n = 25;
  const r = seeded(hashString(value));
  const cells: { x: number; y: number }[] = [];
  const isFinder = (x: number, y: number) =>
    [
      [0, 0],
      [n - 7, 0],
      [0, n - 7],
    ].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (isFinder(x, y)) continue;
      if (r() < 0.5) cells.push({ x, y });
    }
  const finder = (fx: number, fy: number) => (
    <g key={`${fx}-${fy}`}>
      <rect x={fx} y={fy} width={7} height={7} fill="#0A0A0B" />
      <rect x={fx + 1} y={fy + 1} width={5} height={5} fill="#fff" />
      <rect x={fx + 2} y={fy + 2} width={3} height={3} fill="#0A0A0B" />
    </g>
  );
  return (
    <svg viewBox={`-1 -1 ${n + 2} ${n + 2}`} width={size} height={size} shapeRendering="crispEdges" aria-label="Código QR del comprobante">
      <rect x={-1} y={-1} width={n + 2} height={n + 2} fill="#fff" />
      {cells.map((c) => (
        <rect key={`${c.x}-${c.y}`} x={c.x} y={c.y} width={1.02} height={1.02} fill="#0A0A0B" />
      ))}
      {finder(0, 0)}
      {finder(n - 7, 0)}
      {finder(0, n - 7)}
    </svg>
  );
}
