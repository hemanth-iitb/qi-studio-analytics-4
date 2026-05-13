"use client";
import { clamp, PILL_CLASSES, type PillColor } from "@/lib/utils";

// ── MiniBar ──────────────────────────────────────────────────────────────────
interface MiniBarProps {
  pct: number;
  color?: string;
  height?: number;
}
export function MiniBar({ pct, color = "#1a6ef5", height = 6 }: MiniBarProps) {
  return (
    <div className="w-full rounded-sm bg-slate-100" style={{ height }}>
      <div
        className="rounded-sm transition-all duration-300"
        style={{ width: `${clamp(pct, 0, 100)}%`, height, background: color }}
      />
    </div>
  );
}

// ── Pill ─────────────────────────────────────────────────────────────────────
interface PillProps {
  color?: PillColor;
  size?: "xs" | "sm";
  children: React.ReactNode;
}
export function Pill({ color = "gray", size = "sm", children }: PillProps) {
  return (
    <span
      className={`inline-block rounded font-semibold ${PILL_CLASSES[color]} ${
        size === "xs" ? "text-[10px] px-1.5 py-px" : "text-xs px-2 py-0.5"
      }`}
    >
      {children}
    </span>
  );
}

// ── SectionHeader ─────────────────────────────────────────────────────────────
interface SectionHeaderProps {
  title: string;
  sub?: string;
  actions?: React.ReactNode;
}
export function SectionHeader({ title, sub, actions }: SectionHeaderProps) {
  return (
    <div className="flex items-start justify-between mb-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
      {actions && <div className="flex gap-2">{actions}</div>}
    </div>
  );
}

// ── Card ──────────────────────────────────────────────────────────────────────
interface CardProps {
  children: React.ReactNode;
  className?: string;
}
export function Card({ children, className = "" }: CardProps) {
  return (
    <div className={`bg-white border border-slate-200 rounded-xl p-4 ${className}`}>
      {children}
    </div>
  );
}

// ── Btn ───────────────────────────────────────────────────────────────────────
interface BtnProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "ghost" | "solid";
  color?: string;
  className?: string;
  disabled?: boolean;
}
export function Btn({ children, onClick, variant = "ghost", color = "#1a6ef5", className = "", disabled }: BtnProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`text-xs font-medium px-3 py-1.5 rounded-md transition-opacity hover:opacity-80 disabled:opacity-40 ${className}`}
      style={
        variant === "solid"
          ? { background: color, color: "#fff", border: "none" }
          : { background: "transparent", border: "1px solid #e2e8f0", color: "#64748b" }
      }
    >
      {children}
    </button>
  );
}
