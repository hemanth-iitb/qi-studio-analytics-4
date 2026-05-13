"use client";
import { useState } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, Btn, MiniBar } from "@/components/ui/Primitives";
import { TrendChart, BarChart, Donut, HBar, MiniSparkline, StatRow, ComboChart } from "@/components/ui/Charts";
import { Modal, SlideOver, Toast } from "@/components/ui/Modal";
import {
  AGENTS, ALERTS, RECOMMENDATIONS, DAYS, COST_DATA, COST_PREV, MODELS,
  COST_30, DAYS_30, COST_BY_TYPE_TREND, TOP_PROMPTS, SESSION_COST_DISTRIBUTION,
} from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";
import { fmtNum } from "@/lib/utils";

export function Overview() {
  const { navigate } = useNav();
  const [modal, setModal]   = useState<string | null>(null);
  const [toast, setToast]   = useState<string | null>(null);
  const [ackedAlerts, setAckedAlerts] = useState<Set<string>>(new Set());

  const totalCost   = AGENTS.reduce((s, a) => s + a.cost, 0);
  const totalTokens = AGENTS.reduce((s, a) => s + a.tokens, 0);
  const totalExecs  = AGENTS.reduce((s, a) => s + a.execs, 0);

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* ── KPI Row ── */}
      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Total AI Cost (7d)"  value={`$${totalCost.toFixed(2)}`}   sub="+14% vs prev 7d" color="#1a6ef5" deltaUp onClick={() => setModal("cost-trend")} />
        <KpiCard label="Budget Remaining"    value="$100.0K"                        sub="99.94% left"      color="#16a34a"          onClick={() => navigate("budgets")} />
        <KpiCard label="Total Tokens"        value={fmtNum(totalTokens)}            sub="Input+Output+Embed" color="#7c3aed"        onClick={() => setModal("token-breakdown")} />
        <KpiCard label="Active Agents"       value={AGENTS.filter(a=>a.env==="PROD").length} sub="3 environments" color="#0f172a"  onClick={() => navigate("agents")} />
        <KpiCard label="Total Sessions"      value="4,692"                          sub="362 unique users" color="#0f172a"          onClick={() => navigate("sessions")} />
        <KpiCard label="Avg Latency"         value="3.1s"                           sub="+0.4s vs prev"    color="#f59e0b" deltaDown onClick={() => setModal("latency-drill")} />
        <KpiCard label="Error Rate"          value="2.8%"                           sub="-0.3% vs prev"    color="#ef4444"          onClick={() => setModal("errors")} />
        <KpiCard label="Governance Alerts"   value="5"                              sub="2 high severity"  color="#ef4444" badge="2" onClick={() => navigate("governance")} />
      </div>

      {/* ── Spend trend + model mix ── */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="col-span-2">
          <SectionHeader title="Daily AI cost — current vs previous period" sub="Last 7 days · click any point to drill down"
            actions={
              <div className="flex gap-2">
                <Btn onClick={() => setModal("cost-trend")}>30-day view</Btn>
                <Btn variant="solid" onClick={() => navigate("cost")}>Full cost report →</Btn>
              </div>
            }
          />
          <TrendChart labels={DAYS}
            datasets={[
              { name: "This period ($)", values: COST_DATA, color: "#1a6ef5" },
              { name: "Prev period ($)", values: COST_PREV, color: "#cbd5e1", dashed: true },
            ]}
            height={170} currency area />
          <div className="flex gap-6 mt-2">
            {[["Model","#1a6ef5"], ["Embedding","#00897b"], ["Tool/API","#f59e0b"]].map(([l,c]) => (
              <span key={l} className="flex items-center gap-1.5 text-xs text-slate-500 cursor-pointer hover:text-slate-800 transition-colors"
                onClick={() => setModal("cost-trend")}>
                <span className="w-2.5 h-2.5 rounded-sm" style={{background:String(c)}} />{l}
              </span>
            ))}
          </div>
        </Card>

        <Card>
          <SectionHeader title="Cost by model" actions={<Btn onClick={() => navigate("models")}>Drill in →</Btn>} />
          <div className="flex flex-col items-center gap-3">
            <Donut size={110} centerLabel={`$${totalCost.toFixed(0)}`}
              segments={MODELS.map((m,i) => ({ label: m.name, value: m.cost, color: ["#1a6ef5","#00897b","#16a34a","#7c3aed"][i] }))} />
            <div className="w-full space-y-1.5">
              {MODELS.map((m,i) => (
                <div key={m.name} onClick={() => navigate("models", { modelName: m.name })}
                  className="flex items-center gap-2 text-xs cursor-pointer hover:bg-slate-50 rounded px-1 py-0.5 transition-colors group">
                  <span className="w-2 h-2 rounded-sm shrink-0" style={{background:["#1a6ef5","#00897b","#16a34a","#7c3aed"][i]}} />
                  <span className="text-slate-500 flex-1 truncate group-hover:text-slate-800 transition-colors">{m.name}</span>
                  <span className="font-semibold text-slate-700">${m.cost.toFixed(2)}</span>
                  <span className="text-brand opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* ── Top agents + Alerts ── */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <SectionHeader title="Top agents by cost — 7d sparklines"
            actions={<Btn onClick={() => navigate("agents")}>All agents →</Btn>} />
          <div className="space-y-1">
            {[...AGENTS].sort((a,b) => b.cost-a.cost).slice(0,5).map(a => (
              <div key={a.id} onClick={() => navigate("agents", { agentId: a.id })}
                className="flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors group">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs font-medium text-slate-700 truncate group-hover:text-brand transition-colors">{a.name}</span>
                    <span className="text-xs font-bold text-brand ml-2 shrink-0">${a.cost.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-slate-100 rounded-sm h-1.5">
                      <div className="h-1.5 rounded-sm bg-brand transition-all" style={{width:`${(a.cost/42)*100}%`}} />
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">{a.success}% ok</span>
                  </div>
                </div>
                <div className="w-14 shrink-0">
                  <MiniSparkline values={COST_DATA.map(d => d*(a.cost/totalCost)*7)} color="#1a6ef5" height={22} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <SectionHeader title="Active alerts — click to investigate"
            actions={<Btn onClick={() => navigate("governance")}>All alerts →</Btn>} />
          <div className="space-y-2">
            {ALERTS.map(a => (
              <div key={a.id}
                onClick={() => !ackedAlerts.has(a.id) && navigate("governance", { alertId: a.id })}
                className={`flex gap-2.5 items-start p-2.5 rounded-xl border transition-all
                  ${ackedAlerts.has(a.id) ? "opacity-40 cursor-default border-transparent bg-slate-50" :
                    a.sev==="high"   ? "bg-red-50 border-red-200 cursor-pointer hover:border-red-400 hover:shadow-sm" :
                    a.sev==="medium" ? "bg-amber-50 border-amber-200 cursor-pointer hover:border-amber-400 hover:shadow-sm" :
                                       "bg-slate-50 border-slate-200 cursor-pointer hover:border-slate-300"}`}>
                <span className="text-sm shrink-0">{a.sev==="high"?"🔴":a.sev==="medium"?"🟡":"🟢"}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-800 leading-snug">{a.msg}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{a.time}</p>
                </div>
                {!ackedAlerts.has(a.id) ? (
                  <button onClick={e => { e.stopPropagation(); setAckedAlerts(p => new Set(Array.from(p).concat(a.id))); setToast("Alert acknowledged"); }}
                    className="text-[10px] px-2 py-0.5 border border-slate-300 rounded text-slate-400 hover:border-emerald-400 hover:text-emerald-600 transition-colors shrink-0">
                    Ack
                  </button>
                ) : <span className="text-[10px] text-emerald-600 font-semibold shrink-0">✓</span>}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ── Optimization strip + top prompts ── */}
      <div className="grid grid-cols-5 gap-4">
        <div className="col-span-3">
          <Card>
            <SectionHeader title="Top optimization opportunities"
              actions={<Btn onClick={() => navigate("optimization")}>View all →</Btn>} />
            <div className="space-y-2.5">
              {RECOMMENDATIONS.slice(0,3).map(r => (
                <div key={r.id} onClick={() => navigate("optimization")}
                  className="flex items-center gap-3 p-3 border border-slate-100 rounded-xl cursor-pointer hover:border-blue-200 hover:bg-blue-50/30 transition-all group">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <Pill color={r.impact==="high"?"red":r.impact==="medium"?"amber":"gray"} size="xs">{r.impact}</Pill>
                      <span className="text-xs font-semibold text-slate-800 truncate group-hover:text-brand transition-colors">{r.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">{r.desc.slice(0,72)}…</p>
                  </div>
                  <span className="text-sm font-bold text-emerald-600 shrink-0">{r.saving}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
        <div className="col-span-2">
          <Card>
            <SectionHeader title="Top prompt patterns" sub="Most repeated queries" />
            <div className="space-y-2">
              {TOP_PROMPTS.slice(0,4).map((p,i) => (
                <div key={i} onClick={() => navigate("sessions")}
                  className="flex items-start gap-2 p-2 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors group">
                  <span className="text-xs font-bold text-slate-300 w-4 shrink-0 mt-0.5">{i+1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-700 truncate group-hover:text-brand transition-colors">"{p.text}"</p>
                    <div className="flex gap-2 mt-0.5">
                      <span className="text-[10px] text-slate-400">{p.count}×</span>
                      <span className="text-[10px] text-emerald-600 font-semibold">{p.cost} total</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* ── Cost trend 30d modal ── */}
      <Modal open={modal==="cost-trend"} onClose={() => setModal(null)} title="30-Day Cost Trend" subtitle="Full month · click to navigate to Cost Analytics" width="xl">
        <div className="space-y-4">
          <StatRow items={[
            { label:"Total (30d)",      value:`$${COST_30.reduce((s,v)=>s+v,0).toFixed(2)}`, color:"#1a6ef5" },
            { label:"Daily avg",        value:`$${(COST_30.reduce((s,v)=>s+v,0)/30).toFixed(2)}`,   color:"#00897b" },
            { label:"Peak day",         value:`$${Math.max(...COST_30).toFixed(2)}`,           color:"#ef4444" },
            { label:"Lowest day",       value:`$${Math.min(...COST_30).toFixed(2)}`,           color:"#16a34a" },
            { label:"Projected monthly",value:"$257.6",                                         color:"#f59e0b" },
            { label:"vs last month",    value:"+14%",                                           color:"#ef4444" },
          ]} />
          <TrendChart
            labels={Array.from({length:30},(_,i)=>`Apr ${9+i}`)}
            datasets={[{ name:"Daily cost ($)", values:COST_30, color:"#1a6ef5" }]}
            height={220} currency area />
          <div>
            <p className="text-xs font-semibold text-slate-600 mb-2">Cost by type over period</p>
            <TrendChart labels={DAYS}
              datasets={[
                { name:"Model ($)",    values:COST_BY_TYPE_TREND.model,     color:"#1a6ef5" },
                { name:"Embedding ($)",values:COST_BY_TYPE_TREND.embedding,  color:"#00897b" },
                { name:"Tool ($)",     values:COST_BY_TYPE_TREND.tool,       color:"#f59e0b" },
              ]}
              height={140} currency />
          </div>
          <div className="flex justify-end gap-2">
            <Btn onClick={() => setToast("CSV exported")}>Export CSV</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); navigate("cost"); }}>Full cost analytics →</Btn>
          </div>
        </div>
      </Modal>

      {/* ── Token breakdown modal ── */}
      <Modal open={modal==="token-breakdown"} onClose={() => setModal(null)} title="Token Usage Breakdown" subtitle="Last 7 days · all agents">
        <div className="space-y-4">
          <StatRow items={[
            { label:"Total tokens",     value:fmtNum(totalTokens),                                      color:"#7c3aed" },
            { label:"Prompt tokens",    value:fmtNum(Math.floor(totalTokens*0.62)),                     color:"#1a6ef5" },
            { label:"Completion tokens",value:fmtNum(Math.floor(totalTokens*0.28)),                     color:"#00897b" },
            { label:"Retrieval tokens", value:fmtNum(Math.floor(totalTokens*0.10)),                     color:"#f59e0b" },
            { label:"Avg tok/exec",     value:fmtNum(Math.floor(totalTokens/totalExecs)),               color:"#0f172a" },
            { label:"Cost per 1K tok",  value:`$${(totalCost/totalTokens*1000).toFixed(4)}`,           color:"#16a34a" },
          ]} />
          <BarChart labels={DAYS}
            datasets={[
              { name:"Prompt",     values:COST_DATA.map(d=>Math.floor(d*62000)), color:"#1a6ef5" },
              { name:"Completion", values:COST_DATA.map(d=>Math.floor(d*28000)), color:"#00897b" },
              { name:"Retrieval",  values:COST_DATA.map(d=>Math.floor(d*10000)), color:"#f59e0b" },
            ]}
            height={180} stacked />
          <div>
            <p className="text-xs font-semibold text-slate-600 mb-2">Tokens by agent</p>
            {[...AGENTS].sort((a,b)=>b.tokens-a.tokens).map(a => (
              <div key={a.id} onClick={() => { setModal(null); navigate("agents",{agentId:a.id}); }}
                className="flex items-center gap-3 mb-2 cursor-pointer hover:bg-slate-50 rounded-lg px-2 py-1 transition-colors group">
                <span className="text-xs text-slate-600 w-48 truncate group-hover:text-brand transition-colors">{a.name}</span>
                <div className="flex-1 bg-slate-100 rounded-sm h-1.5">
                  <div className="h-1.5 rounded-sm bg-purple-500" style={{width:`${(a.tokens/totalTokens)*100}%`}} />
                </div>
                <span className="text-xs font-semibold text-slate-700 w-16 text-right">{fmtNum(a.tokens)}</span>
                <span className="text-slate-300 group-hover:text-brand">→</span>
              </div>
            ))}
          </div>
          <div className="flex justify-end">
            <Btn variant="solid" onClick={() => { setModal(null); navigate("models"); }}>Model token analytics →</Btn>
          </div>
        </div>
      </Modal>

      {/* ── Latency drill modal ── */}
      <Modal open={modal==="latency-drill"} onClose={() => setModal(null)} title="Latency Analysis" subtitle="All agents · 7-day trend">
        <div className="space-y-4">
          <StatRow items={[
            { label:"Avg latency",      value:"3.1s",   color:"#f59e0b" },
            { label:"P95 estimate",     value:"6.0s",   color:"#ef4444" },
            { label:"SLA breaches",     value:"2 agents", color:"#ef4444" },
            { label:"vs prev week",     value:"+0.4s",  color:"#ef4444" },
          ]} />
          <TrendChart labels={DAYS}
            datasets={[{ name:"Avg latency (s)", values:[2.9,3.1,3.8,3.2,3.0,3.4,3.1], color:"#f59e0b" }]}
            referenceValue={5} referenceLabel="5s SLA" height={180} area />
          <div>
            <p className="text-xs font-semibold text-slate-600 mb-2">Latency by agent — click to investigate</p>
            {[...AGENTS].sort((a,b)=>b.latency-a.latency).map(a => (
              <div key={a.id} onClick={() => { setModal(null); navigate("agents",{agentId:a.id}); }}
                className="flex items-center gap-3 mb-2 cursor-pointer hover:bg-slate-50 rounded-lg px-2 py-1 group transition-colors">
                <span className="text-xs text-slate-600 w-48 truncate group-hover:text-brand transition-colors">{a.name}</span>
                <div className="flex-1 bg-slate-100 rounded-sm h-1.5">
                  <div className="h-1.5 rounded-sm transition-all" style={{width:`${(a.latency/8)*100}%`, background:a.latency>5?"#ef4444":a.latency>3?"#f59e0b":"#16a34a"}} />
                </div>
                <span className="text-xs font-semibold w-10 text-right" style={{color:a.latency>5?"#ef4444":a.latency>3?"#f59e0b":"#16a34a"}}>{a.latency}s</span>
                {a.latency>5 && <span className="text-[10px] text-red-500">⚠ SLA</span>}
                <span className="text-slate-300 group-hover:text-brand">→</span>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Btn onClick={() => { setModal(null); navigate("runtime"); }}>Runtime analytics →</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); navigate("agents"); }}>Fix in agents →</Btn>
          </div>
        </div>
      </Modal>

      {/* ── Error breakdown modal ── */}
      <Modal open={modal==="errors"} onClose={() => setModal(null)} title="Error Rate Breakdown" subtitle="Last 7 days · all agents">
        <div className="space-y-4">
          <StatRow items={[
            { label:"Overall error rate", value:"2.8%",  color:"#ef4444" },
            { label:"Timeouts",           value:"1.2%",  color:"#f59e0b" },
            { label:"Model errors",       value:"0.9%",  color:"#7c3aed" },
            { label:"Tool failures",      value:"0.7%",  color:"#ef4444" },
          ]} />
          <TrendChart labels={DAYS}
            datasets={[{ name:"Error rate %", values:[1.8,2.1,3.4,2.9,2.6,2.4,2.8], color:"#ef4444" }]}
            height={160} referenceValue={5} referenceLabel="5% threshold" />
          <div>
            <p className="text-xs font-semibold text-slate-600 mb-2">Agents with errors — click to investigate</p>
            {AGENTS.filter(a => a.success < 97).map(a => (
              <div key={a.id} onClick={() => { setModal(null); navigate("agents", { agentId: a.id }); }}
                className="flex items-center gap-3 p-2.5 bg-red-50 border border-red-100 rounded-xl mb-2 cursor-pointer hover:bg-red-100 transition-colors group">
                <span className="text-xs font-medium text-slate-700 flex-1 group-hover:text-brand transition-colors">{a.name}</span>
                <span className="text-xs text-red-600 font-bold">{(100-a.success).toFixed(1)}% errors</span>
                <span className="text-xs text-slate-600">{Math.floor(a.execs*(100-a.success)/100)} failed</span>
                <span className="text-slate-300 group-hover:text-brand">→</span>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Btn onClick={() => { setModal(null); navigate("governance"); }}>Governance log →</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); navigate("runtime"); }}>Runtime view →</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
