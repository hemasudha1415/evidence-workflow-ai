# Evidence Workflow Gap Detection — Backend

A FastAPI + SQLite + SQLAlchemy + scikit-learn backend implementing the
**AI-Based Missing Evidence & Workflow Gap Detection System** described in
the project PRD. This is a B.Tech academic prototype: it operates
exclusively on **synthetic, demonstration data** and does not use, claim to
use, or connect to any real police or forensic investigation records.

Every anomaly this system reports is a **potential workflow gap requiring
human review** — it never asserts theft, tampering, or investigator
misconduct, and anomaly scores are prototype risk indicators, not legal or
forensic conclusions.

---

## 1. Architecture

```
FRONTEND (React)
    |
FASTAPI REST API  (backend/routes/*.py)
    |
PYDANTIC VALIDATION  (backend/schemas.py)
    |
SQLALCHEMY ORM  (backend/models.py)
    |
SQLITE DATABASE  (evidence_workflow.db)
    |
WORKFLOW ANALYSIS SERVICE  (backend/services/workflow_service.py)
    |
RULE-BASED GAP DETECTION -----+---- ML ANOMALY DETECTION (Isolation Forest)
    |                          (backend/services/ml_service.py)
    +------------ combined and scored in --------------------+
                   backend/services/anomaly_service.py
                              |
                    ANOMALY DATABASE RECORDS
                              |
                    DASHBOARD / ANOMALY REVIEW QUEUE
```

**Layering principle:** routes only validate input and call a service;
services own all business logic; `workflow_service.py` decides *what
happened* (pure comparison, no DB writes), `ml_service.py` decides *is this
pattern unusual* (pure computation), and `anomaly_service.py` decides *how
bad is it and what do we tell the reviewer* (scoring + persistence). No
route file contains detection logic, and no service performs a network or
HTTP-layer concern.

---

## 2. Technology stack

| Layer | Technology |
|---|---|
| API framework | FastAPI + Uvicorn |
| ORM | SQLAlchemy 2.x |
| Validation | Pydantic v2 |
| Database | SQLite (`evidence_workflow.db`) |
| ML | scikit-learn (Isolation Forest) |
| Data handling | pandas / numpy (feature vectors) |
| Testing | pytest + FastAPI TestClient |

No PostgreSQL, MongoDB, Docker, Kubernetes, or microservices — intentionally
kept to a single deployable process for a B.Tech prototype.

---

## 3. Folder structure

```
evidence-workflow-ai/
├── backend/
│   ├── main.py                 FastAPI app, CORS, router registration
│   ├── database.py             engine, SessionLocal, Base, get_db, init_db
│   ├── models.py                6 SQLAlchemy models + relationships
│   ├── schemas.py               Pydantic request/response schemas
│   ├── routes/
│   │   ├── case_routes.py       /api/cases (+ nested /api/cases/{id}/evidence)
│   │   ├── evidence_routes.py   /api/evidence
│   │   ├── event_routes.py      /api/evidence/{id}/events, /timeline, /events/bulk
│   │   ├── workflow_routes.py   /api/workflows (+ /steps)
│   │   ├── anomaly_routes.py    /api/anomalies (+ /api/evidence/{id}/anomalies)
│   │   ├── analysis_routes.py   /api/evidence/{id}/analyze, /analysis, /api/analyze
│   │   └── dashboard_routes.py  /api/dashboard/summary, /stats
│   ├── services/
│   │   ├── workflow_service.py  deterministic comparison engine
│   │   ├── ml_service.py        Isolation Forest anomaly detector
│   │   ├── anomaly_service.py   scoring rules + anomaly persistence
│   │   └── summary_service.py   case/evidence rollups for list views
│   └── seed/
│       ├── seed_data.py         synthetic demo dataset (idempotent)
│       └── run_analysis.py      runs /analyze for every seeded item
├── tests/
│   ├── conftest.py              isolated in-memory DB fixture
│   └── test_api.py              10 end-to-end API tests
├── evidence_workflow.db         created on first run (not checked in empty)
├── reset_db.py                  explicit, confirmation-gated dev reset
├── requirements.txt
├── README.md                    this file
└── FRONTEND_INTEGRATION.md      exact frontend <-> backend field mapping
```

---

## 4. Database design

Six tables, matching the PRD's data model:

