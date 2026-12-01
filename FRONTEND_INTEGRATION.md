# Frontend ↔ Backend Integration Map

This document is the ground truth for how the existing React frontend
(`frontend/src/services/api/*.js`) talks to this backend. It was produced
by directly inspecting the frontend's service files and the components
that consume them — not assumed.

**Principle applied throughout:** the backend uses idiomatic Python/FastAPI
conventions (snake_case fields, the vocabulary given in the backend build
spec). The frontend's existing components are **not modified** — every
difference is absorbed in `frontend/src/services/api/mappers.js` (new) and
the corresponding service files' live-mode branches, exactly the seam the
frontend was built with (`USE_MOCK` toggle + isolated `services/api/`
layer).

---

## 1. Endpoint mapping

| Frontend call (service file) | Backend endpoint | Notes |
|---|---|---|
| `casesService.listCases({search,status,severity})` | `GET /api/cases?search&status&severity` | `status`/`severity` values translated (Section 3) |
| `casesService.getCase(caseId)` | `GET /api/cases/{caseId}` | `caseId` is the `case_number` string (e.g. `CASE-001`) |
| `evidenceService.getEvidence(evidenceId)` | `GET /api/evidence/{evidenceId}` | `evidenceId` is `evidence_number` |
| `evidenceService.listEvidenceForCase(caseId)` | `GET /api/cases/{caseId}/evidence` | matches exactly |
| `evidenceService.createEvidence(payload)` | `POST /api/evidence` | payload keys mapped snake_case; not wired to any UI control yet |
| `eventsService.getTimeline(evidenceId)` | `GET /api/evidence/{evidenceId}/timeline` | matches exactly |
| `eventsService.createEvent(payload)` | `POST /api/evidence/{payload.evidenceId}/events` | **frontend changed**: was `POST /events`, now targets the path-based route (see Section 4) |
| `eventsService.bulkUploadEvents(events)` | `POST /api/evidence/{evidenceId}/events/bulk` | **frontend changed**: was `POST /events/bulk`; not wired to any UI control yet |
| `workflowsService.listWorkflows()` | `GET /api/workflows` | matches exactly |
| `workflowsService.getWorkflow(id)` | `GET /api/workflows/{id}` | `id` is the backend's integer workflow id (see Section 3) |
| `workflowsService.saveWorkflow(payload)` | `POST /api/workflows` | admin-only, not wired to any UI control yet |
| `anomaliesService.listAnomalies({...})` | `GET /api/anomalies?anomaly_type&severity&review_status` | query param names translated to snake_case |
| `anomaliesService.updateAnomalyReview(id, {...})` | `PATCH /api/anomalies/{id}/review` | backend accepts both `PUT` and `PATCH` — no frontend change needed |
| `analysisService.getAnalysis(evidenceId)` | `GET /api/evidence/{evidenceId}/analysis` | matches exactly (read-only convenience endpoint) |
| `analysisService.triggerAnalysis(evidenceIds)` | `POST /api/analyze` | body key `evidenceIds` → `evidence_ids` |
| `dashboardService.fetchDashboardStats()` | `GET /api/dashboard/stats` | matches exactly (alias of `/summary`) |

Only **two** frontend call sites need an actual code change (both inside
`eventsService.js`, both a URL change only, no component touched) — see
Section 4.

---

## 2. Response shape mapping

The backend returns snake_case JSON matching the SQLAlchemy models
directly. `mappers.js` converts every response to the exact shape the
already-built components expect (verified against the actual `.jsx` files,
not assumed).

### Case

| Frontend field (used by `CaseTable.jsx`, `CaseDetailsPage.jsx`) | Backend field | Transform |
|---|---|---|
| `id` | `case_number` | direct |
| `title` | `title` | direct |
| `caseType` | `case_type` | direct |
| `status` | `status` | `ACTIVE → 'OPEN'`, `CLOSED → 'CLOSED'` (Section 3) |
| `createdAt` | `created_at` | direct (ISO string) |
| `evidenceCount` | `evidence_count` | direct |
| `anomalyCount` | `anomaly_count` | direct |
| `highestSeverity` | `highest_severity` | direct |
| `highestScore` | `highest_score` | `× 100`, rounded (backend is 0–1, frontend displays 0–100) |

### Evidence

