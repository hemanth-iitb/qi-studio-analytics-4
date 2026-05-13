"use client";
import { useState } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, Btn } from "@/components/ui/Primitives";
import { TrendChart, BarChart, StatRow } from "@/components/ui/Charts";
import { Modal, SlideOver, Toast } from "@/components/ui/Modal";
import { ALERTS, AGENTS, MODELS, DAYS } from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";

type GovTab = "alerts" | "compliance" | "audit" | "quotas";

export function Governance() {
  const { navigate } = useNav();
  const [tab, setTab]         = useState<GovTab>("alerts");
  const [acked, setAcked]     = useState<Record<string, boolean>>({});
  const [alertSlide, setAlertSlide] = useState<typeof ALERTS[0] | null>(null);
  const [modal, setModal]     = useState<string | null>(null);
  const [toast, setToast]     = useState<string | null>(null);

  const QUOTAS = [
    { label:"Org monthly",    used:59.92,  limit:100000 },
    { label:"Legal dept",     used:390,    limit:500 },
    { label:"Per-user daily", used:3.38,   limit:10 },
    { label:"Knowledge ingest",used:0.08,  limit:50 },
  ];

  const unacked = ALERTS.filter(a => !acked[a.id] && a.sev==="high").length;

  const TABS: { id: GovTab; label: string }[] = [
    { id:"alerts",     label:"Alert Center" },
    { id:"compliance", label:"Compliance" },
    { id:"audit",      label:"Audit Log" },
    { id:"quotas",     label:"Budget Quotas" },
  ];

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Active Alerts"         value={ALERTS.filter(a=>!acked[a.id]).length} sub={`${unacked} high`} color="#ef4444" badge={unacked>0?String(unacked):undefined} onClick={() => setTab("alerts")} />
        <KpiCard label="PII Events"            value="3"      sub="last 7 days"  color="#ef4444" onClick={() => setModal("pii")} />
        <KpiCard label="Unsafe Prompts Blocked" value="0"     sub="all clear"    color="#16a34a" />
        <KpiCard label="Token Quota Usage"      value="0.06%" sub="$59.92/$100K" color="#00897b" onClick={() => navigate("budgets")} />
        <KpiCard label="Audit Entries"          value="12,841" color="#7c3aed"   onClick={() => setTab("audit")} />
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-slate-200">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors
              ${tab===t.id?"border-brand text-brand":"border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t.label}
            {t.id==="alerts" && unacked>0 && <span className="ml-1.5 text-[9px] bg-red-500 text-white rounded-full px-1.5 py-px font-bold">{unacked}</span>}
          </button>
        ))}
      </div>

      {/* ── Alert Center ── */}
      {tab==="alerts" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Total alerts",   value:ALERTS.length },
            { label:"High severity",  value:ALERTS.filter(a=>a.sev==="high").length, color:"#ef4444" },
            { label:"Medium",         value:ALERTS.filter(a=>a.sev==="medium").length, color:"#f59e0b" },
            { label:"Acknowledged",   value:Object.values(acked).filter(Boolean).length, color:"#16a34a" },
          ]} />
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Alert trend" sub="Alerts triggered per day (7d)" />
              <BarChart labels={DAYS}
                datasets={[
                  { name:"High",   values:[0,1,2,1,0,1,2], color:"#ef4444" },
                  { name:"Medium", values:[1,0,1,2,1,0,1], color:"#f59e0b" },
                  { name:"Low",    values:[0,1,0,0,1,1,0], color:"#16a34a" },
                ]}
                height={160} stacked />
            </Card>
            <Card>
              <SectionHeader title="Alert types breakdown" />
              {[
                ["Token spike",      2, "#ef4444"],
                ["Budget warning",   1, "#f59e0b"],
                ["Anomaly detected", 1, "#7c3aed"],
                ["PII detection",    1, "#ef4444"],
              ].map(([l,v,c])=>(
                <div key={String(l)} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <span className="text-xs text-slate-600">{l}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-16 bg-slate-100 rounded-sm h-1.5">
                      <div className="h-1.5 rounded-sm" style={{width:`${Number(v)/5*100}%`,background:String(c)}} />
                    </div>
                    <span className="text-xs font-bold w-4 text-right" style={{color:String(c)}}>{v}</span>
                  </div>
                </div>
              ))}
            </Card>
          </div>
          <Card>
            <SectionHeader title="All alerts" sub="Click to investigate · Ack to dismiss"
              actions={<Btn onClick={() => setToast("All alerts exported")}>Export</Btn>} />
            <div className="space-y-2.5">
              {ALERTS.map(a => (
                <div key={a.id}
                  onClick={() => { if (!acked[a.id]) { setAlertSlide(a); } }}
                  className={`flex gap-3 items-start rounded-xl px-3 py-2.5 border transition-all
                    ${acked[a.id] ? "opacity-40 cursor-default border-transparent bg-slate-50" :
                      a.sev==="high"   ? "bg-red-50 border-red-200 cursor-pointer hover:border-red-400" :
                      a.sev==="medium" ? "bg-amber-50 border-amber-200 cursor-pointer hover:border-amber-400" :
                                         "bg-slate-50 border-slate-200 cursor-pointer hover:border-slate-300"}`}>
                  <span className="text-base shrink-0 mt-0.5">{a.sev==="high"?"🔴":a.sev==="medium"?"🟡":"🟢"}</span>
                  <div className="flex-1">
                    <p className="text-xs font-medium text-slate-800">{a.msg}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-[10px] text-slate-400">{a.time}</p>
                      <Pill color={a.sev==="high"?"red":a.sev==="medium"?"amber":"gray"} size="xs">{a.sev}</Pill>
                    </div>
                  </div>
                  {!acked[a.id] ? (
                    <button onClick={e=>{e.stopPropagation();setAcked(p=>({...p,[a.id]:true}));setToast("Alert acknowledged");}}
                      className="text-[11px] px-2 py-1 border border-slate-300 rounded text-slate-500 hover:border-emerald-300 hover:text-emerald-600 shrink-0 transition-colors">
                      Ack
                    </button>
                  ) : <span className="text-xs text-emerald-600 font-semibold shrink-0">✓ Ack'd</span>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ── Compliance ── */}
      {tab==="compliance" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"PII events (7d)",     value:"3",    color:"#ef4444" },
            { label:"Blocked prompts",     value:"0",    color:"#16a34a" },
            { label:"Policy violations",   value:"1",    color:"#f59e0b" },
            { label:"Compliance score",    value:"94%",  color:"#16a34a" },
          ]} />
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="PII detection trend" sub="Events per day" />
              <BarChart labels={DAYS}
                datasets={[{ name:"PII events", values:[0,0,1,0,0,2,0], color:"#ef4444" }]}
                height={160} />
            </Card>
            <Card>
              <SectionHeader title="Compliance categories" />
              {[
                ["PII detection",    3, "#ef4444", "3 flagged prompts"],
                ["Prompt injection", 0, "#16a34a", "None detected"],
                ["Data retention",   0, "#16a34a", "Policy compliant"],
                ["Model usage",      1, "#f59e0b", "Unapproved model attempt"],
              ].map(([l,v,c,sub])=>(
                <div key={String(l)} className="flex items-start gap-3 py-2.5 border-b border-slate-100 last:border-0">
                  <span className="text-sm">{Number(v)>0?"⚠️":"✅"}</span>
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-700">{l}</p>
                    <p className="text-[11px] text-slate-400">{sub}</p>
                  </div>
                  {Number(v)>0 && (
                    <Btn onClick={() => setModal("pii")}>Investigate</Btn>
                  )}
                </div>
              ))}
            </Card>
          </div>
        </div>
      )}

      {/* ── Audit Log ── */}
      {tab==="audit" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Total entries (7d)", value:"12,841" },
            { label:"Agent executions",   value:"12,814", color:"#1a6ef5" },
            { label:"PII events",         value:"3",       color:"#ef4444" },
            { label:"Policy violations",  value:"1",       color:"#f59e0b" },
          ]} />
          <Card>
            <SectionHeader title="Audit log entries trend" sub="Events per day" />
            <TrendChart labels={DAYS}
              datasets={[
                { name:"All events",     values:[1820,1934,2102,1788,1866,1971,1360], color:"#1a6ef5" },
                { name:"Flagged events", values:[0,0,1,0,0,2,0],                      color:"#ef4444" },
              ]}
              height={160} />
          </Card>
          <Card>
            <SectionHeader title="Audit log" sub="Last 8 actions — click row to inspect"
              actions={
                <div className="flex gap-2">
                  <Btn onClick={() => navigate("reports")}>Schedule report</Btn>
                  <Btn variant="solid" onClick={() => setToast("Full log exported")}>Export full log</Btn>
                </div>
              } >
            </SectionHeader>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead><tr className="bg-slate-50 border-b border-slate-200">
                  {["Timestamp","User","Action","Agent / Resource","Tokens","Model","Outcome",""].map(h=>(
                    <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {Array.from({length:8}).map((_,i)=>{
                    const agent = AGENTS[i%AGENTS.length];
                    const model = MODELS[i%MODELS.length];
                    const isPii = i===3;
                    return (
                      <tr key={i} onClick={() => setModal("audit-detail")}
                        className="border-b border-slate-100 hover:bg-blue-50/40 cursor-pointer transition-colors">
                        <td className="px-3 py-2.5 font-mono text-[10px] text-slate-400">2026-05-0{8-Math.floor(i/2)} {10+i}:0{i}:00Z</td>
                        <td className="px-3 py-2.5 font-mono text-[10px] text-slate-500">dev.admin@gep.com</td>
                        <td className="px-3 py-2.5"><Pill color={isPii?"red":"gray"} size="xs">{isPii?"pii_detected":"agent_exec"}</Pill></td>
                        <td className="px-3 py-2.5 text-slate-700 text-[11px] max-w-[140px] truncate">{agent.name}</td>
                        <td className="px-3 py-2.5 text-slate-700">{(800+i*640).toLocaleString()}</td>
                        <td className="px-3 py-2.5"><Pill color="blue" size="xs">{model.name.slice(0,10)}</Pill></td>
                        <td className="px-3 py-2.5"><Pill color={!isPii?"green":"red"} size="xs">{!isPii?"success":"flagged"}</Pill></td>
                        <td className="px-3 py-2.5 text-slate-300">→</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ── Budget Quotas ── */}
      {tab==="quotas" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Active quotas",      value:QUOTAS.length },
            { label:"Near limit (>75%)",  value:QUOTAS.filter(q=>q.used/q.limit>0.75).length, color:"#ef4444" },
            { label:"Critical (>90%)",    value:QUOTAS.filter(q=>q.used/q.limit>0.9).length,  color:"#ef4444" },
            { label:"Healthy (<60%)",     value:QUOTAS.filter(q=>q.used/q.limit<0.6).length,  color:"#16a34a" },
          ]} />
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Quota utilization" />
              <BarChart
                labels={QUOTAS.map(q=>q.label)}
                datasets={[{ name:"Usage %", values:QUOTAS.map(q=>parseFloat(((q.used/q.limit)*100).toFixed(1))), color:"#1a6ef5" }]}
                height={180} />
            </Card>
            <Card>
              <SectionHeader title="Budget vs spend trend" sub="Legal dept (highest risk)" />
              <TrendChart labels={DAYS}
                datasets={[
                  { name:"Spend ($)",  values:[48,52,64,58,61,68,56], color:"#7c3aed" },
                  { name:"Limit ($)",  values:[500,500,500,500,500,500,500], color:"#ef4444", dashed:true },
                ]}
                height={180} currency />
            </Card>
          </div>
          <div className="space-y-3">
            {QUOTAS.map(q => {
              const pct = (q.used / q.limit) * 100;
              const color = pct>80?"#ef4444":pct>60?"#f59e0b":"#16a34a";
              return (
                <div key={q.label} onClick={() => navigate("budgets")}
                  className="bg-white border border-slate-200 rounded-xl p-4 cursor-pointer hover:border-blue-300 transition-all">
                  <div className="flex justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-700">{q.label}</span>
                    <span className="text-xs text-slate-400">${q.used.toFixed(2)} / ${q.limit>=1000?`${(q.limit/1000).toFixed(0)}K`:q.limit}</span>
                  </div>
                  <div className="bg-slate-100 rounded-sm h-2.5 mb-1">
                    <div className="h-2.5 rounded-sm transition-all" style={{width:`${Math.min(pct,100)}%`,background:color}} />
                  </div>
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-400">{pct.toFixed(1)}% used</span>
                    {pct>75 && <span className="text-red-500 font-semibold">⚠ Near limit — click to adjust</span>}
                    <span className="text-slate-400">${(q.limit-q.used).toFixed(2)} left</span>
                  </div>
                </div>
              );
            })}
          </div>
          <Btn variant="solid" onClick={() => navigate("budgets")} className="w-full text-center">Manage all budgets →</Btn>
        </div>
      )}

      {/* Alert detail slide-over */}
      <SlideOver open={!!alertSlide} onClose={() => setAlertSlide(null)}
        title="Alert Investigation" subtitle={alertSlide?.msg.slice(0,40)??"…"}>
        {alertSlide && (
          <div className="space-y-4">
            <div className={`p-4 rounded-xl border ${alertSlide.sev==="high"?"bg-red-50 border-red-200":"bg-amber-50 border-amber-200"}`}>
              <div className="flex items-center gap-2 mb-2">
                <span>{alertSlide.sev==="high"?"🔴":"🟡"}</span>
                <Pill color={alertSlide.sev==="high"?"red":"amber"}>{alertSlide.sev}</Pill>
                <span className="text-xs text-slate-400">{alertSlide.time}</span>
              </div>
              <p className="text-sm font-medium text-slate-800">{alertSlide.msg}</p>
            </div>
            <StatRow items={[
              { label:"Alert type",  value:alertSlide.type },
              { label:"Triggered",   value:alertSlide.time },
              { label:"Severity",    value:alertSlide.sev, color:alertSlide.sev==="high"?"#ef4444":"#f59e0b" },
              { label:"Status",      value:"Active" },
            ]} />
            <Card>
              <SectionHeader title="Severity trend around event" />
              <TrendChart labels={["2h before","1h before","Event","1h after","Now"]}
                datasets={[{ name:"Token usage", values:[1.0,1.2,4.4,3.8,2.1], color:"#ef4444" }]}
                height={120} area />
            </Card>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-600">Recommended actions</p>
              {alertSlide.type==="spike" && (
                <div className="space-y-1.5">
                  {["Check agent prompt config for inflation","Review session traces for infinite loops","Set hard token cap on this agent"].map((s,i)=>(
                    <div key={i} className="flex gap-2 p-2 bg-slate-50 rounded-lg text-xs text-slate-700">
                      <span className="shrink-0">{i+1}.</span>{s}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Btn onClick={() => navigate("agents")}>Inspect agent →</Btn>
              <Btn onClick={() => navigate("sessions")}>Sessions →</Btn>
              <Btn variant="solid" color="#ef4444" onClick={() => { setAlertSlide(null); setAcked(p=>({...p,[alertSlide.id]:true})); setToast("Alert acknowledged"); }}>Acknowledge</Btn>
            </div>
          </div>
        )}
      </SlideOver>

      {/* PII modal */}
      <Modal open={modal==="pii"} onClose={() => setModal(null)} title="PII Detection Events" subtitle="Last 7 days">
        <div className="space-y-3">
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700">
            🔐 3 prompts flagged with PII patterns (email addresses, phone numbers). No data sent to external services.
          </div>
          {[1,2,3].map(i=>(
            <div key={i} className="flex items-center gap-3 p-3 border border-slate-100 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors" onClick={() => navigate("sessions")}>
              <div className="flex-1">
                <p className="text-xs font-semibold text-slate-800">Session {i*24} · developerdomain.admin@gep.com</p>
                <p className="text-[11px] text-slate-400">May {5+i} · Email pattern in user prompt</p>
              </div>
              <Pill color="red" size="xs">email_addr</Pill>
              <span className="text-slate-300">→</span>
            </div>
          ))}
          <div className="flex justify-end gap-2">
            <Btn onClick={() => navigate("reports")}>Export compliance report</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); setToast("PII policy updated"); }}>Update PII policy</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
