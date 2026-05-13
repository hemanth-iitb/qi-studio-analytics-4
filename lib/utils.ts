export function fmtNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toString();
}

export function fmtCost(n: number, decimals = 2): string {
  return "$" + n.toFixed(decimals);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(Math.max(val, min), max);
}

export type PillColor = "blue" | "teal" | "amber" | "red" | "purple" | "green" | "gray";

export const PILL_CLASSES: Record<PillColor, string> = {
  blue: "bg-blue-50 text-blue-800",
  teal: "bg-teal-50 text-teal-800",
  amber: "bg-amber-50 text-amber-800",
  red: "bg-red-50 text-red-800",
  purple: "bg-purple-50 text-purple-800",
  green: "bg-green-50 text-green-800",
  gray: "bg-slate-100 text-slate-600",
};
