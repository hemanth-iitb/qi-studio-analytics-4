"use client";
import { useState, useEffect } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, MiniBar, Btn } from "@/components/ui/Primitives";
import { BarChart, TrendChart, ComboChart, PercentileBar, StatRow, MiniSparkline } from "@/components/ui/Charts";
import { Modal, SlideOver, Toast } from "@/components/ui/Modal";
import { AGENTS, DAYS, SESSIONS, agentDailyCost, agentDailyExecs, agentDailyLatency, agentLatencyPercentiles, agentTokenBreakdown, agentErrors } from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";
import type { Agent } from "@/types";
import { fmtNum } from "@/lib/utils";

// ─── Drilldown tabs ───────────────────────────────────────────────────────────
type Tab = "overview" | "cost" | "latency" | "tokens" | "errors" | "sessions";

function AgentDrilldown({ agent, onBack }: { agent: Agent; onBack: () => void }) {
  const { navigate } = useNav();
  const [tab, setTab] = useState<Tab>("overview");
  const [modal, setModal] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const costSeries   = agentDailyCost(agent);
  const execSeries   = agentDailyExecs(agent);
  const latSeries    = agentDailyLatency(agent);
  const percentiles  = agentLatencyPercentiles(agent);
  const tokenBreak   = agentTokenBreakdown(agent);
  const errors       = agentErrors(agent);

  const TABS: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "cost",     label: "Cost & Spend" },
    { id: "latency",  label: "Latency" },
    { id: "tokens",   label: "Tokens" },
    { id: "errors",   label: "Errors" },
    { id: "sessions", label: "Sessions" },
  ];

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs">
        <button onClick={onBack} className="text-brand hover:underline font-medium">All agents</button>
        <span className="text-slate-300">/</span>
        <span className="text-slate-500 truncate max-w-xs">{agent.name}</span>
        <div className="ml-auto flex gap-2">
          <Btn onClick={() => setModal("reindex")}>Re-index</Btn>
          <Btn onClick={() => navigate("sessions", { agentId: agent.id })}>Sessions →</Btn>
          <Btn variant="solid" onClick={() => navigate("optimization")}>Optimization tips</Btn>
        </div>
      </div>

      {/* Agent header */}
      <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-xl p-4">
        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-xl shrink-0">🤖</div>
        <div className="flex-1">
          <h2 className="text-sm font-bold text-slate-800">{agent.name}</h2>
          <div className="flex gap-2 mt-1 flex-wrap">
            <Pill color={agent.env === "PROD" ? "green" : "amber"}>{agent.env}</Pill>
            <Pill color="gray">{agent.dept}</Pill>
            <Pill color="blue">{agent.model}</Pill>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-brand">${agent.cost.toFixed(2)}</div>
          <div className="text-xs text-slate-400">total cost (7d)</div>
        </div>
      </div>

      {/* KPI row */}
      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Total Executions" value={agent.execs.toLocaleString()} color="#1a6ef5" onClick={() => setTab("overview")} />
        <KpiCard label="Total Tokens" value={fmtNum(agent.tokens)} color="#7c3aed" onClick={() => setTab("tokens")} />
        <KpiCard label="Total Cost" value={`$${agent.cost.toFixed(2)}`} color="#1a6ef5" onClick={() => setTab("cost")} />
        <KpiCard label="Avg Cost / Exec" value={`$${agent.avgCost.toFixed(4)}`} color="#00897b" />
        <KpiCard label="Avg Latency" value={`${agent.latency}s`} color={agent.latency > 5 ? "#ef4444" : "#f59e0b"} onClick={() => setTab("latency")} />
        <KpiCard label="Success Rate" value={`${agent.success}%`} color="#16a34a" onClick={() => setTab("errors")} />
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-slate-200 gap-0">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors -mb-px ${tab === t.id ? "border-brand text-brand" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Overview tab ── */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Daily executions vs cost" sub="7-day trend" />
              <ComboChart labels={DAYS} bars={{ name: "Executions", values: execSeries, color: "#1a6ef5" }}
                line={{ name: "Cost ($)", values: costSeries, color: "#f59e0b" }} height={160} />
            </Card>
            <Card>
              <SectionHeader title="Daily latency trend" sub="Avg response time per day" />
              <TrendChart labels={DAYS}
                datasets={[{ name: "Latency (s)", values: latSeries, color: agent.latency > 5 ? "#ef4444" : "#f59e0b" }]}
                referenceValue={5} referenceLabel="5s SLA" height={160} area />
            </Card>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Token breakdown" />
              {[
                ["Prompt tokens",     tokenBreak.prompt,      "#1a6ef5", `${Math.round(tokenBreak.prompt/agent.tokens*100)}%`],
                ["Completion tokens", tokenBreak.completion,  "#00897b", `${Math.round(tokenBreak.completion/agent.tokens*100)}%`],
                ["Retrieval tokens",  tokenBreak.retrieval,   "#7c3aed", `${Math.round(tokenBreak.retrieval/agent.tokens*100)}%`],
              ].map(([l,v,c,p]) => (
                <div key={String(l)} className="flex items-center gap-3 mb-3">
                  <span className="text-xs text-slate-600 w-36 shrink-0">{l}</span>
                  <div className="flex-1"><MiniBar pct={Number(p.toString().replace("%",""))} color={String(c)} /></div>
                  <span className="text-xs text-slate-400 w-8">{p}</span>
                  <span className="text-xs font-semibold text-slate-700 w-14 text-right">{fmtNum(Number(v))}</span>
                </div>
              ))}
            </Card>
            <Card>
              <SectionHeader title="Cost breakdown" />
              {[
                ["Model cost",       agent.cost * 0.86, "#1a6ef5"],
                ["Embedding cost",   agent.cost * 0.10, "#00897b"],
                ["Tool / API cost",  agent.cost * 0.04, "#f59e0b"],
              ].map(([l,v,c]) => (
                <div key={String(l)} className="flex items-center gap-3 mb-3">
                  <span className="text-xs text-slate-600 w-36 shrink-0">{l}</span>
                  <div className="flex-1"><MiniBar pct={(Number(v)/agent.cost)*100} color={String(c)} /></div>
                  <span className="text-xs font-semibold text-slate-700 w-12 text-right">${Number(v).toFixed(2)}</span>
                </div>
              ))}
              <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between text-xs">
                <span className="text-slate-500">Total cost (7d)</span>
                <span className="font-bold text-brand">${agent.cost.toFixed(2)}</span>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* ── Cost tab ── */}
      {tab === "cost" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Total cost (7d)", value: `$${agent.cost.toFixed(2)}`, color: "#1a6ef5" },
            { label: "Avg cost / exec", value: `$${agent.avgCost.toFixed(4)}`, color: "#00897b" },
            { label: "Projected monthly", value: `$${(agent.cost * 4.3).toFixed(2)}`, color: "#f59e0b" },
            { label: "Cost rank", value: `#${[...AGENTS].sort((a,b)=>b.cost-a.cost).findIndex(a=>a.id===agent.id)+1} of ${AGENTS.length}`, color: "#7c3aed" },
          ]} />
          <Card>
            <SectionHeader title="Daily cost trend" sub="7 days · with projection" />
            <TrendChart labels={[...DAYS, "May 9", "May 10"]}
              datasets={[
                { name: "Actual cost",    values: [...costSeries, 0, 0], color: "#1a6ef5", area: false } as never,
                { name: "Projected cost", values: [...costSeries.map(()=>0), agent.cost/7, agent.cost/7], color: "#f59e0b", dashed: true },
              ]}
              height={180} currency area />
          </Card>
          <div className="grid grid-cols-3 gap-3">
            {[
              ["Model cost",      `$${(agent.cost*0.86).toFixed(2)}`, "86%", "#1a6ef5"],
              ["Embedding cost",  `$${(agent.cost*0.10).toFixed(2)}`, "10%", "#00897b"],
              ["Tool/API cost",   `$${(agent.cost*0.04).toFixed(2)}`, "4%",  "#f59e0b"],
            ].map(([l,v,p,c]) => (
              <div key={String(l)} className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div className="text-xs text-slate-400 mb-1">{l}</div>
                <div className="text-xl font-bold" style={{color:String(c)}}>{v}</div>
                <div className="text-xs text-slate-400">{p} of total</div>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Btn onClick={() => navigate("cost")} className="flex-1 text-center">Full cost ledger →</Btn>
            <Btn variant="solid" onClick={() => navigate("optimization")} className="flex-1 text-center">Optimization tips →</Btn>
          </div>
        </div>
      )}

      {/* ── Latency tab ── */}
      {tab === "latency" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Avg latency", value: `${agent.latency}s`, color: agent.latency>5?"#ef4444":"#f59e0b" },
            { label: "P95 latency", value: `${percentiles.p95}s`, color: "#ef4444" },
            { label: "P99 latency", value: `${percentiles.p99}s`, color: "#7c3aed" },
            { label: "SLA breach", value: agent.latency > 5 ? "YES" : "NO", color: agent.latency>5?"#ef4444":"#16a34a" },
          ]} />
          {agent.latency > 5 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700 flex items-center gap-2">
              <span>⚠️</span>
              <span>This agent exceeds the 5s SLA threshold. P95 is {percentiles.p95}s. Consider model downgrade or prompt optimization.</span>
              <Btn onClick={() => navigate("optimization")} className="ml-auto shrink-0">Fix it →</Btn>
            </div>
          )}
          <Card>
            <SectionHeader title="Latency trend" sub="7-day daily average with SLA line" />
            <TrendChart labels={DAYS}
              datasets={[{ name: "Avg latency (s)", values: latSeries, color: "#f59e0b" }]}
              referenceValue={5} referenceLabel="5s SLA" height={180} area />
          </Card>
          <Card>
            <SectionHeader title="Latency percentiles" sub="Distribution of response times" />
            <PercentileBar {...percentiles} threshold={5} />
          </Card>
          <Card>
            <SectionHeader title="Latency breakdown by step" sub="Where time is spent" />
            {[
              ["LLM call",         agent.latency * 0.72, "#1a6ef5"],
              ["Tool calls",       agent.latency * 0.16, "#f59e0b"],
              ["Knowledge retrieval", agent.latency * 0.08, "#00897b"],
              ["Network / queue",  agent.latency * 0.04, "#94a3b8"],
            ].map(([l,v,c]) => (
              <div key={String(l)} className="flex items-center gap-3 mb-2.5">
                <span className="text-xs text-slate-600 w-40 shrink-0">{l}</span>
                <div className="flex-1"><MiniBar pct={(Number(v)/agent.latency)*100} color={String(c)} height={8} /></div>
                <span className="text-xs font-semibold text-slate-700 w-12 text-right">{Number(v).toFixed(2)}s</span>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* ── Tokens tab ── */}
      {tab === "tokens" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Total tokens (7d)", value: fmtNum(agent.tokens), color: "#7c3aed" },
            { label: "Prompt tokens",     value: fmtNum(tokenBreak.prompt),     color: "#1a6ef5" },
            { label: "Completion tokens", value: fmtNum(tokenBreak.completion), color: "#00897b" },
            { label: "Avg tokens / exec", value: fmtNum(Math.floor(agent.tokens / agent.execs)), color: "#f59e0b" },
          ]} />
          <Card>
            <SectionHeader title="Daily token consumption" sub="7-day trend" />
            <BarChart labels={DAYS}
              datasets={[
                { name: "Prompt",     values: execSeries.map(e => Math.floor(e * tokenBreak.prompt / agent.execs * 7)),     color: "#1a6ef5" },
                { name: "Completion", values: execSeries.map(e => Math.floor(e * tokenBreak.completion / agent.execs * 7)), color: "#00897b" },
                { name: "Retrieval",  values: execSeries.map(e => Math.floor(e * tokenBreak.retrieval / agent.execs * 7)),  color: "#7c3aed" },
              ]}
              height={180} stacked />
          </Card>
          <Card>
            <SectionHeader title="Token efficiency" sub="Tokens per output token — lower is more efficient" />
            <div className="grid grid-cols-2 gap-3">
              {[
                ["Input:Output ratio", `${(tokenBreak.prompt/tokenBreak.completion).toFixed(1)}:1`],
                ["Avg prompt length",  `${fmtNum(Math.floor(tokenBreak.prompt/agent.execs))} tok`],
                ["Avg completion",     `${fmtNum(Math.floor(tokenBreak.completion/agent.execs))} tok`],
                ["Context utilization","68%"],
              ].map(([k,v]) => (
                <div key={String(k)} className="bg-slate-50 rounded-xl p-3">
                  <div className="text-[10px] text-slate-400">{k}</div>
                  <div className="text-sm font-bold text-slate-800 mt-0.5">{v}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ── Errors tab ── */}
      {tab === "errors" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Success rate",   value: `${agent.success}%`, color: "#16a34a" },
            { label: "Error rate",     value: `${(100-agent.success).toFixed(1)}%`, color: "#ef4444" },
            { label: "Total failed",   value: Math.floor(agent.execs * (100-agent.success) / 100), color: "#ef4444" },
            { label: "Total executions", value: agent.execs.toLocaleString(), color: "#0f172a" },
          ]} />
          <Card>
            <SectionHeader title="Error type breakdown" />
            {[
              ["Timeouts",         errors.timeouts,        "#ef4444"],
              ["Model errors",     errors.modelErrors,     "#f59e0b"],
              ["Tool failures",    errors.toolFailures,    "#7c3aed"],
              ["Context overflow", errors.contextOverflow, "#00897b"],
            ].map(([l,v,c]) => (
              <div key={String(l)} className="flex items-center gap-3 mb-3">
                <span className="text-xs text-slate-600 w-36 shrink-0">{l}</span>
                <div className="flex-1">
                  <MiniBar pct={Number(v) / Math.floor(agent.execs*(100-agent.success)/100) * 100} color={String(c)} height={8} />
                </div>
                <span className="text-xs font-semibold w-8 text-right" style={{color:String(c)}}>{v}</span>
              </div>
            ))}
          </Card>
          <Card>
            <SectionHeader title="Daily error trend" sub="Failed executions per day" />
            <BarChart labels={DAYS}
              datasets={[{ name: "Errors", values: execSeries.map(e => Math.max(0, Math.floor(e*(100-agent.success)/100))), color: "#ef4444" }]}
              height={140} />
          </Card>
          <div className="flex gap-2">
            <Btn onClick={() => navigate("sessions", { agentId: agent.id })} className="flex-1 text-center">Inspect failed sessions →</Btn>
            <Btn variant="solid" onClick={() => navigate("governance")} className="flex-1 text-center">View audit log →</Btn>
          </div>
        </div>
      )}

      {/* ── Sessions tab ── */}
      {tab === "sessions" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Sessions (7d)",    value: Math.floor(agent.execs * 0.6).toLocaleString() },
            { label: "Avg turns",        value: "7.2" },
            { label: "Avg cost/session", value: `$${(agent.cost / (agent.execs * 0.6)).toFixed(4)}` },
            { label: "Avg tokens/session", value: fmtNum(Math.floor(agent.tokens / (agent.execs * 0.6))) },
          ]} />
          <Card>
            <SectionHeader title="Recent sessions" sub="Click to view full distributed trace"
              actions={<Btn onClick={() => navigate("sessions", { agentId: agent.id })}>All sessions →</Btn>} />
            <table className="w-full border-collapse text-xs">
              <thead><tr className="bg-slate-50 border-b border-slate-200">
                {["Session ID","User","Turns","Tokens","Cost","Latency","Status",""].map(h=>(
                  <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-slate-500">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {SESSIONS.slice(0,4).map(s=>(
                  <tr key={s.id} onClick={() => navigate("sessions", { sessionId: s.id })}
                    className="border-b border-slate-100 cursor-pointer hover:bg-blue-50/40 transition-colors">
                    <td className="px-3 py-2.5 font-mono text-[11px] text-brand font-semibold">{s.id.toUpperCase()}</td>
                    <td className="px-3 py-2.5 font-mono text-[10px] text-slate-400 max-w-[120px] truncate">{s.user}</td>
                    <td className="px-3 py-2.5 text-slate-700">{s.turns}</td>
                    <td className="px-3 py-2.5 text-slate-700">{s.tokens.toLocaleString()}</td>
                    <td className="px-3 py-2.5 font-semibold text-slate-800">{s.cost}</td>
                    <td className="px-3 py-2.5 text-slate-600">{s.latency}</td>
                    <td className="px-3 py-2.5"><Pill color="green" size="xs">{s.status}</Pill></td>
                    <td className="px-3 py-2.5 text-slate-300">→</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* Re-index modal */}
      <Modal open={modal==="reindex"} onClose={()=>setModal(null)} title="Trigger Re-index" width="md">
        <div className="space-y-4">
          <p className="text-sm text-slate-600">Re-processes all knowledge library files linked to this agent.</p>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
            ⚠️ Re-indexing takes 2–5 minutes. The agent stays available during this process.
          </div>
          <div className="flex justify-end gap-2">
            <Btn onClick={()=>setModal(null)}>Cancel</Btn>
            <Btn variant="solid" color="#f59e0b" onClick={()=>{setModal(null);setToast("Re-index triggered successfully");}}>Confirm re-index</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Agent list ───────────────────────────────────────────────────────────────
export function AgentAnalytics() {
  const { navigate, drilldown } = useNav();
  const [selected, setSelected] = useState<Agent | null>(null);
  const [search, setSearch] = useState("");
  const [filterEnv, setFilterEnv] = useState<"all"|"PROD"|"DEV">("all");
  const [sortBy, setSortBy] = useState<"cost"|"execs"|"latency">("cost");
  const [toast, setToast] = useState<string|null>(null);

  useEffect(() => {
    if (drilldown.agentId) {
      const a = AGENTS.find(ag => ag.id === drilldown.agentId);
      if (a) setSelected(a);
    }
  }, [drilldown.agentId]);

  if (selected) return <AgentDrilldown agent={selected} onBack={() => setSelected(null)} />;

  const filtered = AGENTS
    .filter(a => (filterEnv==="all"||a.env===filterEnv) && a.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a,b) => b[sortBy] - a[sortBy]);

  const totalCost = AGENTS.reduce((s,a)=>s+a.cost,0);

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Total Agents" value={AGENTS.length} color="#1a6ef5" />
        <KpiCard label="PROD Agents" value={AGENTS.filter(a=>a.env==="PROD").length} color="#16a34a" onClick={()=>setFilterEnv("PROD")} />
        <KpiCard label="Total Executions" value={fmtNum(AGENTS.reduce((s,a)=>s+a.execs,0))} color="#7c3aed" />
        <KpiCard label="Total Tokens" value={fmtNum(AGENTS.reduce((s,a)=>s+a.tokens,0))} color="#00897b" />
        <KpiCard label="Total Cost" value={`$${totalCost.toFixed(2)}`} color="#1a6ef5" onClick={()=>navigate("cost")} />
      </div>

      {/* Sparkline overview */}
      <div className="grid grid-cols-4 gap-3">
        {[...AGENTS].sort((a,b)=>b.cost-a.cost).slice(0,4).map(a=>(
          <div key={a.id} onClick={()=>setSelected(a)}
            className="bg-white border border-slate-200 rounded-xl p-3 cursor-pointer hover:border-blue-300 hover:shadow-md transition-all group">
            <div className="flex items-start justify-between mb-1">
              <div className="text-xs font-semibold text-slate-700 truncate max-w-[120px] group-hover:text-brand transition-colors">{a.name}</div>
              <Pill color={a.env==="PROD"?"green":"amber"} size="xs">{a.env}</Pill>
            </div>
            <div className="text-lg font-bold text-brand mb-1">${a.cost.toFixed(2)}</div>
            <MiniSparkline values={agentDailyCost(a)} color="#1a6ef5" height={28} />
            <div className="flex justify-between mt-1 text-[10px] text-slate-400">
              <span>{a.execs} execs</span>
              <span>{a.latency}s avg</span>
              <span>{a.success}% ok</span>
            </div>
          </div>
        ))}
      </div>

      <Card>
        <SectionHeader title="All agents" sub="Click any row to open full analytics"
          actions={
            <div className="flex gap-2">
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search…"
                className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30" />
              <div className="flex border border-slate-200 rounded-lg overflow-hidden">
                {(["all","PROD","DEV"] as const).map(e=>(
                  <button key={e} onClick={()=>setFilterEnv(e)}
                    className={`text-xs px-2 py-1.5 font-medium transition-colors ${filterEnv===e?"bg-brand text-white":"text-slate-500 hover:bg-slate-50"}`}>{e}</button>
                ))}
              </div>
              <select value={sortBy} onChange={e=>setSortBy(e.target.value as "cost"|"execs"|"latency")}
                className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-500 focus:outline-none">
                <option value="cost">Sort: Cost</option>
                <option value="execs">Sort: Executions</option>
                <option value="latency">Sort: Latency</option>
              </select>
              <Btn variant="solid" onClick={()=>setToast("CSV exported")}>Export CSV</Btn>
            </div>
          }>
        </SectionHeader>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                {["Agent name","Dept","Env","Model","Executions","Tokens","7d Trend","Success %","Avg Latency","Total Cost",""].map(h=>(
                  <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(a=>(
                <tr key={a.id} onClick={()=>setSelected(a)}
                  className="border-b border-slate-100 cursor-pointer hover:bg-blue-50/40 transition-colors">
                  <td className="px-3 py-2.5 font-semibold text-brand text-xs">{a.name}</td>
                  <td className="px-3 py-2.5"><Pill color="gray" size="xs">{a.dept}</Pill></td>
                  <td className="px-3 py-2.5"><Pill color={a.env==="PROD"?"green":"amber"} size="xs">{a.env}</Pill></td>
                  <td className="px-3 py-2.5"><Pill color="blue" size="xs">{a.model}</Pill></td>
                  <td className="px-3 py-2.5 text-slate-700">{a.execs.toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-slate-700">{fmtNum(a.tokens)}</td>
                  <td className="px-3 py-2.5 w-20"><MiniSparkline values={agentDailyCost(a)} color="#1a6ef5" height={24} /></td>
                  <td className="px-3 py-2.5 font-semibold" style={{color:a.success>97?"#16a34a":a.success>94?"#f59e0b":"#ef4444"}}>{a.success}%</td>
                  <td className="px-3 py-2.5" style={{color:a.latency>5?"#ef4444":"#64748b"}}>{a.latency}s</td>
                  <td className="px-3 py-2.5 font-bold" style={{color:a.cost>20?"#ef4444":a.cost>5?"#f59e0b":"#0f172a"}}>${a.cost.toFixed(2)}</td>
                  <td className="px-3 py-2.5 text-slate-300">→</td>
                </tr>
              ))}
              {filtered.length===0 && <tr><td colSpan={11} className="px-3 py-8 text-center text-slate-400 text-xs">No agents match your filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
