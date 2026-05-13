"use client";
import { useState } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, Btn } from "@/components/ui/Primitives";
import { BarChart, TrendChart, StatRow } from "@/components/ui/Charts";
import { Modal, Toast } from "@/components/ui/Modal";
import { DAYS, AGENTS } from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";

interface Report {
  name: string;
  desc: string;
  format: string;
  freq: string;
  icon: string;
  section: "cost" | "agents" | "models" | "users" | "knowledge" | "governance" | "sessions" | "overview";
  preview?: { label: string; value: string }[];
}

const REPORTS: Report[] = [
  { name:"Executive Spend Report",       desc:"Total AI cost, usage KPIs, model breakdown by period", format:"PDF/CSV", freq:"Monthly", icon:"📈", section:"cost",
    preview:[{label:"Total cost",value:"$59.92"},{label:"vs prev",value:"+14%"},{label:"Top agent",value:"$41.20"},{label:"Models",value:"4"}] },
  { name:"Department Chargeback",        desc:"Per-BU cost allocation for internal billing and showback", format:"CSV/XLSX", freq:"Monthly", icon:"🏢", section:"users",
    preview:[{label:"Procurement",value:"$44.20"},{label:"Legal",value:"$13.94"},{label:"Risk",value:"$10.88"},{label:"IT",value:"$7.14"}] },
  { name:"Agent Usage Report",           desc:"Per-agent execution metrics, cost, success rate, performance", format:"CSV", freq:"Weekly", icon:"🤖", section:"agents",
    preview:[{label:"Agents",value:"8"},{label:"Executions",value:"3,659"},{label:"Avg success",value:"96.6%"},{label:"Top cost",value:"$41.20"}] },
  { name:"Model Usage Report",           desc:"Token consumption, latency, and cost broken down by model", format:"CSV", freq:"Weekly", icon:"🧠", section:"models",
    preview:[{label:"Models",value:"4"},{label:"Total req",value:"4,034"},{label:"Total tokens",value:"26.3M"},{label:"Total cost",value:"$75.92"}] },
  { name:"User Activity Report",         desc:"User-level sessions, interactions, and AI spend summary", format:"CSV", freq:"Weekly", icon:"👥", section:"users",
    preview:[{label:"Users",value:"5"},{label:"Sessions",value:"2,335"},{label:"Interactions",value:"4,692"},{label:"AI cost",value:"$3.38"}] },
  { name:"Knowledge Library Utilization",desc:"File retrieval rates, dead documents, and embedding cost", format:"CSV", freq:"Monthly", icon:"📚", section:"knowledge",
    preview:[{label:"Files",value:"6"},{label:"Retrievals",value:"3,856"},{label:"Hit rate",value:"89%"},{label:"Dead files",value:"1"}] },
  { name:"Audit & Compliance Report",    desc:"PII events, blocked prompts, tool executions, audit trail", format:"PDF", freq:"Monthly", icon:"🛡️", section:"governance",
    preview:[{label:"Audit entries",value:"12,841"},{label:"PII events",value:"3"},{label:"Blocked",value:"0"},{label:"Score",value:"94%"}] },
  { name:"Session Trace Export",         desc:"Full conversation traces with per-step token and cost data", format:"JSON/CSV", freq:"On demand", icon:"🔍", section:"sessions",
    preview:[{label:"Sessions",value:"4,692"},{label:"Avg turns",value:"7.2"},{label:"Avg cost",value:"$0.013"},{label:"Avg tokens",value:"16.2K"}] },
];

const FORMAT_COLOR: Record<string, "blue"|"green"|"purple"|"amber"> = {
  "PDF/CSV":"blue","CSV/XLSX":"green","CSV":"green","PDF":"purple","JSON/CSV":"amber",
};

