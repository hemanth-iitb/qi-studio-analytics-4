"use client";

const TIME_OPTIONS = ["1h", "24h", "7d", "30d", "90d"];
const NAV_LABELS: Record<string, string> = {
  overview: "Overview",
  runtime: "Runtime Analytics",
  cost: "Cost Analytics",
  agents: "Agent Analytics",
  models: "Model Analytics",
  knowledge: "Knowledge Library Analytics",
  users: "User Analytics",
  sessions: "Session Traces",
  governance: "Governance",
  optimization: "Optimization Center",
  reports: "Reports & Exports",
  budgets: "Budgets & Quotas",
};

interface TopbarProps {
  section: string;
  time: string;
  onTime: (t: string) => void;
}

export function Topbar({ section, time, onTime }: TopbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between gap-4">
      <h1 className="text-base font-bold text-slate-800 shrink-0">{NAV_LABELS[section] ?? section}</h1>

      <div className="flex items-center gap-2 flex-wrap justify-end">
        {/* Time range */}
        <div className="flex border border-slate-200 rounded-lg overflow-hidden">
          {TIME_OPTIONS.map((t) => (
            <button
              key={t}
              onClick={() => onTime(t)}
              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                time === t ? "bg-brand text-white" : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Environment */}
        <select className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-500 bg-white focus:outline-none focus:ring-2 focus:ring-brand/30">
          <option>All environments</option>
          <option>PROD</option>
          <option>DEV</option>
          <option>STAGE</option>
        </select>

        {/* Department */}
        <select className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-500 bg-white focus:outline-none focus:ring-2 focus:ring-brand/30">
          <option>All departments</option>
          <option>Procurement</option>
          <option>Legal</option>
          <option>IT</option>
          <option>Risk</option>
          <option>Engineering</option>
        </select>

        <button className="text-xs px-3 py-1.5 border border-slate-200 rounded-lg text-slate-500 hover:bg-slate-50 transition-colors font-medium">
          ↻ Refresh
        </button>
        <button className="text-xs px-3 py-1.5 bg-brand text-white rounded-lg hover:opacity-90 transition-opacity font-medium">
          Export CSV
        </button>
      </div>
    </header>
  );
}
