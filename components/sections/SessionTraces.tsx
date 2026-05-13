"use client";
import { useState, useEffect } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, Btn } from "@/components/ui/Primitives";
import { BarChart, TrendChart, ComboChart, StatRow, MiniSparkline } from "@/components/ui/Charts";
import { Modal, SlideOver, Toast } from "@/components/ui/Modal";
import { SESSIONS, TRACE_STEPS, AGENTS, DAYS, SESSION_COST_DISTRIBUTION, TOP_PROMPTS } from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";
import type { Session, TraceStep } from "@/types";
import { fmtNum } from "@/lib/utils";

const STEP_COLORS: Record<TraceStep["type"], string> = {
  user: "#64748b", retrieval: "#00897b", model: "#1a6ef5", agent: "#16a34a", tool: "#f59e0b",
};
const STEP_PILL: Record<TraceStep["type"], "gray"|"teal"|"blue"|"green"|"amber"> = {
  user: "gray", retrieval: "teal", model: "blue", agent: "green", tool: "amber",
};

// ─── Session cost distribution mini chart ─────────────────────────────────────
function CostDistBar({ range, count, pct }: { range: string; count: number; pct: number }) {
  return (
    <div className="flex items-center gap-2 mb-2">
      <span className="text-[10px] font-mono text-slate-500 w-24 shrink-0">{range}</span>
      <div className="flex-1 bg-slate-100 rounded-sm h-2">
        <div className="h-2 rounded-sm bg-brand" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-semibold text-slate-700 w-10 text-right">{count}</span>
      <span className="text-[10px] text-slate-400 w-6">{pct}%</span>
    </div>
  );
}

