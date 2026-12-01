// Field/enum adapters between the FastAPI backend and the frontend's
// existing component expectations. Every mismatch here exists because the
// backend (build spec) and frontend (built first, independently) used
// different naming/scale conventions — see FRONTEND_INTEGRATION.md in the
// backend project for the full mapping table. Nothing in src/pages or
// src/components changes to accommodate any of this.

const REVIEW_STATUS_BACKEND_TO_FRONTEND = {
  PENDING: 'UNREVIEWED',
  REVIEWED: 'REVIEWED',
  CONFIRMED: 'CONFIRMED_GAP',
  DISMISSED: 'FALSE_POSITIVE',
};

const REVIEW_STATUS_FRONTEND_TO_BACKEND = {
  UNREVIEWED: 'PENDING',
  REVIEWED: 'REVIEWED',
  CONFIRMED_GAP: 'CONFIRMED',
  FALSE_POSITIVE: 'DISMISSED',
};

const ANOMALY_TYPE_BACKEND_TO_FRONTEND = {
  WRONG_SEQUENCE: 'SEQUENCE_ANOMALY',
};

const CASE_STATUS_BACKEND_TO_FRONTEND = {
  ACTIVE: 'OPEN',
  CLOSED: 'CLOSED',
};

export function mapReviewStatusFromBackend(status) {
  return REVIEW_STATUS_BACKEND_TO_FRONTEND[status] || status;
}

export function mapReviewStatusToBackend(status) {
  return REVIEW_STATUS_FRONTEND_TO_BACKEND[status] || status;
}

export function mapAnomalyTypeFromBackend(type) {
  return ANOMALY_TYPE_BACKEND_TO_FRONTEND[type] || type;
}

export function mapCase(raw) {
  return {
    id: raw.case_number,
    title: raw.title,
    caseType: raw.case_type,
    status: CASE_STATUS_BACKEND_TO_FRONTEND[raw.status] || raw.status,
    createdAt: raw.created_at,
    evidenceCount: raw.evidence_count ?? 0,
    anomalyCount: raw.anomaly_count ?? 0,
    highestSeverity: raw.highest_severity || 'LOW',
    highestScore: Math.round((raw.highest_score || 0) * 100),
  };
}

export function mapEvidence(raw) {
  return {
    id: raw.evidence_number,
    caseId: raw.case_number,
    // Repurposed: the frontend only ever uses workflowTemplateId as an
    // opaque value passed straight into workflowsService.getWorkflow(). In
    // live mode that function resolves an evidence_type string just as
    // well as a numeric template id (see workflowsService.js), so we hand
    // it the evidence_type here rather than plumbing a separate lookup.
    workflowTemplateId: raw.evidence_type,
    evidenceType: raw.evidence_type,
    description: raw.description,
    createdAt: raw.created_at,
    score: Math.round((raw.score || 0) * 100),
    severity: raw.severity || 'LOW',
    anomalyCount: raw.anomaly_count ?? 0,
  };
}

export function mapEvent(raw) {
  return {
    id: String(raw.id),
    caseId: undefined,
    evidenceId: String(raw.evidence_id),
    eventType: raw.event_type,
    timestamp: raw.timestamp,
    performedBy: raw.performed_by || '',
    department: raw.department || '',
    location: raw.location || '',
    status: raw.status || 'COMPLETED',
    notes: raw.notes || '',
    documentAvailable: raw.document_available,
    metadataComplete: raw.metadata_complete,
  };
}

export function mapWorkflowStep(raw) {
  return {
    stepId: raw.step_code,
    orderIndex: raw.step_order,
    isMandatory: raw.required,
    maxDurationFromPreviousHours: raw.max_duration_minutes ? raw.max_duration_minutes / 60 : null,
    minDurationFromPreviousHours: raw.min_duration_minutes ? raw.min_duration_minutes / 60 : null,
    requiredFields: [], // backend does not track a per-step configurable field list (see FRONTEND_INTEGRATION.md)
  };
}

