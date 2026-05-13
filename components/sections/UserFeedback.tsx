"use client";
import { useState, useEffect } from "react";
import { Card, SectionHeader, Pill, Btn } from "@/components/ui/Primitives";
import { BarChart, TrendChart, Donut, StatRow, MiniSparkline } from "@/components/ui/Charts";
import { Modal, SlideOver, Toast } from "@/components/ui/Modal";
import { useNav } from "@/lib/nav-context";
import { AGENTS, DAYS } from "@/lib/mock-data";

// ─── Rich mock feedback data ──────────────────────────────────────────────────
const FEEDBACK_ENTRIES = [
  { id: "fb001", user: "ayushi.farkade.dev.admin", agent: "intelligent-buying-orchestrator", rating: "liked",    comment: "Really helpful — got the supplier list in seconds.", session: "S001", timestamp: "May 12, 10:42 AM", dept: "Procurement", tokens: 2840, cost: "$0.061" },
  { id: "fb002", user: "developerdomain.admin@gep.com", agent: "unified-helpdesk-agent",       rating: "liked",    comment: "Resolved my access issue without needing IT.", session: "S002", timestamp: "May 12, 09:11 AM", dept: "Platform",    tokens: 1120, cost: "$0.013" },
  { id: "fb003", user: "joao.cavalcante@gep.com",       agent: "quick-quote-agent",            rating: "disliked", comment: "Quote was for the wrong supplier region. Needs more context.", session: "S003", timestamp: "May 11, 03:24 PM", dept: "Procurement", tokens: 820,  cost: "$0.009" },
  { id: "fb004", user: "developerdomain.admin@gep.com", agent: "contract-review-agent",        rating: "liked",    comment: "Summarized 40 pages in under 10 seconds. Incredible.", session: "S004", timestamp: "May 11, 11:05 AM", dept: "Legal",       tokens: 9200, cost: "$0.313" },
  { id: "fb005", user: "devroan@gep.com",               agent: "test-arpan-abo",               rating: "disliked", comment: "Didn't follow instructions correctly on the third turn.", session: "S005", timestamp: "May 10, 04:17 PM", dept: "Engineering", tokens: 3100, cost: "$0.000" },
  { id: "fb006", user: "ayushi.farkade.dev.admin",      agent: "supplier-risk-analyzer",       rating: "liked",    comment: "Risk score was accurate and well-explained.", session: "S006", timestamp: "May 10, 02:55 PM", dept: "Risk",        tokens: 4200, cost: "$0.142" },
  { id: "fb007", user: "developerdomain.admin@gep.com", agent: "intelligent-buying-orchestrator", rating: "liked", comment: "Found 3 alternative suppliers with better margins.", session: "S007", timestamp: "May 9, 10:30 AM",  dept: "Procurement", tokens: 3800, cost: "$0.129" },
  { id: "fb008", user: "ahana_s@gep.com",               agent: "qi-general-assistant",         rating: "disliked", comment: "Answer was too generic, didn't address my specific policy question.", session: "S008", timestamp: "May 9, 09:15 AM", dept: "HR", tokens: 640, cost: "$0.007" },
  { id: "fb009", user: "joao.cavalcante@gep.com",       agent: "quick-quote-agent",            rating: "liked",    comment: "Fast and accurate. Saved me 2 hours of manual work.", session: "S009", timestamp: "May 8, 01:45 PM",  dept: "Sales",       tokens: 920,  cost: "$0.010" },
  { id: "fb010", user: "developerdomain.admin@gep.com", agent: "knowledge-file-ingestion",     rating: "liked",    comment: "Ingested 200-page PDF in under 3 minutes.", session: "S010", timestamp: "May 8, 10:00 AM",  dept: "Platform",    tokens: 1840, cost: "$0.019" },
  { id: "fb011", user: "devroan@gep.com",               agent: "supplier-risk-analyzer",       rating: "disliked", comment: "Timed out twice on large datasets.", session: "S011", timestamp: "May 7, 04:00 PM",  dept: "Engineering", tokens: 0,    cost: "$0.000" },
  { id: "fb012", user: "ayushi.farkade.dev.admin",      agent: "contract-review-agent",        rating: "liked",    comment: "Flagged key risk clauses I would have missed.", session: "S012", timestamp: "May 7, 02:00 PM",  dept: "Legal",       tokens: 7800, cost: "$0.265" },
];

