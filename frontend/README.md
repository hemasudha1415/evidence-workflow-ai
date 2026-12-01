# Evidence Workflow Gap Detection — Frontend

Frontend-only prototype for the **AI-Based Missing Evidence & Workflow Gap Detection System**, built strictly against the project PRD. This implements the investigator-facing UI only; it does not implement or simulate the backend detection engine, does not run any real ML, and is not connected to a live database. All data shown is **synthetic**, bundled directly in the app.

## 1. What this is (and isn't)

- This is a **decision-support UI**: it renders case/evidence records, chronological event timelines, expected-vs-actual workflow comparisons, anomaly scores, and human-readable explanations.
- Every anomaly is presented as a **potential workflow gap requiring human review** — never as a claim of theft, tampering, or misconduct. See the disclaimer banner shown on the Dashboard and Evidence Details pages.
- The detection logic itself (rule-based + ML) is **not implemented here** — it lives in the future FastAPI backend. The mock data in `src/data/` stands in for what that backend's API responses will look like.

## 2. Installation

Requires Node.js 18+ and npm.

```bash
cd frontend
npm install
```

## 3. Running the app

```bash
npm run dev
```

Then open the URL Vite prints (typically `http://localhost:5173`). The app runs entirely against bundled mock data by default — no backend is required.

To build a production bundle:

```bash
npm run build
npm run preview   # serves the built bundle locally
```

## 4. Connecting to the real FastAPI backend later

No component code needs to change. All data access goes through `src/services/api/`, which is a thin, isolated layer:

1. Copy `.env.example` to `.env.local`.
2. Set:
   ```
   VITE_USE_MOCK=false
   VITE_API_BASE_URL=/api
   ```
3. `vite.config.js` already proxies `/api` to `http://localhost:8000` during `npm run dev` — update the `target` there if the backend runs elsewhere.
4. Restart `npm run dev`.

Every function in `src/services/api/*.js` already has both a mock branch and a live `apiClient` branch wired to the REST endpoints defined in the PRD (`GET /cases`, `GET /evidence/{id}/timeline`, `GET /evidence/{id}/analysis`, `POST /events`, `PATCH /anomalies/{id}/review`, etc.). Only that folder should need changes as the backend comes online (e.g. auth headers, pagination, error shapes).

## 5. Implemented pages

| Route | Page | Purpose |
|---|---|---|
| `/` | Dashboard | System-wide stats, anomaly-type/severity charts, demo scenario shortcuts |
| `/cases` | Cases | Searchable/filterable case list |
| `/cases/:caseId` | Case Details | Case info + associated evidence items |
| `/evidence/:evidenceId` | Evidence Details | Metadata, expected-vs-actual comparison, workflow timeline, anomaly score, full anomaly explanations, review controls, add-event form (role-gated) |
| `/anomalies` | Anomaly Review | Cross-case anomaly queue with filters and review actions |
| `/workflows` | Workflow Templates | Read-only view of configured expected workflows (Administrator role only) |
| `*` | Not Found | 404 fallback |

## 6. Reusable components

- **Layout:** `Sidebar`, `Topbar`, `AppLayout`
- **Common:** `Badge`, `SeverityBadge`, `ReviewStatusBadge`, `ScoreGauge`, `DisclaimerBanner`, `EmptyState`, `SearchInput`, `Breadcrumbs`
- **Workflow (signature components):** `WorkflowTimeline` (chronological ledger with status glyphs and a dashed "chain break" at each anomaly), `ExpectedVsActual` (side-by-side sequence comparison with missing/out-of-order highlighting)
- **Cases:** `CaseTable`, `CaseFilters`, `CaseStatusBadge`
- **Evidence:** `EvidenceCard`, `EvidenceMetadata`, `AddEventForm`
- **Anomaly:** `AnomalyCard` (all 7 explainability elements + review actions), `AnomalyList`, `AnomalyTypeBadge`
- **Dashboard:** `StatCard`, `BarBreakdown`, `DemoScenarioPanel`

## 7. Mock data / future API integration points

| File | Stands in for |
|---|---|
| `src/data/mockCases.js` | `GET /cases`, `GET /cases/{id}` |
| `src/data/mockEvidence.js` | `GET /evidence/{id}` |
| `src/data/mockEvents.js` | `GET /evidence/{id}/timeline`, `POST /events` |
| `src/data/mockWorkflows.js` | `GET /workflows` |
| `src/data/mockAnomalies.js` | `GET /evidence/{id}/analysis`, `GET /anomalies`, `PATCH /anomalies/{id}/review` |
| `src/data/mockDashboard.js` | `GET /dashboard/stats` |
| `src/data/scenarios.js` | Frontend-only demo index (not part of the backend API) |

The **six PRD demo scenarios** are all reproduced in the mock data and reachable directly from the Dashboard's "Demo scenarios" panel:

1. `EVD-001` — Normal workflow → no anomaly
2. `EVD-002` — Missing examination record → Missing Step, High
3. `EVD-003` — Unusually long transfer-to-examination duration → Delay, Medium
4. `EVD-004` — Incomplete transfer metadata → Incomplete Record, Medium
5. `EVD-005` — Report generated before examination → Sequence Anomaly, High
6. `EVD-006` — Multiple anomalies in one case → Missing Step + Delay + Incomplete Record + ML anomaly, Critical

