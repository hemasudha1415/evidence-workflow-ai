// Maps the six PRD Section 26 demo scenarios to concrete mock case/evidence
// IDs, so the prototype can be walked through predictably during a
// presentation. This is a frontend-only convenience index (not part of the
// future backend API surface).

export const demoScenarios = [
  {
    id: 1,
    label: 'Normal workflow',
    description: 'Fully conformant, on-time, complete evidence workflow.',
    expected: 'No significant anomaly',
    caseId: 'CASE-001',
    evidenceId: 'EVD-001',
  },
  {
    id: 2,
    label: 'Missing examination record',
    description: 'A report is generated with no examination event recorded beforehand.',
    expected: 'Missing Workflow Step anomaly — High severity',
    caseId: 'CASE-002',
    evidenceId: 'EVD-002',
  },
  {
    id: 3,
    label: 'Unusually long transfer-to-examination duration',
    description: 'Examination occurs 14 days after laboratory receipt, against a 3-day threshold.',
    expected: 'Unusual Delay anomaly — Medium severity',
    caseId: 'CASE-003',
    evidenceId: 'EVD-003',
  },
  {
    id: 4,
    label: 'Incomplete transfer metadata',
    description: 'A transfer event is missing the destination location and supporting document.',
    expected: 'Incomplete Record anomaly — Medium severity',
    caseId: 'CASE-004',
    evidenceId: 'EVD-004',
  },
  {
    id: 5,
    label: 'Report generated before examination',
    description: 'The recorded event order places REPORT ahead of EXAMINATION and ANALYSIS.',
    expected: 'Sequence Anomaly — High severity',
    caseId: 'CASE-005',
    evidenceId: 'EVD-005',
  },
  {
    id: 6,
    label: 'Multiple anomalies in one case',
    description: 'A missing step, an above-threshold delay, and an incomplete record occur together.',
    expected: 'Multiple anomaly alerts with a combined Critical score',
    caseId: 'CASE-006',
    evidenceId: 'EVD-006',
  },
];
