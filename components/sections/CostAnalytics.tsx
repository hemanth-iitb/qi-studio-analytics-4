"use client";
import { useState } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, Btn } from "@/components/ui/Primitives";
import { BarChart, TrendChart, ComboChart, Donut, HBar, StatRow, MiniSparkline } from "@/components/ui/Charts";
import { Modal, SlideOver, Toast } from "@/components/ui/Modal";
import { AGENTS, MODELS, DAYS, COST_DATA, COST_PREV, COST_30, DEPT_SPEND_TREND, DAYS_30 } from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";
import { fmtNum } from "@/lib/utils";

type CostTab = "spend" | "agents" | "models" | "departments" | "forecast";

const DEPT_COSTS = [
  { dept: "Procurement", cost: 44.2, color: "#1a6ef5", agents: ["intelligent-buying-orchestrator","quick-quote-agent"] },
  { dept: "Legal",        cost: 13.94, color: "#7c3aed", agents: ["contract-review-agent"] },
  { dept: "Risk",         cost: 10.88, color: "#f59e0b", agents: ["supplier-risk-analyzer"] },
  { dept: "IT",           cost: 7.14,  color: "#00897b", agents: ["unified-helpdesk-agent"] },
  { dept: "Engineering",  cost: 3.38,  color: "#16a34a", agents: ["knowledge-file-ingestion","test-arpan-abo"] },
];

