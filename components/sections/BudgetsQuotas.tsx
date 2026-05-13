"use client";
import { useState } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, Btn } from "@/components/ui/Primitives";
import { TrendChart, BarChart, StatRow } from "@/components/ui/Charts";
import { Modal, Toast } from "@/components/ui/Modal";
import { BUDGETS, DAYS } from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";

type BudgetTab = "quotas" | "trends" | "alerts" | "simulate";

export function BudgetsQuotas() {
  const { navigate } = useNav();
  const [tab, setTab]         = useState<BudgetTab>("quotas");
  const [quotas, setQuotas]   = useState(BUDGETS.map(b=>({...b})));
  const [editIdx, setEditIdx] = useState<number|null>(null);
  const [editVal, setEditVal] = useState("");
  const [alertIdx, setAlertIdx] = useState<number|null>(null);
  const [modal, setModal]     = useState<string|null>(null);
  const [toast, setToast]     = useState<string|null>(null);

  const nearLimit   = quotas.filter(b=>(b.used/b.limit)>0.75).length;
  const totalBudget = quotas.reduce((s,b)=>s+b.limit,0);
  const totalUsed   = quotas.reduce((s,b)=>s+b.used,0);

  const TABS: { id:BudgetTab; label:string }[] = [
    { id:"quotas",   label:"Quota Manager" },
    { id:"trends",   label:"Spend Trends" },
    { id:"alerts",   label:"Alert Rules" },
    { id:"simulate", label:"Budget Simulator" },
  ];

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}

      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Active Quotas"      value={quotas.length}  color="#1a6ef5" onClick={() => setModal("add")} />
        <KpiCard label="Near Limit (>75%)"  value={nearLimit}      sub="requires attention" color="#ef4444" badge={nearLimit>0?String(nearLimit):undefined} />
        <KpiCard label="Total Budget"       value={totalBudget>=1000?`$${(totalBudget/1000).toFixed(1)}K`:`$${totalBudget}`} color="#16a34a" />
        <KpiCard label="Total Consumed"     value={`$${totalUsed.toFixed(2)}`} sub={`${((totalUsed/totalBudget)*100).toFixed(2)}%`} color="#00897b" onClick={() => navigate("cost")} />
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-slate-200">
        {TABS.map(t=>(
          <button key={t.id} onClick={()=>setTab(t.id)}
            className={`px-4 py-2 text-xs font-semibold border-b-2 -mb-px transition-colors
              ${tab===t.id?"border-brand text-brand":"border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Quota Manager ── */}
      {tab==="quotas" && (
        <div className="space-y-3">
          {quotas.map((b,i)=>{
            const pct   = (b.used/b.limit)*100;
            const color = pct>80?"#ef4444":pct>60?"#f59e0b":"#16a34a";
            return (
              <Card key={i}>
                <div className="flex items-start gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2.5 mb-3 flex-wrap">
                      <span className="text-sm font-semibold text-slate-800">{b.name}</span>
                      <Pill color="gray" size="xs">{b.dept}</Pill>
                      <Pill color={b.type==="hard"?"red":"amber"} size="xs">{b.type} limit</Pill>
                      {pct>75 && <Pill color="red" size="xs">⚠ Near limit</Pill>}
                    </div>
                    <div className="bg-slate-100 rounded-sm h-3 cursor-pointer relative group">
                      <div className="h-3 rounded-sm transition-all duration-500" style={{width:`${Math.min(pct,100)}%`,background:color}} />
                    </div>
                    <div className="flex justify-between mt-2 text-xs">
                      <span className="text-slate-400">${b.used.toFixed(2)} used</span>
                      <span className="font-bold" style={{color}}>{pct.toFixed(1)}% of ${b.limit>=1000?`${(b.limit/1000).toFixed(0)}K`:b.limit}</span>
                      <span className="text-slate-400">${(b.limit-b.used).toFixed(2)} remaining</span>
                    </div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button onClick={()=>{setEditIdx(i);setEditVal(String(b.limit));setModal("edit");}}
                      className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-500 hover:border-brand hover:text-brand transition-colors">
                      Edit limit
                    </button>
                    <button onClick={()=>{setAlertIdx(i);setModal("alert");}}
                      className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg text-slate-500 hover:border-amber-300 hover:text-amber-600 transition-colors">
                      Set alert
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
          <button onClick={()=>setModal("add")}
            className="w-full py-3.5 border-2 border-dashed border-slate-200 rounded-xl text-sm font-medium text-slate-400 hover:border-brand hover:text-brand transition-colors">
            + Add new quota
          </button>
        </div>
      )}

      {/* ── Spend Trends ── */}
      {tab==="trends" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Total consumed", value:`$${totalUsed.toFixed(2)}`,           color:"#1a6ef5" },
            { label:"Daily avg",      value:`$${(totalUsed/7).toFixed(2)}/day`,   color:"#00897b" },
            { label:"Monthly proj.",  value:`$${(totalUsed*4.3).toFixed(2)}`,     color:"#f59e0b" },
            { label:"Annual proj.",   value:`$${(totalUsed*52).toFixed(0)}`,      color:"#7c3aed" },
          ]} />
          <Card>
            <SectionHeader title="Daily spend vs budget" sub="Legal department (highest risk quota)" />
            <TrendChart labels={DAYS}
              datasets={[
                { name:"Daily spend ($)", values:[48,52,64,58,61,68,56], color:"#7c3aed" },
                { name:"Daily budget ($)", values:[71,71,71,71,71,71,71], color:"#ef4444", dashed:true },
              ]}
              height={200} currency />
          </Card>
          <Card>
            <SectionHeader title="Spend by quota category" sub="7-day comparison" />
            <BarChart labels={quotas.map(q=>q.name.slice(0,16))}
              datasets={[{ name:"Used ($)", values:quotas.map(q=>q.used), color:"#1a6ef5" }]}
              height={180} currency />
          </Card>
        </div>
      )}

      {/* ── Alert Rules ── */}
      {tab==="alerts" && (
        <div className="space-y-4">
          <Card>
            <SectionHeader title="Configured alert rules"
              actions={<Btn onClick={()=>setModal("add-alert")}>+ Add rule</Btn>} />
            <div className="space-y-3">
              {[
                { quota:"Org monthly",    threshold:80,  channel:"Email + Slack", active:true },
                { quota:"Legal dept",     threshold:75,  channel:"Email",         active:true },
                { quota:"Per-user daily", threshold:90,  channel:"In-app",        active:true },
              ].map((rule,i)=>(
                <div key={i} className="flex items-center gap-4 p-3 border border-slate-100 rounded-xl">
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-800">{rule.quota}</p>
                    <p className="text-[11px] text-slate-400">Alert at {rule.threshold}% · {rule.channel}</p>
                  </div>
                  <Pill color={rule.active?"green":"gray"} size="xs">{rule.active?"active":"paused"}</Pill>
                  <button className="text-xs text-brand hover:underline">Edit</button>
                </div>
              ))}
            </div>
          </Card>
          <Card>
            <SectionHeader title="Alert history" sub="Last 7 days" />
            <BarChart labels={DAYS}
              datasets={[{ name:"Alerts triggered", values:[0,0,1,0,0,1,2], color:"#f59e0b" }]}
              height={140} />
          </Card>
        </div>
      )}

      {/* ── Budget Simulator ── */}
      {tab==="simulate" && (
        <div className="space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-xs text-blue-800">
            <p className="font-semibold mb-1">💡 Budget Simulator</p>
            <p>Explore how model changes or usage growth affect your AI spend projections.</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Scenario: switch all agents to GPT-4o-mini" />
              <StatRow items={[
                { label:"Current monthly",  value:"$257.6",  color:"#ef4444" },
                { label:"Projected saving", value:"-$160.0", color:"#16a34a" },
                { label:"New monthly",      value:"$97.6",   color:"#1a6ef5" },
                { label:"Saving %",         value:"62%",     color:"#16a34a" },
              ]} />
              <div className="mt-3">
                <TrendChart labels={DAYS}
                  datasets={[
                    { name:"Current ($)",  values:[4.2,6.8,12.4,8.1,9.7,11.2,7.4],  color:"#ef4444" },
                    { name:"Projected ($)",values:[1.6,2.6,4.7,3.1,3.7,4.3,2.8],   color:"#16a34a", dashed:true },
                  ]}
                  height={160} currency />
              </div>
              <Btn variant="solid" onClick={() => navigate("optimization")} className="w-full mt-3">Apply via Optimization Center →</Btn>
            </Card>
            <Card>
              <SectionHeader title="Scenario: 2× usage growth" />
              <StatRow items={[
                { label:"Current monthly",  value:"$257.6",  color:"#1a6ef5" },
                { label:"Projected spend",  value:"$515.2",  color:"#ef4444" },
                { label:"Budget available", value:"$100.0K", color:"#16a34a" },
                { label:"Risk level",       value:"Low",     color:"#16a34a" },
              ]} />
              <div className="mt-3">
                <TrendChart labels={[...DAYS,"May 9","May 10","May 11","May 12"]}
                  datasets={[
                    { name:"Actual ($)",    values:[...([4.2,6.8,12.4,8.1,9.7,11.2,7.4]),...Array(4).fill(0)], color:"#1a6ef5" },
                    { name:"2× growth ($)", values:[...(Array(7).fill(0)),...([8.4,13.6,24.8,16.2])],         color:"#ef4444", dashed:true },
                  ]}
                  height={160} currency />
              </div>
              <Btn onClick={() => navigate("budgets")} className="w-full mt-3">Adjust budget limits →</Btn>
            </Card>
          </div>
        </div>
      )}

      {/* Edit limit modal */}
      <Modal open={modal==="edit" && editIdx!==null} onClose={()=>setModal(null)} title="Edit Budget Limit" width="md">
        {editIdx!==null && (
          <div className="space-y-4">
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-slate-700">{quotas[editIdx].name}</p>
              <p className="text-xs text-slate-400 mt-0.5">Current: ${quotas[editIdx].limit.toLocaleString()} · Used: ${quotas[editIdx].used.toFixed(2)}</p>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">New limit ($)</label>
              <input type="number" value={editVal} onChange={e=>setEditVal(e.target.value)}
                className="mt-1 w-full text-sm p-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30 font-semibold" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-2">Limit type</label>
              <div className="flex gap-2">
                {(["hard","soft"] as const).map(t=>(
                  <button key={t} onClick={()=>{const nq=[...quotas];nq[editIdx]={...nq[editIdx],type:t};setQuotas(nq);}}
                    className={`text-xs px-3 py-1.5 border rounded-lg capitalize transition-colors
                      ${quotas[editIdx].type===t?"border-brand text-brand bg-blue-50":"border-slate-200 text-slate-500 hover:border-slate-300"}`}>
                    {t} limit
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Hard = blocks usage. Soft = sends alert only.</p>
            </div>
            <div className="flex justify-end gap-2">
              <Btn onClick={()=>setModal(null)}>Cancel</Btn>
              <Btn variant="solid" onClick={()=>{const nq=[...quotas];nq[editIdx]={...nq[editIdx],limit:parseFloat(editVal)||nq[editIdx].limit};setQuotas(nq);setModal(null);setToast("Budget limit updated");}}>Save changes</Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* Alert rule modal */}
      <Modal open={modal==="alert" && alertIdx!==null} onClose={()=>setModal(null)} title="Configure Budget Alert" width="md">
        {alertIdx!==null && (
          <div className="space-y-4">
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-xs font-semibold text-slate-700">{quotas[alertIdx].name}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-slate-600">Alert at % of limit</label>
                <input type="number" defaultValue="80" className="mt-1 w-full text-sm p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30" />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-600">Escalate at %</label>
                <input type="number" defaultValue="95" className="mt-1 w-full text-sm p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600 block mb-2">Notify via</label>
              <div className="flex gap-3 flex-wrap">
                {["Email","Slack","In-app","PagerDuty"].map(c=>(
                  <label key={c} className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input type="checkbox" defaultChecked={c==="Email"||c==="In-app"} className="rounded" /> {c}
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Btn onClick={()=>setModal(null)}>Cancel</Btn>
              <Btn variant="solid" onClick={()=>{setModal(null);setToast(`Alert set for ${quotas[alertIdx!].name}`);}}>Save alert rule</Btn>
            </div>
          </div>
        )}
      </Modal>

      {/* Add quota modal */}
      <Modal open={modal==="add"} onClose={()=>setModal(null)} title="Add New Quota" width="md">
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-slate-600">Quota name</label>
            <input placeholder="e.g. Sales department monthly" className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Department</label>
              <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                <option>All</option><option>Procurement</option><option>Legal</option><option>IT</option><option>Engineering</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Limit ($)</label>
              <input type="number" placeholder="1000" className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Period</label>
              <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                <option>Monthly</option><option>Weekly</option><option>Daily</option>
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button className="text-xs px-3 py-1.5 border border-red-200 text-red-600 bg-red-50 rounded-lg">Hard limit</button>
            <button className="text-xs px-3 py-1.5 border border-slate-200 text-slate-500 rounded-lg hover:border-amber-300 hover:text-amber-600 transition-colors">Soft limit</button>
          </div>
          <div className="flex justify-end gap-2">
            <Btn onClick={()=>setModal(null)}>Cancel</Btn>
            <Btn variant="solid" onClick={()=>{setModal(null);setToast("New quota created successfully");}}>Create quota</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
