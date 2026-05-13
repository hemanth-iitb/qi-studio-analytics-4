"use client";
import { useState, useEffect } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, Btn, MiniBar } from "@/components/ui/Primitives";
import { BarChart, TrendChart, Donut, StatRow, PercentileBar, HBar, MiniSparkline } from "@/components/ui/Charts";
import { Modal, SlideOver, Toast } from "@/components/ui/Modal";
import { MODELS, AGENTS, DAYS, MODEL_DAILY_COST } from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";
import type { ModelStat } from "@/types";
import { fmtNum } from "@/lib/utils";

type ModelTab = "overview" | "compare" | "performance" | "agents" | "cost-trend";

const MODEL_COLORS = ["#1a6ef5", "#00897b", "#16a34a", "#7c3aed"];

function ModelDetail({ model, onClose }: { model: ModelStat; onClose: () => void }) {
  const { navigate } = useNav();
  const totalCost    = MODELS.reduce((s, m) => s + m.cost, 0);
  const linkedAgents = AGENTS.filter(a => a.model === model.name);
  const dailyCosts   = MODEL_DAILY_COST(model.name);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
        <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-xl">🧠</div>
        <div className="flex-1">
          <p className="text-sm font-bold text-slate-800">{model.name}</p>
          <div className="flex gap-2 mt-1">
            <Pill color={model.provider === "OpenAI" ? "blue" : "purple"} size="xs">{model.provider}</Pill>
            <Pill color={model.latency > 3 ? "amber" : "green"} size="xs">{model.latency}s avg</Pill>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-brand">${model.cost.toFixed(2)}</div>
          <div className="text-[10px] text-slate-400">7-day cost</div>
        </div>
      </div>

      <StatRow items={[
        { label: "Requests",      value: model.requests.toLocaleString() },
        { label: "Total tokens",  value: fmtNum(model.tokens) },
        { label: "Avg latency",   value: `${model.latency}s`, color: model.latency > 3 ? "#f59e0b" : "#16a34a" },
        { label: "Cost share",    value: `${Math.round((model.cost / totalCost) * 100)}%`, color: "#1a6ef5" },
      ]} />

      <div className="grid grid-cols-2 gap-3 p-3 bg-blue-50 rounded-xl text-xs">
        <div><span className="text-blue-600">Input pricing:</span><span className="font-bold text-blue-800 ml-1">${model.inputCost}/1K tok</span></div>
        <div><span className="text-blue-600">Output pricing:</span><span className="font-bold text-blue-800 ml-1">{model.outputCost ? `$${model.outputCost}/1K tok` : "N/A"}</span></div>
        <div><span className="text-blue-600">Cost/request:</span><span className="font-bold text-blue-800 ml-1">${(model.cost / model.requests).toFixed(4)}</span></div>
        <div><span className="text-blue-600">Tok/request:</span><span className="font-bold text-blue-800 ml-1">{fmtNum(Math.floor(model.tokens / model.requests))}</span></div>
      </div>

      <Card>
        <SectionHeader title="Daily cost trend (7d)" />
        <TrendChart labels={DAYS}
          datasets={[{ name: "Cost ($)", values: dailyCosts, color: "#1a6ef5" }]}
          height={120} currency area />
      </Card>

      <Card>
        <SectionHeader title="Daily requests (7d)" />
        <BarChart labels={DAYS}
          datasets={[{ name: "Requests", values: dailyCosts.map(d => Math.floor(d * model.requests / model.cost)), color: "#7c3aed" }]}
          height={110} />
      </Card>

      <Card>
        <SectionHeader title="Latency percentiles" />
        <PercentileBar
          p50={model.latency}
          p75={parseFloat((model.latency * 1.25).toFixed(1))}
          p90={parseFloat((model.latency * 1.55).toFixed(1))}
          p95={parseFloat((model.latency * 1.75).toFixed(1))}
          p99={parseFloat((model.latency * 2.2).toFixed(1))}
          threshold={5} />
      </Card>

      <div>
        <p className="text-xs font-semibold text-slate-600 mb-2">Agents using {model.name} ({linkedAgents.length})</p>
        {linkedAgents.length === 0 && <p className="text-xs text-slate-400 italic">No agents using this model.</p>}
        {linkedAgents.map(a => (
          <div key={a.id} onClick={() => { onClose(); navigate("agents", { agentId: a.id }); }}
            className="flex items-center gap-2 p-2.5 border border-slate-100 rounded-xl mb-1.5 cursor-pointer hover:bg-slate-50 transition-colors group">
            <span className="text-xs font-medium text-slate-700 flex-1 group-hover:text-brand transition-colors">{a.name}</span>
            <Pill color={a.env === "PROD" ? "green" : "amber"} size="xs">{a.env}</Pill>
            <span className="text-xs text-slate-500">{a.execs} execs</span>
            <span className="text-xs font-bold text-brand">${a.cost.toFixed(2)}</span>
            <span className="text-slate-300 group-hover:text-brand transition-colors">→</span>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Btn onClick={() => navigate("optimization")} className="w-full text-center">Optimization tips →</Btn>
        <Btn variant="solid" onClick={() => { onClose(); navigate("cost"); }} className="w-full text-center">Full cost breakdown →</Btn>
      </div>
    </div>
  );
}

export function ModelAnalytics() {
  const { navigate, drilldown } = useNav();
  const [tab, setTab]               = useState<ModelTab>("overview");
  const [slideModel, setSlideModel] = useState<ModelStat | null>(null);
  const [toast, setToast]           = useState<string | null>(null);

  useEffect(() => {
    if (drilldown.modelName) {
      const m = MODELS.find(m => m.name === drilldown.modelName);
      if (m) setSlideModel(m);
    }
  }, [drilldown.modelName]);

  const totalCost    = MODELS.reduce((s, m) => s + m.cost, 0);
  const totalReqs    = MODELS.reduce((s, m) => s + m.requests, 0);
  const totalTokens  = MODELS.reduce((s, m) => s + m.tokens, 0);
  const cheapestReq  = [...MODELS].sort((a, b) => (a.cost / a.requests) - (b.cost / b.requests))[0];

  const TABS: { id: ModelTab; label: string }[] = [
    { id: "overview",    label: "Overview" },
    { id: "compare",     label: "Cost Comparison" },
    { id: "performance", label: "Performance" },
    { id: "agents",      label: "Agent Mapping" },
    { id: "cost-trend",  label: "Cost Trends" },
  ];

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Models in use"      value={MODELS.length}             color="#1a6ef5" />
        <KpiCard label="Total Requests"     value={totalReqs.toLocaleString()} color="#7c3aed" onClick={() => setTab("compare")} />
        <KpiCard label="Total Tokens"       value={fmtNum(totalTokens)}       color="#00897b" />
        <KpiCard label="Total Model Cost"   value={`$${totalCost.toFixed(2)}`} color="#1a6ef5" onClick={() => navigate("cost")} />
        <KpiCard label="Best $/request"     value={`$${(cheapestReq.cost / cheapestReq.requests).toFixed(4)}`} sub={cheapestReq.name.slice(0, 14)} color="#16a34a" onClick={() => setSlideModel(cheapestReq)} />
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

      {/* ── Overview ── */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Cost share by model" sub="Click segment to inspect" />
              <div className="flex gap-6 items-center">
                <Donut size={130} centerLabel={`$${totalCost.toFixed(0)}`}
                  segments={MODELS.map((m, i) => ({ label: m.name, value: m.cost, color: MODEL_COLORS[i] }))} />
                <div className="flex-1 space-y-2.5">
                  {MODELS.map((m, i) => (
                    <div key={m.name} onClick={() => setSlideModel(m)}
                      className="flex items-center gap-2 text-xs cursor-pointer hover:bg-slate-50 rounded p-1 transition-colors group">
                      <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: MODEL_COLORS[i] }} />
                      <span className="text-slate-500 flex-1 truncate group-hover:text-slate-800">{m.name}</span>
                      <span className="font-bold text-slate-700">${m.cost.toFixed(2)}</span>
                      <span className="text-[10px] text-slate-400">({Math.round((m.cost / totalCost) * 100)}%)</span>
                      <span className="text-brand opacity-0 group-hover:opacity-100 transition-opacity">→</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
            <Card>
              <SectionHeader title="Request volume by model" />
              <BarChart labels={MODELS.map(m => m.name.slice(0, 12))}
                datasets={[{ name: "Requests", values: MODELS.map(m => m.requests), color: "#7c3aed" }]}
                height={180} />
            </Card>
          </div>
          {/* Model cards with sparklines */}
          <div className="grid grid-cols-4 gap-3">
            {MODELS.map((m, i) => (
              <div key={m.name} onClick={() => setSlideModel(m)}
                className="bg-white border border-slate-200 rounded-xl p-3 cursor-pointer hover:border-blue-300 hover:shadow-md transition-all group">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-3 h-3 rounded-sm" style={{ background: MODEL_COLORS[i] }} />
                  <span className="text-[11px] font-semibold text-slate-700 truncate flex-1 group-hover:text-brand transition-colors">{m.name.slice(0, 16)}</span>
                </div>
                <div className="text-xl font-bold text-brand mb-0.5">${m.cost.toFixed(2)}</div>
                <div className="text-[10px] text-slate-400">{m.requests} req · {m.latency}s avg</div>
                <div className="mt-2">
                  <MiniSparkline values={MODEL_DAILY_COST(m.name)} color={MODEL_COLORS[i]} height={26} />
                </div>
                <div className="mt-1">
                  <MiniBar pct={(m.cost / totalCost) * 100} color={MODEL_COLORS[i]} height={4} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Compare ── */}
      {tab === "compare" && (
        <Card>
          <SectionHeader title="Full model comparison" sub="Click any row to open model profile"
            actions={<Btn onClick={() => setToast("CSV exported")}>Export CSV</Btn>} />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead><tr className="bg-slate-50 border-b border-slate-200">
                {["Model", "Provider", "Requests", "Tokens", "Avg Latency", "Input $/1K", "Output $/1K", "Total Cost", "$/Request", "Cost share", ""].map(h => (
                  <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {[...MODELS].sort((a, b) => b.cost - a.cost).map(m => (
                  <tr key={m.name} onClick={() => setSlideModel(m)}
                    className="border-b border-slate-100 hover:bg-blue-50/40 cursor-pointer transition-colors group">
                    <td className="px-3 py-2.5 font-semibold text-slate-800 group-hover:text-brand transition-colors">{m.name}</td>
                    <td className="px-3 py-2.5"><Pill color={m.provider === "OpenAI" ? "blue" : "purple"} size="xs">{m.provider}</Pill></td>
                    <td className="px-3 py-2.5 text-slate-700 tabular-nums">{m.requests.toLocaleString()}</td>
                    <td className="px-3 py-2.5 text-slate-700">{fmtNum(m.tokens)}</td>
                    <td className="px-3 py-2.5" style={{ color: m.latency > 3 ? "#f59e0b" : "#16a34a" }}>{m.latency}s</td>
                    <td className="px-3 py-2.5 text-slate-400">${m.inputCost}</td>
                    <td className="px-3 py-2.5 text-slate-400">{m.outputCost ? `$${m.outputCost}` : "—"}</td>
                    <td className="px-3 py-2.5 font-bold text-brand">${m.cost.toFixed(2)}</td>
                    <td className="px-3 py-2.5 font-mono text-slate-500">${(m.cost / m.requests).toFixed(4)}</td>
                    <td className="px-3 py-2.5 w-24">
                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 bg-slate-100 rounded-sm h-1.5">
                          <div className="h-1.5 rounded-sm bg-brand" style={{ width: `${(m.cost / totalCost) * 100}%` }} />
                        </div>
                        <span className="text-[10px] text-slate-400 w-6">{Math.round((m.cost / totalCost) * 100)}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-slate-300 group-hover:text-brand transition-colors">→</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ── Performance ── */}
      {tab === "performance" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Fastest model",  value: "embed-3-large", sub: "1.2s avg", color: "#16a34a" },
            { label: "Slowest model",  value: "gpt-4.1",       sub: "4.1s avg", color: "#ef4444" },
            { label: "Most requests",  value: "gpt-4.1",        sub: "2,334",   color: "#1a6ef5" },
            { label: "Best value",     value: "gpt-4o-mini",   sub: "$0.0032/req", color: "#00897b" },
          ]} />
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Avg latency by model" sub="Lower is better" />
              <BarChart labels={MODELS.map(m => m.name.slice(0, 14))}
                datasets={[{ name: "Avg latency (s)", values: MODELS.map(m => m.latency), color: "#f59e0b" }]}
                height={180} />
            </Card>
            <Card>
              <SectionHeader title="Cost efficiency" sub="$ per 1K tokens" />
              <BarChart labels={MODELS.map(m => m.name.slice(0, 14))}
                datasets={[{ name: "$/1K tokens", values: MODELS.map(m => parseFloat(((m.cost / m.tokens) * 1000).toFixed(4))), color: "#1a6ef5" }]}
                height={180} />
            </Card>
          </div>
          <Card>
            <SectionHeader title="Latency percentile distribution — by model" sub="Click any model header to open profile" />
            <div className="space-y-5">
              {MODELS.map(m => (
                <div key={m.name}>
                  <div className="flex items-center gap-2 mb-2">
                    <button onClick={() => setSlideModel(m)} className="text-xs font-semibold text-slate-700 hover:text-brand transition-colors">{m.name}</button>
                    <Pill color={m.latency > 3 ? "amber" : "green"} size="xs">{m.latency}s avg</Pill>
                    <Pill color={m.provider === "OpenAI" ? "blue" : "purple"} size="xs">{m.provider}</Pill>
                  </div>
                  <PercentileBar
                    p50={m.latency}
                    p75={parseFloat((m.latency * 1.25).toFixed(1))}
                    p90={parseFloat((m.latency * 1.55).toFixed(1))}
                    p95={parseFloat((m.latency * 1.75).toFixed(1))}
                    p99={parseFloat((m.latency * 2.2).toFixed(1))}
                    threshold={5} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ── Agent Mapping ── */}
      {tab === "agents" && (
        <div className="space-y-3">
          {MODELS.map((m, i) => {
            const linked = AGENTS.filter(a => a.model === m.name);
            return (
              <Card key={m.name}>
                <div className="flex items-center gap-3 mb-3">
                  <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: MODEL_COLORS[i] }} />
                  <span className="text-sm font-bold text-slate-800">{m.name}</span>
                  <Pill color={m.provider === "OpenAI" ? "blue" : "purple"} size="xs">{m.provider}</Pill>
                  <span className="text-[11px] text-slate-400">{linked.length} agent{linked.length !== 1 ? "s" : ""}</span>
                  <div className="ml-auto flex items-center gap-2">
                    <span className="text-xs font-bold text-brand">${m.cost.toFixed(2)}</span>
                    <button onClick={() => setSlideModel(m)} className="text-xs text-slate-400 hover:text-brand transition-colors">Details →</button>
                  </div>
                </div>
                {linked.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">No agents currently using this model.</p>
                ) : (
                  <div className="space-y-1.5">
                    {linked.map(a => (
                      <div key={a.id} onClick={() => navigate("agents", { agentId: a.id })}
                        className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-lg cursor-pointer hover:bg-blue-50 transition-colors group">
                        <span className="text-xs font-medium text-slate-700 flex-1 group-hover:text-brand transition-colors">{a.name}</span>
                        <Pill color={a.env === "PROD" ? "green" : "amber"} size="xs">{a.env}</Pill>
                        <span className="text-xs text-slate-500">{a.execs.toLocaleString()} execs</span>
                        <span className="text-xs font-bold" style={{ color: a.cost > 20 ? "#ef4444" : "#1a6ef5" }}>${a.cost.toFixed(2)}</span>
                        <span className="text-slate-300 group-hover:text-brand transition-colors">→</span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* ── Cost Trends ── */}
      {tab === "cost-trend" && (
        <div className="space-y-4">
          <Card>
            <SectionHeader title="Daily cost by model — 7-day trend" sub="Click model in legend to inspect" />
            <TrendChart labels={DAYS}
              datasets={MODELS.map((m, i) => ({
                name: m.name.slice(0, 12),
                values: MODEL_DAILY_COST(m.name),
                color: MODEL_COLORS[i],
              }))}
              height={220} currency />
          </Card>
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Cost trend comparison" sub="Click model card to open profile" />
              {MODELS.map((m, i) => (
                <div key={m.name} onClick={() => setSlideModel(m)}
                  className="mb-3 cursor-pointer hover:bg-slate-50 rounded-lg p-1.5 -mx-1.5 transition-colors group">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2 h-2 rounded-sm" style={{ background: MODEL_COLORS[i] }} />
                    <span className="text-xs font-medium text-slate-600 group-hover:text-brand transition-colors">{m.name}</span>
                    <span className="text-xs font-bold text-slate-700 ml-auto">${m.cost.toFixed(2)}</span>
                  </div>
                  <MiniSparkline values={MODEL_DAILY_COST(m.name)} color={MODEL_COLORS[i]} height={22} />
                </div>
              ))}
            </Card>
            <Card>
              <SectionHeader title="Daily token consumption by model" />
              <BarChart labels={DAYS}
                datasets={MODELS.slice(0, 2).map((m, i) => ({
                  name: m.name.slice(0, 12),
                  values: MODEL_DAILY_COST(m.name).map(d => Math.floor(d * m.tokens / m.cost)),
                  color: MODEL_COLORS[i],
                }))}
                height={200} stacked />
            </Card>
          </div>
        </div>
      )}

      {/* Model slide-over */}
      <SlideOver open={!!slideModel} onClose={() => setSlideModel(null)}
        title="Model Profile" subtitle={slideModel?.name ?? ""}>
        {slideModel && <ModelDetail model={slideModel} onClose={() => setSlideModel(null)} />}
      </SlideOver>
    </div>
  );
}
