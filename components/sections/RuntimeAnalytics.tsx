"use client";
import { useState, useEffect } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, Btn } from "@/components/ui/Primitives";
import { BarChart, TrendChart, ComboChart, StatRow, MiniSparkline, HBar, PercentileBar } from "@/components/ui/Charts";
import { Modal, SlideOver, Toast } from "@/components/ui/Modal";
import {
  AGENTS, DAYS, REQ_LLM, REQ_EMBED, HOURS_24, RPM_24, ERR_24,
  agentDailyLatency, agentDailyExecs, HOURLY_LATENCY,
} from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";
import { fmtNum } from "@/lib/utils";

type RunTab = "live" | "volume" | "latency" | "errors" | "heatmap";

export function RuntimeAnalytics() {
  const { navigate } = useNav();
  const [tab, setTab]               = useState<RunTab>("live");
  const [live, setLive]             = useState(true);
  const [tick, setTick]             = useState(0);
  const [agentSlide, setAgentSlide] = useState<typeof AGENTS[0] | null>(null);
  const [modal, setModal]           = useState<string | null>(null);
  const [toast, setToast]           = useState<string | null>(null);

  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setTick(t => t + 1), 2000);
    return () => clearInterval(id);
  }, [live]);

  const liveReqs   = 12 + (tick % 7);
  const concurrent = 3  + (tick % 4);
  const rpm        = 8  + (tick % 11);
  const errCount   = tick % 5 === 0 ? tick % 3 : 0;

  const TABS: { id: RunTab; label: string }[] = [
    { id: "live",    label: "Live Feed" },
    { id: "volume",  label: "Request Volume" },
    { id: "latency", label: "Latency Analysis" },
    { id: "errors",  label: "Error Analysis" },
    { id: "heatmap", label: "24h Heatmap" },
  ];

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <div className="flex items-center gap-3">
        <button onClick={() => setLive(l => !l)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all
            ${live ? "bg-emerald-50 border-emerald-300 text-emerald-700" : "bg-white border-slate-200 text-slate-500"}`}>
          <span className={`w-2 h-2 rounded-full transition-colors ${live ? "bg-emerald-500" : "bg-slate-300"}`} />
          {live ? "LIVE" : "PAUSED"}
        </button>
        <span className="text-xs text-slate-400">Refreshes every 2s</span>
        <div className="ml-auto flex gap-2">
          <Btn onClick={() => setModal("incident")}>🚨 Report incident</Btn>
          <Btn variant="solid" onClick={() => setModal("thresholds")}>Configure thresholds</Btn>
        </div>
      </div>

      {/* KPIs */}
      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Active Requests"      value={liveReqs}   sub="in-flight now"   color="#1a6ef5" onClick={() => setTab("live")} />
        <KpiCard label="Concurrent Sessions"  value={concurrent} color="#00897b"       onClick={() => navigate("sessions")} />
        <KpiCard label="Requests / min"       value={rpm}        color="#7c3aed"       onClick={() => setTab("volume")} />
        <KpiCard label="Avg Latency"          value="3.4s"       color="#f59e0b"       onClick={() => setTab("latency")} />
        <KpiCard label="Errors (1h)"          value={errCount}   color={errCount > 0 ? "#ef4444" : "#16a34a"}
          badge={errCount > 0 ? String(errCount) : undefined} onClick={() => setTab("errors")} />
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-slate-200">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors
              ${tab === t.id ? "border-brand text-brand" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Live Feed ── */}
      {tab === "live" && (
        <Card>
          <SectionHeader title="Live execution feed" sub="Last 10 executions · click row to trace session · click ⋮ for agent profile"
            actions={
              <div className="flex gap-2">
                <Btn onClick={() => setLive(l => !l)}>{live ? "Pause" : "Resume"}</Btn>
                <Btn onClick={() => navigate("sessions")}>All sessions →</Btn>
              </div>
            } />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead><tr className="bg-slate-50 border-b border-slate-200">
                {["Time","Agent","User","Model","Tokens","Latency","Cost","Status",""].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {Array.from({ length: 10 }).map((_, i) => {
                  const agent = AGENTS[i % AGENTS.length];
                  const ok    = i !== 3 && i !== 6;
                  return (
                    <tr key={i} onClick={() => navigate("sessions")}
                      className="border-b border-slate-100 hover:bg-blue-50/40 cursor-pointer transition-colors">
                      <td className="px-3 py-2.5 text-slate-400 tabular-nums">{(i*3+(tick%3))}m ago</td>
                      <td className="px-3 py-2.5 text-brand font-medium max-w-[160px] truncate">{agent.name}</td>
                      <td className="px-3 py-2.5 text-slate-400 font-mono text-[10px]">dev.admin</td>
                      <td className="px-3 py-2.5"><Pill color="blue" size="xs">{agent.model}</Pill></td>
                      <td className="px-3 py-2.5 text-slate-700 tabular-nums">{(1200+i*380+tick*5).toLocaleString()}</td>
                      <td className="px-3 py-2.5 tabular-nums" style={{color:agent.latency>5?"#ef4444":"#64748b"}}>{agent.latency}s</td>
                      <td className="px-3 py-2.5 text-slate-700 tabular-nums">${(0.004+i*0.008).toFixed(4)}</td>
                      <td className="px-3 py-2.5"><Pill color={ok ? "green" : "red"} size="xs">{ok ? "OK" : "ERR"}</Pill></td>
                      <td className="px-3 py-2.5">
                        <button onClick={e => { e.stopPropagation(); setAgentSlide(agent); }}
                          className="text-slate-300 hover:text-brand text-sm transition-colors">⋮</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ── Volume ── */}
      {tab === "volume" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Total requests (7d)", value:AGENTS.reduce((s,a)=>s+a.execs,0).toLocaleString() },
            { label:"LLM calls",           value:REQ_LLM.reduce((s,v)=>s+v,0).toLocaleString(), color:"#1a6ef5" },
            { label:"Embedding calls",     value:REQ_EMBED.reduce((s,v)=>s+v,0).toLocaleString(), color:"#00897b" },
            { label:"Peak day",            value:"May 4 · 341 req", color:"#ef4444" },
          ]} />
          <Card>
            <SectionHeader title="Request volume — LLM vs Embeddings" sub="7-day stacked" />
            <BarChart labels={DAYS}
              datasets={[
                { name:"LLM calls",  values:REQ_LLM,   color:"#1a6ef5" },
                { name:"Embeddings", values:REQ_EMBED,  color:"#00897b" },
              ]}
              height={200} stacked />
          </Card>
          <Card>
            <SectionHeader title="Requests vs cost — dual axis" sub="Volume bars + cost line" />
            <ComboChart labels={DAYS}
              bars={{ name:"Requests", values:REQ_LLM.map((v,i)=>v+REQ_EMBED[i]), color:"#1a6ef5" }}
              line={{ name:"Cost ($)", values:[4.2,6.8,12.4,8.1,9.7,11.2,7.4], color:"#f59e0b" }}
              height={200} />
          </Card>
        </div>
      )}

      {/* ── Latency ── */}
      {tab === "latency" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Avg latency (7d)",  value:"3.1s",  color:"#f59e0b" },
            { label:"Best agent",        value:"1.6s",  color:"#16a34a", sub:"qi-general-assistant" },
            { label:"Worst agent",       value:"6.8s",  color:"#ef4444", sub:"contract-review-agent" },
            { label:"SLA breaches (>5s)",value:"2",     color:"#ef4444" },
          ]} />
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Latency by agent" sub="Click to open agent drilldown" />
              {[...AGENTS].sort((a,b) => b.latency-a.latency).map(a => (
                <div key={a.id} onClick={() => setAgentSlide(a)}
                  className="cursor-pointer hover:bg-slate-50 rounded-lg px-1 -mx-1 py-0.5 transition-colors">
                  <HBar label={a.name} value={a.latency} max={8}
                    color={a.latency>5?"#ef4444":a.latency>3.5?"#f59e0b":"#16a34a"}
                    suffix="s" sublabel={`${a.execs} execs · ${a.dept}`}
                    onClick={() => setAgentSlide(a)} />
                </div>
              ))}
            </Card>
            <Card>
              <SectionHeader title="Hourly latency (last 24h)" sub="Only business hours have traffic" />
              <TrendChart labels={HOURS_24.filter((_,i)=>i%4===0)}
                datasets={[{ name:"Latency (s)", values:HOURLY_LATENCY.filter((_,i)=>i%4===0), color:"#f59e0b" }]}
                referenceValue={5} referenceLabel="SLA" height={180} area />
            </Card>
          </div>
          <Card>
            <SectionHeader title="7-day latency trend — all agents avg" sub="With SLA reference" />
            <TrendChart labels={DAYS}
              datasets={[{ name:"Avg latency (s)", values:[2.9,3.1,3.8,3.2,3.0,3.4,3.1], color:"#f59e0b" }]}
              referenceValue={5} referenceLabel="5s SLA" height={160} area />
          </Card>
          <Card>
            <SectionHeader title="Latency percentile estimates — all agents combined" />
            <PercentileBar p50={2.8} p75={4.1} p90={5.4} p95={6.2} p99={8.1} threshold={5} />
          </Card>
        </div>
      )}

      {/* ── Errors ── */}
      {tab === "errors" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Total errors (7d)", value:"14",   color:"#ef4444" },
            { label:"Error rate",        value:"2.8%", color:"#ef4444" },
            { label:"Timeouts",          value:"6",    color:"#f59e0b" },
            { label:"Model errors",      value:"5",    color:"#7c3aed" },
            { label:"Tool failures",     value:"3",    color:"#00897b" },
          ]} />
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Error trend — 7d" />
              <TrendChart labels={DAYS}
                datasets={[{ name:"Errors", values:[1,2,3,2,1,2,3], color:"#ef4444" }]}
                height={160} referenceValue={5} referenceLabel="Alert threshold" />
            </Card>
            <Card>
              <SectionHeader title="Error type breakdown" />
              <BarChart labels={["Timeouts","Model err","Tool fail","Context OVF"]}
                datasets={[{ name:"Count", values:[6,5,3,1], color:"#ef4444" }]}
                height={160} />
            </Card>
          </div>
          <Card>
            <SectionHeader title="Errors by agent" sub="Click to investigate root cause" />
            {AGENTS.filter(a => a.success < 99).sort((a,b) => a.success-b.success).map(a => (
              <div key={a.id} onClick={() => navigate("agents",{agentId:a.id})}
                className="flex items-center gap-3 p-2.5 border border-red-100 bg-red-50 rounded-xl mb-2 cursor-pointer hover:bg-red-100 transition-colors group">
                <span className="text-red-500 text-sm">⚠</span>
                <div className="flex-1">
                  <p className="text-xs font-semibold text-slate-800 group-hover:text-brand transition-colors">{a.name}</p>
                  <p className="text-[11px] text-slate-500">{(100-a.success).toFixed(1)}% error rate · {a.execs} total execs</p>
                </div>
                <span className="text-xs font-bold text-red-600">{Math.floor(a.execs*(100-a.success)/100)} failed</span>
                <span className="text-slate-300 group-hover:text-brand transition-colors">→</span>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* ── 24h Heatmap ── */}
      {tab === "heatmap" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Peak hour",    value:"13:00",  color:"#ef4444", sub:"41 req/hr" },
            { label:"Off-peak",     value:"03:00",  color:"#16a34a", sub:"0 req/hr"  },
            { label:"Avg RPM",      value:"22",     color:"#1a6ef5" },
            { label:"Total (24h)",  value:"541",    color:"#7c3aed" },
          ]} />
          <Card>
            <SectionHeader title="Requests per hour — last 24h" />
            <BarChart labels={HOURS_24} datasets={[{ name:"Requests", values:RPM_24, color:"#1a6ef5" }]} height={200} />
          </Card>
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Avg latency per hour" sub="Business hours only" />
              <TrendChart labels={HOURS_24}
                datasets={[{ name:"Latency (s)", values:HOURLY_LATENCY, color:"#f59e0b" }]}
                referenceValue={5} referenceLabel="SLA" height={160} area />
            </Card>
            <Card>
              <SectionHeader title="Errors per hour" />
              <BarChart labels={HOURS_24} datasets={[{ name:"Errors", values:ERR_24, color:"#ef4444" }]} height={160} />
            </Card>
          </div>
          <Card>
            <SectionHeader title="RPM + error overlay" sub="Volume vs error correlation" />
            <ComboChart labels={HOURS_24}
              bars={{ name:"RPM", values:RPM_24, color:"#1a6ef5" }}
              line={{ name:"Errors", values:ERR_24, color:"#ef4444" }}
              height={180} />
          </Card>
        </div>
      )}

      {/* Agent slide-over */}
      <SlideOver open={!!agentSlide} onClose={() => setAgentSlide(null)}
        title="Agent Runtime Profile" subtitle={agentSlide?.name ?? ""}>
        {agentSlide && (
          <div className="space-y-4">
            <StatRow items={[
              { label:"Avg latency",  value:`${agentSlide.latency}s`, color:agentSlide.latency>5?"#ef4444":"#f59e0b" },
              { label:"Success rate", value:`${agentSlide.success}%`, color:"#16a34a" },
              { label:"Execs today",  value:Math.floor(agentSlide.execs/7) },
              { label:"Cost today",   value:`$${(agentSlide.cost/7).toFixed(3)}`, color:"#1a6ef5" },
            ]} />
            {agentSlide.latency > 5 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700">
                ⚠️ Exceeds 5s SLA threshold. P95 est: {(agentSlide.latency*1.75).toFixed(1)}s.
                <button onClick={() => navigate("optimization")} className="ml-2 underline">View optimization tips →</button>
              </div>
            )}
            <Card>
              <SectionHeader title="Latency trend (7d)" />
              <TrendChart labels={DAYS}
                datasets={[{ name:"Latency (s)", values:agentDailyLatency(agentSlide), color:agentSlide.latency>5?"#ef4444":"#f59e0b" }]}
                referenceValue={5} referenceLabel="SLA" height={130} area />
            </Card>
            <Card>
              <SectionHeader title="Executions trend (7d)" />
              <BarChart labels={DAYS}
                datasets={[{ name:"Executions", values:agentDailyExecs(agentSlide), color:"#1a6ef5" }]}
                height={110} />
            </Card>
            <Card>
              <SectionHeader title="Latency percentiles" />
              <PercentileBar
                p50={agentSlide.latency}
                p75={parseFloat((agentSlide.latency*1.25).toFixed(1))}
                p90={parseFloat((agentSlide.latency*1.55).toFixed(1))}
                p95={parseFloat((agentSlide.latency*1.75).toFixed(1))}
                p99={parseFloat((agentSlide.latency*2.2).toFixed(1))}
                threshold={5} />
            </Card>
            <div className="space-y-2">
              <Btn onClick={() => { setAgentSlide(null); navigate("agents",{agentId:agentSlide.id}); }} className="w-full text-center">Full agent analytics →</Btn>
              <Btn onClick={() => { setAgentSlide(null); navigate("sessions",{agentId:agentSlide.id}); }} className="w-full text-center">View sessions →</Btn>
              <Btn variant="solid" onClick={() => { setAgentSlide(null); setToast("Latency alert set"); }} className="w-full text-center">Set latency alert</Btn>
            </div>
          </div>
        )}
      </SlideOver>

      {/* Incident modal */}
      <Modal open={modal==="incident"} onClose={() => setModal(null)} title="Report Incident" width="md">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-slate-600">Affected agent</label>
            <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30">
              {AGENTS.map(a => <option key={a.id}>{a.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 block mb-1">Severity</label>
            <div className="flex gap-2">
              {["P1 — Critical","P2 — High","P3 — Medium"].map(s => (
                <button key={s} className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg hover:border-brand hover:text-brand transition-colors">{s}</button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Description</label>
            <textarea className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg h-20 focus:outline-none resize-none" placeholder="Describe the issue…" />
          </div>
          <div className="flex justify-end gap-2">
            <Btn onClick={() => setModal(null)}>Cancel</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); setToast("Incident reported & team notified"); }}>Submit incident</Btn>
          </div>
        </div>
      </Modal>

      {/* Thresholds modal */}
      <Modal open={modal==="thresholds"} onClose={() => setModal(null)} title="Configure Alert Thresholds" width="md">
        <div className="space-y-3">
          {[
            ["Latency threshold (s)","5","seconds"],
            ["Error rate threshold (%)","5","percent"],
            ["Request spike multiplier","2","× baseline"],
            ["Min error count to alert","3","errors/hr"],
          ].map(([l,v,unit]) => (
            <div key={String(l)} className="flex items-center gap-3 p-3 border border-slate-100 rounded-xl">
              <div className="flex-1"><p className="text-xs font-semibold text-slate-800">{l}</p></div>
              <input defaultValue={String(v)} className="text-xs px-2 py-1 border border-slate-200 rounded-lg w-16 text-center focus:outline-none focus:ring-2 focus:ring-brand/30" />
              <span className="text-xs text-slate-400">{unit}</span>
            </div>
          ))}
          <div className="flex justify-end gap-2">
            <Btn onClick={() => setModal(null)}>Cancel</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); setToast("Thresholds saved"); }}>Save changes</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
