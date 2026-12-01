// Mock response shape for GET /evidence/{id}/analysis and GET /anomalies.
// This is the output of the (future, backend-side) Workflow Analysis Engine
// described in PRD Section 7 / 27 — the frontend never computes anomalies
// itself, it only renders results in this shape. Every anomaly carries the
// seven explainability elements required by PRD Section 21.
//
// IMPORTANT (PRD Section 3/4): anomalies are framed strictly as potential
// workflow gaps requiring human review — never as claims of theft,
// tampering, or misconduct.

let anomalyCounter = 1;
function anomaly(fields) {
  return {
    id: `ANM-${String(anomalyCounter++).padStart(4, '0')}`,
    reviewStatus: 'UNREVIEWED',
    reviewedBy: null,
    reviewedAt: null,
    contributingFeatures: null,
    ...fields,
  };
}

export const mockAnalysisResults = {
  'EVD-001': {
    evidenceId: 'EVD-001',
    caseId: 'CASE-001',
    score: 4,
    severity: 'LOW',
    scoreBreakdown: { missingSteps: 0, sequence: 0, delay: 0, incompleteRecords: 0, mlAnomaly: 4 },
    anomalies: [],
  },

  'EVD-002': {
    evidenceId: 'EVD-002',
    caseId: 'CASE-002',
    score: 75,
    severity: 'HIGH',
    scoreBreakdown: { missingSteps: 55, sequence: 0, delay: 0, incompleteRecords: 0, mlAnomaly: 20 },
    anomalies: [
      anomaly({
        evidenceId: 'EVD-002',
        caseId: 'CASE-002',
        anomalyType: 'MISSING_STEP',
        severity: 'HIGH',
        scoreContribution: 55,
        relatedStepIds: ['EXAMINATION'],
        expected: 'LAB_RECEIVED → EXAMINATION → REPORT',
        actual: 'LAB_RECEIVED → REPORT',
        reasoning:
          'No examination event was recorded between laboratory receipt and report generation, even though examination is a mandatory step in the Physical Evidence workflow.',
        supportingEventIds: ['EVT-0034', 'EVT-0035'],
        suggestedAction:
          'Verify the laboratory examination record with the Biology Unit and confirm whether an examination occurred but was not logged, or whether it is genuinely outstanding.',
      }),
    ],
  },

  'EVD-003': {
    evidenceId: 'EVD-003',
    caseId: 'CASE-003',
    score: 52,
    severity: 'MEDIUM',
    scoreBreakdown: { missingSteps: 0, sequence: 0, delay: 40, incompleteRecords: 0, mlAnomaly: 12 },
    anomalies: [
      anomaly({
        evidenceId: 'EVD-003',
        caseId: 'CASE-003',
        anomalyType: 'DELAY',
        severity: 'MEDIUM',
        scoreContribution: 40,
        relatedStepIds: ['EXAMINATION'],
        expected:
          'Examination expected within 72 hours (3 days) of laboratory receipt (configurable prototype threshold).',
        actual: 'Examination recorded 14 days (336 hours) after laboratory receipt.',
        reasoning:
          'The elapsed time between the LAB_RECEIVED and EXAMINATION events exceeds the configured maximum duration for this transition by a wide margin.',
        supportingEventIds: ['EVT-0059', 'EVT-0060'],
        suggestedAction:
          'Confirm the reason for the extended interval (e.g., laboratory backlog, case reprioritization) and document it in the case notes.',
      }),
    ],
  },

  'EVD-004': {
    evidenceId: 'EVD-004',
    caseId: 'CASE-004',
    score: 33,
    severity: 'MEDIUM',
    scoreBreakdown: { missingSteps: 0, sequence: 0, delay: 0, incompleteRecords: 20, mlAnomaly: 13 },
    anomalies: [
      anomaly({
        evidenceId: 'EVD-004',
        caseId: 'CASE-004',
        anomalyType: 'INCOMPLETE_RECORD',
        severity: 'MEDIUM',
        scoreContribution: 20,
        relatedStepIds: ['TRANSFER'],
        expected:
          'Transfer record complete with evidence ID, sender, receiver, timestamp, location, and supporting transfer document.',
        actual: 'Transfer record is missing the destination location and has no supporting transfer document attached.',
        reasoning:
          'The TRANSFER event does not include values for two required fields (location, supporting document), so the record fails the completeness check for this step.',
        supportingEventIds: ['EVT-0082'],
        suggestedAction:
          'Contact the transferring officer to confirm the transfer destination and attach the supporting transport form to the record.',
      }),
    ],
  },

  'EVD-005': {
    evidenceId: 'EVD-005',
    caseId: 'CASE-005',
    score: 68,
    severity: 'HIGH',
    scoreBreakdown: { missingSteps: 0, sequence: 45, delay: 0, incompleteRecords: 0, mlAnomaly: 23 },
    anomalies: [
      anomaly({
        evidenceId: 'EVD-005',
        caseId: 'CASE-005',
        anomalyType: 'SEQUENCE_ANOMALY',
        severity: 'HIGH',
        scoreContribution: 45,
        relatedStepIds: ['REPORT', 'EXAMINATION'],
        expected: 'TRANSFER → EXAMINATION → ANALYSIS → REPORT',
        actual: 'TRANSFER → REPORT → EXAMINATION → ANALYSIS',
        reasoning:
          'A report event was recorded before the examination and analysis events, reversing the expected review order defined in the Digital Evidence workflow.',
        supportingEventIds: ['EVT-0101', 'EVT-0102', 'EVT-0103'],
        suggestedAction:
          'Confirm whether the report was issued prematurely, and verify that its contents reflect the completed examination and analysis findings once available.',
      }),
    ],
  },

  'EVD-006': {
    evidenceId: 'EVD-006',
    caseId: 'CASE-006',
    score: 91,
    severity: 'CRITICAL',
    scoreBreakdown: { missingSteps: 40, sequence: 0, delay: 20, incompleteRecords: 10, mlAnomaly: 21 },
    anomalies: [
      anomaly({
        evidenceId: 'EVD-006',
        caseId: 'CASE-006',
        anomalyType: 'MISSING_STEP',
        severity: 'HIGH',
        scoreContribution: 40,
        relatedStepIds: ['EXAMINATION'],
        expected: 'LAB_RECEIVED → EXAMINATION → REPORT',
        actual: 'LAB_RECEIVED → REPORT',
        reasoning:
          'No examination event was recorded between laboratory receipt and report generation, even though examination is a mandatory step in the Biological Evidence workflow.',
        supportingEventIds: ['EVT-0138', 'EVT-0139'],
        suggestedAction:
          'Verify the laboratory examination record with the Biology Unit before the report is relied upon.',
      }),
      anomaly({
        evidenceId: 'EVD-006',
        caseId: 'CASE-006',
        anomalyType: 'DELAY',
        severity: 'MEDIUM',
        scoreContribution: 20,
        relatedStepIds: ['LAB_RECEIVED'],
        expected: 'Laboratory receipt expected within 12 hours of transfer (configurable prototype threshold).',
        actual: 'Laboratory receipt recorded 60 hours after transfer.',
        reasoning:
          'The elapsed time between the TRANSFER and LAB_RECEIVED events exceeds the configured maximum duration for this transition, which is set tighter for biological evidence due to degradation risk.',
        supportingEventIds: ['EVT-0137', 'EVT-0138'],
        suggestedAction:
          'Confirm storage conditions during the extended transit window and document any impact on sample integrity assessment.',
      }),
      anomaly({
        evidenceId: 'EVD-006',
        caseId: 'CASE-006',
        anomalyType: 'INCOMPLETE_RECORD',
        severity: 'LOW',
        scoreContribution: 10,
        relatedStepIds: ['PACKAGING'],
        expected: 'Packaging record complete with performing officer and packaging notes.',
        actual: 'Packaging record is missing the packaging notes field.',
        reasoning: 'The PACKAGING event does not include a value for the required notes field.',
        supportingEventIds: ['EVT-0136'],
        suggestedAction: 'Ask Clerk T. Osei to supplement the packaging record with the missing notes.',
      }),
      anomaly({
        evidenceId: 'EVD-006',
        caseId: 'CASE-006',
        anomalyType: 'ML_ANOMALY',
        severity: 'MEDIUM',
        scoreContribution: 21,
        relatedStepIds: [],
        expected: 'A feature pattern comparable to other biological evidence items with similar case types.',
        actual:
          'The combination of a missing mandatory step, an above-threshold delay, and an incomplete record produces a feature vector flagged as a statistical outlier.',
        reasoning:
          'The unsupervised anomaly model flagged this evidence item as an outlier based on the combined effect of several moderately unusual features, beyond what any single rule captures.',
        supportingEventIds: ['EVT-0136', 'EVT-0137', 'EVT-0138', 'EVT-0139'],
        suggestedAction: 'Prioritize this evidence item for full manual review given the combination of flagged issues.',
        contributingFeatures: [
          { feature: 'missing_mandatory_step_count', value: 1, note: 'Above dataset average of 0.15' },
          { feature: 'transfer_to_lab_duration_hours', value: 60, note: 'Above dataset average of 14.2' },
          { feature: 'record_completeness_ratio', value: 0.87, note: 'Below dataset average of 0.97' },
        ],
      }),
    ],
  },

  'EVD-007': {
    evidenceId: 'EVD-007',
    caseId: 'CASE-007',
    score: 3,
    severity: 'LOW',
    scoreBreakdown: { missingSteps: 0, sequence: 0, delay: 0, incompleteRecords: 0, mlAnomaly: 3 },
    anomalies: [],
  },

  'EVD-008': {
    evidenceId: 'EVD-008',
    caseId: 'CASE-008',
    score: 22,
    severity: 'LOW',
    scoreBreakdown: { missingSteps: 0, sequence: 0, delay: 0, incompleteRecords: 15, mlAnomaly: 7 },
    anomalies: [
      anomaly({
        evidenceId: 'EVD-008',
        caseId: 'CASE-008',
        anomalyType: 'INCOMPLETE_RECORD',
        severity: 'LOW',
        scoreContribution: 15,
        relatedStepIds: ['TRANSFER'],
        expected: 'Transfer record complete with a supporting transfer document attached.',
        actual: 'Transfer record has a location on file but no supporting transfer document attached.',
        reasoning: 'The TRANSFER event has document_available recorded as false, failing the completeness check for this field.',
        supportingEventIds: ['EVT-0171'],
        suggestedAction: 'Request the missing transfer documentation from Evidence Intake before final case sign-off.',
      }),
    ],
  },

  'EVD-009': {
    evidenceId: 'EVD-009',
    caseId: 'CASE-009',
    score: 5,
    severity: 'LOW',
    scoreBreakdown: { missingSteps: 0, sequence: 0, delay: 0, incompleteRecords: 0, mlAnomaly: 5 },
    anomalies: [],
  },

  'EVD-010': {
    evidenceId: 'EVD-010',
    caseId: 'CASE-010',
    score: 47,
    severity: 'MEDIUM',
    scoreBreakdown: { missingSteps: 0, sequence: 0, delay: 0, incompleteRecords: 0, mlAnomaly: 47 },
    anomalies: [
      anomaly({
        evidenceId: 'EVD-010',
        caseId: 'CASE-010',
        anomalyType: 'ML_ANOMALY',
        severity: 'MEDIUM',
        scoreContribution: 47,
        relatedStepIds: [],
        expected:
          'Stage-to-stage durations comfortably within configured thresholds, similar to comparable digital evidence items.',
        actual:
          'Every recorded transition falls within roughly 90–99% of its configured maximum duration — no single threshold is exceeded, but the combined pattern is unusual.',
        reasoning:
          'No individual rule-based threshold was breached, but the unsupervised anomaly model flagged the overall duration pattern for this evidence item as a statistical outlier relative to other digital evidence workflows in the dataset.',
        supportingEventIds: ['EVT-0180', 'EVT-0181', 'EVT-0182', 'EVT-0183', 'EVT-0184', 'EVT-0185', 'EVT-0186'],
        suggestedAction:
          'Review the overall handling timeline with the Digital Forensics Unit to confirm no unrecorded delays or informal handoffs occurred between steps.',
        contributingFeatures: [
          { feature: 'mean_threshold_utilization', value: 0.94, note: 'Above dataset average of 0.58' },
          { feature: 'stage_duration_variance', value: 0.03, note: 'Below dataset average of 0.21 (unusually uniform)' },
        ],
      }),
    ],
  },
};

export function getAnalysisForEvidence(evidenceId) {
  return mockAnalysisResults[evidenceId] || null;
}

// Flat list for GET /anomalies (cross-case anomaly review queue).
export function getAllAnomalies() {
  return Object.values(mockAnalysisResults).flatMap((result) => result.anomalies);
}