export function ReportsExports() {
  const { navigate } = useNav();
  const [generated, setGenerated]   = useState<Record<number, boolean>>({});
  const [scheduled, setScheduled]   = useState<Record<number, boolean>>({});
  const [modal, setModal]           = useState<string | null>(null);
  const [selectedReport, setSelectedReport] = useState<number | null>(null);
  const [toast, setToast]           = useState<string | null>(null);

  const scheduledCount = Object.values(scheduled).filter(Boolean).length;
  const totalExports   = 28 + Object.values(generated).filter(Boolean).length;

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Scheduled Reports"  value={scheduledCount} color="#1a6ef5" onClick={() => setModal("scheduled")} />
        <KpiCard label="Last Generated"     value="May 7"          color="#00897b" />
        <KpiCard label="Total Exports (30d)" value={totalExports}  color="#7c3aed" />
        <KpiCard label="Delivery channels"  value="Email + Slack"  color="#0f172a" onClick={() => setModal("delivery")} />
      </div>

      {/* Activity trend */}
      <Card>
        <SectionHeader title="Export activity — last 7 days" sub="Downloads + scheduled deliveries"
          actions={<Btn onClick={() => setModal("scheduled")}>Manage schedules</Btn>} />
        <BarChart labels={DAYS}
          datasets={[
            { name:"On-demand", values:[3,5,8,4,6,7,4], color:"#1a6ef5" },
            { name:"Scheduled", values:[2,2,3,2,2,3,2], color:"#00897b" },
          ]}
          height={130} stacked />
      </Card>

      {/* Report cards grid */}
      <div className="grid grid-cols-2 gap-4">
        {REPORTS.map((r, i) => (
          <Card key={i}>
            <div className="flex justify-between items-start mb-2">
              <div className="flex items-center gap-2">
                <span className="text-xl">{r.icon}</span>
                <h3 className="text-sm font-semibold text-slate-800">{r.name}</h3>
              </div>
              <Pill color={FORMAT_COLOR[r.format] ?? "gray"}>{r.format}</Pill>
            </div>
            <p className="text-xs text-slate-500 mb-3 leading-relaxed">{r.desc}</p>

            {/* Preview metrics */}
            {r.preview && (
              <div className="grid grid-cols-4 gap-2 mb-3 p-2 bg-slate-50 rounded-xl">
                {r.preview.map(p => (
                  <div key={p.label} className="text-center">
                    <div className="text-xs font-bold text-slate-700">{p.value}</div>
                    <div className="text-[10px] text-slate-400 leading-tight">{p.label}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">📅 {r.freq}</span>
                <button onClick={() => navigate(r.section as "cost")}
                  className="text-xs text-brand hover:underline">View live data →</button>
              </div>
              <div className="flex gap-2">
                {!scheduled[i] ? (
                  <Btn onClick={() => { setSelectedReport(i); setModal("schedule"); }}>Schedule</Btn>
                ) : (
                  <span className="text-xs text-emerald-600 font-semibold flex items-center gap-1">✓ Scheduled</span>
                )}
                {!generated[i] ? (
                  <Btn variant="solid" onClick={() => { setSelectedReport(i); setModal("generate"); }}>Generate now</Btn>
                ) : (
                  <Btn variant="solid" color="#16a34a" onClick={() => setToast(`${r.name} downloaded`)}>↓ Download</Btn>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Schedule modal */}
      <Modal open={modal==="schedule" && selectedReport!==null} onClose={() => setModal(null)} title="Schedule Report" width="md">
        {selectedReport !== null && (
          <div className="space-y-3">
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-slate-700">{REPORTS[selectedReport].icon} {REPORTS[selectedReport].name}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">Format: {REPORTS[selectedReport].format}</p>
            </div>
            {REPORTS[selectedReport].preview && (
              <div className="grid grid-cols-4 gap-2">
                {REPORTS[selectedReport].preview!.map(p => (
                  <div key={p.label} className="bg-blue-50 rounded-xl p-2 text-center">
                    <div className="text-sm font-bold text-brand">{p.value}</div>
                    <div className="text-[10px] text-slate-400">{p.label}</div>
                  </div>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600">Frequency</label>
                <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                  <option>Daily</option><option>Weekly</option><option>Monthly</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Delivery</label>
                <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                  <option>Email</option><option>Slack</option><option>Download link</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Send to</label>
              <input placeholder="email@company.com" className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Filter by department (optional)</label>
              <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                <option>All departments</option><option>Procurement</option><option>Legal</option><option>IT</option><option>Engineering</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <Btn onClick={() => setModal(null)}>Cancel</Btn>
              <Btn variant="solid" onClick={() => {
                setScheduled(p => ({ ...p, [selectedReport]: true }));
                setModal(null);
                setToast(`${REPORTS[selectedReport].name} scheduled`);
              }}>Confirm schedule</Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* Generate modal */}
      <Modal open={modal==="generate" && selectedReport!==null} onClose={() => setModal(null)} title="Generate Report" width="md">
        {selectedReport !== null && (
          <div className="space-y-3">
            <div className="bg-slate-50 rounded-xl p-3 flex items-center gap-3">
              <span className="text-xl">{REPORTS[selectedReport].icon}</span>
              <div>
                <p className="text-xs font-semibold text-slate-700">{REPORTS[selectedReport].name}</p>
                <p className="text-[11px] text-slate-400">{REPORTS[selectedReport].desc}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600">Date range</label>
                <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                  <option>Last 7 days</option><option>Last 30 days</option><option>Last 90 days</option><option>Custom range</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Format</label>
                <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                  {REPORTS[selectedReport].format.split("/").map(f => <option key={f}>{f}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Filter by department</label>
              <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                <option>All departments</option><option>Procurement</option><option>Legal</option><option>IT</option>
              </select>
            </div>
            {REPORTS[selectedReport].preview && (
              <div className="bg-blue-50 rounded-xl p-3">
                <p className="text-[10px] text-blue-700 font-semibold mb-1.5">Preview — what will be included</p>
                <div className="grid grid-cols-4 gap-2">
                  {REPORTS[selectedReport].preview!.map(p => (
                    <div key={p.label}>
                      <p className="text-xs font-bold text-brand">{p.value}</p>
                      <p className="text-[10px] text-slate-500">{p.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Btn onClick={() => setModal(null)}>Cancel</Btn>
              <Btn onClick={() => navigate(REPORTS[selectedReport!].section as "cost")}>View live data first</Btn>
              <Btn variant="solid" onClick={() => {
                setGenerated(p => ({ ...p, [selectedReport]: true }));
                setModal(null);
                setToast(`${REPORTS[selectedReport].name} generated · ready to download`);
              }}>Generate &amp; download</Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* Scheduled reports modal */}
      <Modal open={modal==="scheduled"} onClose={() => setModal(null)} title="Scheduled Reports" subtitle="All active delivery schedules" width="lg">
        <div className="space-y-2">
          {scheduledCount === 0 ? (
            <div className="text-center py-8">
              <p className="text-2xl mb-2">📅</p>
              <p className="text-sm font-semibold text-slate-700">No scheduled reports</p>
              <p className="text-xs text-slate-400 mt-1">Click "Schedule" on any report card to get started.</p>
            </div>
          ) : (
            Object.keys(scheduled).filter(k => scheduled[Number(k)]).map(k => {
              const i = Number(k);
              return (
                <div key={i} className="flex items-center gap-3 p-3 border border-emerald-200 bg-emerald-50 rounded-xl">
                  <span className="text-lg">{REPORTS[i].icon}</span>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-800">{REPORTS[i].name}</p>
                    <p className="text-[11px] text-slate-400">{REPORTS[i].freq} · {REPORTS[i].format}</p>
                  </div>
                  <Pill color="green" size="xs">Active</Pill>
                  <button onClick={() => { setScheduled(p => ({ ...p, [i]: false })); setToast("Schedule cancelled"); }}
                    className="text-xs text-red-400 hover:text-red-600 transition-colors font-medium">Cancel</button>
                </div>
              );
            })
          )}
        </div>
      </Modal>

      {/* Delivery settings modal */}
      <Modal open={modal==="delivery"} onClose={() => setModal(null)} title="Delivery Settings" subtitle="Configure how reports are sent" width="md">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Email recipients</label>
              <input defaultValue="ai-ops@company.com" className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Slack channel</label>
              <input defaultValue="#ai-analytics" className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1">Default format</label>
            <div className="flex gap-2">
              {["PDF","CSV","XLSX"].map(f => (
                <button key={f} className={`text-xs px-3 py-1.5 border rounded-lg transition-colors ${f==="CSV"?"border-brand text-brand bg-blue-50":"border-slate-200 text-slate-500 hover:border-brand hover:text-brand"}`}>{f}</button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Btn onClick={() => setModal(null)}>Cancel</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); setToast("Delivery settings saved"); }}>Save settings</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