Two additional evidence items (`EVD-008`, `EVD-010`) demonstrate a Low-severity single incomplete record and a **standalone ML-detected anomaly** (no individual rule threshold breached) respectively.

## 8. Role simulation

There is no real authentication yet. The Topbar includes a **"Viewing as"** role switcher (Investigator / Forensic-Department User / Administrator) that gates:
- Anomaly review actions (Investigator, Administrator)
- The "Add a record" event-entry form (Forensic/Department User, Administrator)
- The Workflow Templates nav item and page (Administrator)

Replace this with real authenticated-role data once the backend is connected — `src/context/RoleContext.jsx` is the single place that would change.

## 9. Folder structure

```
frontend/
  index.html
  vite.config.js
  package.json
  .env.example
  src/
    main.jsx
    App.jsx
    styles/
      tokens.css        # design tokens (colors, type, spacing)
      global.css         # base styles
    context/
      RoleContext.jsx
    layout/
      AppLayout.jsx / .css
      Sidebar.jsx / .css
      Topbar.jsx / .css
    pages/
      DashboardPage.jsx / .css
      CasesPage.jsx
      CaseDetailsPage.jsx / .css
      EvidenceDetailsPage.jsx / .css
      AnomaliesPage.jsx / .css
      WorkflowsPage.jsx / .css
      NotFoundPage.jsx
    components/
      common/    (Badge, SeverityBadge, ReviewStatusBadge, ScoreGauge, DisclaimerBanner, EmptyState, SearchInput, Breadcrumbs)
      dashboard/ (StatCard, BarBreakdown, DemoScenarioPanel)
      cases/     (CaseTable, CaseFilters, CaseStatusBadge)
      evidence/  (EvidenceCard, EvidenceMetadata, AddEventForm)
      workflow/  (WorkflowTimeline, ExpectedVsActual)
      anomaly/   (AnomalyCard, AnomalyList, AnomalyTypeBadge)
    data/        # mock data — future API response shapes
    services/
      config.js
      api/       # client.js + one service file per resource
    constants/   # workflow steps, anomaly types, severity enums
    utils/       # formatters.js, workflowUtils.js
```

## 10. Testing checklist

Manual verification steps (no automated test suite is included in this prototype):

- [ ] `npm install && npm run dev` starts without errors; app loads at the printed local URL.
- [ ] `npm run build` completes with no errors (verified in this build: 112 modules, no warnings).
- [ ] **Dashboard** (`/`): stat cards, three bar-breakdown charts, and the six-scenario panel all render with data.
- [ ] **Cases** (`/cases`): search box filters by ID/title; status and severity dropdowns filter correctly; clicking a row opens Case Details.
- [ ] **Case Details** (`/cases/CASE-006`): shows case info and one evidence card (`EVD-006`) with a Critical badge.
- [ ] **Evidence Details** (`/evidence/EVD-002`): Expected-vs-Actual shows `EXAMINATION` as a missing (ghost) chip; timeline shows a hollow-ring glyph and a dashed connector at the Examination step; one Missing Workflow Step anomaly card renders with all 7 explanation fields.
- [ ] **Evidence Details** (`/evidence/EVD-003`): Delay anomaly shown; timeline highlights the Examination step as delayed.
- [ ] **Evidence Details** (`/evidence/EVD-004`): Incomplete Record anomaly shown for the Transfer step.
- [ ] **Evidence Details** (`/evidence/EVD-005`): Sequence Anomaly shown; Actual column in Expected-vs-Actual flags Report/Examination out of order.
- [ ] **Evidence Details** (`/evidence/EVD-006`): four anomaly cards render (Missing Step, Delay, Incomplete Record, ML Anomaly); composite score gauge reads 91 / Critical.
- [ ] **Evidence Details** (`/evidence/EVD-010`): only an ML-detected anomaly renders, with contributing-features list, despite no rule-based flags.
- [ ] Switching the Topbar role to "Forensic / Department User" reveals the "Add a record" form on Evidence Details; submitting a new event appends it to the timeline.
- [ ] Switching the role to "Investigator" or "Administrator" allows clicking a review-status button on an anomaly card; the badge updates immediately.
- [ ] Switching the role to "Administrator" reveals the "Workflow Templates" sidebar link and page, showing all four evidence-type templates.
- [ ] **Anomaly Review** (`/anomalies`): filters by anomaly type / severity / review status work; each card links back to its evidence item.
- [ ] Resizing the browser to a narrow width keeps the layout usable (sidebar collapses to a horizontal bar).
- [ ] Keyboard-only navigation (Tab) reaches all interactive elements with a visible focus outline.

## 11. Known prototype limitations

- Mock-mode writes (new events, anomaly review updates) are held only in memory and reset on page reload — this is expected until the backend persists data.
- The frontend does not compute anomalies, scores, or the ML detector itself — it only renders results in the shape the backend will eventually supply.
- There is no real authentication; the role switcher is a prototype convenience only.
