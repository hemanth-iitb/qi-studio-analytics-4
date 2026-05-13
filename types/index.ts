export interface Agent {
  id: string;
  name: string;
  env: "PROD" | "DEV" | "STAGE";
  execs: number;
  tokens: number;
  cost: number;
  avgCost: number;
  latency: number;
  success: number;
  model: string;
  dept: string;
}

export interface ModelStat {
  name: string;
  provider: string;
  requests: number;
  tokens: number;
  cost: number;
  latency: number;
  inputCost: number;
  outputCost: number;
}

export interface User {
  id: string;
  email: string;
  dept: string;
  sessions: number;
  interactions: number;
  agents: number;
  cost: number;
  tokens: number;
  lastActive: string;
  topAgent: string;
}

export interface KnowledgeFile {
  id: string;
  name: string;
  library: string;
  chunks: number;
  embTokens: number;
  cost: number;
  retrievals: number;
  hitRate: number;
  lastAccessed: string;
  size: string;
  status: "active" | "dead";
}

export interface Alert {
  id: string;
  type: string;
  sev: "high" | "medium" | "low";
  msg: string;
  time: string;
}

export interface Recommendation {
  id: string;
  type: "cost" | "prompt" | "knowledge" | "cache" | "chunk";
  impact: "high" | "medium" | "low";
  saving: string;
  title: string;
  desc: string;
}

export interface Session {
  id: string;
  user: string;
  agent: string;
  start: string;
  turns: number;
  tokens: number;
  cost: string;
  latency: string;
  status: string;
}

export interface TraceStep {
  step: number;
  type: "user" | "retrieval" | "model" | "agent" | "tool";
  label: string;
  text: string;
  tokens: number;
  latency: string;
  cost: string;
}

export interface Budget {
  name: string;
  limit: number;
  used: number;
  dept: string;
  type: "hard" | "soft";
}

export interface NavItem {
  id: string;
  label: string;
  icon: string;
  badge?: number;
}
