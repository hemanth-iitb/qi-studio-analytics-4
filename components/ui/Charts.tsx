"use client";
import {
  BarChart as ReBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, PieChart, Pie, LineChart, Line, Area,
  AreaChart, ReferenceLine, Legend, ComposedChart,
} from "recharts";

const TICK = { fontSize: 10, fill: "#94a3b8", fontFamily: "Poppins" };
const TOOLTIP_STYLE = { fontSize: 11, fontFamily: "Poppins", border: "1px solid #e2e8f0", borderRadius: 8, boxShadow: "0 4px 12px rgba(0,0,0,0.08)" };

// ── BarChart ──────────────────────────────────────────────────────────────────
interface BarChartProps {
  labels: string[];
  datasets: { values: number[]; color: string; name: string }[];
  height?: number;
  currency?: boolean;
  stacked?: boolean;
}
export function BarChart({ labels, datasets, height = 180, currency = false, stacked = false }: BarChartProps) {
  const data = labels.map((label, i) => {
    const entry: Record<string, string | number> = { label };
    datasets.forEach((ds) => { entry[ds.name] = ds.values[i] ?? 0; });
    return entry;
  });
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ReBarChart data={data} barGap={2}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="label" tick={TICK} axisLine={false} tickLine={false} />
        <YAxis tick={TICK} axisLine={false} tickLine={false} tickFormatter={(v) => currency ? `$${v}` : v} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [currency ? `$${v.toFixed(2)}` : v, ""]} />
        {datasets.map((ds) => (
          <Bar key={ds.name} dataKey={ds.name} fill={ds.color} stackId={stacked ? "s" : undefined}
            radius={stacked ? [0,0,0,0] : [3,3,0,0]} maxBarSize={36} />
        ))}
      </ReBarChart>
    </ResponsiveContainer>
  );
}

// ── LineChart ─────────────────────────────────────────────────────────────────
interface LineChartProps {
  labels: string[];
  datasets: { values: number[]; color: string; name: string; dashed?: boolean }[];
  height?: number;
  currency?: boolean;
  area?: boolean;
  referenceValue?: number;
  referenceLabel?: string;
}
export function TrendChart({ labels, datasets, height = 180, currency = false, area = false, referenceValue, referenceLabel }: LineChartProps) {
  const data = labels.map((label, i) => {
    const entry: Record<string, string | number> = { label };
    datasets.forEach((ds) => { entry[ds.name] = ds.values[i] ?? 0; });
    return entry;
  });
  const Chart = area ? AreaChart : LineChart;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <Chart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="label" tick={TICK} axisLine={false} tickLine={false} />
        <YAxis tick={TICK} axisLine={false} tickLine={false} tickFormatter={(v) => currency ? `$${v}` : v} />
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [currency ? `$${v.toFixed(3)}` : v.toFixed(1), ""]} />
        {referenceValue !== undefined && (
          <ReferenceLine y={referenceValue} stroke="#ef4444" strokeDasharray="4 2"
            label={{ value: referenceLabel ?? "", position: "right", fontSize: 10, fill: "#ef4444" }} />
        )}
        {datasets.map((ds) =>
          area ? (
            <Area key={ds.name} type="monotone" dataKey={ds.name} stroke={ds.color} fill={ds.color + "18"}
              strokeWidth={2} dot={false} strokeDasharray={ds.dashed ? "4 2" : undefined} />
          ) : (
            <Line key={ds.name} type="monotone" dataKey={ds.name} stroke={ds.color}
              strokeWidth={2} dot={false} strokeDasharray={ds.dashed ? "4 2" : undefined} />
          )
        )}
      </Chart>
    </ResponsiveContainer>
  );
}

// ── Donut ─────────────────────────────────────────────────────────────────────
interface DonutSegment { label: string; value: number; color: string }
interface DonutProps { segments: DonutSegment[]; size?: number; centerLabel?: string }
export function Donut({ segments, size = 120, centerLabel }: DonutProps) {
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <PieChart width={size} height={size}>
        <Pie data={segments} dataKey="value" cx="50%" cy="50%" innerRadius="55%" outerRadius="80%" paddingAngle={2}>
          {segments.map((s, i) => <Cell key={i} fill={s.color} />)}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v: number) => [`$${Number(v).toFixed(2)}`, ""]} />
      </PieChart>
      {centerLabel && (
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: 10, color: "#64748b", fontWeight: 600 }}>{centerLabel}</span>
        </div>
      )}
    </div>
  );
}