// ─── Full distributed trace view ──────────────────────────────────────────────
function TraceView({ session, onBack }: { session: Session; onBack: () => void }) {
  const { navigate } = useNav();
  const [expandedStep, setExpandedStep] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<"trace" | "cost" | "tokens" | "compare">("trace");
  const [modal, setModal]  = useState<string | null>(null);
  const [toast, setToast]  = useState<string | null>(null);

  const agent       = AGENTS.find(a => a.name.slice(0, 16) === session.agent.slice(0, 16));
  const totalCost   = TRACE_STEPS.reduce((s, st) => s + parseFloat(st.cost.replace("$", "")), 0);
  const totalTokens = TRACE_STEPS.reduce((s, st) => s + st.tokens, 0);
  const modelSteps  = TRACE_STEPS.filter(s => s.type === "model");
  const modelCost   = modelSteps.reduce((s, st) => s + parseFloat(st.cost.replace("$", "")), 0);
  const toolSteps   = TRACE_STEPS.filter(s => s.type === "tool");
  const toolCost    = toolSteps.reduce((s, st) => s + parseFloat(st.cost.replace("$", "")), 0);

  const tabs = [
    { id: "trace",   label: "Distributed Trace" },
    { id: "cost",    label: "Cost Breakdown" },
    { id: "tokens",  label: "Token Timeline" },
    { id: "compare", label: "Compare Sessions" },
  ] as const;

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs">
        <button onClick={onBack} className="text-brand hover:underline font-medium">← All sessions</button>
        <span className="text-slate-300">/</span>
        <span className="text-slate-500 font-mono">{session.id.toUpperCase()}</span>
        <div className="ml-auto flex gap-2">
          <Btn onClick={() => setToast("JSON exported")}>Export JSON</Btn>
          <Btn onClick={() => setModal("replay")}>Replay</Btn>
          <Btn onClick={() => setModal("compare")}>Compare</Btn>
          {agent && <Btn variant="solid" onClick={() => navigate("agents", { agentId: agent.id })}>Agent profile →</Btn>}
        </div>
      </div>

      {/* Session header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex items-start gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded">{session.id.toUpperCase()}</span>
              <Pill color="green" size="xs">{session.status}</Pill>
              <Pill color="blue" size="xs">{agent?.model ?? "gpt-4.1"}</Pill>
            </div>
            <p className="text-sm font-bold text-slate-800">{session.agent}</p>
            <p className="text-xs text-slate-400 mt-0.5">{session.user} · {session.start}</p>
          </div>
          <div className="grid grid-cols-4 gap-6 text-center shrink-0">
            {[
              ["Turns",   session.turns,                     "#0f172a"],
              ["Tokens",  session.tokens.toLocaleString(),   "#7c3aed"],
              ["Cost",    session.cost,                      "#1a6ef5"],
              ["Latency", session.latency,                   "#f59e0b"],
            ].map(([l, v, c]) => (
              <div key={String(l)}>
                <div className="text-xl font-bold" style={{ color: String(c) }}>{v}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-slate-200">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors
              ${activeTab === t.id ? "border-brand text-brand" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Distributed Trace ── */}
      {activeTab === "trace" && (
        <div className="space-y-4">
          <div className="grid grid-cols-4 gap-3">
            {[
              ["Model cost",  `$${modelCost.toFixed(3)}`,  `${modelSteps.length} calls`, "#1a6ef5"],
              ["Tool cost",   `$${toolCost.toFixed(3)}`,   `${toolSteps.length} calls`,  "#f59e0b"],
              ["Retrieval",   "$0.000",                     "3 chunks",                  "#00897b"],
              ["Total steps", TRACE_STEPS.length,           "in this trace",             "#0f172a"],
            ].map(([l, v, sub, c]) => (
              <div key={String(l)} className="bg-white border border-slate-200 rounded-xl p-3 text-center">
                <div className="text-lg font-bold" style={{ color: String(c) }}>{v}</div>
                <div className="text-xs text-slate-500">{l}</div>
                <div className="text-[10px] text-slate-400">{sub}</div>
              </div>
            ))}
          </div>

          <Card>
            <SectionHeader title="AI Distributed Trace" sub="Click any step to expand · cross-navigate to linked analytics" />
            <div className="relative pl-8 space-y-3">
              <div className="absolute left-3.5 top-0 bottom-0 w-0.5 bg-slate-200" />
              {TRACE_STEPS.map((step, i) => (
                <div key={step.step} className="relative">
                  <div className="absolute -left-[18px] top-3 w-4 h-4 rounded-full flex items-center justify-center z-10 ring-2 ring-white"
                    style={{ background: STEP_COLORS[step.type] }} />
                  <div onClick={() => setExpandedStep(expandedStep === i ? null : i)}
                    className={`border rounded-xl p-3 cursor-pointer transition-all
                      ${expandedStep === i ? "border-blue-300 bg-blue-50/60 shadow-sm" : "border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white"}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Pill color={STEP_PILL[step.type]} size="xs">{step.label}</Pill>
                        <span className="text-[10px] text-slate-400">step {step.step} of {TRACE_STEPS.length}</span>
                      </div>
                      <div className="flex gap-4 text-[11px] text-slate-400">
                        <span>⏱ {step.latency}</span>
                        <span>🧮 {step.tokens.toLocaleString()} tok</span>
                        <span>💰 {step.cost}</span>
                        <span className="text-slate-300">{expandedStep === i ? "▲" : "▼"}</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1.5 font-mono bg-white border border-slate-100 rounded-lg px-2 py-1.5">{step.text}</p>

                    {expandedStep === i && (
                      <div className="mt-3 pt-3 border-t border-slate-200 space-y-3">
                        <div className="grid grid-cols-4 gap-2">
                          {[
                            ["Step type", step.type, "#64748b"],
                            ["Tokens", step.tokens.toLocaleString(), "#7c3aed"],
                            ["Latency", step.latency, "#f59e0b"],
                            ["Cost", step.cost, "#1a6ef5"],
                          ].map(([k, v, c]) => (
                            <div key={String(k)} className="bg-white rounded-lg p-2 border border-slate-100 text-center">
                              <div className="text-[10px] text-slate-400 mb-0.5">{k}</div>
                              <div className="text-xs font-bold capitalize" style={{ color: String(c) }}>{v}</div>
                            </div>
                          ))}
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          {step.type === "retrieval" && (
                            <Btn onClick={() => navigate("knowledge")}>📚 View knowledge file analytics →</Btn>
                          )}
                          {step.type === "model" && (
                            <Btn onClick={() => navigate("models")}>🧠 View model analytics →</Btn>
                          )}
                          {step.type === "tool" && agent && (
                            <Btn onClick={() => navigate("agents", { agentId: agent.id })}>🤖 Agent tool config →</Btn>
                          )}
                          {step.type === "user" && (
                            <Btn onClick={() => navigate("governance")}>🛡 Check PII flags →</Btn>
                          )}
                          <Btn onClick={() => setToast(`Step ${step.step} JSON copied`)}>Copy JSON</Btn>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ── Cost Breakdown ── */}
      {activeTab === "cost" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Total session cost",  value: session.cost,                    color: "#1a6ef5" },
            { label: "Model cost",          value: `$${modelCost.toFixed(3)}`,      color: "#1a6ef5" },
            { label: "Tool cost",           value: `$${toolCost.toFixed(3)}`,       color: "#f59e0b" },
            { label: "Cost per turn",       value: `$${(totalCost / session.turns).toFixed(4)}`, color: "#00897b" },
            { label: "Cost per 1K tokens",  value: `$${(totalCost / session.tokens * 1000).toFixed(4)}`, color: "#7c3aed" },
            { label: "Model",               value: agent?.model ?? "gpt-4.1",       color: "#0f172a" },
          ]} />
          <Card>
            <SectionHeader title="Cost per trace step" sub="Each bar = one step" />
            <BarChart
              labels={TRACE_STEPS.map(s => `S${s.step}: ${s.label.slice(0, 10)}`)}
              datasets={[{ name: "Cost ($)", values: TRACE_STEPS.map(s => parseFloat(s.cost.replace("$", ""))), color: "#1a6ef5" }]}
              height={160} currency />
          </Card>
          <Card>
            <SectionHeader title="Cost breakdown by step type" />
            {[
              ["Model calls",   modelCost,          "#1a6ef5"],
              ["Tool calls",    toolCost,            "#f59e0b"],
              ["Knowledge ret.", 0,                  "#00897b"],
              ["User inputs",   0,                   "#64748b"],
            ].map(([l, v, c]) => (
              <div key={String(l)} className="flex items-center gap-3 mb-2.5">
                <span className="text-xs text-slate-600 w-32 shrink-0">{l}</span>
                <div className="flex-1 bg-slate-100 rounded-sm h-1.5">
                  <div className="h-1.5 rounded-sm" style={{ width: `${totalCost > 0 ? (Number(v) / totalCost) * 100 : 0}%`, background: String(c) }} />
                </div>
                <span className="text-xs font-bold text-slate-700 w-14 text-right">${Number(v).toFixed(3)}</span>
              </div>
            ))}
          </Card>
          <div className="flex gap-2">
            <Btn onClick={() => navigate("cost")} className="flex-1 text-center">Full cost analytics →</Btn>
            <Btn variant="solid" onClick={() => navigate("agents", { agentId: agent?.id })} className="flex-1 text-center">Optimize this agent →</Btn>
          </div>
        </div>
      )}

      {/* ── Token Timeline ── */}
      {activeTab === "tokens" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Total tokens",     value: session.tokens.toLocaleString(), color: "#7c3aed" },
            { label: "Prompt tokens",    value: fmtNum(Math.floor(session.tokens * 0.62)), color: "#1a6ef5" },
            { label: "Completion",       value: fmtNum(Math.floor(session.tokens * 0.28)), color: "#00897b" },
            { label: "Avg per turn",     value: fmtNum(Math.floor(session.tokens / session.turns)), color: "#f59e0b" },
          ]} />
          <Card>
            <SectionHeader title="Token consumption per step" sub="Stacked by step type" />
            <BarChart
              labels={TRACE_STEPS.map(s => `S${s.step}`)}
              datasets={[{ name: "Tokens", values: TRACE_STEPS.map(s => s.tokens), color: "#7c3aed" }]}
              height={180} />
          </Card>
          <Card>
            <SectionHeader title="Cumulative token spend across trace" sub="Running total as trace progresses" />
            <TrendChart
              labels={TRACE_STEPS.map(s => `Step ${s.step}`)}
              datasets={[{
                name: "Cumulative tokens",
                values: TRACE_STEPS.map((_, i) => TRACE_STEPS.slice(0, i + 1).reduce((s, st) => s + st.tokens, 0)),
                color: "#7c3aed",
              }]}
              height={160} area />
          </Card>
        </div>
      )}

      {/* ── Compare Sessions ── */}
      {activeTab === "compare" && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-800">
            💡 Comparing session <strong>{session.id.toUpperCase()}</strong> against other sessions on the same agent.
          </div>
          <Card>
            <SectionHeader title="Session cost distribution — this agent" sub="Where does this session land?" />
            {SESSION_COST_DISTRIBUTION.map(d => (
              <CostDistBar key={d.range} {...d} />
            ))}
          </Card>
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="This session vs agent avg" />
              <BarChart
                labels={["Cost", "Tokens (K)", "Turns", "Latency (s)"]}
                datasets={[
                  { name: "This session", values: [parseFloat(session.cost.replace("$", "")), session.tokens / 1000, session.turns, parseFloat(session.latency)], color: "#1a6ef5" },
                  { name: "Agent avg",    values: [agent ? agent.avgCost : 0.02, 12.4, 7.2, agent ? agent.latency : 3.1], color: "#cbd5e1" },
                ]}
                height={160} />
            </Card>
            <Card>
              <SectionHeader title="Session percentile" sub="Cost rank among all sessions" />
              <div className="flex flex-col items-center justify-center h-32 gap-2">
                <div className="text-5xl font-bold text-brand">72nd</div>
                <div className="text-xs text-slate-500">cost percentile</div>
                <div className="text-xs text-slate-400">This session costs more than 72% of sessions</div>
              </div>
            </Card>
          </div>
          <div className="flex gap-2">
            <Btn onClick={() => onBack()} className="flex-1 text-center">Browse all sessions →</Btn>
            <Btn variant="solid" onClick={() => navigate("optimization")} className="flex-1 text-center">Optimization tips →</Btn>
          </div>
        </div>
      )}

      {/* Replay modal */}
      <Modal open={modal === "replay"} onClose={() => setModal(null)} title="Replay Session" subtitle="Re-run with different settings" width="md">
        <div className="space-y-4">
          <div className="bg-slate-50 rounded-xl p-3 text-xs">
            <p className="font-semibold text-slate-700 mb-2">Session: {session.id.toUpperCase()}</p>
            <div className="grid grid-cols-3 gap-2">
              {[["Turns", session.turns], ["Tokens", session.tokens], ["Cost", session.cost]].map(([k, v]) => (
                <div key={String(k)}>
                  <div className="text-slate-400">{k}</div>
                  <div className="font-bold text-slate-700">{v}</div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Model override</label>
            <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30">
              <option>Same model (gpt-4.1)</option>
              <option>gpt-4o-mini — ~62% cheaper</option>
              <option>claude-sonnet-4 — alternative</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Prompt variant</label>
            <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
              <option>Original prompt (default)</option>
              <option>Condensed system prompt (-38% tokens)</option>
              <option>No retrieval (test without RAG)</option>
            </select>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
            ⚠️ Replay will consume AI units. Estimated cost: ~{session.cost}
          </div>
          <div className="flex justify-end gap-2">
            <Btn onClick={() => setModal(null)}>Cancel</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); setToast("Session replay queued"); }}>Start replay</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ─── Session list ─────────────────────────────────────────────────────────────
export function SessionTraces() {
  const { navigate, drilldown } = useNav();
  const [selected, setSelected]   = useState<Session | null>(null);
  const [search, setSearch]       = useState("");
  const [filterAgent, setFilterAgent] = useState("all");
  const [modal, setModal]         = useState<string | null>(null);
  const [toast, setToast]         = useState<string | null>(null);

  useEffect(() => {
    if (drilldown.sessionId) {
      const s = SESSIONS.find(s => s.id === drilldown.sessionId);
      if (s) setSelected(s);
    }
  }, [drilldown.sessionId]);

  if (selected) return <TraceView session={selected} onBack={() => setSelected(null)} />;

  const uniqueAgents = Array.from(new Set(SESSIONS.map(s => s.agent)));
  const filtered = SESSIONS.filter(s =>
    (filterAgent === "all" || s.agent === filterAgent) &&
    (s.user.toLowerCase().includes(search.toLowerCase()) ||
     s.agent.toLowerCase().includes(search.toLowerCase()) ||
     s.id.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* KPIs */}
      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Total Sessions (7d)" value="4,692"   color="#1a6ef5" onClick={() => setModal("volume")} />
        <KpiCard label="Avg Turns / Session" value="7.2"     color="#00897b" onClick={() => setModal("turns")} />
        <KpiCard label="Avg Cost / Session"  value="$0.013"  color="#7c3aed" onClick={() => navigate("cost")} />
        <KpiCard label="Avg Tokens / Session" value="16.2K"  color="#f59e0b" onClick={() => navigate("models")} />
        <KpiCard label="Error Sessions"       value="14"     sub="2.8% of total" color="#ef4444" onClick={() => setModal("errors")} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="col-span-2">
          <SectionHeader title="Session volume + avg cost — dual axis" sub="7-day trend · click to drill in"
            actions={<Btn onClick={() => setModal("volume")}>Volume analysis →</Btn>} />
          <ComboChart labels={DAYS}
            bars={{ name: "Sessions", values: [620, 668, 812, 744, 698, 748, 702], color: "#1a6ef5" }}
            line={{ name: "Avg cost ($)", values: [0.011, 0.013, 0.016, 0.012, 0.013, 0.014, 0.012], color: "#f59e0b" }}
            height={180} />
        </Card>
        <Card>
          <SectionHeader title="Cost distribution" sub="Session cost buckets" />
          <div className="mt-2">
            {SESSION_COST_DISTRIBUTION.map(d => (
              <CostDistBar key={d.range} {...d} />
            ))}
          </div>
        </Card>
      </div>

      {/* Top prompts */}
      <Card>
        <SectionHeader title="Most repeated prompt patterns" sub="Click to inspect sessions"
          actions={<Btn onClick={() => navigate("governance")}>PII review →</Btn>} />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead><tr className="bg-slate-50 border-b border-slate-200">
              {["#", "Prompt pattern", "Agent", "Count", "Total cost", ""].map(h => (
                <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {TOP_PROMPTS.map((p, i) => (
                <tr key={i} onClick={() => setModal("sessions-for-prompt")}
                  className="border-b border-slate-100 cursor-pointer hover:bg-blue-50/40 transition-colors">
                  <td className="px-3 py-2.5 text-slate-400 font-bold">{i + 1}</td>
                  <td className="px-3 py-2.5 text-slate-700">"{p.text}…"</td>
                  <td className="px-3 py-2.5 text-slate-500 text-[11px] max-w-[140px] truncate">{p.agent}</td>
                  <td className="px-3 py-2.5 font-bold text-slate-800">{p.count}×</td>
                  <td className="px-3 py-2.5 font-bold text-emerald-600">{p.cost}</td>
                  <td className="px-3 py-2.5 text-slate-300">→</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Session log */}
      <Card>
        <SectionHeader title="Session log" sub="Click any row to open full distributed trace + cost breakdown"
          actions={
            <div className="flex gap-2">
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…"
                className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30" />
              <select value={filterAgent} onChange={e => setFilterAgent(e.target.value)}
                className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-500 focus:outline-none">
                <option value="all">All agents</option>
                {uniqueAgents.map(a => <option key={a} value={a}>{a.slice(0, 28)}</option>)}
              </select>
              <Btn onClick={() => setToast("CSV exported")}>Export CSV</Btn>
            </div>
          } />
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead><tr className="bg-slate-50 border-b border-slate-200">
              {["Session ID", "User", "Agent", "Start", "Turns", "Tokens", "Cost", "Latency", "Status", ""].map(h => (
                <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {filtered.map(s => (
                <tr key={s.id} onClick={() => setSelected(s)}
                  className="border-b border-slate-100 cursor-pointer hover:bg-blue-50/40 transition-colors group">
                  <td className="px-3 py-2.5 font-mono text-[11px] text-brand font-semibold group-hover:underline">{s.id.toUpperCase()}</td>
                  <td className="px-3 py-2.5 font-mono text-[10px] text-slate-500 max-w-[120px] truncate">{s.user}</td>
                  <td className="px-3 py-2.5 text-slate-700 text-[11px] max-w-[120px] truncate">{s.agent}</td>
                  <td className="px-3 py-2.5 text-slate-400 text-[11px]">{s.start}</td>
                  <td className="px-3 py-2.5 text-slate-700">{s.turns}</td>
                  <td className="px-3 py-2.5 text-slate-700">{s.tokens.toLocaleString()}</td>
                  <td className="px-3 py-2.5 font-semibold text-slate-800">{s.cost}</td>
                  <td className="px-3 py-2.5 text-slate-600">{s.latency}</td>
                  <td className="px-3 py-2.5"><Pill color="green" size="xs">{s.status}</Pill></td>
                  <td className="px-3 py-2.5 text-slate-300 group-hover:text-brand transition-colors">→</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={10} className="px-3 py-8 text-center text-slate-400 text-xs">No sessions match your search.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Volume modal */}
      <Modal open={modal === "volume"} onClose={() => setModal(null)} title="Session Volume Analysis" width="xl">
        <div className="space-y-4">
          <StatRow items={[
            { label: "Total sessions (7d)", value: "4,692",   color: "#1a6ef5" },
            { label: "Daily avg",           value: "670/day",  color: "#00897b" },
            { label: "Peak day",            value: "812 (May 4)", color: "#ef4444" },
            { label: "Lowest day",          value: "620 (May 2)", color: "#16a34a" },
          ]} />
          <TrendChart labels={DAYS}
            datasets={[{ name: "Sessions", values: [620, 668, 812, 744, 698, 748, 702], color: "#1a6ef5" }]}
            height={200} area />
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Sessions by agent" />
              <BarChart labels={AGENTS.slice(0, 5).map(a => a.name.slice(0, 16))}
                datasets={[{ name: "Sessions", values: AGENTS.slice(0, 5).map(a => Math.floor(a.execs * 0.6)), color: "#1a6ef5" }]}
                height={160} />
            </Card>
            <Card>
              <SectionHeader title="Avg turns per day" sub="Conversation depth over time" />
              <TrendChart labels={DAYS}
                datasets={[{ name: "Avg turns", values: [7.1, 7.0, 7.8, 7.2, 7.1, 7.4, 7.2], color: "#00897b" }]}
                height={160} area />
            </Card>
          </div>
          <div className="flex justify-end gap-2">
            <Btn onClick={() => setToast("Volume report exported")}>Export report</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); navigate("cost"); }}>Cost analysis →</Btn>
          </div>
        </div>
      </Modal>

      {/* Error sessions modal */}
      <Modal open={modal === "errors"} onClose={() => setModal(null)} title="Error Sessions" subtitle="Sessions that returned errors">
        <div className="space-y-3">
          <StatRow items={[
            { label: "Error sessions", value: "14",   color: "#ef4444" },
            { label: "Error rate",     value: "2.8%", color: "#ef4444" },
            { label: "Timeouts",       value: "6",    color: "#f59e0b" },
            { label: "Model errors",   value: "8",    color: "#7c3aed" },
          ]} />
          {SESSIONS.slice(0, 3).map(s => (
            <div key={s.id} onClick={() => { setModal(null); setSelected(s); }}
              className="flex items-center gap-3 p-3 border border-red-100 bg-red-50 rounded-xl cursor-pointer hover:bg-red-100 transition-colors">
              <div className="flex-1">
                <p className="text-xs font-mono font-semibold text-red-700">{s.id.toUpperCase()}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{s.agent} · {s.start}</p>
              </div>
              <Pill color="red" size="xs">timeout</Pill>
              <span className="text-slate-300">→</span>
            </div>
          ))}
          <div className="flex justify-end">
            <Btn variant="solid" onClick={() => { setModal(null); navigate("runtime"); }}>Runtime analytics →</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