export function mapWorkflow(raw) {
  return {
    id: raw.id,
    evidenceType: raw.evidence_type,
    version: raw.version,
    createdAt: undefined,
    steps: (raw.steps || []).map(mapWorkflowStep),
  };
}

export function mapAnomaly(raw) {
  let supportingEventIds = [];
  try {
    supportingEventIds = JSON.parse(raw.supporting_event_ids || '[]').map(String);
  } catch {
    supportingEventIds = [];
  }

  return {
    id: String(raw.id),
    evidenceId: raw.evidence_number || String(raw.evidence_id),
    anomalyType: mapAnomalyTypeFromBackend(raw.anomaly_type),
    severity: raw.severity,
    scoreContribution: Math.round((raw.score || 0) * 100),
    relatedStepIds: raw.related_step ? [raw.related_step] : [],
    expected: raw.expected_value || '',
    actual: raw.actual_value || '',
    reasoning: raw.explanation,
    supportingEventIds,
    suggestedAction: raw.recommended_action,
    reviewStatus: mapReviewStatusFromBackend(raw.review_status),
    reviewedBy: raw.reviewed_by,
    reviewedAt: raw.reviewed_at,
    contributingFeatures: null, // ML feature detail is embedded in `reasoning` text by the backend
  };
}

export function mapAnalysis(raw) {
  return {
    evidenceId: raw.evidence_number,
    caseId: null,
    score: Math.round((raw.composite_score || 0) * 100),
    severity: raw.severity,
    scoreBreakdown: {
      missingSteps: raw.score_breakdown?.missing_steps ?? 0,
      sequence: raw.score_breakdown?.sequence ?? 0,
      delay: raw.score_breakdown?.delay ?? 0,
      incompleteRecords: raw.score_breakdown?.incomplete_records ?? 0,
      mlAnomaly: raw.score_breakdown?.ml_anomaly ?? 0,
    },
    anomalies: (raw.anomalies || []).map(mapAnomaly),
  };
}

export function mapDashboardStats(raw) {
  return {
    totalCases: raw.total_cases,
    totalEvidence: raw.total_evidence,
    normalEvidence: raw.normal_evidence,
    anomalousEvidence: raw.anomalous_evidence,
    highOrCriticalEvidence: raw.high_or_critical_evidence,
    anomalyTypeCounts: {
      MISSING_STEP: raw.anomaly_type_counts?.MISSING_STEP ?? 0,
      DELAY: raw.anomaly_type_counts?.DELAY ?? 0,
      INCOMPLETE_RECORD: raw.anomaly_type_counts?.INCOMPLETE_RECORD ?? 0,
      SEQUENCE_ANOMALY: raw.anomaly_type_counts?.WRONG_SEQUENCE ?? 0,
      ML_ANOMALY: raw.anomaly_type_counts?.ML_ANOMALY ?? 0,
      OTHER: 0,
    },
    severityCounts: {
      LOW: raw.severity_counts?.LOW ?? 0,
      MEDIUM: raw.severity_counts?.MEDIUM ?? 0,
      HIGH: raw.severity_counts?.HIGH ?? 0,
      CRITICAL: raw.severity_counts?.CRITICAL ?? 0,
    },
    evidenceTypeBreakdown: raw.evidence_type_breakdown || {},
  };
}

// --- Outbound (frontend -> backend) payload adapters ------------------------

export function toEventPayload(payload) {
  return {
    event_type: payload.eventType,
    timestamp: payload.timestamp,
    performed_by: payload.performedBy || null,
    department: payload.department || null,
    location: payload.location || null,
    status: payload.status || 'COMPLETED',
    notes: payload.notes || null,
    document_available: payload.documentAvailable !== false,
    metadata_complete: payload.metadataComplete !== false,
  };
}

export function toReviewPayload({ reviewStatus, reviewedBy, note }) {
  return {
    review_status: mapReviewStatusToBackend(reviewStatus),
    reviewed_by: reviewedBy || null,
    review_note: note || null,
  };
}