```
Case ──< Evidence ──< EvidenceEvent
                  └──< Anomaly

Workflow ──< WorkflowStep
```

| Table | Purpose |
|---|---|
| `cases` | An investigation. `case_number` (e.g. `CASE-001`) is the human-facing unique identifier used in URLs. |
| `evidence` | An evidence item belonging to a case. `evidence_number` (e.g. `EVD-001`) is its unique identifier. |
| `evidence_events` | The chronological event log — one row per recorded workflow step occurrence. |
| `workflows` | An expected-workflow template for one evidence type (configurable, versioned, only one `active=True` version used at a time). |
| `workflow_steps` | Ordered steps within a workflow, each with `required`, `min_duration_minutes`, `max_duration_minutes`. |
| `anomalies` | A detected gap, persisted with full explainability fields (see Section 7). |

Internal integer primary keys (`id`) are used for foreign keys and joins;
**all API paths and JSON `id`-like fields use the human-facing
`case_number` / `evidence_number` strings** so the frontend and Swagger
both read as `CASE-001` / `EVD-002` rather than raw row numbers.

`database.py`'s `init_db()` only calls `Base.metadata.create_all()` — it
**never drops existing data**. Use `reset_db.py` (asks for confirmation)
for a deliberate clean slate during development.

---

## 5. Running the backend

### 5.1 Setup (macOS/Linux)

```bash
cd evidence-workflow-ai
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 5.1b Setup (Windows)

```cmd
cd evidence-workflow-ai
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

### 5.2 Initialize and seed the database

```bash
python -m backend.seed.seed_data      # creates workflows, cases, evidence, events
python -m backend.seed.run_analysis   # runs detection so anomalies exist immediately
```

Seeding is idempotent — running it again when data already exists prints a
message and does nothing, rather than creating duplicates.

### 5.3 Run the server

```bash
uvicorn backend.main:app --reload
```

- API root: http://127.0.0.1:8000/
- **Swagger UI: http://127.0.0.1:8000/docs**
- ReDoc: http://127.0.0.1:8000/redoc

### 5.4 Reset during development

```bash
python reset_db.py     # deletes evidence_workflow.db after confirmation
python -m backend.seed.seed_data
python -m backend.seed.run_analysis
```

---

## 6. Connecting the frontend

