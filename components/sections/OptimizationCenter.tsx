"use client";
import { useState } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, Btn, MiniBar } from "@/components/ui/Primitives";
import { TrendChart, BarChart, StatRow, MiniSparkline, HBar } from "@/components/ui/Charts";
import { Modal, SlideOver, Toast } from "@/components/ui/Modal";
import { RECOMMENDATIONS, AGENTS, DAYS, COST_DATA } from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";

const TYPE_EMOJI: Record<string, string> = {
  cost: "💰", prompt: "✍️", knowledge: "📚", cache: "⚡", chunk: "🔧",
};
const TYPE_COLOR: Record<string, string> = {
  cost: "#1a6ef5", prompt: "#7c3aed", knowledge: "#00897b", cache: "#f59e0b", chunk: "#ef4444",
};

type OptTab = "recommendations" | "impact" | "history";

export function OptimizationCenter() {
  const { navigate } = useNav();
  const [tab, setTab]             = useState<OptTab>("recommendations");
  const [applied, setApplied]     = useState<Record<string, boolean>>({});
  const [dismissed, setDismissed] = useState<Record<string, boolean>>({});
  const [slideRec, setSlideRec]   = useState<typeof RECOMMENDATIONS[0] | null>(null);
  const [modal, setModal]         = useState<string | null>(null);
  const [toast, setToast]         = useState<string | null>(null);

  const visible        = RECOMMENDATIONS.filter(r => !dismissed[r.id]);
  const appliedCount   = Object.values(applied).filter(Boolean).length;
  const totalSavings   = RECOMMENDATIONS.reduce((s, r) => s + parseFloat(r.saving), 0);
  const appliedSavings = RECOMMENDATIONS.filter(r => applied[r.id]).reduce((s, r) => s + parseFloat(r.saving), 0);
  const highCount      = RECOMMENDATIONS.filter(r => r.impact === "high").length;

  const agentTotal = AGENTS.reduce((s, a) => s + a.cost, 0);

  const TABS: { id: OptTab; label: string }[] = [
    { id: "recommendations", label: "Recommendations" },
    { id: "impact",          label: "Cost Impact" },
    { id: "history",         label: "Applied History" },
  ];

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* KPIs */}
      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Total Opportunities"        value={RECOMMENDATIONS.length}         color="#1a6ef5" />
        <KpiCard label="Potential Monthly Savings"  value={`$${totalSavings.toFixed(1)}/mo`} color="#16a34a" onClick={() => setTab("impact")} />
        <KpiCard label="High Impact"                value={highCount}                      color="#f59e0b" onClick={() => setTab("recommendations")} />
        <KpiCard label="Applied"                    value={appliedCount}                   color="#00897b" onClick={() => setTab("history")} />
        <KpiCard label="Potential Annual Savings"   value={`$${(totalSavings * 12).toFixed(0)}/yr`} color="#16a34a" onClick={() => setModal("roi")} />
      </div>

      {appliedCount > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-800">✓ {appliedCount} recommendation{appliedCount > 1 ? "s" : ""} applied</p>
            <p className="text-xs text-emerald-600 mt-0.5">Estimated savings: ${appliedSavings.toFixed(1)}/mo · ${(appliedSavings * 12).toFixed(0)}/yr</p>
          </div>
          <div className="flex gap-2">
            <Btn onClick={() => navigate("cost")}>View cost impact →</Btn>
            <Btn onClick={() => setTab("history")}>View history →</Btn>
          </div>
        </div>
      )}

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

      {/* ── Recommendations ── */}
      {tab === "recommendations" && (
        <div className="space-y-3">
          {/* Summary strip */}
          <div className="grid grid-cols-3 gap-3">
            {["high", "medium", "low"].map(impact => {
              const recs = RECOMMENDATIONS.filter(r => r.impact === impact);
              const savings = recs.reduce((s, r) => s + parseFloat(r.saving), 0);
              return (
                <div key={impact} className={`rounded-xl p-3 border cursor-pointer hover:shadow-sm transition-all
                  ${impact === "high" ? "bg-red-50 border-red-200" : impact === "medium" ? "bg-amber-50 border-amber-200" : "bg-slate-50 border-slate-200"}`}
                  onClick={() => setTab("impact")}>
                  <div className="text-lg font-bold text-slate-800">{recs.length}</div>
                  <div className="text-xs text-slate-600 capitalize">{impact} impact</div>
                  <div className="text-xs font-semibold text-emerald-600 mt-0.5">${savings.toFixed(1)}/mo</div>
                </div>
              );
            })}
          </div>

          {/* Rec cards */}
          {visible.map(r => (
            <Card key={r.id}>
              <div className="flex gap-4 items-start">
                <span className="text-3xl shrink-0">{TYPE_EMOJI[r.type]}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <h3 className="text-sm font-bold text-slate-800">{r.title}</h3>
                    <Pill color={r.impact === "high" ? "red" : r.impact === "medium" ? "amber" : "gray"} size="xs">{r.impact} impact</Pill>
                    <Pill color="gray" size="xs">{r.type}</Pill>
                    {applied[r.id] && <Pill color="green" size="xs">✓ Applied</Pill>}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed mb-3">{r.desc}</p>

                  {/* Affected agents */}
                  {r.type === "cost" && (
                    <div className="mb-3 p-2.5 bg-slate-50 rounded-xl">
                      <p className="text-[10px] text-slate-400 mb-1.5 font-semibold">AFFECTED AGENTS</p>
                      <div className="flex gap-2 flex-wrap">
                        {AGENTS.filter(a => a.model === "gpt-4.1").slice(0, 3).map(a => (
                          <button key={a.id} onClick={() => navigate("agents", { agentId: a.id })}
                            className="text-[11px] px-2 py-0.5 bg-white border border-slate-200 rounded text-brand hover:border-brand transition-colors">
                            {a.name.slice(0, 20)}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-3 flex-wrap">
                    <span className="text-base font-bold text-emerald-600">Saves {r.saving}</span>
                    {!applied[r.id] ? (
                      <button onClick={() => { setSlideRec(r); }}
                        className="text-xs px-4 py-1.5 bg-brand text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors">
                        Apply recommendation
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">✓ Applied</span>
                    )}
                    <Btn onClick={() => setSlideRec(r)}>View details</Btn>
                    <button onClick={() => setDismissed(p => ({ ...p, [r.id]: true }))}
                      className="text-xs px-2.5 py-1 text-slate-400 hover:text-slate-600 transition-colors">
                      Dismiss
                    </button>
                    {r.type === "cost"      && <Btn onClick={() => navigate("agents")}>Agent config →</Btn>}
                    {r.type === "knowledge" && <Btn onClick={() => navigate("knowledge")}>File library →</Btn>}
                    {r.type === "prompt"    && <Btn onClick={() => navigate("agents")}>Prompt editor →</Btn>}
                    {r.type === "cache"     && <Btn onClick={() => navigate("runtime")}>Runtime settings →</Btn>}
                  </div>
                </div>
              </div>
            </Card>
          ))}

          {visible.length === 0 && (
            <Card>
              <div className="py-10 text-center">
                <p className="text-4xl mb-3">🎉</p>
                <p className="text-sm font-semibold text-slate-700">All recommendations actioned!</p>
                <p className="text-xs text-slate-400 mt-1 mb-3">New opportunities will surface automatically as usage patterns evolve.</p>
                <Btn onClick={() => navigate("cost")}>Review cost analytics →</Btn>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ── Cost Impact ── */}
      {tab === "impact" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Total potential savings", value: `$${totalSavings.toFixed(1)}/mo`,    color: "#16a34a" },
            { label: "Annual potential",         value: `$${(totalSavings * 12).toFixed(0)}/yr`, color: "#16a34a" },
            { label: "Current monthly spend",    value: "$257.6/mo",                          color: "#ef4444" },
            { label: "Optimized monthly spend",  value: `$${(257.6 - totalSavings).toFixed(1)}/mo`, color: "#1a6ef5" },
            { label: "Reduction %",              value: `${((totalSavings / 257.6) * 100).toFixed(0)}%`, color: "#00897b" },
            { label: "Applied savings",          value: `$${appliedSavings.toFixed(1)}/mo`,  color: "#00897b" },
          ]} />

          <Card>
            <SectionHeader title="Savings by recommendation" sub="Monthly impact · click bar to open recommendation" />
            <BarChart
              labels={RECOMMENDATIONS.map(r => r.title.slice(0, 18))}
              datasets={[{ name: "Saving ($/mo)", values: RECOMMENDATIONS.map(r => parseFloat(r.saving)), color: "#16a34a" }]}
              height={200} currency />
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Current vs optimized spend trajectory" sub="7-day projection" />
              <TrendChart labels={DAYS}
                datasets={[
                  { name: "Current ($)",   values: COST_DATA,                           color: "#ef4444" },
                  { name: "Optimized ($)", values: COST_DATA.map(v => v * (1 - totalSavings / 257.6)), color: "#16a34a", dashed: true },
                ]}
                height={180} currency area />
            </Card>
            <Card>
              <SectionHeader title="Savings breakdown by type" />
              {["cost", "prompt", "cache", "chunk", "knowledge"].map(type => {
                const recs   = RECOMMENDATIONS.filter(r => r.type === type);
                const saving = recs.reduce((s, r) => s + parseFloat(r.saving), 0);
                return saving > 0 ? (
                  <div key={type} className="flex items-center gap-3 mb-3">
                    <span className="text-base w-6 shrink-0">{TYPE_EMOJI[type]}</span>
                    <span className="text-xs text-slate-600 w-20 shrink-0 capitalize">{type}</span>
                    <div className="flex-1 bg-slate-100 rounded-sm h-1.5">
                      <div className="h-1.5 rounded-sm" style={{ width: `${(saving / totalSavings) * 100}%`, background: TYPE_COLOR[type] }} />
                    </div>
                    <span className="text-xs font-bold text-emerald-600 w-14 text-right">${saving.toFixed(1)}/mo</span>
                  </div>
                ) : null;
              })}
            </Card>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {RECOMMENDATIONS.map(r => (
              <div key={r.id} onClick={() => setSlideRec(r)}
                className={`bg-white border rounded-xl p-3 cursor-pointer hover:shadow-sm transition-all hover:border-blue-200
                  ${applied[r.id] ? "border-emerald-200 bg-emerald-50" : "border-slate-200"}`}>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xl">{TYPE_EMOJI[r.type]}</span>
                  <Pill color={r.impact === "high" ? "red" : r.impact === "medium" ? "amber" : "gray"} size="xs">{r.impact}</Pill>
                </div>
                <p className="text-xs font-semibold text-slate-800 mb-1 leading-snug">{r.title.slice(0, 40)}</p>
                <p className="text-base font-bold text-emerald-600">{r.saving}</p>
                {applied[r.id] && <p className="text-[10px] text-emerald-600 mt-1 font-semibold">✓ Applied</p>}
              </div>
            ))}
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-800">
            <p className="font-bold mb-1">💡 ROI Summary</p>
            <p>Implementing all recommendations saves <strong>${totalSavings.toFixed(1)}/month</strong> ({((totalSavings / 257.6) * 100).toFixed(0)}% of current spend).
              Annual savings: <strong>${(totalSavings * 12).toFixed(0)}</strong>. Most impactful: <em>Switch intelligent-buying-orchestrator to GPT-4o</em> at $28.4/mo.</p>
          </div>
          <Btn variant="solid" onClick={() => setModal("roi")} className="w-full text-center">View full ROI analysis →</Btn>
        </div>
      )}

      {/* ── History ── */}
      {tab === "history" && (
        <div className="space-y-4">
          {appliedCount === 0 ? (
            <Card>
              <div className="py-10 text-center">
                <p className="text-3xl mb-3">📋</p>
                <p className="text-sm font-semibold text-slate-700">No applied recommendations yet</p>
                <p className="text-xs text-slate-400 mt-1 mb-3">Applied optimizations will appear here with measured impact.</p>
                <Btn onClick={() => setTab("recommendations")}>View recommendations →</Btn>
              </div>
            </Card>
          ) : (
            <div className="space-y-3">
              <StatRow items={[
                { label: "Recommendations applied", value: appliedCount },
                { label: "Estimated savings",        value: `$${appliedSavings.toFixed(1)}/mo`, color: "#16a34a" },
                { label: "Annual impact",            value: `$${(appliedSavings * 12).toFixed(0)}/yr`, color: "#16a34a" },
              ]} />
              {RECOMMENDATIONS.filter(r => applied[r.id]).map(r => (
                <Card key={r.id}>
                  <div className="flex items-start gap-4">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold shrink-0">✓</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="text-xs font-bold text-slate-800">{r.title}</h3>
                        <Pill color="green" size="xs">Applied</Pill>
                        <Pill color="gray" size="xs">{r.type}</Pill>
                      </div>
                      <p className="text-[11px] text-slate-500 mb-2 leading-relaxed">{r.desc.slice(0, 100)}…</p>
                      <div className="flex items-center gap-4 text-xs">
                        <span className="font-bold text-emerald-600">Target saving: {r.saving}</span>
                        <span className="text-slate-400">Applied: just now</span>
                        <button onClick={() => { setApplied(p => ({ ...p, [r.id]: false })); setToast("Recommendation reverted"); }}
                          className="text-red-400 hover:text-red-600 transition-colors font-medium">Revert</button>
                        <button onClick={() => navigate("cost")} className="text-brand hover:underline">View cost impact →</button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Rec detail slide-over */}
      <SlideOver open={!!slideRec} onClose={() => setSlideRec(null)}
        title="Recommendation Details" subtitle={slideRec?.title ?? ""}>
        {slideRec && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{TYPE_EMOJI[slideRec.type]}</span>
              <div>
                <Pill color={slideRec.impact === "high" ? "red" : slideRec.impact === "medium" ? "amber" : "gray"}>{slideRec.impact} impact</Pill>
                <Pill color="gray" size="xs">{slideRec.type}</Pill>
              </div>
            </div>

            <StatRow items={[
              { label: "Estimated saving",  value: slideRec.saving, color: "#16a34a" },
              { label: "Annual saving",     value: `$${(parseFloat(slideRec.saving) * 12).toFixed(0)}/yr`, color: "#16a34a" },
              { label: "Type",             value: slideRec.type,   color: TYPE_COLOR[slideRec.type] },
              { label: "Status",           value: applied[slideRec.id] ? "Applied" : "Pending", color: applied[slideRec.id] ? "#16a34a" : "#64748b" },
            ]} />

            <div className="bg-slate-50 rounded-xl p-4 text-xs text-slate-700 leading-relaxed">{slideRec.desc}</div>

            {slideRec.type === "cost" && (
              <Card>
                <SectionHeader title="Projected cost reduction" sub="Current vs optimized" />
                <TrendChart labels={DAYS}
                  datasets={[
                    { name: "Current ($)",   values: COST_DATA,                 color: "#ef4444" },
                    { name: "Optimized ($)", values: COST_DATA.map(v => v * 0.38), color: "#16a34a", dashed: true },
                  ]}
                  height={140} currency />
              </Card>
            )}

            {/* Affected agents for cost type */}
            {slideRec.type === "cost" && (
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-2">Agents that will be affected</p>
                {AGENTS.filter(a => a.model === "gpt-4.1").map(a => (
                  <div key={a.id} onClick={() => navigate("agents", { agentId: a.id })}
                    className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-xl mb-1.5 cursor-pointer hover:bg-blue-50 transition-colors group">
                    <span className="text-xs font-medium text-slate-700 flex-1 group-hover:text-brand transition-colors">{a.name}</span>
                    <span className="text-xs text-slate-400">${a.cost.toFixed(2)} → ${(a.cost * 0.38).toFixed(2)}</span>
                    <span className="text-xs font-bold text-emerald-600">-62%</span>
                  </div>
                ))}
              </div>
            )}

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800">
              ⚠️ Changes apply to agent config immediately. Revertible at any time from the Applied History tab.
            </div>

            <div className="space-y-2">
              {!applied[slideRec.id] ? (
                <button onClick={() => {
                  setApplied(p => ({ ...p, [slideRec.id]: true }));
                  setSlideRec(null);
                  setToast(`"${slideRec.title}" applied successfully`);
                }}
                  className="w-full py-2.5 bg-brand text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors">
                  ✓ Apply recommendation
                </button>
              ) : (
                <button onClick={() => { setApplied(p => ({ ...p, [slideRec.id]: false })); setSlideRec(null); setToast("Reverted"); }}
                  className="w-full py-2.5 bg-red-50 text-red-600 text-sm font-semibold rounded-xl border border-red-200 hover:bg-red-100 transition-colors">
                  ↩ Revert recommendation
                </button>
              )}
              <button onClick={() => setDismissed(p => ({ ...p, [slideRec.id]: true }))}
                className="w-full py-2 text-xs text-slate-400 hover:text-slate-600 transition-colors">
                Dismiss
              </button>
            </div>
          </div>
        )}
      </SlideOver>

      {/* ROI modal */}
      <Modal open={modal === "roi"} onClose={() => setModal(null)} title="Full ROI Analysis" subtitle="Impact of all optimizations" width="xl">
        <div className="space-y-4">
          <StatRow items={[
            { label: "Current annual spend",   value: "$3,091",                               color: "#ef4444" },
            { label: "Optimized annual spend", value: `$${(3091 - totalSavings * 12).toFixed(0)}`, color: "#1a6ef5" },
            { label: "Total annual savings",   value: `$${(totalSavings * 12).toFixed(0)}`,   color: "#16a34a" },
            { label: "ROI %",                  value: `${((totalSavings / 257.6) * 100).toFixed(0)}%`, color: "#16a34a" },
          ]} />
          <TrendChart
            labels={Array.from({ length: 12 }, (_, i) => ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][i])}
            datasets={[
              { name: "Current ($)",   values: Array(12).fill(257.6),                         color: "#ef4444" },
              { name: "Optimized ($)", values: Array(12).fill(257.6 - totalSavings),          color: "#16a34a", dashed: true },
            ]}
            height={220} currency />
          <div className="flex justify-end gap-2">
            <Btn onClick={() => setToast("ROI report exported")}>Export report</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); setTab("recommendations"); }}>Apply all recommendations →</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