export function CostAnalytics() {
  const { navigate } = useNav();
  const [tab, setTab]               = useState<CostTab>("spend");
  const [deptSlide, setDeptSlide]   = useState<typeof DEPT_COSTS[0] | null>(null);
  const [modelModal, setModelModal] = useState<typeof MODELS[0] | null>(null);
  const [toast, setToast]           = useState<string | null>(null);

  const agentTotal = AGENTS.reduce((s, a) => s + a.cost, 0);
  const TABS: { id: CostTab; label: string }[] = [
    { id: "spend",       label: "Spend Trend" },
    { id: "agents",      label: "By Agent" },
    { id: "models",      label: "By Model" },
    { id: "departments", label: "By Department" },
    { id: "forecast",    label: "Forecast" },
  ];

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* KPIs */}
      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Total Spend (7d)"      value={`$${agentTotal.toFixed(2)}`} sub="+14% vs prev" color="#1a6ef5" deltaUp onClick={() => setTab("spend")} />
        <KpiCard label="Projected Monthly"     value="$257.6"  sub="at current rate"  color="#f59e0b" onClick={() => setTab("forecast")} />
        <KpiCard label="Avg Cost / Session"    value="$0.013"  sub="all agents"        color="#00897b" onClick={() => navigate("sessions")} />
        <KpiCard label="Avg Cost / User"       value="$11.98"  sub="per active user"   color="#7c3aed" onClick={() => navigate("users")} />
        <KpiCard label="Highest Cost Agent"    value="$41.20"  sub="intelligent-buying" color="#ef4444" onClick={() => navigate("agents", { agentId: "a1" })} />
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-slate-200">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors
              ${tab===t.id ? "border-brand text-brand" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Spend Trend ── */}
      {tab==="spend" && (
        <div className="space-y-4">
          <Card>
            <SectionHeader title="Daily spend — current vs previous period" sub="Click bars for day breakdown"
              actions={<Btn onClick={() => setToast("CSV exported")}>Export</Btn>} />
            <div className="flex gap-4 mb-3">
              {[["This period","#1a6ef5"],["Prev period","#cbd5e1"]].map(([l,c])=>(
                <span key={l} className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{background:String(c)}} />{l}
                </span>
              ))}
            </div>
            <TrendChart labels={DAYS}
              datasets={[
                { name: "This period ($)", values: COST_DATA,  color: "#1a6ef5" },
                { name: "Prev period ($)", values: COST_PREV,  color: "#cbd5e1", dashed: true },
              ]}
              height={200} currency area />
          </Card>
          <div className="grid grid-cols-3 gap-3">
            {[
              ["Total (7d)",       `$${agentTotal.toFixed(2)}`, "#1a6ef5"],
              ["vs Prev period",   "+14%",                       "#ef4444"],
              ["Lowest day",       "$4.20 (May 2)",              "#16a34a"],
              ["Highest day",      "$12.40 (May 4)",             "#ef4444"],
              ["Daily avg",        `$${(agentTotal/7).toFixed(2)}`, "#00897b"],
              ["Weekly rate",      "$59.92/wk",                  "#7c3aed"],
            ].map(([k,v,c])=>(
              <div key={String(k)} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div className="text-[10px] text-slate-400 mb-1">{k}</div>
                <div className="text-lg font-bold" style={{color:String(c)}}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── By Agent ── */}
      {tab==="agents" && (
        <div className="space-y-4">
          <Card>
            <SectionHeader title="Agent cost ledger" sub="Click any agent for full analytics"
              actions={
                <div className="flex gap-2">
                  <Btn onClick={() => setToast("CSV exported")}>Export CSV</Btn>
                  <Btn variant="solid" onClick={() => navigate("agents")}>Open Agent Analytics →</Btn>
                </div>
              } />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead><tr className="bg-slate-50 border-b border-slate-200">
                  {["Agent","Dept","Env","Model","Executions","Tokens","7d Trend","Avg Latency","Total Cost","Share",""].map(h=>(
                    <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {[...AGENTS].sort((a,b)=>b.cost-a.cost).map(a=>(
                    <tr key={a.id} onClick={() => navigate("agents", { agentId: a.id })}
                      className="border-b border-slate-100 hover:bg-blue-50/40 cursor-pointer transition-colors">
                      <td className="px-3 py-2.5 font-semibold text-brand text-xs">{a.name}</td>
                      <td className="px-3 py-2.5"><Pill color="gray" size="xs">{a.dept}</Pill></td>
                      <td className="px-3 py-2.5"><Pill color={a.env==="PROD"?"green":"amber"} size="xs">{a.env}</Pill></td>
                      <td className="px-3 py-2.5"><Pill color="blue" size="xs">{a.model}</Pill></td>
                      <td className="px-3 py-2.5 text-slate-700">{a.execs.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-slate-700">{fmtNum(a.tokens)}</td>
                      <td className="px-3 py-2.5 w-16"><MiniSparkline values={COST_DATA.map(d=>d*(a.cost/agentTotal))} color="#1a6ef5" height={24} /></td>
                      <td className="px-3 py-2.5" style={{color:a.latency>5?"#ef4444":"#64748b"}}>{a.latency}s</td>
                      <td className="px-3 py-2.5 font-bold" style={{color:a.cost>20?"#ef4444":a.cost>5?"#f59e0b":"#0f172a"}}>${a.cost.toFixed(2)}</td>
                      <td className="px-3 py-2.5 w-28">
                        <div className="flex items-center gap-1.5">
                          <div className="flex-1 bg-slate-100 rounded-sm h-1.5">
                            <div className="h-1.5 rounded-sm bg-brand" style={{width:`${(a.cost/agentTotal)*100}%`}} />
                          </div>
                          <span className="text-[10px] text-slate-400 w-6">{Math.round((a.cost/agentTotal)*100)}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-slate-300">→</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ── By Model ── */}
      {tab==="models" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Cost share by model" />
              <div className="flex gap-6 items-center">
                <Donut size={120} centerLabel="$75.9"
                  segments={MODELS.map((m,i)=>({ label:m.name, value:m.cost, color:["#1a6ef5","#00897b","#16a34a","#7c3aed"][i] }))} />
                <div className="flex-1 space-y-2">
                  {MODELS.map((m,i)=>(
                    <div key={m.name} onClick={() => setModelModal(m)}
                      className="flex items-center gap-2 text-xs cursor-pointer hover:bg-slate-50 rounded p-1 transition-colors group">
                      <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{background:["#1a6ef5","#00897b","#16a34a","#7c3aed"][i]}} />
                      <span className="text-slate-500 flex-1 truncate">{m.name}</span>
                      <span className="font-bold text-slate-700">${m.cost.toFixed(2)}</span>
                      <span className="text-brand opacity-0 group-hover:opacity-100 text-xs">→</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
            <Card>
              <SectionHeader title="Requests per model" />
              <BarChart labels={MODELS.map(m=>m.name.slice(0,12))}
                datasets={[{ name:"Requests", values:MODELS.map(m=>m.requests), color:"#7c3aed" }]}
                height={180} />
            </Card>
          </div>
          <Card>
            <SectionHeader title="Model cost comparison" sub="Click row to drill into model"
              actions={<Btn onClick={() => setToast("CSV exported")}>Export CSV</Btn>} />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead><tr className="bg-slate-50 border-b border-slate-200">
                  {["Model","Provider","Requests","Tokens","Avg Latency","Input $/1K","Output $/1K","Total Cost","$/Request",""].map(h=>(
                    <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {MODELS.map(m=>(
                    <tr key={m.name} onClick={() => setModelModal(m)}
                      className="border-b border-slate-100 hover:bg-blue-50/40 cursor-pointer transition-colors">
                      <td className="px-3 py-2.5 font-semibold text-slate-800">{m.name}</td>
                      <td className="px-3 py-2.5"><Pill color={m.provider==="OpenAI"?"blue":"purple"} size="xs">{m.provider}</Pill></td>
                      <td className="px-3 py-2.5 text-slate-700">{m.requests.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-slate-700">{fmtNum(m.tokens)}</td>
                      <td className="px-3 py-2.5" style={{color:m.latency>3?"#f59e0b":"#64748b"}}>{m.latency}s</td>
                      <td className="px-3 py-2.5 text-slate-400">${m.inputCost}</td>
                      <td className="px-3 py-2.5 text-slate-400">{m.outputCost?`$${m.outputCost}`:"—"}</td>
                      <td className="px-3 py-2.5 font-bold text-brand">${m.cost.toFixed(2)}</td>
                      <td className="px-3 py-2.5 text-slate-500 font-mono">${(m.cost/m.requests).toFixed(4)}</td>
                      <td className="px-3 py-2.5 text-slate-300">→</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ── By Department ── */}
      {tab==="departments" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Spend by department" sub="Click to inspect agents" />
              {DEPT_COSTS.map(d=>(
                <div key={d.dept} onClick={() => setDeptSlide(d)}
                  className="cursor-pointer hover:bg-slate-50 rounded-lg px-1 -mx-1 py-0.5 transition-colors group">
                  <HBar label={d.dept} value={d.cost} max={45} color={d.color} prefix="$"
                    sublabel={`${d.agents.length} agent${d.agents.length>1?"s":""}`} onClick={() => setDeptSlide(d)} />
                </div>
              ))}
            </Card>
            <Card>
              <SectionHeader title="Department spend trend" sub="Last 7 days" />
              <TrendChart labels={DAYS}
                datasets={DEPT_COSTS.map(d=>({ name:d.dept, values:DEPT_SPEND_TREND[d.dept]??COST_DATA.map(v=>v*(d.cost/agentTotal)*7), color:d.color }))}
                height={200} currency />
            </Card>
          </div>
        </div>
      )}

      {/* ── Forecast ── */}
      {tab==="forecast" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Current 7d spend",    value:`$${agentTotal.toFixed(2)}`,     color:"#1a6ef5" },
            { label:"Projected monthly",   value:"$257.6",                          color:"#f59e0b" },
            { label:"Annual forecast",     value:"$3,091",                          color:"#7c3aed" },
            { label:"Budget remaining",    value:"$100.0K",                         color:"#16a34a" },
            { label:"Days until quota",    value:"∞",                               color:"#00897b" },
            { label:"Risk level",          value:"Low",                             color:"#16a34a" },
          ]} />
          <Card>
            <SectionHeader title="30-day spend + 14-day projection" sub="Dotted line = forecast at current burn rate" />
            <TrendChart
              labels={[...Array.from({length:30},(_,i)=>`Apr ${9+i}`),"May 9","May 10","May 11","May 12","May 13","May 14"]}
              datasets={[
                { name:"Actual ($)",    values:[...COST_30,...Array(6).fill(0)], color:"#1a6ef5" },
                { name:"Forecast ($)",  values:[...Array(30).fill(0),...Array.from({length:6},()=>agentTotal/7)], color:"#f59e0b", dashed:true },
              ]}
              height={220} currency area />
          </Card>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
            <strong>⚠ Trend note:</strong> Legal department spend is +78% vs last month.
            Consider reviewing <button onClick={()=>navigate("agents",{agentId:"a8"})} className="underline font-semibold">contract-review-agent</button> model config or setting a hard budget cap.
          </div>
          <div className="flex gap-2">
            <Btn onClick={() => navigate("optimization")} className="flex-1 text-center">View optimization tips →</Btn>
            <Btn variant="solid" onClick={() => navigate("budgets")} className="flex-1 text-center">Set budget alerts →</Btn>
          </div>
        </div>
      )}

      {/* Dept slide-over */}
      <SlideOver open={!!deptSlide} onClose={() => setDeptSlide(null)}
        title={deptSlide?`${deptSlide.dept} — Cost Breakdown`:""} subtitle="Department-level AI spend">
        {deptSlide && (
          <div className="space-y-4">
            <StatRow items={[
              { label:"Total spend (7d)", value:`$${deptSlide.cost.toFixed(2)}`, color:"#1a6ef5" },
              { label:"Active agents",    value:deptSlide.agents.length },
              { label:"Share of total",   value:`${Math.round(deptSlide.cost/agentTotal*100)}%`, color:"#7c3aed" },
            ]} />
            <Card>
              <SectionHeader title="7-day spend trend" />
              <TrendChart labels={DAYS}
                datasets={[{ name:"Cost ($)", values:DEPT_SPEND_TREND[deptSlide.dept]??COST_DATA.map(v=>v*(deptSlide.cost/agentTotal)*7), color:deptSlide.color }]}
                height={140} currency area />
            </Card>
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Agents in {deptSlide.dept}</p>
              {AGENTS.filter(a=>a.dept===deptSlide.dept).map(a=>(
                <div key={a.id} onClick={() => { setDeptSlide(null); navigate("agents",{agentId:a.id}); }}
                  className="flex items-center gap-3 p-2.5 border border-slate-100 rounded-xl mb-2 hover:bg-slate-50 cursor-pointer transition-colors">
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-800">{a.name}</p>
                    <p className="text-[11px] text-slate-400">{a.execs} execs · {a.latency}s avg · {a.success}% ok</p>
                  </div>
                  <span className="text-xs font-bold" style={{color:a.cost>20?"#ef4444":a.cost>5?"#f59e0b":"#16a34a"}}>${a.cost.toFixed(2)}</span>
                  <span className="text-slate-300">→</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Btn onClick={() => navigate("reports")} className="flex-1">Chargeback report</Btn>
              <Btn variant="solid" onClick={() => { setDeptSlide(null); navigate("budgets"); }} className="flex-1">Set budget →</Btn>
            </div>
          </div>
        )}
      </SlideOver>

      {/* Model detail modal */}
      <Modal open={!!modelModal} onClose={() => setModelModal(null)} title={modelModal?.name??""} subtitle="Model cost analytics">
        {modelModal && (
          <div className="space-y-4">
            <StatRow items={[
              { label:"Requests",     value:modelModal.requests.toLocaleString() },
              { label:"Total tokens", value:fmtNum(modelModal.tokens) },
              { label:"Avg latency",  value:`${modelModal.latency}s` },
              { label:"Total cost",   value:`$${modelModal.cost.toFixed(2)}`, color:"#1a6ef5" },
              { label:"Cost/request", value:`$${(modelModal.cost/modelModal.requests).toFixed(4)}`, color:"#00897b" },
              { label:"Provider",     value:modelModal.provider },
            ]} />
            <Card>
              <SectionHeader title="Daily usage trend" />
              <BarChart labels={DAYS}
                datasets={[{ name:"Requests", values:COST_DATA.map(d=>Math.floor(d*modelModal.requests/agentTotal*7)), color:"#7c3aed" }]}
                height={140} />
            </Card>
            <div>
              <p className="text-xs font-semibold text-slate-600 mb-2">Agents using {modelModal.name}</p>
              {AGENTS.filter(a=>a.model===modelModal.name).map(a=>(
                <div key={a.id} onClick={() => { setModelModal(null); navigate("agents",{agentId:a.id}); }}
                  className="flex items-center gap-2 p-2 border border-slate-100 rounded-xl mb-1.5 cursor-pointer hover:bg-slate-50 transition-colors">
                  <span className="text-xs font-medium text-slate-700 flex-1">{a.name}</span>
                  <Pill color={a.env==="PROD"?"green":"amber"} size="xs">{a.env}</Pill>
                  <span className="text-xs font-bold text-brand">${a.cost.toFixed(2)}</span>
                  <span className="text-slate-300">→</span>
                </div>
              ))}
            </div>
            <div className="flex gap-2 justify-end">
              <Btn onClick={() => navigate("optimization")}>Optimization tips</Btn>
              <Btn variant="solid" onClick={() => { setModelModal(null); navigate("models"); }}>Full model analytics →</Btn>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
