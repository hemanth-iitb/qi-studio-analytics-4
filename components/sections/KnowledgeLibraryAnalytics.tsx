"use client";
import { useState } from "react";
import { KpiCard } from "@/components/ui/KpiCard";
import { Card, SectionHeader, Pill, Btn } from "@/components/ui/Primitives";
import { BarChart, TrendChart, StatRow, HBar } from "@/components/ui/Charts";
import { Modal, SlideOver, Toast } from "@/components/ui/Modal";
import { KNOWLEDGE_FILES, DAYS, fileRetrievalTrend } from "@/lib/mock-data";
import { useNav } from "@/lib/nav-context";
import type { KnowledgeFile } from "@/types";
import { fmtNum } from "@/lib/utils";

type KnowTab = "files" | "retrieval" | "embedding" | "health";

function FileSlideOver({ file, onClose }: { file: KnowledgeFile; onClose: () => void }) {
  const { navigate } = useNav();
  const [reindexed, setReindexed] = useState(false);
  const trend = fileRetrievalTrend(file);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center text-xl shrink-0">
          {file.name.endsWith(".pdf")?"📄":file.name.endsWith(".xlsx")?"📊":"📝"}
        </div>
        <div>
          <p className="text-sm font-bold text-slate-800 break-all">{file.name}</p>
          <div className="flex gap-2 mt-1">
            <Pill color="gray" size="xs">{file.library}</Pill>
            <Pill color={file.status==="active"?"green":"red"} size="xs">{file.status}</Pill>
          </div>
        </div>
      </div>

      {file.status==="dead" && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700">
          ⚠️ Zero retrievals in 90 days. This document is consuming vector storage without contributing value.
        </div>
      )}

      <StatRow items={[
        { label:"Chunks",        value:file.chunks },
        { label:"Emb. tokens",  value:fmtNum(file.embTokens) },
        { label:"Emb. cost",    value:`$${file.cost.toFixed(3)}`, color:"#f59e0b" },
        { label:"Retrievals",   value:file.retrievals.toLocaleString(), color:"#1a6ef5" },
        { label:"Hit rate",     value:`${file.hitRate}%`, color:file.hitRate>90?"#16a34a":file.hitRate>70?"#f59e0b":"#ef4444" },
        { label:"Avg chunk",    value:`${Math.round(file.embTokens/file.chunks)} tok` },
      ]} />

      <Card>
        <SectionHeader title="Retrieval trend" sub="7 days" />
        <TrendChart labels={DAYS}
          datasets={[{ name:"Retrievals", values:trend, color:"#00897b" }]}
          height={120} area />
      </Card>

      <div>
        <p className="text-xs font-semibold text-slate-600 mb-2">Chunk distribution</p>
        {[["<128 tokens",12],["128–256 tokens",38],["256–512 tokens",41],[">512 tokens",9]].map(([range,pct])=>(
          <div key={String(range)} className="flex items-center gap-2 mb-2">
            <span className="text-xs text-slate-500 w-28 shrink-0">{range}</span>
            <div className="flex-1 bg-slate-100 rounded-sm h-1.5">
              <div className="h-1.5 rounded-sm bg-teal-500" style={{width:`${pct}%`}} />
            </div>
            <span className="text-xs text-slate-500 w-6 text-right">{pct}%</span>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        {!reindexed ? (
          <Btn variant="solid" color="#00897b" onClick={()=>setReindexed(true)} className="w-full">🔄 Trigger re-index</Btn>
        ) : (
          <div className="text-center text-xs text-emerald-600 font-semibold py-2">✓ Re-indexing queued…</div>
        )}
        {file.status==="dead" && (
          <Btn variant="solid" color="#ef4444" onClick={onClose} className="w-full">Archive document</Btn>
        )}
        <Btn onClick={() => navigate("agents")} className="w-full">View linked agents →</Btn>
      </div>
    </div>
  );
}

export function KnowledgeLibraryAnalytics() {
  const { navigate } = useNav();
  const [tab, setTab]           = useState<KnowTab>("files");
  const [slideFile, setSlideFile] = useState<KnowledgeFile | null>(null);
  const [expandedRow, setExpandedRow] = useState<number|null>(null);
  const [modal, setModal]       = useState<string|null>(null);
  const [search, setSearch]     = useState("");
  const [toast, setToast]       = useState<string|null>(null);

  const totalChunks    = KNOWLEDGE_FILES.reduce((s,f)=>s+f.chunks,0);
  const totalTokens    = KNOWLEDGE_FILES.reduce((s,f)=>s+f.embTokens,0);
  const totalCost      = KNOWLEDGE_FILES.reduce((s,f)=>s+f.cost,0);
  const totalRetrievals = KNOWLEDGE_FILES.reduce((s,f)=>s+f.retrievals,0);
  const deadCount      = KNOWLEDGE_FILES.filter(f=>f.status==="dead").length;

  const filtered = KNOWLEDGE_FILES.filter(f =>
    f.name.toLowerCase().includes(search.toLowerCase()) ||
    f.library.toLowerCase().includes(search.toLowerCase())
  );

  const TABS: { id:KnowTab; label:string }[] = [
    { id:"files",     label:"File Library" },
    { id:"retrieval", label:"Retrieval Analytics" },
    { id:"embedding", label:"Embedding Cost" },
    { id:"health",    label:"Health & Alerts" },
  ];

  const LIB_RATES = [
    { lib:"Procurement", rate:91, color:"#16a34a" },
    { lib:"Legal",       rate:87, color:"#f59e0b" },
    { lib:"IT",          rate:94, color:"#16a34a" },
    { lib:"Risk",        rate:78, color:"#f59e0b" },
  ];

  return (
    <div className="space-y-4">
      {toast && <Toast message={toast} onClose={()=>setToast(null)} />}

      <div className="flex gap-3 flex-wrap">
        <KpiCard label="Total Files"        value={KNOWLEDGE_FILES.length}  color="#1a6ef5"  onClick={()=>setModal("upload")} />
        <KpiCard label="Total Chunks"       value={totalChunks.toLocaleString()} color="#00897b" onClick={()=>setTab("embedding")} />
        <KpiCard label="Embedding Tokens"   value={fmtNum(totalTokens)}     color="#7c3aed"  onClick={()=>navigate("models")} />
        <KpiCard label="Embedding Cost"     value={`$${totalCost.toFixed(3)}`} color="#f59e0b" onClick={()=>setTab("embedding")} />
        <KpiCard label="Total Retrievals"   value={totalRetrievals.toLocaleString()} color="#16a34a" onClick={()=>setTab("retrieval")} />
        <KpiCard label="Dead Documents"     value={deadCount} sub="0 retrievals" color="#ef4444" badge={deadCount>0?String(deadCount):undefined} onClick={()=>setTab("health")} />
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

      {/* ── File Library ── */}
      {tab==="files" && (
        <Card>
          <SectionHeader title="File-level analytics" sub="Click file name to inspect · click row to expand"
            actions={
              <div className="flex gap-2">
                <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search files…"
                  className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand/30" />
                <Btn onClick={()=>setModal("upload")}>+ Upload</Btn>
                <Btn variant="solid" onClick={()=>setToast("CSV exported")}>Export CSV</Btn>
              </div>
            } />
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead><tr className="bg-slate-50 border-b border-slate-200">
                {["","File","Library","Chunks","Emb. Tokens","Emb. Cost","Retrievals","Hit Rate","Last Accessed","Status",""].map(h=>(
                  <th key={h} className="px-3 py-2.5 text-left text-xs font-semibold text-slate-500 whitespace-nowrap">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {filtered.map((f,i)=>(
                  <>
                    <tr key={f.id} onClick={()=>setExpandedRow(expandedRow===i?null:i)}
                      className={`border-b border-slate-100 cursor-pointer transition-colors ${expandedRow===i?"bg-slate-50":"hover:bg-slate-50"}`}>
                      <td className="px-3 py-2.5 text-slate-400 text-[10px]">{expandedRow===i?"▼":"▶"}</td>
                      <td className="px-3 py-2.5">
                        <button onClick={e=>{e.stopPropagation();setSlideFile(f);}} className="font-medium text-brand hover:underline text-xs text-left">{f.name}</button>
                      </td>
                      <td className="px-3 py-2.5"><Pill color="gray" size="xs">{f.library}</Pill></td>
                      <td className="px-3 py-2.5 text-slate-700">{f.chunks}</td>
                      <td className="px-3 py-2.5 text-slate-700">{fmtNum(f.embTokens)}</td>
                      <td className="px-3 py-2.5 text-slate-500">${f.cost.toFixed(3)}</td>
                      <td className="px-3 py-2.5 text-slate-700">{f.retrievals.toLocaleString()}</td>
                      <td className="px-3 py-2.5 font-semibold" style={{color:f.hitRate>90?"#16a34a":f.hitRate>70?"#f59e0b":"#ef4444"}}>{f.hitRate}%</td>
                      <td className="px-3 py-2.5 text-slate-400">{f.lastAccessed}</td>
                      <td className="px-3 py-2.5"><Pill color={f.status==="active"?"green":"red"} size="xs">{f.status}</Pill></td>
                      <td className="px-3 py-2.5"><button onClick={e=>{e.stopPropagation();setSlideFile(f);}} className="text-slate-300 hover:text-brand transition-colors">→</button></td>
                    </tr>
                    {expandedRow===i && (
                      <tr key={`exp-${f.id}`} className="bg-slate-50 border-b border-slate-100">
                        <td colSpan={11} className="px-8 py-4">
                          <div className="grid grid-cols-2 gap-6">
                            <div>
                              <div className="grid grid-cols-2 gap-3 mb-3">
                                {[["Avg chunk size",`${Math.round(f.embTokens/f.chunks)} tokens`],["Embedding model","text-embedding-3-large"],["File size",f.size],["Failed chunks","0"]].map(([k,v])=>(
                                  <div key={String(k)}>
                                    <p className="text-[10px] text-slate-400 mb-0.5">{k}</p>
                                    <p className="text-xs font-semibold text-slate-700">{v}</p>
                                  </div>
                                ))}
                              </div>
                              {f.status==="dead" && (
                                <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs text-red-700">
                                  <span>⚠️</span>
                                  <span className="flex-1">Zero retrievals — consider archiving.</span>
                                  <Btn onClick={()=>setToast("Archive scheduled")} color="#ef4444">Archive</Btn>
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-slate-600 mb-2">Retrieval trend (7d)</p>
                              <TrendChart labels={DAYS} datasets={[{ name:"Retrievals", values:fileRetrievalTrend(f), color:"#00897b" }]} height={100} area />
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
      )}

      {/* ── Retrieval Analytics ── */}
      {tab==="retrieval" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Total retrievals (7d)", value:totalRetrievals.toLocaleString(), color:"#16a34a" },
            { label:"Avg hit rate",          value:"89%",                              color:"#00897b" },
            { label:"Most retrieved",        value:"IT_Helpdesk_KB",                  color:"#1a6ef5", sub:"2,184 hits" },
            { label:"Dead files",            value:deadCount,                          color:"#ef4444" },
          ]} />
          <Card>
            <SectionHeader title="Retrievals per file" sub="7-day total" />
            <BarChart labels={KNOWLEDGE_FILES.map(f=>f.name.slice(0,14))}
              datasets={[{ name:"Retrievals", values:KNOWLEDGE_FILES.map(f=>f.retrievals), color:"#00897b" }]}
              height={180} />
          </Card>
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="Hit rate by library" sub="Click to filter" />
              {LIB_RATES.map(({lib,rate,color})=>(
                <div key={lib} onClick={()=>setSearch(lib)} className="cursor-pointer hover:bg-slate-50 rounded px-1 -mx-1 transition-colors">
                  <HBar label={lib} value={rate} max={100} color={color} suffix="%" onClick={()=>setSearch(lib)} />
                </div>
              ))}
            </Card>
            <Card>
              <SectionHeader title="Daily retrieval trend" sub="All files combined" />
              <TrendChart labels={DAYS}
                datasets={[{ name:"Total retrievals", values:[480,512,624,598,611,634,583], color:"#00897b" }]}
                height={180} area />
            </Card>
          </div>
        </div>
      )}

      {/* ── Embedding Cost ── */}
      {tab==="embedding" && (
        <div className="space-y-4">
          <StatRow items={[
            { label:"Total emb. cost",  value:`$${totalCost.toFixed(3)}`, color:"#f59e0b" },
            { label:"Total emb. tokens", value:fmtNum(totalTokens),        color:"#7c3aed" },
            { label:"Avg cost/chunk",   value:`$${(totalCost/totalChunks).toFixed(5)}`, color:"#00897b" },
            { label:"Avg chunk size",   value:`${Math.round(totalTokens/totalChunks)} tok` },
          ]} />
          <Card>
            <SectionHeader title="Embedding cost by file" />
            <BarChart labels={KNOWLEDGE_FILES.map(f=>f.name.slice(0,14))}
              datasets={[{ name:"Cost ($)", values:KNOWLEDGE_FILES.map(f=>f.cost), color:"#f59e0b" }]}
              height={180} currency />
          </Card>
          <Card>
            <SectionHeader title="Chunk count by file" />
            {KNOWLEDGE_FILES.map(f=>(
              <HBar key={f.id} label={f.name.slice(0,24)} value={f.chunks} max={Math.max(...KNOWLEDGE_FILES.map(f=>f.chunks))}
                color="#7c3aed" sublabel={`${fmtNum(f.embTokens)} tokens · ${Math.round(f.embTokens/f.chunks)} tok/chunk`}
                onClick={()=>setSlideFile(f)} />
            ))}
          </Card>
        </div>
      )}

      {/* ── Health ── */}
      {tab==="health" && (
        <div className="space-y-4">
          {deadCount>0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4">
              <p className="text-sm font-bold text-red-800 mb-2">⚠️ {deadCount} dead document{deadCount>1?"s":""} detected</p>
              <p className="text-xs text-red-600">Files with zero retrievals are consuming vector storage without contributing value.</p>
              <Btn variant="solid" color="#ef4444" onClick={()=>setToast("All dead documents archived")} className="mt-3">Archive all dead documents</Btn>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <Card>
              <SectionHeader title="File status overview" />
              {[
                ["Active files",   KNOWLEDGE_FILES.filter(f=>f.status==="active").length, "#16a34a"],
                ["Dead files",     deadCount, "#ef4444"],
                ["High hit rate (>90%)", KNOWLEDGE_FILES.filter(f=>f.hitRate>90).length, "#1a6ef5"],
                ["Low hit rate (<70%)",  KNOWLEDGE_FILES.filter(f=>f.hitRate>0&&f.hitRate<70).length, "#f59e0b"],
              ].map(([l,v,c])=>(
                <div key={String(l)} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <span className="text-xs text-slate-600">{l}</span>
                  <span className="text-sm font-bold" style={{color:String(c)}}>{v}</span>
                </div>
              ))}
            </Card>
            <Card>
              <SectionHeader title="Hit rate distribution" />
              <BarChart labels={KNOWLEDGE_FILES.filter(f=>f.retrievals>0).map(f=>f.name.slice(0,10))}
                datasets={[{ name:"Hit rate (%)", values:KNOWLEDGE_FILES.filter(f=>f.retrievals>0).map(f=>f.hitRate), color:"#00897b" }]}
                height={180} />
            </Card>
          </div>
          <Card>
            <SectionHeader title="All files health status"
              actions={<Btn onClick={()=>setToast("Health report exported")}>Export health report</Btn>} />
            {KNOWLEDGE_FILES.map(f=>(
              <div key={f.id} onClick={()=>setSlideFile(f)}
                className="flex items-center gap-3 p-2.5 border border-slate-100 rounded-xl mb-2 cursor-pointer hover:bg-slate-50 transition-colors">
                <span className="text-base">{f.status==="dead"?"🔴":f.hitRate>90?"🟢":"🟡"}</span>
                <div className="flex-1">
                  <p className="text-xs font-medium text-slate-800">{f.name}</p>
                  <p className="text-[11px] text-slate-400">{f.chunks} chunks · {f.retrievals} retrievals · {f.hitRate}% hit rate</p>
                </div>
                <Pill color={f.status==="active"?"green":"red"} size="xs">{f.status}</Pill>
                <span className="text-slate-300">→</span>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* File slide-over */}
      <SlideOver open={!!slideFile} onClose={()=>setSlideFile(null)}
        title="File Details" subtitle={slideFile?.name??""}>
        {slideFile && <FileSlideOver file={slideFile} onClose={()=>setSlideFile(null)} />}
      </SlideOver>

      {/* Upload modal */}
      <Modal open={modal==="upload"} onClose={()=>setModal(null)} title="Upload Files" subtitle="Add files to knowledge library" width="md">
        <div className="space-y-4">
          <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center hover:border-brand transition-colors cursor-pointer"
            onClick={()=>setToast("File picker opened")}>
            <p className="text-2xl mb-2">📁</p>
            <p className="text-sm font-semibold text-slate-700">Drop files here or click to browse</p>
            <p className="text-xs text-slate-400 mt-1">PDF, DOCX, XLSX, CSV, TXT supported</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-slate-600">Target library</label>
              <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                <option>Procurement</option><option>Legal</option><option>IT</option><option>Risk</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">Chunking strategy</label>
              <select className="mt-1 w-full text-xs p-2 border border-slate-200 rounded-lg focus:outline-none">
                <option>Recursive (256 tok)</option><option>Semantic</option><option>Fixed (512 tok)</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input type="checkbox" defaultChecked className="rounded" />
            Auto-describe with AI (empty description fields only)
          </label>
          <div className="flex justify-end gap-2">
            <Btn onClick={()=>setModal(null)}>Cancel</Btn>
            <Btn variant="solid" onClick={()=>{setModal(null);setToast("Files uploaded and queued for processing");}}>Upload & process</Btn>
          </div>
        </div>
      </Modal>
    </div>
  );
}
