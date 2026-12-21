import { css, PALETTE } from "@/lib/deck/theme";

/**
 * Hand-rolled inline SVG for the preview.
 *
 * No chart library on purpose: the preview only ever draws these four shapes,
 * and a dependency here would ship to the browser on every dashboard page for
 * no gain. The .pptx uses native PowerPoint charts instead — this is a picture
 * of the same numbers, not the deliverable.
 */

type Series = { name: string; values: number[]; color: string };

export function LineChart({
  w,
  h,
  labels,
  series,
  labelSize = 16,
}: {
  w: number;
  h: number;
  labels: string[];
  series: Series[];
  labelSize?: number;
}) {
  const padLeft = 64;
  const padRight = 16;
  const padTop = 12;
  const labelBand = 150;
  const plotW = w - padLeft - padRight;
  const plotH = h - padTop - labelBand;

  const xAt = (i: number) =>
    padLeft + (labels.length <= 1 ? plotW / 2 : (i / (labels.length - 1)) * plotW);
  const yAt = (v: number) => padTop + plotH - (Math.max(0, Math.min(100, v)) / 100) * plotH;

  const ticks = [0, 20, 40, 60, 80, 100];

  return (
    <svg width={w} height={h} role="img" aria-label="Line chart">
      {ticks.map((t) => (
        <g key={t}>
          <line
            x1={padLeft}
            x2={w - padRight}
            y1={yAt(t)}
            y2={yAt(t)}
            stroke={css(PALETTE.gridLine)}
            strokeWidth={1}
          />
          <text
            x={padLeft - 10}
            y={yAt(t) + 6}
            textAnchor="end"
            fontSize={labelSize}
            fill={css(PALETTE.inkNavy)}
          >
            {t}%
          </text>
        </g>
      ))}

      {series.map((s) => (
        <g key={s.name}>
          <polyline
            fill="none"
            stroke={css(s.color)}
            strokeWidth={3}
            strokeLinejoin="round"
            points={s.values.map((v, i) => `${xAt(i)},${yAt(v)}`).join(" ")}
          />
          {s.values.map((v, i) => (
            <circle key={i} cx={xAt(i)} cy={yAt(v)} r={5} fill={css(s.color)} />
          ))}
        </g>
      ))}

      {labels.map((label, i) => (
        <text
          key={`${label}-${i}`}
          x={xAt(i)}
          y={padTop + plotH + 18}
          fontSize={labelSize}
          fill={css(PALETTE.inkNavy)}
          textAnchor="end"
          transform={`rotate(-45 ${xAt(i)} ${padTop + plotH + 18})`}
        >
          {label}
        </text>
      ))}
    </svg>
  );
}