The frontend defaults to `VITE_API_BASE_URL=/api`. Run the backend on
`127.0.0.1:8000` (the default Vite dev proxy target already configured in
the frontend's `vite.config.js`), set `VITE_USE_MOCK=false` in the
frontend's `.env.local`, and restart `npm run dev`. See
**FRONTEND_INTEGRATION.md** for the complete endpoint-by-endpoint mapping,
including the small number of field-name/vocabulary differences the
frontend's service layer adapts (documented, not hidden).

CORS is configured in `main.py` for `localhost:5173` / `127.0.0.1:5173`
(Vite's default port) plus a couple of common alternates.

---

## 7. How the detection engine works

### 7.1 Pipeline (`POST /api/evidence/{id}/analyze`)

1. Load the evidence item and its `evidence_type`.
2. Look up the **active** `Workflow` configured for that type (`workflow_service.get_active_workflow`).
3. Sort the evidence's events chronologically (timestamp, then id as tiebreaker).
4. Take the first recorded event per step code (mirrors the frontend's own timeline-building logic, so both layers agree on "the" event for a step).
5. **Missing steps:** any required step with no matching event.
6. **Delays:** for consecutive required step pairs where *both* have an event, compare the elapsed time against that step's configured `max_duration_minutes`.
7. **Wrong sequence:** walk the chronological event order (restricted to steps in the expected workflow) and flag any step whose expected order is lower than the highest expected order already seen — i.e. it was recorded "too late" relative to something that should have come after it.
8. **Incomplete records:** any event with `document_available=false` and/or `metadata_complete=false`.
9. Run the ML detector (Section 8) across the whole current evidence population.
10. Score every finding (Section 9), persist as `Anomaly` rows, and return a structured `AnalysisResponse`.

### 7.2 Anomaly lifecycle (why re-running /analyze is safe)

Auto-generated anomalies are tracked by `(anomaly_type, related_step)`. On
each `/analyze` call:
- A finding that matches an existing **`PENDING`** anomaly updates it in place (refreshed score/explanation).
- A finding with no existing match is created as a new `PENDING` anomaly.
- A previously-`PENDING` anomaly that is no longer detected (e.g. someone
  filled in the missing event) is deleted.
- Anomalies a human has already set to `REVIEWED`, `CONFIRMED`, or
  `DISMISSED` are **never touched or deleted** by re-analysis — they are a
  permanent audit record of what a reviewer decided, independent of
  whatever the data looks like later.

---

## 8. The ML component — what it is and how it differs from the rules

**Algorithm:** Isolation Forest (`sklearn.ensemble.IsolationForest`),
unsupervised, `random_state=42` for reproducibility.

**Why unsupervised, and why not deep learning:** there is no labeled
"this workflow is anomalous" dataset for this domain — and this project
explicitly does not use or claim real police/forensic training data. An
unsupervised outlier detector needs no labels at all. The dataset size for
this prototype (a handful to a few hundred evidence items) does not
justify a deep learning approach; Isolation Forest is well suited to
small/medium tabular anomaly detection and remains interpretable via its
input features.

**Features per evidence item** (`ml_service.FEATURE_NAMES`):
`completed_step_count`, `missing_step_count`, `total_duration_minutes`,
`max_delay_overrun_minutes`, `incomplete_record_count`,
`sequence_deviation_count` — all derived from the same
`workflow_service.analyze_workflow()` used by the rule-based engine, so the
ML layer never sees anything the rule-based layer couldn't also explain in
principle.

**Training:** the model is fit fresh, on every `/analyze` call, using every
evidence item currently in the database that has an active workflow
configured. This is appropriate at prototype scale; it is not meant to
represent how a production system would manage model lifecycle.

**Insufficient data handling:** if fewer than `MIN_SAMPLES_FOR_ML = 5`
comparable evidence items exist, the ML step reports
`status: "INSUFFICIENT_DATA"` and is skipped — **the deterministic
rule-based engine keeps working regardless**, and the application never
crashes for lack of data (build spec Section 20 requirement).

**How it differs from the rule-based engine:** rules check exact, singular
conditions (a step is present or absent; a duration is over threshold or
not). The ML detector instead looks at the *combination* of several
moderately-unusual features across an evidence item and flags items that
are statistical outliers relative to the rest of the current dataset —
patterns no single fixed rule captures (e.g. several small delays that
individually don't breach a threshold, but together are unusual).

**Score normalization:** `IsolationForest.decision_function()` returns
higher-is-more-normal, unbounded values. We invert (`-decision_function`)
and min-max normalize across the current batch so the reported score is
always a stable 0–1 range regardless of how spread out the raw values
happen to be for a particular dataset. An `ML_ANOMALY` record is only
created when `is_outlier` (the model's own `-1` prediction) is true **or**
the normalized score is ≥ `ML_ANOMALY_SCORE_THRESHOLD = 0.65`.

---

## 9. How anomaly scoring works (no randomness, ever)

All scores are on a **0.0–1.0** scale. Severity bands:

| Score range | Severity |
|---|---|
| < 0.30 | LOW |
| 0.30 – 0.59 | MEDIUM |
| 0.60 – 0.79 | HIGH |
| ≥ 0.80 | CRITICAL |

These thresholds are documented prototype defaults for demonstration —
not a validated or legally recognized risk scale.

| Anomaly type | Formula | Rationale |
|---|---|---|
| `MISSING_STEP` | `min(0.97, 0.62 + 0.15 × (missing_count − 1))` | A single missing required step already lands solidly in HIGH, matching the build spec's own example ("missing critical required step: HIGH or CRITICAL"). Each additional missing step compounds the score. |
| `DELAY` | `min(0.95, max(0.30, 0.30 + min(overrun_ratio, 2.0) × 0.325))` where `overrun_ratio = (actual − max_allowed) / max_allowed` | A transition exactly at the allowed maximum scores ~0.30 (borderline); double (or more) the allowed time caps at 0.95. |
| `INCOMPLETE_RECORD` | `min(0.65, base + 0.18 × missing_field_count)`, `base = 0.22` if the step is required else `0.12` | Deliberately capped lower than missing/delay/sequence — an incomplete record is a real gap but typically a lower-stakes one than an entirely absent step. |
| `WRONG_SEQUENCE` | `min(0.90, 0.50 + 0.10 × (position − 1))` | `position` is this issue's order among sequence issues found on the same evidence item — later issues in the same item compound the workflow's demonstrated unreliability. |
| `ML_ANOMALY` | The Isolation Forest's own normalized 0–1 outlier score (Section 8) | Not a rule-derived formula — it is the model's output, used directly. |

**Composite per-evidence score:** `min(0.98, max(individual_scores) + 0.05 × (count − 1))`
— the single worst anomaly, plus a small increment per additional
co-occurring anomaly (multiple simultaneous gaps compound overall risk),
capped at 0.98 (never a "certain" 1.0 — a human always reviews).

---

## 10. Synthetic seed data

`backend/seed/seed_data.py` creates **6 cases / 6 evidence items / 4
workflow templates** (Physical, Digital, Biological, Document — matching
the frontend's own bundled workflow definitions exactly, in minutes rather
than hours) and ~55 events, covering:

| Case / Evidence | Scenario | Expected result after `/analyze` |
|---|---|---|
| CASE-001 / EVD-001 | Fully conformant physical workflow | No anomalies (LOW) |
| CASE-002 / EVD-002 | Missing EXAMINATION record | `MISSING_STEP`, HIGH |
| CASE-003 / EVD-003 | 14-day LAB_RECEIVED → EXAMINATION delay (3-day max) | `DELAY` (+ ML), CRITICAL |
| CASE-004 / EVD-004 | TRANSFER missing location & document | `INCOMPLETE_RECORD`, MEDIUM |
| CASE-005 / EVD-005 | REPORT recorded before EXAMINATION/ANALYSIS (digital) | `WRONG_SEQUENCE` × 2 (+ ML), CRITICAL |
| CASE-006 / EVD-006 | Missing step + delay + incomplete record together (biological) | 4 anomalies incl. ML, CRITICAL |

This is **synthetic demonstration data only** and does not represent real
investigations, real case statistics, or a validated operational baseline.

---

## 11. API endpoints

All endpoints are prefixed `/api` and grouped under Swagger tags: **Cases,
Evidence, Evidence Events, Workflows, Anomalies, Analysis, Dashboard**.

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/cases` | Create a case |
| GET | `/api/cases` | List/search/filter cases (`search`, `status`, `severity`) |
| GET | `/api/cases/{case_number}` | Case detail with rollups |
| PUT | `/api/cases/{case_number}` | Update a case |
| DELETE | `/api/cases/{case_number}` | Delete a case (cascades to its evidence/events/anomalies) |
| GET | `/api/cases/{case_number}/evidence` | Evidence items for a case, pre-scored |
| POST | `/api/evidence` | Create an evidence item (case must already exist) |
| GET | `/api/evidence` | List all evidence |
| GET | `/api/evidence/{evidence_number}` | Evidence detail |
| PUT | `/api/evidence/{evidence_number}` | Update an evidence item |
| DELETE | `/api/evidence/{evidence_number}` | Delete an evidence item |
| POST | `/api/evidence/{evidence_number}/events` | Record one event |
| GET | `/api/evidence/{evidence_number}/events` | Chronological event log |
| GET | `/api/evidence/{evidence_number}/timeline` | Alias of `/events` |
| POST | `/api/evidence/{evidence_number}/events/bulk` | Bulk/CSV-derived event ingestion |
| POST | `/api/workflows` | Create a workflow (with steps) |
| GET | `/api/workflows` | List workflows (`evidence_type`, `active_only` filters) |
| GET | `/api/workflows/{id}` | Workflow detail with steps |
| PUT | `/api/workflows/{id}` | Update a workflow |
| DELETE | `/api/workflows/{id}` | Delete a workflow |
| POST | `/api/workflows/{id}/steps` | Add a step |
| GET | `/api/workflows/{id}/steps` | List steps |
| GET | `/api/anomalies` | List/filter anomalies (`anomaly_type`, `severity`, `review_status`) |
| GET | `/api/anomalies/{id}` | Anomaly detail |
| PUT` / `PATCH | `/api/anomalies/{id}/review` | Update review status (both verbs supported — see FRONTEND_INTEGRATION.md) |
| GET | `/api/evidence/{evidence_number}/anomalies` | Anomalies for one evidence item |
| POST | `/api/evidence/{evidence_number}/analyze` | **Run detection** and persist anomalies |
| GET | `/api/evidence/{evidence_number}/analysis` | Read-only: current stored anomalies + a fresh (unpersisted) workflow comparison |
| POST | `/api/analyze` | Bulk analyze (`{"evidence_ids": [...]}`) |
| GET | `/api/dashboard/summary` | Live aggregate statistics |
| GET | `/api/dashboard/stats` | Alias of `/summary` |

### Example: analyzing an evidence item

```
POST /api/evidence/EVD-002/analyze
```
```json
{
  "evidence_id": 2,
  "evidence_number": "EVD-002",
  "evidence_type": "PHYSICAL",
  "missing_steps": ["EXAMINATION"],
  "anomalies": [
    {
      "anomaly_type": "MISSING_STEP",
      "severity": "HIGH",
      "score": 0.62,
      "explanation": "The required EXAMINATION step is missing from the recorded evidence workflow. Expected sequence: LAB_RECEIVED -> EXAMINATION -> REPORT. Actual recorded sequence around this point: LAB_RECEIVED -> REPORT.",
      "recommended_action": "Verify whether EXAMINATION was performed but not logged, and record it if so; otherwise flag this evidence item for follow-up with the responsible department.",
      "review_status": "PENDING"
    }
  ],
  "composite_score": 0.62,
  "severity": "HIGH"
}
```

---

## 12. Error handling

| Status | Used for |
|---|---|
| 200 | Successful GET / update |
| 201 | Successful creation |
| 204 | Successful deletion |
| 400 | Invalid request (e.g. `case_id` doesn't reference an existing case; no active workflow configured for an evidence type) |
| 404 | Resource not found |
| 409 | Duplicate `case_number` / `evidence_number` |
| 422 | Pydantic validation failure (FastAPI's standard schema-validation response) |
| 500 | Unexpected server error (caught by a global handler, never a raw traceback) |

---

## 13. Testing

```bash
pytest tests/ -v
```

10 end-to-end tests (`tests/test_api.py`) run against a fresh **in-memory**
SQLite database per test (never touching `evidence_workflow.db`), covering:
case creation + duplicate rejection, evidence creation + invalid-case
rejection, chronological event ordering, workflow creation with steps, and
one test per detection type (missing step, delay, incomplete record, wrong
sequence), plus anomaly persistence/review and dashboard aggregation.

### Manual Swagger test procedure

1. `uvicorn backend.main:app --reload`, open http://127.0.0.1:8000/docs
2. `POST /api/workflows` — create a workflow with a few steps (or skip this and use the seeded data).
3. `POST /api/cases` — create a case.
4. `POST /api/evidence` — create an evidence item under that case.
5. `POST /api/evidence/{id}/events` — add events, deliberately skipping a required step or using a far-future timestamp for one of them.
6. `POST /api/evidence/{id}/analyze` — inspect the returned `anomalies` array.
7. `GET /api/anomalies` — confirm the same anomalies appear in the global queue.
8. `PUT /api/anomalies/{id}/review` — mark one reviewed; re-run `/analyze` and confirm it is left untouched.
9. `GET /api/dashboard/summary` — confirm the numbers reflect what you just created.

---

## 14. Security / privacy limitations (prototype scope)

- No authentication system is implemented — the frontend has none either,
  and the build spec explicitly says not to invent a complex auth system
  for a prototype that doesn't need one.
- CORS is restricted to local development origins, not a wildcard.
- All data is synthetic. No real case numbers, names, or investigative
  content should ever be entered into this prototype.
- SQLite has no row-level access control — appropriate for a single-user
  local demo, not for multi-tenant or production use.

---

## 15. Known limitations / future improvements

- Detection is per-evidence-item; there is no cross-evidence or
  cross-case pattern analysis.
- The ML model retrains from scratch on every `/analyze` call rather than
  being persisted/versioned — fine at prototype scale, not how a
  production ML service would be operated.
- `WorkflowStep` has no `required_fields` list (the build spec's model
  doesn't include one); completeness checking is currently limited to the
  two boolean flags (`document_available`, `metadata_complete`) already on
  every event, per spec Section 16.
- No pagination on list endpoints — fine at the seeded prototype scale
  (single digits to low hundreds of rows).
- Workflow editing has no version-diff / migration tooling — creating a
  new `Workflow` row with a higher `version` is the only supported change
  path, and existing evidence keeps comparing against whichever workflow
  is `active=True` at analysis time.
- See also PRD Section 32 (Limitations) and Section 33 (Future Scope) for
  the project-level (not just backend-level) list.
