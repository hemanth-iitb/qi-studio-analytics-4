"use client";

interface KpiCardProps {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
  icon?: React.ReactNode;
  deltaUp?: boolean;
  deltaDown?: boolean;
  onClick?: () => void;
  badge?: string;
}

export function KpiCard({ label, value, sub, color = "#1a6ef5", icon, deltaUp, deltaDown, onClick, badge }: KpiCardProps) {
  return (
    <div
      onClick={onClick}
      className={`bg-white border border-slate-200 rounded-xl p-4 flex-1 min-w-[140px] relative group transition-all duration-150 ${
        onClick ? "cursor-pointer hover:border-blue-300 hover:shadow-md hover:shadow-blue-50" : ""
      }`}
    >
      {badge && (
        <span className="absolute top-2 right-2 text-[9px] bg-red-500 text-white rounded-full px-1.5 py-px font-bold">{badge}</span>
      )}
      <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-1.5 font-medium">
        {icon && <span className="text-sm">{icon}</span>}
        {label}
        {onClick && <span className="ml-auto text-slate-300 group-hover:text-blue-400 transition-colors">↗</span>}
      </div>
      <div className="text-2xl font-bold tracking-tight" style={{ color }}>
        {value}
      </div>
      {sub && (
        <div className={`text-xs mt-1 font-medium ${deltaUp ? "text-emerald-600" : deltaDown ? "text-red-500" : "text-slate-400"}`}>
          {deltaUp && "↑ "}{deltaDown && "↓ "}{sub}
        </div>
      )}
    </div>
  );
}
