// Anomaly type vocabulary, matching PRD Section 18.1. The frontend treats
// these as an enum supplied by the backend — it never classifies anomalies
// itself.

export const ANOMALY_TYPES = {
  MISSING_STEP: 'MISSING_STEP',
  DELAY: 'DELAY',
  INCOMPLETE_RECORD: 'INCOMPLETE_RECORD',
  SEQUENCE_ANOMALY: 'SEQUENCE_ANOMALY',
  ML_ANOMALY: 'ML_ANOMALY',
  OTHER: 'OTHER',
};

export const ANOMALY_TYPE_LABELS = {
  MISSING_STEP: 'Missing Workflow Step',
  DELAY: 'Unusual Delay',
  INCOMPLETE_RECORD: 'Incomplete Record',
  SEQUENCE_ANOMALY: 'Sequence Anomaly',
  ML_ANOMALY: 'Unusual Workflow Pattern (ML-detected)',
  OTHER: 'Other Workflow Anomaly',
};

// Per-step rendering status used by the workflow timeline. This is a display
// concept, not a stored field — it is derived from comparing the expected
// workflow against the events + anomalies returned by the analysis engine.
export const STEP_STATUS = {
  COMPLETED: 'COMPLETED',
  MISSING: 'MISSING',
  DELAYED: 'DELAYED',
  INCOMPLETE: 'INCOMPLETE',
  OUT_OF_SEQUENCE: 'OUT_OF_SEQUENCE',
};

export const STEP_STATUS_LABELS = {
  COMPLETED: 'Completed',
  MISSING: 'Missing',
  DELAYED: 'Delayed',
  INCOMPLETE: 'Incomplete record',
  OUT_OF_SEQUENCE: 'Unexpected sequence',
};