| Frontend field (`EvidenceMetadata.jsx`, `EvidenceCard.jsx`) | Backend field | Transform |
|---|---|---|
| `id` | `evidence_number` | direct |
| `caseId` | `case_number` | **note:** frontend's `caseId` holds the case's *business number* (it's passed straight into `casesService.getCase()`), not an integer — the backend's new `case_number` passthrough field on Evidence responses supplies this |
| `evidenceType` | `evidence_type` | direct |
| `description` | `description` | direct |
| `createdAt` | `created_at` | direct |
| `workflowTemplateId` | `workflow_id` | direct (opaque integer, only ever round-tripped into `GET /workflows/{id}`) |
| `score` | `score` | `× 100`, rounded |
| `severity` | `severity` | direct |
| `anomalyCount` | `anomaly_count` | direct |

### Evidence Event

| Frontend field (`WorkflowTimeline.jsx`, `workflowUtils.js`) | Backend field | Transform |
|---|---|---|
| `id` | `id` | direct |
| `eventType` | `event_type` | direct |
| `timestamp` | `timestamp` | direct (ISO string) |
| `performedBy` | `performed_by` | direct |
| `department` | `department` | direct |
| `location` | `location` | direct |
| `status` | `status` | direct |
| `notes` | `notes` | direct |
| `documentAvailable` | `document_available` | direct |
| `metadataComplete` | `metadata_complete` | direct |

### Workflow / Workflow Step

| Frontend field (`workflowUtils.js`, `WorkflowsPage.jsx`) | Backend field | Transform |
|---|---|---|
| `id` (workflow) | `id` | direct |
| `evidenceType` | `evidence_type` | direct |
| `steps[].stepId` | `step_code` | direct |
| `steps[].orderIndex` | `step_order` | direct |
| `steps[].isMandatory` | `required` | direct |
| `steps[].requiredFields` | *(none)* | **gap** — backend's `WorkflowStep` model (per build spec) has no field-level required-fields list. Mapped to `[]`. This only affects an unused frontend utility (`workflowUtils.getMissingFields`) that no page currently calls — completeness is instead driven by each anomaly's `relatedStepIds` (below), which already works correctly. Documented as a future enhancement, not a functional gap today. |
| `steps[].maxDurationFromPreviousHours` | `max_duration_minutes` | `÷ 60` |
| `steps[].minDurationFromPreviousHours` | `min_duration_minutes` | `÷ 60` |

### Anomaly

| Frontend field (`AnomalyCard.jsx`, `workflowUtils.js`) | Backend field | Transform |
|---|---|---|
| `id` | `id` | direct |
| `evidenceId` | `evidence_number` | direct (backend now returns this passthrough field — see `Anomaly.evidence_number` model property) |
| `anomalyType` | `anomaly_type` | **`WRONG_SEQUENCE → 'SEQUENCE_ANOMALY'`**, all others pass through unchanged (Section 3) |
| `severity` | `severity` | direct |
| `scoreContribution` | `score` | `× 100`, rounded |
| `expected` | `expected_value` | direct |
| `actual` | `actual_value` | direct |
| `reasoning` | `explanation` | direct |
| `supportingEventIds` | `supporting_event_ids` | `JSON.parse(...)` (backend stores as a JSON string) |
| `suggestedAction` | `recommended_action` | direct |
| `reviewStatus` | `review_status` | mapped enum (Section 3) |
| `reviewedBy` | `reviewed_by` | direct |
| `reviewedAt` | `reviewed_at` | direct |
| `relatedStepIds` | `related_step` | wrapped in an array: `related_step ? [related_step] : []`. **Known simplification:** the backend stores one related step per anomaly; the frontend's mock data for the sequence-anomaly demo scenario used two. A `WRONG_SEQUENCE` anomaly still correctly highlights the one step that was recorded out of place — see README Section 7.1 step 7 (the algorithm can in fact produce two separate `WRONG_SEQUENCE` anomalies for a case like this, each with its own single `related_step`, which is arguably more precise than one anomaly claiming two steps). |
| `contributingFeatures` | *(none)* | Backend embeds feature values as text inside `explanation` for `ML_ANOMALY` rather than a structured array. `AnomalyCard.jsx` already guards this field as optional (`anomaly.contributingFeatures ?`) — renders gracefully without it. Documented as a future enhancement. |

### Analysis (`GET /evidence/{id}/analysis`)

| Frontend field (`EvidenceDetailsPage.jsx`) | Backend field | Transform |
|---|---|---|
| `score` | `composite_score` | `× 100`, rounded |
| `severity` | `severity` | direct |
| `scoreBreakdown.missingSteps` | `score_breakdown.missing_steps` | direct (already 0–100 scale server-side) |
| `scoreBreakdown.sequence` | `score_breakdown.sequence` | direct |
| `scoreBreakdown.delay` | `score_breakdown.delay` | direct |
| `scoreBreakdown.incompleteRecords` | `score_breakdown.incomplete_records` | direct |
| `scoreBreakdown.mlAnomaly` | `score_breakdown.ml_anomaly` | direct |
| `anomalies` | `anomalies` | each mapped per the Anomaly table above |

### Dashboard (`GET /dashboard/stats`)

| Frontend field (`DashboardPage.jsx`) | Backend field | Transform |
|---|---|---|
| `totalCases` | `total_cases` | direct |
| `totalEvidence` | `total_evidence` | direct |
| `normalEvidence` | `normal_evidence` | direct |
| `anomalousEvidence` | `anomalous_evidence` | direct |
| `highOrCriticalEvidence` | `high_or_critical_evidence` | direct |
| `anomalyTypeCounts` | `anomaly_type_counts` | keys translated (`WRONG_SEQUENCE → SEQUENCE_ANOMALY`) |
| `severityCounts` | `severity_counts` | direct (identical enum) |
| `evidenceTypeBreakdown` | `evidence_type_breakdown` | direct (identical shape: `{ [type]: { total, anomalous } }`) |

---

## 3. Vocabulary differences (why a mapping layer, not a rewrite)

The backend build specification and the already-built frontend were
written independently and use two small, real vocabulary differences.
Rather than rewrite either one, both are reconciled in
`frontend/src/services/api/mappers.js`:

| Concept | Backend value | Frontend value | Direction |
|---|---|---|---|
| Sequence anomaly type | `WRONG_SEQUENCE` | `SEQUENCE_ANOMALY` | read: backend→frontend on every anomaly object and dashboard count key |
| Case status | `ACTIVE` / `CLOSED` | `OPEN` / `CLOSED` | read: backend→frontend. (No write path exists in the UI today — there is no case-status editor — so no reverse mapping is needed yet.) |
| Anomaly review status | `PENDING` / `REVIEWED` / `CONFIRMED` / `DISMISSED` | `UNREVIEWED` / `REVIEWED` / `CONFIRMED_GAP` / `FALSE_POSITIVE` | **both directions** — read on every anomaly fetch, write on `updateAnomalyReview()` |
| Anomaly/evidence score scale | `0.0 – 1.0` | `0 – 100` | read: backend→frontend, `× 100` rounded, on every score field |

All four are implemented once, centrally, in `mappers.js` — not duplicated
across service files.

---

## 4. The only two frontend code changes

Everything above is handled by the new `mappers.js` plus small edits to the
*live-mode* branch of each existing service file (the `USE_MOCK` branch is
untouched — the app still runs standalone with zero backend). Two call
sites needed their **URL** changed to match the backend's path-based route
design (the mock-mode behavior of both was already path-based conceptually
— evidenceId was already in the payload):

```js
// eventsService.js — createEvent()
// before: return apiClient.post('/events', payload);
// after:
return apiClient.post(`/evidence/${payload.evidenceId}/events`, toEventPayload(payload));

// eventsService.js — bulkUploadEvents()
// before: return apiClient.post('/events/bulk', { events });
// after:
return apiClient.post(`/evidence/${events[0]?.evidenceId}/events/bulk`, events.map(toEventPayload));
```

No `.jsx` file was modified anywhere in the frontend — every change is
confined to `src/services/`, exactly the isolation the frontend was
designed with.

---

## 5. Things intentionally left as documented gaps, not backend hacks

- `requiredFields` per workflow step and `contributingFeatures` per ML
  anomaly (Section 2 tables above) are not in the build spec's data model.
  Rather than inventing extra backend columns to satisfy an unused frontend
  utility function, these are left as empty/absent — both are already
  handled gracefully by the existing frontend code (checked directly in
  the source), so nothing breaks.
- The frontend's role switcher (Investigator / Forensic-Department User /
  Administrator) remains a prototype-only UI convenience — the backend has
  no authentication layer to connect it to, per the build spec's explicit
  instruction not to invent a complex auth system.
