"use client";
import { createContext, useContext, useState, useCallback, type ReactNode } from "react";

export type SectionId =
  | "overview" | "runtime" | "cost" | "agents" | "models"
  | "knowledge" | "users" | "sessions" | "governance"
  | "optimization" | "reports" | "budgets" | "feedback";

interface DrilldownState {
  agentId?: string;
  userId?: string;
  sessionId?: string;
  fileId?: string;
  modelName?: string;
  alertId?: string;
}

interface NavContextType {
  section: SectionId;
  drilldown: DrilldownState;
  navigate: (section: SectionId, drilldown?: DrilldownState) => void;
  clearDrilldown: () => void;
}

const NavContext = createContext<NavContextType | null>(null);

export function NavProvider({ children }: { children: ReactNode }) {
  const [section, setSection] = useState<SectionId>("overview");
  const [drilldown, setDrilldown] = useState<DrilldownState>({});

  const navigate = useCallback((s: SectionId, d: DrilldownState = {}) => {
    setSection(s);
    setDrilldown(d);
  }, []);

  const clearDrilldown = useCallback(() => setDrilldown({}), []);

  return (
    <NavContext.Provider value={{ section, drilldown, navigate, clearDrilldown }}>
      {children}
    </NavContext.Provider>
  );
}

export function useNav() {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error("useNav must be used within NavProvider");
  return ctx;
}
