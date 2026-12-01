// Mock response shape for GET /evidence/{id}/timeline. Mirrors the Evidence
// Event entity in PRD Section 15.3 / Section 16. Events are intentionally
// NOT pre-sorted here — sortEventsByTimestamp() in utils/workflowUtils.js is
// what the frontend uses to build the ordered event log, exactly as it will
// need to when this data is eventually replaced by a live API response.

let idCounter = 1;
function ev(fields) {
  return {
    id: `EVT-${String(idCounter++).padStart(4, '0')}`,
    department: '',
    location: '',
    status: 'COMPLETED',
    notes: '',
    documentAvailable: true,
    metadataComplete: true,
    ...fields,
  };
}

export const mockEvents = {
  // Scenario 1 — Normal workflow, no significant anomaly.
  'EVD-001': [
    ev({ caseId: 'CASE-001', evidenceId: 'EVD-001', eventType: 'COLLECTION', timestamp: '2026-06-02T08:10:00Z', performedBy: 'Ofc. R. Nakamura', department: 'Patrol Division', location: '14 Birchwood Lane', notes: 'Recovered from rear garden' }),
    ev({ caseId: 'CASE-001', evidenceId: 'EVD-001', eventType: 'REGISTRATION', timestamp: '2026-06-02T09:00:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Central Evidence Room', notes: 'Logged into register as EVD-001' }),
    ev({ caseId: 'CASE-001', evidenceId: 'EVD-001', eventType: 'PACKAGING', timestamp: '2026-06-02T10:15:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Central Evidence Room', notes: 'Sealed in tamper-evident bag #4471' }),
    ev({ caseId: 'CASE-001', evidenceId: 'EVD-001', eventType: 'STORAGE', timestamp: '2026-06-02T11:00:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Secure Storage — Shelf B12' }),
    ev({ caseId: 'CASE-001', evidenceId: 'EVD-001', eventType: 'TRANSFER', timestamp: '2026-06-03T09:00:00Z', performedBy: 'Ofc. L. Marsh', department: 'Evidence Intake', location: 'Transit to Regional Forensic Lab', notes: 'Transport log #TR-2231' }),
    ev({ caseId: 'CASE-001', evidenceId: 'EVD-001', eventType: 'LAB_RECEIVED', timestamp: '2026-06-03T15:00:00Z', performedBy: 'Tech. S. Aldana', department: 'Regional Forensic Lab', location: 'Lab Receiving Bay', notes: 'Seal verified intact' }),
    ev({ caseId: 'CASE-001', evidenceId: 'EVD-001', eventType: 'EXAMINATION', timestamp: '2026-06-04T10:00:00Z', performedBy: 'Analyst P. Novak', department: 'Toolmark Unit', location: 'Regional Forensic Lab', notes: 'Toolmark comparison performed' }),
    ev({ caseId: 'CASE-001', evidenceId: 'EVD-001', eventType: 'REPORT', timestamp: '2026-06-05T09:00:00Z', performedBy: 'Analyst P. Novak', department: 'Toolmark Unit', location: 'Regional Forensic Lab', notes: 'Report #RPT-1188 finalized' }),
    ev({ caseId: 'CASE-001', evidenceId: 'EVD-001', eventType: 'CLOSURE', timestamp: '2026-06-06T09:00:00Z', performedBy: 'Investigator D. Cho', department: 'Investigations', notes: 'Evidence item closed' }),
  ],

  // Scenario 2 — Missing examination record.
  'EVD-002': [
    ev({ caseId: 'CASE-002', evidenceId: 'EVD-002', eventType: 'COLLECTION', timestamp: '2026-06-04T09:20:00Z', performedBy: 'Ofc. M. Reyes', department: 'Patrol Division', location: 'Elmfield District Clinic', notes: 'Recovered per complainant consent' }),
    ev({ caseId: 'CASE-002', evidenceId: 'EVD-002', eventType: 'REGISTRATION', timestamp: '2026-06-04T10:00:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Central Evidence Room' }),
    ev({ caseId: 'CASE-002', evidenceId: 'EVD-002', eventType: 'PACKAGING', timestamp: '2026-06-04T10:45:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Central Evidence Room', notes: 'Sealed in paper evidence bag #4502' }),
    ev({ caseId: 'CASE-002', evidenceId: 'EVD-002', eventType: 'STORAGE', timestamp: '2026-06-04T11:30:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Secure Storage — Shelf C04' }),
    ev({ caseId: 'CASE-002', evidenceId: 'EVD-002', eventType: 'TRANSFER', timestamp: '2026-06-05T08:00:00Z', performedBy: 'Ofc. L. Marsh', department: 'Evidence Intake', location: 'Transit to Regional Forensic Lab', notes: 'Transport log #TR-2244' }),
    ev({ caseId: 'CASE-002', evidenceId: 'EVD-002', eventType: 'LAB_RECEIVED', timestamp: '2026-06-05T13:00:00Z', performedBy: 'Tech. S. Aldana', department: 'Regional Forensic Lab', location: 'Lab Receiving Bay' }),
    // No EXAMINATION event recorded.
    ev({ caseId: 'CASE-002', evidenceId: 'EVD-002', eventType: 'REPORT', timestamp: '2026-06-06T09:00:00Z', performedBy: 'Analyst P. Novak', department: 'Biology Unit', location: 'Regional Forensic Lab', notes: 'Report #RPT-1201 finalized' }),
    ev({ caseId: 'CASE-002', evidenceId: 'EVD-002', eventType: 'CLOSURE', timestamp: '2026-06-07T09:00:00Z', performedBy: 'Investigator A. Whitfield', department: 'Investigations' }),
  ],

  // Scenario 3 — Unusually long transfer-to-examination duration.
  'EVD-003': [
    ev({ caseId: 'CASE-003', evidenceId: 'EVD-003', eventType: 'COLLECTION', timestamp: '2026-06-06T10:40:00Z', performedBy: 'Ofc. K. Bianchi', department: 'Patrol Division', location: 'Harbor Road Lot 7', notes: 'Recovered from vehicle interior' }),
    ev({ caseId: 'CASE-003', evidenceId: 'EVD-003', eventType: 'REGISTRATION', timestamp: '2026-06-06T11:20:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Central Evidence Room' }),
    ev({ caseId: 'CASE-003', evidenceId: 'EVD-003', eventType: 'PACKAGING', timestamp: '2026-06-06T12:00:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Central Evidence Room', notes: 'Sealed in evidence box #1187' }),
    ev({ caseId: 'CASE-003', evidenceId: 'EVD-003', eventType: 'STORAGE', timestamp: '2026-06-06T12:45:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Secure Storage — Shelf A09' }),
    ev({ caseId: 'CASE-003', evidenceId: 'EVD-003', eventType: 'TRANSFER', timestamp: '2026-06-07T09:00:00Z', performedBy: 'Ofc. L. Marsh', department: 'Evidence Intake', location: 'Transit to Regional Forensic Lab', notes: 'Transport log #TR-2255' }),
    ev({ caseId: 'CASE-003', evidenceId: 'EVD-003', eventType: 'LAB_RECEIVED', timestamp: '2026-06-07T14:00:00Z', performedBy: 'Tech. S. Aldana', department: 'Regional Forensic Lab', location: 'Lab Receiving Bay' }),
    ev({ caseId: 'CASE-003', evidenceId: 'EVD-003', eventType: 'EXAMINATION', timestamp: '2026-06-21T16:00:00Z', performedBy: 'Analyst J. Farrow', department: 'Toolmark Unit', location: 'Regional Forensic Lab', notes: 'Examination performed after backlog delay' }),
    ev({ caseId: 'CASE-003', evidenceId: 'EVD-003', eventType: 'REPORT', timestamp: '2026-06-22T10:00:00Z', performedBy: 'Analyst J. Farrow', department: 'Toolmark Unit', location: 'Regional Forensic Lab', notes: 'Report #RPT-1219 finalized' }),
    ev({ caseId: 'CASE-003', evidenceId: 'EVD-003', eventType: 'CLOSURE', timestamp: '2026-06-23T10:00:00Z', performedBy: 'Investigator D. Cho', department: 'Investigations' }),
  ],

  // Scenario 4 — Incomplete transfer metadata.
  'EVD-004': [
    ev({ caseId: 'CASE-004', evidenceId: 'EVD-004', eventType: 'COLLECTION', timestamp: '2026-06-08T11:10:00Z', performedBy: 'Ofc. N. Petrova', department: 'Fraud Division', location: 'Meridian Trading Co. — Office 3', notes: 'Seized under warrant' }),
    ev({ caseId: 'CASE-004', evidenceId: 'EVD-004', eventType: 'REGISTRATION', timestamp: '2026-06-08T12:00:00Z', performedBy: 'Clerk R. Boyd', department: 'Evidence Intake', location: 'Central Evidence Room' }),
    ev({ caseId: 'CASE-004', evidenceId: 'EVD-004', eventType: 'PACKAGING', timestamp: '2026-06-08T13:00:00Z', performedBy: 'Clerk R. Boyd', department: 'Evidence Intake', location: 'Central Evidence Room', notes: 'Boxed — 3 ledger volumes' }),
    ev({ caseId: 'CASE-004', evidenceId: 'EVD-004', eventType: 'STORAGE', timestamp: '2026-06-08T14:00:00Z', performedBy: 'Clerk R. Boyd', department: 'Evidence Intake', location: 'Secure Storage — Shelf D02' }),
    ev({
      caseId: 'CASE-004',
      evidenceId: 'EVD-004',
      eventType: 'TRANSFER',
      timestamp: '2026-06-09T09:00:00Z',
      performedBy: 'Ofc. L. Marsh',
      department: 'Evidence Intake',
      location: '',
      notes: 'Handover to forensic accounting courier',
      documentAvailable: false,
      metadataComplete: false,
    }),
    ev({ caseId: 'CASE-004', evidenceId: 'EVD-004', eventType: 'LAB_RECEIVED', timestamp: '2026-06-09T15:00:00Z', performedBy: 'Tech. C. Odum', department: 'Forensic Accounting Unit', location: 'Lab Receiving Bay' }),
    ev({ caseId: 'CASE-004', evidenceId: 'EVD-004', eventType: 'EXAMINATION', timestamp: '2026-06-10T11:00:00Z', performedBy: 'Analyst F. Guillory', department: 'Forensic Accounting Unit', location: 'Regional Forensic Lab', notes: 'Ledger entries cross-referenced' }),
    ev({ caseId: 'CASE-004', evidenceId: 'EVD-004', eventType: 'REPORT', timestamp: '2026-06-11T10:00:00Z', performedBy: 'Analyst F. Guillory', department: 'Forensic Accounting Unit', location: 'Regional Forensic Lab', notes: 'Report #RPT-1233 finalized' }),
    ev({ caseId: 'CASE-004', evidenceId: 'EVD-004', eventType: 'CLOSURE', timestamp: '2026-06-12T10:00:00Z', performedBy: 'Investigator A. Whitfield', department: 'Investigations' }),
  ],

  // Scenario 5 — Report generated before examination (sequence anomaly).
  'EVD-005': [
    ev({ caseId: 'CASE-005', evidenceId: 'EVD-005', eventType: 'COLLECTION', timestamp: '2026-06-10T13:50:00Z', performedBy: 'Ofc. H. Delgado', department: 'Cybercrime Unit', location: 'Meridian Trading Co. — Server Room', notes: 'Server access log exported' }),
    ev({ caseId: 'CASE-005', evidenceId: 'EVD-005', eventType: 'REGISTRATION', timestamp: '2026-06-10T14:30:00Z', performedBy: 'Clerk R. Boyd', department: 'Evidence Intake', location: 'Digital Evidence Vault' }),
    ev({ caseId: 'CASE-005', evidenceId: 'EVD-005', eventType: 'HASH_GENERATION', timestamp: '2026-06-10T15:00:00Z', performedBy: 'Tech. I. Solberg', department: 'Digital Forensics Unit', location: 'Digital Forensics Lab', notes: 'SHA-256 hash recorded' }),
    ev({ caseId: 'CASE-005', evidenceId: 'EVD-005', eventType: 'SECURE_STORAGE', timestamp: '2026-06-10T15:30:00Z', performedBy: 'Tech. I. Solberg', department: 'Digital Forensics Unit', location: 'Encrypted Evidence Server' }),
    ev({ caseId: 'CASE-005', evidenceId: 'EVD-005', eventType: 'TRANSFER', timestamp: '2026-06-11T09:00:00Z', performedBy: 'Tech. I. Solberg', department: 'Digital Forensics Unit', location: 'Transfer to Analysis Workstation', notes: 'Internal transfer, chain logged' }),
    ev({ caseId: 'CASE-005', evidenceId: 'EVD-005', eventType: 'REPORT', timestamp: '2026-06-11T18:00:00Z', performedBy: 'Analyst Q. Ibrahim', department: 'Digital Forensics Unit', location: 'Digital Forensics Lab', notes: 'Report #RPT-1240 drafted' }),
    ev({ caseId: 'CASE-005', evidenceId: 'EVD-005', eventType: 'EXAMINATION', timestamp: '2026-06-12T10:00:00Z', performedBy: 'Analyst Q. Ibrahim', department: 'Digital Forensics Unit', location: 'Digital Forensics Lab', notes: 'Log examination performed after report drafted' }),
    ev({ caseId: 'CASE-005', evidenceId: 'EVD-005', eventType: 'ANALYSIS', timestamp: '2026-06-12T15:00:00Z', performedBy: 'Analyst Q. Ibrahim', department: 'Digital Forensics Unit', location: 'Digital Forensics Lab', notes: 'Access pattern analysis completed' }),
    ev({ caseId: 'CASE-005', evidenceId: 'EVD-005', eventType: 'CLOSURE', timestamp: '2026-06-13T10:00:00Z', performedBy: 'Investigator S. Marchetti', department: 'Investigations' }),
  ],

  // Scenario 6 — Multiple anomalies in one case (missing step + delay + incomplete record).
  'EVD-006': [
    ev({ caseId: 'CASE-006', evidenceId: 'EVD-006', eventType: 'COLLECTION', timestamp: '2026-06-12T14:30:00Z', performedBy: 'Ofc. G. Ferreira', department: 'Patrol Division', location: 'Fenwick Park — North Trail', notes: 'Swab collected at scene' }),
    ev({ caseId: 'CASE-006', evidenceId: 'EVD-006', eventType: 'REGISTRATION', timestamp: '2026-06-12T15:00:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Central Evidence Room' }),
    ev({
      caseId: 'CASE-006',
      evidenceId: 'EVD-006',
      eventType: 'PACKAGING',
      timestamp: '2026-06-12T15:30:00Z',
      performedBy: 'Clerk T. Osei',
      department: 'Evidence Intake',
      location: 'Central Evidence Room',
      notes: '',
      metadataComplete: false,
    }),
    ev({ caseId: 'CASE-006', evidenceId: 'EVD-006', eventType: 'STORAGE', timestamp: '2026-06-12T16:00:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Refrigerated Storage — Unit 2' }),
    ev({ caseId: 'CASE-006', evidenceId: 'EVD-006', eventType: 'TRANSFER', timestamp: '2026-06-13T08:00:00Z', performedBy: 'Ofc. L. Marsh', department: 'Evidence Intake', location: 'Transit to Regional Forensic Lab', notes: 'Transport log #TR-2270' }),
    ev({ caseId: 'CASE-006', evidenceId: 'EVD-006', eventType: 'LAB_RECEIVED', timestamp: '2026-06-15T20:00:00Z', performedBy: 'Tech. S. Aldana', department: 'Regional Forensic Lab', location: 'Lab Receiving Bay', notes: 'Received well past routine intake window' }),
    // No EXAMINATION event recorded.
    ev({ caseId: 'CASE-006', evidenceId: 'EVD-006', eventType: 'REPORT', timestamp: '2026-06-17T10:00:00Z', performedBy: 'Analyst P. Novak', department: 'Biology Unit', location: 'Regional Forensic Lab', notes: 'Report #RPT-1258 finalized' }),
    ev({ caseId: 'CASE-006', evidenceId: 'EVD-006', eventType: 'CLOSURE', timestamp: '2026-06-18T10:00:00Z', performedBy: 'Investigator D. Cho', department: 'Investigations' }),
  ],

  // Normal, closed case — additional list realism.
  'EVD-007': [
    ev({ caseId: 'CASE-007', evidenceId: 'EVD-007', eventType: 'COLLECTION', timestamp: '2026-05-18T08:15:00Z', performedBy: 'Ofc. R. Nakamura', department: 'Patrol Division', location: 'Oakridge Commercial Unit 4', notes: 'Recovered near loading dock' }),
    ev({ caseId: 'CASE-007', evidenceId: 'EVD-007', eventType: 'REGISTRATION', timestamp: '2026-05-18T09:00:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Central Evidence Room' }),
    ev({ caseId: 'CASE-007', evidenceId: 'EVD-007', eventType: 'PACKAGING', timestamp: '2026-05-18T09:45:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Central Evidence Room', notes: 'Sealed in evidence bag #3390' }),
    ev({ caseId: 'CASE-007', evidenceId: 'EVD-007', eventType: 'STORAGE', timestamp: '2026-05-18T10:30:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Secure Storage — Shelf B03' }),
    ev({ caseId: 'CASE-007', evidenceId: 'EVD-007', eventType: 'TRANSFER', timestamp: '2026-05-19T09:00:00Z', performedBy: 'Ofc. L. Marsh', department: 'Evidence Intake', location: 'Transit to Regional Forensic Lab', notes: 'Transport log #TR-2101' }),
    ev({ caseId: 'CASE-007', evidenceId: 'EVD-007', eventType: 'LAB_RECEIVED', timestamp: '2026-05-19T14:00:00Z', performedBy: 'Tech. S. Aldana', department: 'Regional Forensic Lab', location: 'Lab Receiving Bay' }),
    ev({ caseId: 'CASE-007', evidenceId: 'EVD-007', eventType: 'EXAMINATION', timestamp: '2026-05-20T09:00:00Z', performedBy: 'Analyst J. Farrow', department: 'Toolmark Unit', location: 'Regional Forensic Lab', notes: 'Toolmark comparison performed' }),
    ev({ caseId: 'CASE-007', evidenceId: 'EVD-007', eventType: 'REPORT', timestamp: '2026-05-21T09:00:00Z', performedBy: 'Analyst J. Farrow', department: 'Toolmark Unit', location: 'Regional Forensic Lab', notes: 'Report #RPT-1050 finalized' }),
    ev({ caseId: 'CASE-007', evidenceId: 'EVD-007', eventType: 'CLOSURE', timestamp: '2026-05-22T09:00:00Z', performedBy: 'Investigator D. Cho', department: 'Investigations' }),
  ],

  // Minor incomplete record only — LOW/MEDIUM severity example.
  'EVD-008': [
    ev({ caseId: 'CASE-008', evidenceId: 'EVD-008', eventType: 'COLLECTION', timestamp: '2026-06-14T09:10:00Z', performedBy: 'Ofc. N. Petrova', department: 'Fraud Division', location: 'Tenant Residence — Unit 12B', notes: 'Lease document handed over voluntarily' }),
    ev({ caseId: 'CASE-008', evidenceId: 'EVD-008', eventType: 'REGISTRATION', timestamp: '2026-06-14T10:00:00Z', performedBy: 'Clerk R. Boyd', department: 'Evidence Intake', location: 'Central Evidence Room' }),
    ev({ caseId: 'CASE-008', evidenceId: 'EVD-008', eventType: 'STORAGE', timestamp: '2026-06-14T11:00:00Z', performedBy: 'Clerk R. Boyd', department: 'Evidence Intake', location: 'Document Storage — Cabinet 7' }),
    ev({
      caseId: 'CASE-008',
      evidenceId: 'EVD-008',
      eventType: 'TRANSFER',
      timestamp: '2026-06-15T09:00:00Z',
      performedBy: 'Ofc. L. Marsh',
      department: 'Evidence Intake',
      location: 'Transit to Questioned Documents Unit',
      notes: 'Supporting transfer form not attached',
      documentAvailable: false,
      metadataComplete: false,
    }),
    ev({ caseId: 'CASE-008', evidenceId: 'EVD-008', eventType: 'EXAMINATION', timestamp: '2026-06-15T15:00:00Z', performedBy: 'Analyst V. Kowalski', department: 'Questioned Documents Unit', location: 'Document Examination Lab', notes: 'Signature comparison performed' }),
    ev({ caseId: 'CASE-008', evidenceId: 'EVD-008', eventType: 'REPORT', timestamp: '2026-06-16T10:00:00Z', performedBy: 'Analyst V. Kowalski', department: 'Questioned Documents Unit', location: 'Document Examination Lab', notes: 'Report #RPT-1265 finalized' }),
    ev({ caseId: 'CASE-008', evidenceId: 'EVD-008', eventType: 'CLOSURE', timestamp: '2026-06-17T10:00:00Z', performedBy: 'Investigator A. Whitfield', department: 'Investigations' }),
  ],

  // Normal, closed case — additional list realism.
  'EVD-009': [
    ev({ caseId: 'CASE-009', evidenceId: 'EVD-009', eventType: 'COLLECTION', timestamp: '2026-05-22T07:40:00Z', performedBy: 'Ofc. K. Bianchi', department: 'Patrol Division', location: 'Route 9 Roadside Checkpoint', notes: 'Sealed sample recovered' }),
    ev({ caseId: 'CASE-009', evidenceId: 'EVD-009', eventType: 'REGISTRATION', timestamp: '2026-05-22T08:20:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Central Evidence Room' }),
    ev({ caseId: 'CASE-009', evidenceId: 'EVD-009', eventType: 'PACKAGING', timestamp: '2026-05-22T09:00:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Central Evidence Room', notes: 'Sealed in evidence bag #3402' }),
    ev({ caseId: 'CASE-009', evidenceId: 'EVD-009', eventType: 'STORAGE', timestamp: '2026-05-22T09:45:00Z', performedBy: 'Clerk T. Osei', department: 'Evidence Intake', location: 'Secure Storage — Shelf A15' }),
    ev({ caseId: 'CASE-009', evidenceId: 'EVD-009', eventType: 'TRANSFER', timestamp: '2026-05-23T09:00:00Z', performedBy: 'Ofc. L. Marsh', department: 'Evidence Intake', location: 'Transit to Regional Forensic Lab', notes: 'Transport log #TR-2112' }),
    ev({ caseId: 'CASE-009', evidenceId: 'EVD-009', eventType: 'LAB_RECEIVED', timestamp: '2026-05-23T14:00:00Z', performedBy: 'Tech. S. Aldana', department: 'Regional Forensic Lab', location: 'Lab Receiving Bay' }),
    ev({ caseId: 'CASE-009', evidenceId: 'EVD-009', eventType: 'EXAMINATION', timestamp: '2026-05-24T10:00:00Z', performedBy: 'Analyst F. Guillory', department: 'Chemistry Unit', location: 'Regional Forensic Lab', notes: 'Substance analysis performed' }),
    ev({ caseId: 'CASE-009', evidenceId: 'EVD-009', eventType: 'REPORT', timestamp: '2026-05-25T09:00:00Z', performedBy: 'Analyst F. Guillory', department: 'Chemistry Unit', location: 'Regional Forensic Lab', notes: 'Report #RPT-1062 finalized' }),
    ev({ caseId: 'CASE-009', evidenceId: 'EVD-009', eventType: 'CLOSURE', timestamp: '2026-05-26T09:00:00Z', performedBy: 'Investigator D. Cho', department: 'Investigations' }),
  ],

  // No single rule threshold breached, but every transition lands suspiciously
  // close to its configured maximum — a pattern only the ML detector flags.
  'EVD-010': [
    ev({ caseId: 'CASE-010', evidenceId: 'EVD-010', eventType: 'COLLECTION', timestamp: '2026-06-16T10:10:00Z', performedBy: 'Ofc. H. Delgado', department: 'Cybercrime Unit', location: 'Workplace — IT Office', notes: 'Laptop seized under consent form' }),
    ev({ caseId: 'CASE-010', evidenceId: 'EVD-010', eventType: 'REGISTRATION', timestamp: '2026-06-16T15:50:00Z', performedBy: 'Clerk R. Boyd', department: 'Evidence Intake', location: 'Digital Evidence Vault' }),
    ev({ caseId: 'CASE-010', evidenceId: 'EVD-010', eventType: 'HASH_GENERATION', timestamp: '2026-06-16T19:30:00Z', performedBy: 'Tech. I. Solberg', department: 'Digital Forensics Unit', location: 'Digital Forensics Lab', notes: 'SHA-256 hash recorded' }),
    ev({ caseId: 'CASE-010', evidenceId: 'EVD-010', eventType: 'SECURE_STORAGE', timestamp: '2026-06-17T07:00:00Z', performedBy: 'Tech. I. Solberg', department: 'Digital Forensics Unit', location: 'Encrypted Evidence Server' }),
    ev({ caseId: 'CASE-010', evidenceId: 'EVD-010', eventType: 'TRANSFER', timestamp: '2026-06-20T06:30:00Z', performedBy: 'Tech. I. Solberg', department: 'Digital Forensics Unit', location: 'Transfer to Analysis Workstation', notes: 'Internal transfer, chain logged' }),
    ev({ caseId: 'CASE-010', evidenceId: 'EVD-010', eventType: 'EXAMINATION', timestamp: '2026-06-22T06:00:00Z', performedBy: 'Analyst Q. Ibrahim', department: 'Digital Forensics Unit', location: 'Digital Forensics Lab', notes: 'Drive image examined' }),
    ev({ caseId: 'CASE-010', evidenceId: 'EVD-010', eventType: 'ANALYSIS', timestamp: '2026-06-26T05:30:00Z', performedBy: 'Analyst Q. Ibrahim', department: 'Digital Forensics Unit', location: 'Digital Forensics Lab', notes: 'File activity analysis completed' }),
    ev({ caseId: 'CASE-010', evidenceId: 'EVD-010', eventType: 'REPORT', timestamp: '2026-06-30T05:00:00Z', performedBy: 'Analyst Q. Ibrahim', department: 'Digital Forensics Unit', location: 'Digital Forensics Lab', notes: 'Report #RPT-1290 finalized' }),
    ev({ caseId: 'CASE-010', evidenceId: 'EVD-010', eventType: 'CLOSURE', timestamp: '2026-07-06T00:00:00Z', performedBy: 'Investigator S. Marchetti', department: 'Investigations' }),
  ],
};

export function getEventsForEvidence(evidenceId) {
  return mockEvents[evidenceId] || [];
}