export function ColumnChart({
  w,
  h,
  labels,
  values,
}: {
  w: number;
  h: number;
  labels: string[];
  values: number[];
}) {
  const padLeft = 72;
  const padRight = 16;
  const padTop = 16;
  const labelBand = 150;
  const plotW = w - padLeft - padRight;
  const plotH = h - padTop - labelBand;
  const max = Math.max(1, ...values);
  const step = plotW / Math.max(1, values.length);
  const barW = step * 0.62;

  return (
    <svg width={w} height={h} role="img" aria-label="Column chart">
      {[0, 0.25, 0.5, 0.75, 1].map((f) => (
        <g key={f}>
          <line
            x1={padLeft}
            x2={w - padRight}
            y1={padTop + plotH - f * plotH}
            y2={padTop + plotH - f * plotH}
            stroke={css(PALETTE.gridLine)}
            strokeWidth={1}
          />
          <text
            x={padLeft - 10}
            y={padTop + plotH - f * plotH + 6}
            textAnchor="end"
            fontSize={16}
            fill={css(PALETTE.inkNavy)}
          >
            {Math.round(max * f)}
          </text>
        </g>
      ))}

      {values.map((v, i) => {
        const barH = (v / max) * plotH;
        const x = padLeft + i * step + (step - barW) / 2;
        return (
          <g key={i}>
            <rect x={x} y={padTop + plotH - barH} width={barW} height={barH} fill={css(PALETTE.brightRed)} />
            <text
              x={x + barW / 2}
              y={padTop + plotH - barH + 22}
              textAnchor="middle"
              fontSize={17}
              fontWeight={700}
              fill="#ffffff"
            >
              {v}
            </text>
            <text
              x={x + barW / 2}
              y={padTop + plotH + 18}
              textAnchor="end"
              fontSize={16}
              fill={css(PALETTE.inkNavy)}
              transform={`rotate(-45 ${x + barW / 2} ${padTop + plotH + 18})`}
            >
              {labels[i]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function Donut({
  size,
  values,
  colors,
  hole = 0.48,
}: {
  size: number;
  values: number[];
  colors: string[];
  hole?: number;
}) {
  const total = values.reduce((a, b) => a + b, 0);
  const r = size / 2;
  const stroke = r * (1 - hole);
  const radius = r - stroke / 2;
  const circumference = 2 * Math.PI * radius;

  if (total === 0) {
    return (
      <svg width={size} height={size} role="img" aria-label="Donut chart">
        <circle cx={r} cy={r} r={radius} fill="none" stroke={css(PALETTE.gridLine)} strokeWidth={stroke} />
      </svg>
    );
  }

  let offset = 0;
  return (
    <svg width={size} height={size} role="img" aria-label="Donut chart">
      <g transform={`rotate(-90 ${r} ${r})`}>
        {values.map((v, i) => {
          const length = (v / total) * circumference;
          const node = (
            <circle
              key={i}
              cx={r}
              cy={r}
              r={radius}
              fill="none"
              stroke={css(colors[i % colors.length])}
              strokeWidth={stroke}
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
            />
          );
          offset += length;
          return node;
        })}
      </g>
    </svg>
  );
}

/** Half-doughnut with a needle, matching the gauge cards in the source deck. */
/**
 * Half-ring gauges, in the deck's two flavours — the same pair the .pptx
 * builder draws. "needle": a full ring in the series colour with the value on
 * a needle, as on the school slides. "fill": the ring fills to the value over
 * a lavender track, as on the title card.
 */
export function Gauge({
  size,
  pct,
  color,
  style = "needle",
}: {
  size: number;
  pct: number;
  color: string;
  style?: "needle" | "fill";
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = size / 2;
  const stroke = size * 0.2;
  const radius = r - stroke / 2;
  const arc = Math.PI * radius;
  const angle = -90 + clamped * 1.8;
  const needle = (r - stroke) * 0.86;
  const h = size / 2;

  return (
    <svg width={size} height={h} viewBox={`0 0 ${size} ${h}`} role="img" aria-label="Gauge">
      <g transform={`rotate(180 ${r} ${h})`}>
        <circle
          cx={r}
          cy={h}
          r={radius}
          fill="none"
          stroke={css(style === "fill" ? PALETTE.gaugeTrack : color)}
          strokeWidth={stroke}
          strokeDasharray={`${arc} ${arc * 2}`}
          strokeLinecap="butt"
        />
        {style === "fill" ? (
          <circle
            cx={r}
            cy={h}
            r={radius}
            fill="none"
            stroke={css(color)}
            strokeWidth={stroke}
            strokeDasharray={`${(clamped / 100) * arc} ${arc * 2}`}
            strokeLinecap="butt"
          />
        ) : null}
      </g>
      {style === "fill" ? null : (
        <>
      <line
        x1={r}
        y1={h}
        x2={r + needle * Math.sin((angle * Math.PI) / 180)}
        y2={h - needle * Math.cos((angle * Math.PI) / 180)}
        stroke={css(color)}
        strokeWidth={5}
        strokeLinecap="round"
      />
      <circle cx={r} cy={h} r={7} fill={css(color)} />
        </>
      )}
    </svg>
  );
}