// ── HBar ─────────────────────────────────────────────────────────────────────
interface HBarProps {
  label: string;
  value: number;
  max: number;
  color?: string;
  suffix?: string;
  prefix?: string;
  avatar?: string;
  sublabel?: string;
  onClick?: () => void;
}
export function HBar({ label, value, max, color = "#1a6ef5", suffix = "", prefix = "", avatar, sublabel, onClick }: HBarProps) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className={`flex items-center gap-3 mb-2.5 ${onClick ? "cursor-pointer hover:bg-slate-50 rounded-lg px-1 -mx-1 py-0.5 transition-colors" : ""}`} onClick={onClick}>
      {avatar && (
        <div className="w-7 h-7 rounded-full bg-blue-50 flex items-center justify-center text-xs font-bold text-blue-800 shrink-0">{avatar}</div>
      )}
      <div style={{ width: avatar ? 150 : 120 }} className="shrink-0">
        <div className="text-xs text-slate-600 truncate">{label}</div>
        {sublabel && <div className="text-[10px] text-slate-400">{sublabel}</div>}
      </div>
      <div className="flex-1 bg-slate-100 rounded-sm h-1.5">
        <div className="h-1.5 rounded-sm transition-all duration-300" style={{ width: `${pct}%`, background: color }} />
      </div>
      <div className="text-xs font-semibold text-slate-700 text-right shrink-0 w-14">
        {prefix}{typeof value === "number" && !Number.isInteger(value) ? value.toFixed(2) : value.toLocaleString()}{suffix}
      </div>
    </div>
  );
}

// ── StatRow (inline metric pair) ──────────────────────────────────────────────
interface StatRowProps {
  items: { label: string; value: string | number; color?: string; sub?: string }[];
}
export function StatRow({ items }: StatRowProps) {
  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
      {items.map((item, i) => (
        <div key={i} className="bg-slate-50 rounded-xl p-3 text-center">
          <div className="text-lg font-bold" style={{ color: item.color ?? "#0f172a" }}>{item.value}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">{item.label}</div>
          {item.sub && <div className="text-[10px] text-slate-500 mt-0.5 font-medium">{item.sub}</div>}
        </div>
      ))}
    </div>
  );
}

// ── PercentileBar ─────────────────────────────────────────────────────────────
interface PercentileBarProps {
  p50: number; p75: number; p90: number; p95: number; p99: number;
  unit?: string; threshold?: number;
}
export function PercentileBar({ p50, p75, p90, p95, p99, unit = "s", threshold }: PercentileBarProps) {
  const max = p99 * 1.1;
  const bars = [
    { label: "P50", value: p50, color: "#16a34a" },
    { label: "P75", value: p75, color: "#00897b" },
    { label: "P90", value: p90, color: "#f59e0b" },
    { label: "P95", value: p95, color: "#ef4444" },
    { label: "P99", value: p99, color: "#7c3aed" },
  ];
  return (
    <div className="space-y-2">
      {bars.map(b => (
        <div key={b.label} className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-500 w-8">{b.label}</span>
          <div className="flex-1 bg-slate-100 rounded-sm h-2 relative">
            <div className="h-2 rounded-sm transition-all" style={{ width: `${(b.value/max)*100}%`, background: b.color }} />
            {threshold && b.value > threshold && (
              <span className="absolute right-0 top-0 text-[9px] text-red-500">⚠</span>
            )}
          </div>
          <span className="text-xs font-bold text-slate-700 w-12 text-right" style={{ color: threshold && b.value > threshold ? "#ef4444" : b.color }}>
            {b.value}{unit}
          </span>
        </div>
      ))}
      {threshold && <p className="text-[10px] text-red-500 mt-1">⚠ Threshold: {threshold}{unit}</p>}
    </div>
  );
}

// ── ComboChart (bar + line) ───────────────────────────────────────────────────
interface ComboChartProps {
  labels: string[];
  bars: { name: string; values: number[]; color: string };
  line: { name: string; values: number[]; color: string };
  height?: number;
  barCurrency?: boolean;
}
export function ComboChart({ labels, bars, line, height = 180, barCurrency = false }: ComboChartProps) {
  const data = labels.map((label, i) => ({
    label,
    [bars.name]: bars.values[i] ?? 0,
    [line.name]: line.values[i] ?? 0,
  }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
        <XAxis dataKey="label" tick={TICK} axisLine={false} tickLine={false} />
        <YAxis yAxisId="left" tick={TICK} axisLine={false} tickLine={false} tickFormatter={v => barCurrency ? `$${v}` : v} />
        <YAxis yAxisId="right" orientation="right" tick={TICK} axisLine={false} tickLine={false} tickFormatter={v => `${v}s`} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Bar yAxisId="left" dataKey={bars.name} fill={bars.color} radius={[3,3,0,0]} maxBarSize={32} opacity={0.85} />
        <Line yAxisId="right" type="monotone" dataKey={line.name} stroke={line.color} strokeWidth={2} dot={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

// ── MiniSparkline (tiny inline trend) ────────────────────────────────────────
interface MiniSparklineProps { values: number[]; color?: string; height?: number }
export function MiniSparkline({ values, color = "#1a6ef5", height = 32 }: MiniSparklineProps) {
  const data = values.map((v, i) => ({ i, v }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <Area type="monotone" dataKey="v" stroke={color} fill={color + "20"} strokeWidth={1.5} dot={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
