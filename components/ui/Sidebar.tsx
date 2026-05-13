"use client";

const NAV_ITEMS = [
  { id: "overview",      label: "Overview",           icon: "⬡" },
  { id: "runtime",       label: "Runtime Analytics",  icon: "⚡" },
  { id: "cost",          label: "Cost Analytics",     icon: "💰" },
  { id: "agents",        label: "Agent Analytics",    icon: "🤖" },
  { id: "models",        label: "Model Analytics",    icon: "🧠" },
  { id: "knowledge",     label: "Knowledge Library",  icon: "📚" },
  { id: "users",         label: "User Analytics",     icon: "👥" },
  { id: "sessions",      label: "Session Traces",     icon: "🔍" },
  { id: "feedback",      label: "User Feedback",      icon: "💬", isNew: true },
  { id: "governance",    label: "Governance",         icon: "🛡️", badge: 2 },
  { id: "optimization",  label: "Optimization",       icon: "⚙️" },
  { id: "reports",       label: "Reports & Exports",  icon: "📊" },
  { id: "budgets",       label: "Budgets & Quotas",   icon: "🎯" },
];

interface SidebarProps {
  active: string;
  onNav: (id: string) => void;
}

export function Sidebar({ active, onNav }: SidebarProps) {
  return (
    <aside className="w-[210px] fixed left-0 top-0 h-screen flex flex-col z-50 overflow-y-auto" style={{ background: "#0f172a" }}>
      {/* Logo */}
      <div className="px-4 py-5 border-b border-white/8">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-brand flex items-center justify-center text-white font-bold text-base shrink-0">Q</div>
          <div>
            <div className="text-sm font-bold text-white leading-none">QI Studio</div>
            <div className="text-[10px] text-white/40 mt-0.5">AI Control Center</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNav(item.id)}
              className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-xs transition-all ${
                isActive
                  ? "bg-brand/20 text-white font-semibold"
                  : "text-white/50 hover:text-white/80 hover:bg-white/5 font-medium"
              }`}
            >
              <span className="text-sm shrink-0">{item.icon}</span>
              <span className="flex-1 truncate">{item.label}</span>
              {item.badge && (
                <span className="text-[9px] bg-red-500 text-white rounded-full px-1.5 py-px font-bold shrink-0">
                  {item.badge}
                </span>
              )}
              {item.isNew && !item.badge && (
                <span className="text-[9px] bg-emerald-500 text-white rounded-full px-1.5 py-px font-bold shrink-0">
                  NEW
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-white/8 text-[10px] text-white/25">
        DEV · DEVELOPERDOMAIN · v2.4.1
      </div>
    </aside>
  );
}
