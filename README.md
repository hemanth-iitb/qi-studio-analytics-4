# QI Studio — AI Analytics Control Center

Production-grade Next.js 14 analytics dashboard for QI Studio agent orchestration platform. Covers AI spend visibility, token consumption, model usage, agent runtime costs, user accountability, governance, and optimization recommendations.

## Quick Start

```bash
# 1. Install dependencies (Node 18+ required)
npm install

# 2. Start dev server
npm run dev

# 3. Open browser
open http://localhost:3000
```

No environment variables or API keys needed — all data is mocked.

## Build for production

```bash
npm run build
npm run start
```

## Module Map

| Section | File | Description |
|---|---|---|
| Overview | `components/sections/Overview.tsx` | Executive KPIs, cost trends, alerts, optimization strip |
| Runtime Analytics | `components/sections/RuntimeAnalytics.tsx` | Live feed, request volume, latency by agent |
| Cost Analytics | `components/sections/CostAnalytics.tsx` | Spend ledger, model breakdown, agent cost table |
| Agent Analytics | `components/sections/AgentAnalytics.tsx` | Agent list + drilldown with token/cost breakdown |
| Model Analytics | `components/sections/ModelAnalytics.tsx` | Model comparison, cost share, request volume |
| Knowledge Library | `components/sections/KnowledgeLibraryAnalytics.tsx` | File-level retrieval stats, hit rates, dead doc detection |
| User Analytics | `components/sections/UserAnalytics.tsx` | User interactions, department breakdown, chargeback |
| Session Traces | `components/sections/SessionTraces.tsx` | Session log + AI distributed tracing per session |
| Governance | `components/sections/Governance.tsx` | Alert center, budget quotas, audit log |
| Optimization | `components/sections/OptimizationCenter.tsx` | AI recommendations with apply/dismiss |
| Reports | `components/sections/ReportsExports.tsx` | Report generation and scheduling |
| Budgets & Quotas | `components/sections/BudgetsQuotas.tsx` | Quota tracking, near-limit alerts |

## Component Reference

### `KpiCard`
| Prop | Type | Description |
|---|---|---|
| `label` | `string` | Card label |
| `value` | `string \| number` | Main metric value |
| `sub` | `string?` | Subtitle / delta text |
| `color` | `string?` | Value color (hex) |
| `deltaUp` | `boolean?` | Green up arrow on sub |
| `deltaDown` | `boolean?` | Red down arrow on sub |

### `MiniBar`
| Prop | Type | Description |
|---|---|---|
| `pct` | `number` | 0–100 fill percentage |
| `color` | `string?` | Bar color (hex) |
| `height` | `number?` | Bar height in px |

### `Pill`
| Prop | Type | Description |
|---|---|---|
| `color` | `PillColor?` | blue/teal/amber/red/purple/green/gray |
| `size` | `"xs" \| "sm"?` | Font and padding size |

### `BarChart`
| Prop | Type | Description |
|---|---|---|
| `labels` | `string[]` | X-axis labels |
| `datasets` | `{values, color, name}[]` | Data series |
| `height` | `number?` | Chart height in px |
| `currency` | `boolean?` | Format Y-axis as $ |
| `stacked` | `boolean?` | Stack bars |

### `Donut`
| Prop | Type | Description |
|---|---|---|
| `segments` | `{label, value, color}[]` | Pie segments |
| `size` | `number?` | SVG size in px |

### `HBar`
| Prop | Type | Description |
|---|---|---|
| `label` | `string` | Row label |
| `value` | `number` | Current value |
| `max` | `number` | Max value (determines bar width) |
| `color` | `string?` | Bar fill color |
| `suffix` | `string?` | Value suffix (e.g. "s") |
| `prefix` | `string?` | Value prefix (e.g. "$") |
| `avatar` | `string?` | If set, shows initials circle |

### `Table<T>`
| Prop | Type | Description |
|---|---|---|
| `cols` | `ColDef<T>[]` | Column definitions |
| `rows` | `T[]` | Data rows |
| `onRow` | `(i: number) => void?` | Row click handler |
| `expandedRow` | `number \| null?` | Which row is expanded |
| `renderExpanded` | `(row: T) => ReactNode?` | Expanded row content |

## Folder Structure

```
qi-studio/
├── app/
│   ├── globals.css              # Poppins font, Tailwind, scrollbar
│   ├── layout.tsx               # Root layout with metadata
│   ├── page.tsx                 # Redirects to /dashboard
│   └── dashboard/
│       └── page.tsx             # Main dashboard shell
├── components/
│   ├── ui/
│   │   ├── KpiCard.tsx          # Metric summary card
│   │   ├── Primitives.tsx       # MiniBar, Pill, SectionHeader, Card, Btn
│   │   ├── Charts.tsx           # BarChart, Donut, HBar (Recharts-based)
│   │   ├── Table.tsx            # Generic typed table with expand
│   │   ├── Sidebar.tsx          # Fixed dark sidebar nav
│   │   └── Topbar.tsx           # Sticky topbar with filters
│   └── sections/
│       ├── Overview.tsx
│       ├── RuntimeAnalytics.tsx
│       ├── CostAnalytics.tsx
│       ├── AgentAnalytics.tsx
│       ├── ModelAnalytics.tsx
│       ├── KnowledgeLibraryAnalytics.tsx
│       ├── UserAnalytics.tsx
│       ├── SessionTraces.tsx
│       ├── Governance.tsx
│       ├── OptimizationCenter.tsx
│       ├── ReportsExports.tsx
│       └── BudgetsQuotas.tsx
├── lib/
│   ├── mock-data.ts             # All mock data (8 agents, 4 models, 5 users…)
│   └── utils.ts                 # fmtNum, fmtCost, PillColor map
├── types/
│   └── index.ts                 # Agent, ModelStat, User, KnowledgeFile…
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.js
└── README.md
```

## Tech Stack

- **Next.js 14** (App Router)
- **TypeScript** (strict mode)
- **Tailwind CSS** (utility-first, no arbitrary values)
- **Recharts** (BarChart, PieChart — client components)
- **Poppins** (Google Fonts)
- No external UI library required
