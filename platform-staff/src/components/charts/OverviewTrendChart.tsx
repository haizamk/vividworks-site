// pragma: allowlist secret
export type TrendPoint = {
  date: string;
  label: string;
  count: number;
};

export type OverviewTrendChartProps = {
  points: TrendPoint[];
  tone?: "emerald" | "cyan";
  seriesLabel: string;
};

export function OverviewTrendChart({
  points,
  tone = "emerald",
  seriesLabel,
}: OverviewTrendChartProps) {
  if (points.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-slate-400/20 bg-[#0B1324]/60 px-4 text-center text-xs text-slate-400">
        Tiada data tempoh ini untuk dipaparkan.
      </div>
    );
  }

  const total = points.reduce((sum, pt) => sum + pt.count, 0);
  const maxVal = Math.max(1, ...points.map((pt) => pt.count));
  const yMax = Math.max(2, Math.ceil(maxVal / 2) * 2);

  const width = 640;
  const height = 210;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const stepX = points.length > 1 ? plotW / (points.length - 1) : 0;

  const coords = points.map((pt, idx) => {
    const x = points.length > 1 ? padLeft + idx * stepX : padLeft + plotW / 2;
    const y = padTop + plotH - (pt.count / yMax) * plotH;
    return { x, y, ...pt };
  });

  const linePath = coords
    .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : "";

  const strokeColor = tone === "cyan" ? "#22D3EE" : "#34D399";
  const fillTop = tone === "cyan" ? "rgba(34, 211, 238, 0.25)" : "rgba(52, 211, 153, 0.25)";
  const fillBottom = tone === "cyan" ? "rgba(34, 211, 238, 0.0)" : "rgba(52, 211, 153, 0.0)";
  const gradId = `overview-grad-${tone}`;

  const yTicks = [0, Math.round(yMax / 2), yMax];
  const xLabelIndices = Array.from(
    new Set([0, Math.floor((points.length - 1) / 2), points.length - 1]),
  );

  return (
    <div className="space-y-2">
      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Carta ${seriesLabel} (${total} jumlah dalam tempoh dipilih)`}
          className="h-52 w-full"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={fillTop} />
              <stop offset="100%" stopColor={fillBottom} />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => {
            const y = padTop + plotH - (tick / yMax) * plotH;
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="rgba(148,163,184,0.14)"
                  strokeDasharray="3 4"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {areaPath ? <path d={areaPath} fill={`url(#${gradId})`} /> : null}

          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {coords.map((c) => (
            <circle
              key={c.date}
              cx={c.x}
              cy={c.y}
              r={c.count > 0 ? 3.5 : 2}
              fill={c.count > 0 ? strokeColor : "#1E293B"}
              stroke={strokeColor}
              strokeWidth="1.25"
            >
              <title>{`${c.label}: ${c.count}`}</title>
            </circle>
          ))}

          {xLabelIndices.map((idx) => {
            const c = coords[idx];
            if (!c) return null;
            return (
              <text
                key={c.date}
                x={c.x}
                y={height - 8}
                textAnchor={idx === 0 ? "start" : idx === points.length - 1 ? "end" : "middle"}
                fill="#94A3B8"
                fontSize="10"
              >
                {c.label}
              </text>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
        <span className="inline-flex items-center gap-2">
          <span
            className="size-2.5 rounded-full"
            style={{ backgroundColor: strokeColor }}
            aria-hidden="true"
          />
          <span>
            {seriesLabel}: <strong className="vw-tabular-nums text-slate-100">{total}</strong> rekod baharu
          </span>
        </span>
        {total === 0 ? (
          <span className="text-[11px] text-slate-500">
            Tiada pendaftaran baharu dalam tempoh ini.
          </span>
        ) : null}
      </div>
    </div>
  );
}
