"use client";
import { useState, useEffect } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, Btn } from "@/components/ui/Primitives";
import { BarChart, TrendChart, StatRow, HBar } from "@/components/ui/Charts";
import { SlideOver, Modal, Toast } from "@/components/ui/Modal";
import { USERS, AGENTS, DAYS, userDailyActivity } from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";
import type { User } from "@/types";

type UserTab = "overview" | "activity" | "agents" | "chargeback";

function UserSlideOver({ user, onClose }: { user: User; onClose: () => void }) {
  const { navigate } = useNav();
  const activity = userDailyActivity(user);
  const linkedAgents = AGENTS.filter(a => a.dept === user.dept).slice(0, 4);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-xl font-bold text-blue-800">
          {user.email[0].toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-bold text-slate-800 break-all">{user.email}</p>
          <div className="flex gap-2 mt-1">
            <Pill color="gray" size="xs">{user.dept}</Pill>
            {user.cost>0 && <Pill color="blue" size="xs">${user.cost.toFixed(2)} spend</Pill>}
          </div>
        </div>
      </div>

      <StatRow items={[
        { label:"Sessions",     value:user.sessions },
        { label:"Interactions", value:user.interactions.toLocaleString() },
        { label:"Agents used",  value:user.agents },
        { label:"AI cost",      value:user.cost>0?`$${user.cost.toFixed(2)}`:"$0.00", color:"#1a6ef5" },
      ]} />

      <Card>
        <SectionHeader title="Activity trend" sub="7 days" />
        <TrendChart labels={DAYS}
          datasets={[{ name:"Interactions", values:activity, color:"#1a6ef5" }]}
          height={120} area />
      </Card>

      <div>
        <p className="text-xs font-semibold text-slate-600 mb-2">Most used agents ({user.dept})</p>
        {linkedAgents.map(a => (
          <div key={a.id} onClick={() => { onClose(); navigate("agents", { agentId: a.id }); }}
            className="flex items-center gap-2 p-2.5 border border-slate-100 rounded-xl mb-1.5 cursor-pointer hover:bg-slate-50 transition-colors">
            <span className="text-xs font-medium text-slate-700 flex-1">{a.name}</span>
            <Pill color={a.env==="PROD"?"green":"amber"} size="xs">{a.env}</Pill>
            <span className="text-slate-300">→</span>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <Btn onClick={() => navigate("sessions", { userId: user.id })} className="w-full">View all sessions →</Btn>
        <Btn onClick={() => navigate("governance")} className="w-full">Audit trail →</Btn>
        <Btn variant="solid" onClick={() => navigate("budgets")} className="w-full">Set user quota →</Btn>
      </div>
    </div>
  );
}

export function UserAnalytics() {
  const { navigate, drilldown } = useNav();
  const [tab, setTab]             = useState<UserTab>("overview");
  const [slideUser, setSlideUser] = useState<User | null>(null);
  const [expandedRow, setExpandedRow] = useState<number | null>(null);
  const [modal, setModal]         = useState<string | null>(null);
  const [search, setSearch]       = useState("");
  const [toast, setToast]         = useState<string | null>(null);

  useEffect(() => {
    if (drilldown.userId) {
      const u = USERS.find(u => u.id === drilldown.userId);
      if (u) setSlideUser(u);
    }
  }, [drilldown.userId]);

  const totalInteractions = USERS.reduce((s, u) => s + u.interactions, 0);
  const totalSessions     = USERS.reduce((s, u) => s + u.sessions, 0);
  const totalCost         = USERS.reduce((s, u) => s + u.cost, 0);
  const topUser           = [...USERS].sort((a, b) => b.cost - a.cost)[0];

  const depts = Array.from(new Set(USERS.map(u => u.dept)));
  const deptInteractions = depts.map(dept => ({
    dept, interactions: USERS.filter(u => u.dept === dept).reduce((s, u) => s + u.interactions, 0),
  }));

  const filtered = USERS.filter(u =>
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.dept.toLowerCase().includes(search.toLowerCase())
  );

  const TABS: { id: UserTab; label: string }[] = [
    { id:"overview",    label:"Overview" },
    { id:"activity",    label:"Activity Trends" },
    { id:"agents",      label:"Agent Usage" },
    { id:"chargeback",  label:"Chargeback" },
  ];

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Total Users"        value={USERS.length}               color="#1a6ef5" onClick={() => setModal("invite")} />
        <KpiCard label="Total Sessions"     value={totalSessions.toLocaleString()} color="#00897b" onClick={() => navigate("sessions")} />
        <KpiCard label="Total Interactions" value={totalInteractions.toLocaleString()} color="#7c3aed" />
        <KpiCard label="Total User Cost"    value={`$${totalCost.toFixed(2)}`} color="#1a6ef5" onClick={() => navigate("cost")} />
        <KpiCard label="Top User Cost"      value={`$${topUser.cost.toFixed(2)}`} sub={topUser.email.slice(0,18)} color="#f59e0b" onClick={() => setSlideUser(topUser)} />
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-slate-200">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors
              ${tab===t.id?"border-brand text-brand":"border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Overview ── */}
      {tab==="overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <Card className="col-span-2">
              <SectionHeader title="Responses per user" sub="Click to open user profile" />
              {USERS.map(u => (
                <HBar key={u.id} label={u.email} value={u.interactions} max={totalInteractions}
                  color="#1a6ef5" avatar={u.email[0].toUpperCase()}
                  sublabel={`${u.sessions} sessions · ${u.dept}`}
                  onClick={() => setSlideUser(u)} />
              ))}
            </Card>
            <Card>
              <SectionHeader title="By department" sub="Click to filter" />
              {deptInteractions.map(({ dept, interactions }) => (
                <HBar key={dept} label={dept} value={interactions} max={totalInteractions}
                  color="#00897b" sublabel={`${USERS.filter(u=>u.dept===dept).length} user${USERS.filter(u=>u.dept===dept).length>1?"s":""}`}
                  onClick={() => setSearch(dept)} />
              ))}
            </Card>
          </div>

          <Card>
            <SectionHeader title="User activity table" sub="Click row to expand · click email to open profile"
              actions={
                <div className="flex gap-2">
                  <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users…"
                    className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30" />
                  <Btn onClick={() => setModal("chargeback")}>Chargeback report</Btn>
                  <Btn variant="solid" onClick={() => setToast("CSV exported")}>Export</Btn>
                </div>
              } >
            </SectionHeader>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead><tr className="bg-slate-50 border-b border-slate-200">
                  {["","User","Dept","Sessions","Interactions","Agents","AI Cost","Top Agent","Last Active",""].map(h=>(
                    <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {filtered.map((u, i) => (
                    <>
                      <tr key={u.id} onClick={() => setExpandedRow(expandedRow===i?null:i)}
                        className={`border-b border-slate-100 cursor-pointer transition-colors ${expandedRow===i?"bg-slate-50":"hover:bg-blue-50/40"}`}>
                        <td className="px-3 py-2.5">
                          <div className="w-7 h-7 rounded-full bg-blue-50 flex items-center justify-center text-xs font-bold text-blue-800">{u.email[0].toUpperCase()}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <button onClick={e=>{e.stopPropagation();setSlideUser(u);}} className="font-mono text-[11px] text-brand hover:underline">{u.email}</button>
                        </td>
                        <td className="px-3 py-2.5"><Pill color="gray" size="xs">{u.dept}</Pill></td>
                        <td className="px-3 py-2.5 text-slate-700">{u.sessions}</td>
                        <td className="px-3 py-2.5 font-semibold text-slate-800">{u.interactions.toLocaleString()}</td>
                        <td className="px-3 py-2.5 text-slate-700">{u.agents}</td>
                        <td className="px-3 py-2.5 font-bold" style={{color:u.cost>0?"#1a6ef5":"#94a3b8"}}>{u.cost>0?`$${u.cost.toFixed(2)}`:"—"}</td>
                        <td className="px-3 py-2.5 text-slate-500 text-[11px] max-w-[140px] truncate">{u.topAgent}</td>
                        <td className="px-3 py-2.5 text-slate-400 text-[11px]">{u.lastActive}</td>
                        <td className="px-3 py-2.5"><button onClick={e=>{e.stopPropagation();setSlideUser(u);}} className="text-slate-300 hover:text-brand">→</button></td>
                      </tr>
                      {expandedRow===i && (
                        <tr key={`exp-${u.id}`} className="bg-slate-50 border-b border-slate-100">
                          <td colSpan={10} className="px-8 py-3">
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex-1">
                                <TrendChart labels={DAYS}
                                  datasets={[{ name:"Interactions", values:userDailyActivity(u), color:"#1a6ef5" }]}
                                  height={80} area />
                              </div>
                              <div className="flex flex-col gap-2 shrink-0">
                                <Btn onClick={() => navigate("sessions", { userId: u.id })}>Sessions →</Btn>
                                <Btn variant="solid" onClick={() => setSlideUser(u)}>Full profile →</Btn>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ── Activity Trends ── */}
      {tab==="activity" && (
        <div className="space-y-4">
          <Card>
            <SectionHeader title="Daily interactions — all users" sub="7-day trend stacked by user" />
            <BarChart labels={DAYS}
              datasets={USERS.slice(0,3).map((u,i)=>({
                name: u.email.split("@")[0],
                values: userDailyActivity(u),
                color: ["#1a6ef5","#00897b","#7c3aed"][i],
              }))}
              height={220} stacked />
          </Card>
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Sessions trend" sub="Total sessions per day" />
              <TrendChart labels={DAYS}
                datasets={[{ name:"Sessions", values:[320,340,392,378,362,388,362], color:"#00897b" }]}
                height={160} area />
            </Card>
            <Card>
              <SectionHeader title="Peak usage hours" sub="Interactions by hour (avg)" />
              <BarChart
                labels={["06","07","08","09","10","11","12","13","14","15","16","17","18"]}
                datasets={[{ name:"Interactions", values:[12,48,210,580,820,760,640,880,810,720,590,310,80], color:"#7c3aed" }]}
                height={160} />
            </Card>
          </div>
        </div>
      )}

      {/* ── Agent Usage ── */}
      {tab==="agents" && (
        <div className="space-y-4">
          <Card>
            <SectionHeader title="Agent usage per user" sub="Which users use which agents most" />
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead><tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500">User</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500">Dept</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500">Agents</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500">Interactions</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500">Top Agent</th>
                  <th className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500"></th>
                </tr></thead>
                <tbody>
                  {USERS.map(u=>(
                    <tr key={u.id} onClick={()=>setSlideUser(u)} className="border-b border-slate-100 cursor-pointer hover:bg-blue-50/40 transition-colors">
                      <td className="px-3 py-2.5 font-mono text-[11px] text-brand">{u.email}</td>
                      <td className="px-3 py-2.5"><Pill color="gray" size="xs">{u.dept}</Pill></td>
                      <td className="px-3 py-2.5 font-bold text-slate-800">{u.agents}</td>
                      <td className="px-3 py-2.5 text-slate-700">{u.interactions.toLocaleString()}</td>
                      <td className="px-3 py-2.5 text-slate-500 max-w-[160px] truncate">{u.topAgent}</td>
                      <td className="px-3 py-2.5 text-slate-300">→</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ── Chargeback ── */}
      {tab==="chargeback" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Total AI cost (7d)", value:`$${totalCost.toFixed(2)}`, color:"#1a6ef5" },
            { label:"Billable users",     value:USERS.filter(u=>u.cost>0).length },
            { label:"Largest charge",     value:`$${topUser.cost.toFixed(2)}`, color:"#ef4444", sub:topUser.email.slice(0,16) },
            { label:"Avg per user",       value:`$${(totalCost/USERS.filter(u=>u.cost>0).length||1).toFixed(2)}`, color:"#00897b" },
          ]} />
          <Card>
            <SectionHeader title="Chargeback breakdown" sub="AI cost per user for current period"
              actions={
                <div className="flex gap-2">
                  <Btn onClick={() => setModal("chargeback")}>Generate report</Btn>
                  <Btn variant="solid" onClick={() => setToast("Chargeback CSV exported")}>Export CSV</Btn>
                </div>
              } >
            </SectionHeader>
            <table className="w-full border-collapse text-xs">
              <thead><tr className="bg-slate-50 border-b border-slate-200">
                {["User","Dept","Sessions","Interactions","AI Cost","Cost/Session","Status"].map(h=>(
                  <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {USERS.map(u=>(
                  <tr key={u.id} className="border-b border-slate-100">
                    <td className="px-3 py-2.5 font-mono text-[11px] text-slate-700">{u.email}</td>
                    <td className="px-3 py-2.5"><Pill color="gray" size="xs">{u.dept}</Pill></td>
                    <td className="px-3 py-2.5 text-slate-700">{u.sessions}</td>
                    <td className="px-3 py-2.5 text-slate-700">{u.interactions.toLocaleString()}</td>
                    <td className="px-3 py-2.5 font-bold" style={{color:u.cost>0?"#1a6ef5":"#94a3b8"}}>{u.cost>0?`$${u.cost.toFixed(2)}`:"$0.00"}</td>
                    <td className="px-3 py-2.5 text-slate-500">${u.sessions>0?(u.cost/u.sessions).toFixed(4):"0.0000"}</td>
                    <td className="px-3 py-2.5"><Pill color={u.cost>0?"blue":"gray"} size="xs">{u.cost>0?"billable":"free"}</Pill></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* User slide-over */}
      <SlideOver open={!!slideUser} onClose={() => setSlideUser(null)}
        title="User Profile" subtitle={slideUser?.email??""}>
        {slideUser && <UserSlideOver user={slideUser} onClose={() => setSlideUser(null)} />}
      </SlideOver>

      {/* Chargeback modal */}
      <Modal open={modal==="chargeback"} onClose={() => setModal(null)} title="Generate Chargeback Report" width="md">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Period</label>
              <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                <option>May 2026</option><option>April 2026</option><option>Q1 2026</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Group by</label>
              <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                <option>Department</option><option>User</option><option>Agent</option>
              </select>
            </div>
          </div>
          <div className="bg-slate-50 rounded-xl p-3">
            <p className="text-xs font-semibold text-slate-700 mb-2">Preview</p>
            {USERS.filter(u=>u.cost>0).map(u=>(
              <div key={u.id} className="flex justify-between text-xs py-1 border-b border-slate-100">
                <span className="text-slate-600">{u.email}</span>
                <span className="font-bold text-brand">${u.cost.toFixed(2)}</span>
              </div>
            ))}
          </div>
          <div className="flex gap-2 justify-end">
            <Btn onClick={() => setModal(null)}>Cancel</Btn>
            <Btn onClick={() => { setModal(null); setToast("Chargeback CSV exported"); }}>Export CSV</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); setToast("Chargeback report sent to finance"); }}>Send to finance</Btn>
          </div>
        </div>
      </Modal>

      {/* Invite modal */}
      <Modal open={modal==="invite"} onClose={() => setModal(null)} title="Invite User" width="md">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-slate-600">Email address</label>
            <input type="email" placeholder="user@company.com" className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Department</label>
              <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                <option>Procurement</option><option>Legal</option><option>IT</option><option>Engineering</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Access level</label>
              <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                <option>Viewer</option><option>Analyst</option><option>Admin</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Btn onClick={() => setModal(null)}>Cancel</Btn>
            <Btn variant="solid" onClick={() => { setModal(null); setToast("Invitation sent"); }}>Send invitation</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
