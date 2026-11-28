/**
 * Single-series daily bar chart (server-rendered SVG).
 * One series → no legend; the card title names it. Native <title> tooltips per bar + hover highlight.
 */
type Point = { date: string; value: number };

function niceMax(v: number) {
  if (v <= 5) return 5;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

function barPath(x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

const fmtDay = (d: string) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

export default function DailyBars({ data, unit }: { data: Point[]; unit: string }) {
  const W = 640;
  const H = 180;
  const padL = 34;
  const padB = 24;
  const padT = 8;
  const plotW = W - padL - 4;
  const plotH = H - padB - padT;
  const max = niceMax(Math.max(1, ...data.map((d) => d.value)));
  const slot = plotW / Math.max(1, data.length);
  const gap = Math.min(2, slot * 0.2);
  const bw = Math.max(1, slot - gap);
  const ticks = [0, max / 2, max];
  const labelIdx = new Set([0, Math.floor((data.length - 1) / 2), data.length - 1]);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="daily-bars" role="img" aria-label={`${unit} per day`}>
      {ticks.map((t) => {
        const y = padT + plotH - (t / max) * plotH;
        return (
          <g key={t}>
            <line x1={padL} x2={W} y1={y} y2={y} className="grid" />
            <text x={padL - 6} y={y + 4} textAnchor="end" className="axis">
              {Number.isInteger(t) ? t : t.toFixed(1)}
            </text>
          </g>
        );
      })}
      {data.map((d, i) => {
        const h = (d.value / max) * plotH;
        const x = padL + i * slot + gap / 2;
        return (
          <g key={d.date} className="bar-g">
            <rect x={padL + i * slot} y={padT} width={slot} height={plotH} className="hit" />
            {d.value > 0 && <path d={barPath(x, padT + plotH - h, bw, h, 4)} className="bar" />}
            <title>
              {fmtDay(d.date)}: {d.value} {unit}
            </title>
            {labelIdx.has(i) && (
              <text x={padL + i * slot + slot / 2} y={H - 6} textAnchor="middle" className="axis">
                {fmtDay(d.date)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