const MONTHS_6  = ["Dec 2025","Jan 2026","Feb 2026","Mar 2026","Apr 2026","May 2026"];
const CONV_6M   = [2841, 3102, 3480, 3290, 3611, 3813];
const LIKED_6M  = [0, 0, 0, 0, 0, 9];
const DISLIKED_6M = [0, 0, 0, 0, 0, 3];
const SAT_6M    = [null, null, null, null, null, 75];

const DAYS_FEED   = ["May 6","May 7","May 8","May 9","May 10","May 11","May 12"];
const LIKED_DAILY = [0, 2, 2, 2, 2, 1, 0];
const DISLIKED_DAILY = [0, 1, 0, 1, 1, 1, 0];
const CONV_DAILY  = [540, 548, 614, 576, 594, 602, 339];

// ─── Main component ────────────────────────────────────────────────────────────
type FBTab = "overview" | "details" | "trends" | "agents" | "satisfaction";
type RatingFilter = "all" | "liked" | "disliked";

export function UserFeedback() {
  const { navigate } = useNav();
  const [tab, setTab]               = useState<FBTab>("overview");
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("all");
  const [agentFilter, setAgentFilter]   = useState("all");
  const [deptFilter, setDeptFilter]     = useState("all");
  const [search, setSearch]         = useState("");
  const [selectedFB, setSelectedFB] = useState<typeof FEEDBACK_ENTRIES[0] | null>(null);
  const [toast, setToast]           = useState<string | null>(null);
  const [modal, setModal]           = useState<string | null>(null);
  const [timeRange, setTimeRange]   = useState<"7d" | "30d" | "90d" | "365d">("7d");

  const liked       = FEEDBACK_ENTRIES.filter(f => f.rating === "liked");
  const disliked    = FEEDBACK_ENTRIES.filter(f => f.rating === "disliked");
  const satisfaction = liked.length + disliked.length > 0
    ? Math.round((liked.length / (liked.length + disliked.length)) * 100)
    : 0;
  const totalConversations = 3813;
  const totalSessions      = 342;

  const uniqueAgents = Array.from(new Set(FEEDBACK_ENTRIES.map(f => f.agent)));
  const uniqueDepts  = Array.from(new Set(FEEDBACK_ENTRIES.map(f => f.dept)));

  const filtered = FEEDBACK_ENTRIES.filter(f =>
    (ratingFilter === "all" || f.rating === ratingFilter) &&
    (agentFilter === "all"  || f.agent === agentFilter) &&
    (deptFilter  === "all"  || f.dept  === deptFilter) &&
    (search === "" || f.comment.toLowerCase().includes(search.toLowerCase()) ||
      f.user.toLowerCase().includes(search.toLowerCase()) ||
      f.agent.toLowerCase().includes(search.toLowerCase()))
  );

  const TABS: { id: FBTab; label: string }[] = [
    { id: "overview",     label: "Overview" },
    { id: "details",      label: "Feedback Details" },
    { id: "trends",       label: "Trends" },
    { id: "agents",       label: "By Agent" },
    { id: "satisfaction", label: "Satisfaction" },
  ];

  // Agent-level feedback stats
  const agentStats = uniqueAgents.map(agentName => {
    const agentFB  = FEEDBACK_ENTRIES.filter(f => f.agent === agentName);
    const agLiked  = agentFB.filter(f => f.rating === "liked").length;
    const agDis    = agentFB.filter(f => f.rating === "disliked").length;
    const sat      = agLiked + agDis > 0 ? Math.round((agLiked / (agLiked + agDis)) * 100) : 0;
    return { agent: agentName, liked: agLiked, disliked: agDis, total: agentFB.length, sat };
  }).filter(a => a.total > 0).sort((a, b) => b.total - a.total);

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      {/* ── Page header — matches screenshot ── */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <h1 className="text-xl font-bold text-slate-800">User Feedback Metrics</h1>
          <p className="text-xs text-slate-400 mt-0.5">May 6, 2026 – May 12, 2026</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Time range pills — matches screenshot */}
          <div className="flex border border-slate-200 rounded-lg overflow-hidden">
            {(["7d","30d","90d","365d"] as const).map(t => (
              <button key={t} onClick={() => setTimeRange(t)}
                className={`text-xs px-3 py-1.5 font-medium transition-colors
                  ${timeRange === t ? "bg-brand text-white" : "text-slate-500 hover:bg-slate-50"}`}>
                {t}
              </button>
            ))}
          </div>
          <Btn onClick={() => setToast("Report exported")}>Export</Btn>
          <Btn variant="solid" onClick={() => setModal("configure")}>Configure</Btn>
        </div>
      </div>

      {/* ── Top KPI cards — exact match to screenshot ── */}
      <div className="grid grid-cols-5 gap-3">
        {/* Liked */}
        <div onClick={() => { setTab("details"); setRatingFilter("liked"); }}
          className="bg-white border border-slate-200 rounded-xl p-4 cursor-pointer hover:border-blue-300 hover:shadow-sm transition-all group">
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase">Liked</span>
            <span className="text-green-500 text-lg">👍</span>
          </div>
          <div className="text-3xl font-bold text-green-500">{liked.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">of {FEEDBACK_ENTRIES.length} feedbacks</div>
          <div className="mt-2">
            <MiniSparkline values={LIKED_DAILY} color="#16a34a" height={24} />
          </div>
        </div>

        {/* Disliked */}
        <div onClick={() => { setTab("details"); setRatingFilter("disliked"); }}
          className="bg-white border border-slate-200 rounded-xl p-4 cursor-pointer hover:border-red-300 hover:shadow-sm transition-all group">
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase">Disliked</span>
            <span className="text-red-500 text-lg">👎</span>
          </div>
          <div className="text-3xl font-bold text-red-500">{disliked.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">of {FEEDBACK_ENTRIES.length} feedbacks</div>
          <div className="mt-2">
            <MiniSparkline values={DISLIKED_DAILY} color="#ef4444" height={24} />
          </div>
        </div>

        {/* Satisfaction */}
        <div onClick={() => setTab("satisfaction")}
          className="bg-white border border-slate-200 rounded-xl p-4 cursor-pointer hover:border-amber-300 hover:shadow-sm transition-all">
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase">Satisfaction</span>
            <span className="text-amber-400 text-lg">⭐</span>
          </div>
          <div className="text-3xl font-bold text-slate-800">{satisfaction}%</div>
          <div className="text-[11px] text-slate-400 mt-1">{liked.length} positive / {disliked.length} negative</div>
          <div className="mt-2 bg-slate-100 rounded-sm h-2">
            <div className="h-2 rounded-sm bg-amber-400 transition-all" style={{ width: `${satisfaction}%` }} />
          </div>
        </div>

        {/* Total Conversations */}
        <div onClick={() => navigate("sessions")}
          className="bg-white border border-slate-200 rounded-xl p-4 cursor-pointer hover:border-blue-300 hover:shadow-sm transition-all">
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase">Total Conversations</span>
            <span className="text-brand text-lg">💬</span>
          </div>
          <div className="text-3xl font-bold text-slate-800">{totalConversations.toLocaleString()}</div>
          <div className="text-[11px] text-slate-400 mt-1">across all agents</div>
          <div className="mt-2">
            <MiniSparkline values={CONV_DAILY} color="#1a6ef5" height={24} />
          </div>
        </div>

        {/* Total Sessions */}
        <div onClick={() => navigate("sessions")}
          className="bg-white border border-slate-200 rounded-xl p-4 cursor-pointer hover:border-blue-300 hover:shadow-sm transition-all">
          <div className="flex items-start justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase">Total Sessions</span>
            <span className="text-slate-500 text-lg">🔗</span>
          </div>
          <div className="text-3xl font-bold text-slate-800">{totalSessions}</div>
          <div className="text-[11px] text-slate-400 mt-1">unique user sessions</div>
          <div className="mt-2">
            <MiniSparkline values={[48,52,58,54,56,60,34]} color="#00897b" height={24} />
          </div>
        </div>
      </div>

      {/* ── Tab bar ── */}
      <div className="flex border-b border-slate-200">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors
              ${tab === t.id ? "border-brand text-brand" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ══════════════════════════════════════════════ */}
      {/* ── Overview tab ── */}
      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            {/* Responses per month — exact match to screenshot bar chart */}
            <div className="col-span-2">
              <Card>
                <SectionHeader title="Responses per Month" sub="Click a bar to highlight the month"
                  actions={
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">1 months · {totalConversations.toLocaleString()} total</span>
                      <Btn onClick={() => setTab("trends")}>Full trends →</Btn>
                    </div>
                  } />
                {/* Legend matching screenshot */}
                <div className="flex gap-4 mb-3">
                  {[["Peak","#1a6ef5"],["Selected","#16a34a"],["Average","#cbd5e1"]].map(([l,c])=>(
                    <span key={l} className="flex items-center gap-1.5 text-xs text-slate-500">
                      <span className={`w-3 h-0.5 inline-block ${l==="Average"?"border-t border-dashed border-slate-400":""}`}
                        style={l !== "Average" ? {background:c} : {}} />
                      {l}
                    </span>
                  ))}
                </div>
                <BarChart
                  labels={MONTHS_6}
                  datasets={[{ name: "Conversations", values: CONV_6M, color: "#1a6ef5" }]}
                  height={240} />
              </Card>
            </div>

            {/* Feedback breakdown */}
            <div className="space-y-3">
              <Card>
                <SectionHeader title="Feedback breakdown" />
                <div className="flex flex-col items-center gap-3">
                  <Donut size={110} centerLabel={`${satisfaction}%`}
                    segments={[
                      { label: "Liked",    value: liked.length,    color: "#16a34a" },
                      { label: "Disliked", value: disliked.length, color: "#ef4444" },
                    ]} />
                  <div className="w-full space-y-2">
                    {[
                      ["Liked",    liked.length,    "#16a34a", "liked"],
                      ["Disliked", disliked.length, "#ef4444", "disliked"],
                      ["Total",    FEEDBACK_ENTRIES.length, "#1a6ef5", "all"],
                    ].map(([l,v,c,filter]) => (
                      <div key={String(l)} onClick={() => { setRatingFilter(filter as RatingFilter); setTab("details"); }}
                        className="flex items-center justify-between text-xs cursor-pointer hover:bg-slate-50 rounded px-1 py-0.5 transition-colors group">
                        <div className="flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-sm" style={{background:String(c)}} />
                          <span className="text-slate-500 group-hover:text-slate-800">{l}</span>
                        </div>
                        <span className="font-bold text-slate-700">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              <Card>
                <SectionHeader title="Feedback rate" sub="% of sessions with feedback" />
                <div className="text-center py-3">
                  <div className="text-3xl font-bold text-brand">{((FEEDBACK_ENTRIES.length / totalSessions) * 100).toFixed(1)}%</div>
                  <div className="text-xs text-slate-400 mt-1">{FEEDBACK_ENTRIES.length} of {totalSessions} sessions</div>
                  <div className="mt-3 bg-slate-100 rounded-sm h-2 mx-2">
                    <div className="h-2 rounded-sm bg-brand" style={{ width: `${(FEEDBACK_ENTRIES.length / totalSessions) * 100}%` }} />
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Recent feedback strip */}
          <Card>
            <SectionHeader title="Recent feedback" sub="Last 5 events · click to inspect"
              actions={<Btn onClick={() => setTab("details")}>All feedback →</Btn>} />
            <div className="space-y-2">
              {FEEDBACK_ENTRIES.slice(0, 5).map(f => (
                <div key={f.id} onClick={() => setSelectedFB(f)}
                  className="flex items-start gap-3 p-3 border border-slate-100 rounded-xl cursor-pointer hover:bg-slate-50 transition-colors group">
                  <span className="text-lg shrink-0 mt-0.5">{f.rating === "liked" ? "👍" : "👎"}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                      <span className="text-xs font-mono text-slate-500 truncate max-w-[140px]">{f.user}</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-xs text-slate-500 truncate max-w-[140px] group-hover:text-brand transition-colors">{f.agent}</span>
                      <Pill color="gray" size="xs">{f.dept}</Pill>
                    </div>
                    <p className="text-xs text-slate-700 italic">"{f.comment}"</p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] text-slate-400">{f.timestamp}</div>
                    <div className="text-[10px] font-semibold text-slate-500 mt-0.5">{f.cost} · {f.tokens.toLocaleString()} tok</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ══════════════════════════════════════════════ */}
      {/* ── Feedback Details tab — matches screenshot table ── */}
      {tab === "details" && (
        <div className="space-y-4">
          {/* Filters */}
          <Card>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex border border-slate-200 rounded-lg overflow-hidden">
                {(["all","liked","disliked"] as RatingFilter[]).map(r => (
                  <button key={r} onClick={() => setRatingFilter(r)}
                    className={`text-xs px-3 py-1.5 font-medium capitalize transition-colors
                      ${ratingFilter === r
                        ? r === "liked" ? "bg-green-500 text-white"
                          : r === "disliked" ? "bg-red-500 text-white"
                          : "bg-brand text-white"
                        : "text-slate-500 hover:bg-slate-50"}`}>
                    {r === "liked" ? "👍 Liked" : r === "disliked" ? "👎 Disliked" : "All"} {r !== "all" ? (r === "liked" ? `(${liked.length})` : `(${disliked.length})`) : `(${FEEDBACK_ENTRIES.length})`}
                  </button>
                ))}
              </div>
              <select value={agentFilter} onChange={e => setAgentFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand/30">
                <option value="all">All agents</option>
                {uniqueAgents.map(a => <option key={a} value={a}>{a.slice(0, 28)}</option>)}
              </select>
              <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
                className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-500 focus:outline-none">
                <option value="all">All departments</option>
                {uniqueDepts.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search comments, users…"
                className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 flex-1 min-w-[180px]" />
              <span className="text-xs text-slate-400">{filtered.length} results</span>
              <div className="ml-auto flex gap-2">
                <Btn onClick={() => setToast("CSV exported")}>Export CSV</Btn>
              </div>
            </div>
          </Card>

          {filtered.length === 0 ? (
            <Card>
              <div className="py-12 text-center">
                <p className="text-2xl mb-2">💬</p>
                <p className="text-sm font-semibold text-slate-700">No feedback recorded in this period.</p>
                <p className="text-xs text-slate-400 mt-1">Try adjusting your filters or time range.</p>
              </div>
            </Card>
          ) : (
            <Card>
              <SectionHeader title="Individual feedback events" sub="Click a row to view full session · 0 events shown when no feedback" />
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead><tr className="bg-slate-50 border-b border-slate-200">
                    {["Rating","User","Agent","Department","Comment","Session","Cost","Timestamp",""].map(h => (
                      <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {filtered.map(f => (
                      <tr key={f.id} onClick={() => setSelectedFB(f)}
                        className="border-b border-slate-100 cursor-pointer hover:bg-blue-50/40 transition-colors group">
                        <td className="px-3 py-3">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold
                            ${f.rating === "liked"
                              ? "bg-green-50 text-green-700 border border-green-200"
                              : "bg-red-50 text-red-700 border border-red-200"}`}>
                            {f.rating === "liked" ? "👍" : "👎"} {f.rating}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono text-[10px] text-slate-500 max-w-[120px] truncate">{f.user}</td>
                        <td className="px-3 py-3 text-slate-700 text-[11px] max-w-[130px] truncate group-hover:text-brand transition-colors">{f.agent}</td>
                        <td className="px-3 py-3"><Pill color="gray" size="xs">{f.dept}</Pill></td>
                        <td className="px-3 py-3 text-slate-600 max-w-[200px]">
                          <span className="italic truncate block max-w-[200px]">"{f.comment.slice(0, 55)}{f.comment.length > 55 ? "…" : ""}"</span>
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-brand font-semibold">{f.session}</td>
                        <td className="px-3 py-3 text-slate-600 font-semibold">{f.cost}</td>
                        <td className="px-3 py-3 text-slate-400 text-[11px] whitespace-nowrap">{f.timestamp}</td>
                        <td className="px-3 py-3 text-slate-300 group-hover:text-brand transition-colors">→</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ══════════════════════════════════════════════ */}
      {/* ── Trends tab ── */}
      {tab === "trends" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Conversations (7d)", value: CONV_DAILY.reduce((s,v)=>s+v,0).toLocaleString(), color: "#1a6ef5" },
            { label: "Feedback collected", value: FEEDBACK_ENTRIES.length, color: "#00897b" },
            { label: "Satisfaction rate",  value: `${satisfaction}%`,       color: "#f59e0b" },
            { label: "Feedback rate",      value: `${((FEEDBACK_ENTRIES.length/totalSessions)*100).toFixed(1)}%`, color: "#7c3aed" },
          ]} />

          <Card>
            <SectionHeader title="Responses per month — 6-month view" sub="Monthly conversation volume · matches dashboard chart" />
            <BarChart labels={MONTHS_6}
              datasets={[{ name: "Conversations", values: CONV_6M, color: "#1a6ef5" }]}
              height={240} />
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Daily conversations — last 7 days" sub="Current period" />
              <TrendChart labels={DAYS_FEED}
                datasets={[{ name: "Conversations", values: CONV_DAILY, color: "#1a6ef5" }]}
                height={160} area />
            </Card>
            <Card>
              <SectionHeader title="Daily feedback — liked vs disliked" sub="Last 7 days" />
              <BarChart labels={DAYS_FEED}
                datasets={[
                  { name: "Liked",    values: LIKED_DAILY,    color: "#16a34a" },
                  { name: "Disliked", values: DISLIKED_DAILY, color: "#ef4444" },
                ]}
                height={160} stacked />
            </Card>
          </div>

          <Card>
            <SectionHeader title="Feedback rate trend" sub="% of conversations that received feedback" />
            <TrendChart labels={MONTHS_6}
              datasets={[{ name: "Feedback rate (%)", values: [0,0,0,0,0,parseFloat(((FEEDBACK_ENTRIES.length/totalSessions)*100).toFixed(1))], color: "#7c3aed" }]}
              height={160} area />
          </Card>
        </div>
      )}

      {/* ══════════════════════════════════════════════ */}
      {/* ── By Agent tab ── */}
      {tab === "agents" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Agents with feedback", value: agentStats.length },
            { label: "Highest satisfaction", value: `${Math.max(...agentStats.map(a=>a.sat))}%`, color: "#16a34a", sub: agentStats.find(a=>a.sat===Math.max(...agentStats.map(a=>a.sat)))?.agent.slice(0,16) },
            { label: "Needs attention",       value: agentStats.filter(a=>a.sat<70).length, color: "#ef4444" },
            { label: "Total feedback events", value: FEEDBACK_ENTRIES.length },
          ]} />

          <Card>
            <SectionHeader title="Feedback by agent" sub="Click row to filter or open agent analytics" />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead><tr className="bg-slate-50 border-b border-slate-200">
                  {["Agent","Dept","Liked","Disliked","Total","Satisfaction","Rating",""].map(h => (
                    <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {agentStats.map(a => {
                    const agentObj = AGENTS.find(ag => ag.name === a.agent);
                    return (
                      <tr key={a.agent}
                        className="border-b border-slate-100 hover:bg-blue-50/40 transition-colors">
                        <td className="px-3 py-3">
                          <button onClick={() => { setAgentFilter(a.agent); setTab("details"); }}
                            className="text-brand font-medium hover:underline text-xs text-left">{a.agent}</button>
                        </td>
                        <td className="px-3 py-3"><Pill color="gray" size="xs">{agentObj?.dept ?? "—"}</Pill></td>
                        <td className="px-3 py-3 text-green-600 font-bold">{a.liked}</td>
                        <td className="px-3 py-3 text-red-500 font-bold">{a.disliked}</td>
                        <td className="px-3 py-3 text-slate-700 font-semibold">{a.total}</td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-slate-100 rounded-sm h-1.5">
                              <div className="h-1.5 rounded-sm transition-all"
                                style={{ width: `${a.sat}%`, background: a.sat >= 80 ? "#16a34a" : a.sat >= 60 ? "#f59e0b" : "#ef4444" }} />
                            </div>
                            <span className="font-semibold" style={{ color: a.sat >= 80 ? "#16a34a" : a.sat >= 60 ? "#f59e0b" : "#ef4444" }}>{a.sat}%</span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex gap-1">
                            {Array.from({length:5}).map((_,i)=>(
                              <span key={i} className={`text-sm ${i < Math.round(a.sat/20) ? "text-amber-400" : "text-slate-200"}`}>★</span>
                            ))}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <Btn onClick={() => agentObj && navigate("agents", { agentId: agentObj.id })}>Analytics →</Btn>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Feedback count by agent" />
              <BarChart
                labels={agentStats.map(a => a.agent.slice(0, 14))}
                datasets={[
                  { name: "Liked",    values: agentStats.map(a => a.liked),    color: "#16a34a" },
                  { name: "Disliked", values: agentStats.map(a => a.disliked), color: "#ef4444" },
                ]}
                height={200} stacked />
            </Card>
            <Card>
              <SectionHeader title="Satisfaction rate by agent" />
              <BarChart
                labels={agentStats.map(a => a.agent.slice(0, 14))}
                datasets={[{ name: "Satisfaction %", values: agentStats.map(a => a.sat), color: "#f59e0b" }]}
                height={200} />
            </Card>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════ */}
      {/* ── Satisfaction tab ── */}
      {tab === "satisfaction" && (
        <div className="space-y-4">
          <StatRow items={[
            { label: "Overall satisfaction",  value: `${satisfaction}%`,  color: satisfaction>=80?"#16a34a":satisfaction>=60?"#f59e0b":"#ef4444" },
            { label: "Positive feedback",     value: liked.length,        color: "#16a34a" },
            { label: "Negative feedback",     value: disliked.length,     color: "#ef4444" },
            { label: "Response rate",         value: `${((FEEDBACK_ENTRIES.length/totalSessions)*100).toFixed(1)}%`, color: "#7c3aed" },
          ]} />

          {/* Big satisfaction score */}
          <Card>
            <div className="flex items-center gap-8 py-4">
              <div className="text-center px-8">
                <div className="text-7xl font-bold" style={{color: satisfaction>=80?"#16a34a":satisfaction>=60?"#f59e0b":"#ef4444"}}>{satisfaction}%</div>
                <div className="text-sm text-slate-500 mt-2">Satisfaction score</div>
                <div className="flex justify-center mt-3 gap-1">
                  {Array.from({length:5}).map((_,i)=>(
                    <span key={i} className={`text-2xl ${i < Math.round(satisfaction/20) ? "text-amber-400" : "text-slate-200"}`}>★</span>
                  ))}
                </div>
              </div>
              <div className="flex-1">
                <Donut size={160} centerLabel={`${satisfaction}%`}
                  segments={[
                    { label: "Liked",    value: liked.length,    color: "#16a34a" },
                    { label: "Disliked", value: disliked.length, color: "#ef4444" },
                  ]} />
              </div>
              <div className="flex-1 space-y-3">
                {[
                  ["Positive (👍)",   liked.length,    "#16a34a"],
                  ["Negative (👎)",   disliked.length, "#ef4444"],
                  ["No feedback",    totalSessions - FEEDBACK_ENTRIES.length, "#94a3b8"],
                ].map(([l,v,c]) => (
                  <div key={String(l)} className="flex items-center gap-3">
                    <span className="text-xs text-slate-600 w-32 shrink-0">{l}</span>
                    <div className="flex-1 bg-slate-100 rounded-sm h-2">
                      <div className="h-2 rounded-sm" style={{ width: `${(Number(v)/totalSessions)*100}%`, background: String(c) }} />
                    </div>
                    <span className="text-xs font-bold text-slate-700 w-8 text-right">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Common praise themes" sub="From liked feedback" />
              {[
                ["Fast & accurate",    9, "#16a34a"],
                ["Saved time",         7, "#00897b"],
                ["Well-explained",     5, "#16a34a"],
                ["Correct results",    4, "#00897b"],
                ["Easy to use",        3, "#16a34a"],
              ].map(([l,v,c]) => (
                <div key={String(l)} className="flex items-center gap-3 mb-2.5">
                  <span className="text-xs text-slate-600 w-32 shrink-0">{l}</span>
                  <div className="flex-1 bg-slate-100 rounded-sm h-1.5">
                    <div className="h-1.5 rounded-sm" style={{ width: `${Number(v)/9*100}%`, background: String(c) }} />
                  </div>
                  <span className="text-xs font-semibold text-slate-700 w-4 text-right">{v}</span>
                </div>
              ))}
            </Card>
            <Card>
              <SectionHeader title="Common complaint themes" sub="From disliked feedback" />
              {[
                ["Wrong context",    3, "#ef4444"],
                ["Timeout / slow",  2, "#f59e0b"],
                ["Too generic",     2, "#ef4444"],
                ["Instructions ignored", 1, "#f59e0b"],
              ].map(([l,v,c]) => (
                <div key={String(l)} className="flex items-center gap-3 mb-2.5">
                  <span className="text-xs text-slate-600 w-36 shrink-0">{l}</span>
                  <div className="flex-1 bg-slate-100 rounded-sm h-1.5">
                    <div className="h-1.5 rounded-sm" style={{ width: `${Number(v)/3*100}%`, background: String(c) }} />
                  </div>
                  <span className="text-xs font-semibold text-red-600 w-4 text-right">{v}</span>
                </div>
              ))}
            </Card>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-sm font-bold text-green-800 mb-2">👍 Top praised</p>
              <div className="text-xs text-green-700 leading-relaxed italic">
                "{liked[3]?.comment}"
              </div>
              <div className="mt-2 text-[10px] text-green-600">{liked[3]?.agent} · {liked[3]?.timestamp}</div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <p className="text-sm font-bold text-red-800 mb-2">👎 Needs attention</p>
              <div className="text-xs text-red-700 leading-relaxed italic">
                "{disliked[0]?.comment}"
              </div>
              <div className="mt-2 text-[10px] text-red-600">{disliked[0]?.agent} · {disliked[0]?.timestamp}</div>
              <button onClick={() => navigate("agents")} className="mt-2 text-[10px] text-brand hover:underline">
                View agent analytics →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Feedback detail slide-over ── */}
      <SlideOver open={!!selectedFB} onClose={() => setSelectedFB(null)}
        title="Feedback Event" subtitle={selectedFB?.id ?? ""}>
        {selectedFB && (
          <div className="space-y-4">
            {/* Rating badge */}
            <div className={`flex items-center gap-3 p-4 rounded-xl border
              ${selectedFB.rating === "liked" ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}>
              <span className="text-4xl">{selectedFB.rating === "liked" ? "👍" : "👎"}</span>
              <div>
                <p className="text-sm font-bold capitalize" style={{color:selectedFB.rating==="liked"?"#16a34a":"#ef4444"}}>
                  {selectedFB.rating}
                </p>
                <p className="text-xs text-slate-500">{selectedFB.timestamp}</p>
              </div>
            </div>

            {/* Comment */}
            <div className="bg-slate-50 rounded-xl p-4">
              <p className="text-[10px] text-slate-400 uppercase font-semibold mb-2">User comment</p>
              <p className="text-sm text-slate-700 italic leading-relaxed">"{selectedFB.comment}"</p>
            </div>

            <StatRow items={[
              { label: "Session",    value: selectedFB.session },
              { label: "Department", value: selectedFB.dept },
              { label: "Tokens",     value: selectedFB.tokens.toLocaleString() },
              { label: "Cost",       value: selectedFB.cost, color: "#1a6ef5" },
            ]} />

            {/* User & agent */}
            <div className="space-y-2">
              <div className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-800 font-bold text-sm">
                  {selectedFB.user[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-700">User</p>
                  <p className="text-[11px] font-mono text-slate-500 truncate">{selectedFB.user}</p>
                </div>
                <Btn onClick={() => navigate("users")}>Profile →</Btn>
              </div>
              <div className="flex items-center gap-3 p-3 bg-white border border-slate-100 rounded-xl">
                <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center text-purple-800 text-sm">🤖</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-slate-700">Agent</p>
                  <p className="text-[11px] text-slate-500 truncate">{selectedFB.agent}</p>
                </div>
                <Btn onClick={() => { const a = AGENTS.find(ag=>ag.name===selectedFB.agent); if(a) navigate("agents",{agentId:a.id}); }}>Analytics →</Btn>
              </div>
            </div>

            <div className="space-y-2">
              <Btn onClick={() => navigate("sessions")} className="w-full text-center">View full session trace →</Btn>
              {selectedFB.rating === "disliked" && (
                <Btn variant="solid" color="#ef4444" onClick={() => { setSelectedFB(null); navigate("optimization"); }} className="w-full text-center">
                  Create optimization ticket →
                </Btn>
              )}
              <Btn onClick={() => { setToast("Feedback exported"); setSelectedFB(null); }} className="w-full text-center">Export JSON</Btn>
            </div>
          </div>
        )}
      </SlideOver>

      {/* Configure modal */}
      <Modal open={modal === "configure"} onClose={() => setModal(null)} title="Configure Feedback Settings" width="md">
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-slate-600 block mb-2">Collect feedback on</label>
            <div className="space-y-2">
              {["Every response","On long sessions (>5 turns)","On high-cost sessions (>$0.05)","Manual trigger only"].map(o=>(
                <label key={o} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input type="radio" name="collect" defaultChecked={o==="Every response"} className="accent-brand" /> {o}
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600 block mb-2">Prompt style</label>
            <div className="space-y-2">
              {["Thumbs up / thumbs down (default)","1–5 star rating","Short comment (optional)","Comment required"].map(o=>(
                <label key={o} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input type="radio" name="style" defaultChecked={o.includes("default")} className="accent-brand" /> {o}
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-slate-600">Alert when satisfaction drops below (%)</label>
            <input type="number" defaultValue={70} className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30" />
          </div>
          <div className="flex justify-end gap-2">
            <Btn onClick={() => setModal(null)}>Cancel</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); setToast("Feedback settings saved"); }}>Save settings</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
