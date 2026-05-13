"use client";
import { NavProvider, useNav, type SectionId } from "@/lib/nav-context";
import { Sidebar } from "@/components/ui/Sidebar";
import { Topbar } from "@/components/ui/Topbar";
import { Overview } from "@/components/sections/Overview";
import { RuntimeAnalytics } from "@/components/sections/RuntimeAnalytics";
import { CostAnalytics } from "@/components/sections/CostAnalytics";
import { AgentAnalytics } from "@/components/sections/AgentAnalytics";
import { ModelAnalytics } from "@/components/sections/ModelAnalytics";
import { KnowledgeLibraryAnalytics } from "@/components/sections/KnowledgeLibraryAnalytics";
import { UserAnalytics } from "@/components/sections/UserAnalytics";
import { SessionTraces } from "@/components/sections/SessionTraces";
import { UserFeedback } from "@/components/sections/UserFeedback";
import { Governance } from "@/components/sections/Governance";
import { OptimizationCenter } from "@/components/sections/OptimizationCenter";
import { ReportsExports } from "@/components/sections/ReportsExports";
import { BudgetsQuotas } from "@/components/sections/BudgetsQuotas";
import { useState } from "react";

const SECTION_MAP: Record<SectionId, React.ReactNode> = {
  overview:     <Overview />,
  runtime:      <RuntimeAnalytics />,
  cost:         <CostAnalytics />,
  agents:       <AgentAnalytics />,
  models:       <ModelAnalytics />,
  knowledge:    <KnowledgeLibraryAnalytics />,
  users:        <UserAnalytics />,
  sessions:     <SessionTraces />,
  feedback:     <UserFeedback />,
  governance:   <Governance />,
  optimization: <OptimizationCenter />,
  reports:      <ReportsExports />,
  budgets:      <BudgetsQuotas />,
};

function DashboardInner() {
  const { section, navigate } = useNav();
  const [time, setTime] = useState("7d");

  return (
    <div className="flex min-h-screen bg-slate-100" style={{ fontFamily: "'Poppins', sans-serif" }}>
      <Sidebar active={section} onNav={(id) => navigate(id as SectionId)} />
      <div className="ml-[210px] flex-1 flex flex-col min-h-screen">
        <Topbar section={section} time={time} onTime={setTime} />
        <main className="flex-1 p-6 overflow-auto">
          <div key={section}>
            {SECTION_MAP[section]}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <NavProvider>
      <DashboardInner />
    </NavProvider>
  );
}
