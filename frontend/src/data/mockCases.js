// Mock response shape for GET /cases. Mirrors the Case entity in PRD
// Section 15.1. All identifiers, names, and narrative details below are
// synthetic — no real investigation data is used anywhere in this prototype.

export const mockCases = [
  {
    id: 'CASE-001',
    title: 'Residential Burglary — Birchwood Lane',
    caseType: 'Theft',
    status: 'OPEN',
    createdAt: '2026-06-02T08:00:00Z',
    evidenceIds: ['EVD-001'],
  },
  {
    id: 'CASE-002',
    title: 'Assault Investigation — Elmfield District',
    caseType: 'Assault',
    status: 'OPEN',
    createdAt: '2026-06-04T09:15:00Z',
    evidenceIds: ['EVD-002'],
  },
  {
    id: 'CASE-003',
    title: 'Vehicle Theft — Harbor Road',
    caseType: 'Theft',
    status: 'OPEN',
    createdAt: '2026-06-06T10:30:00Z',
    evidenceIds: ['EVD-003'],
  },
  {
    id: 'CASE-004',
    title: 'Fraud Inquiry — Meridian Trading Co.',
    caseType: 'Fraud',
    status: 'OPEN',
    createdAt: '2026-06-08T11:00:00Z',
    evidenceIds: ['EVD-004'],
  },
  {
    id: 'CASE-005',
    title: 'Cybercrime Referral — Unauthorized Access',
    caseType: 'Cybercrime',
    status: 'OPEN',
    createdAt: '2026-06-10T13:45:00Z',
    evidenceIds: ['EVD-005'],
  },
  {
    id: 'CASE-006',
    title: 'Assault Investigation — Fenwick Park',
    caseType: 'Assault',
    status: 'OPEN',
    createdAt: '2026-06-12T14:20:00Z',
    evidenceIds: ['EVD-006'],
  },
  {
    id: 'CASE-007',
    title: 'Burglary — Oakridge Commercial Unit 4',
    caseType: 'Theft',
    status: 'CLOSED',
    createdAt: '2026-05-18T08:00:00Z',
    evidenceIds: ['EVD-007'],
  },
  {
    id: 'CASE-008',
    title: 'Document Forgery Referral — Lease Agreement',
    caseType: 'Fraud',
    status: 'OPEN',
    createdAt: '2026-06-14T09:00:00Z',
    evidenceIds: ['EVD-008'],
  },
  {
    id: 'CASE-009',
    title: 'Narcotics Referral — Roadside Stop',
    caseType: 'Narcotics',
    status: 'CLOSED',
    createdAt: '2026-05-22T07:30:00Z',
    evidenceIds: ['EVD-009'],
  },
  {
    id: 'CASE-010',
    title: 'Digital Device Seizure — Workplace Dispute',
    caseType: 'Cybercrime',
    status: 'OPEN',
    createdAt: '2026-06-16T10:00:00Z',
    evidenceIds: ['EVD-010'],
  },
];

export function getCaseById(caseId) {
  return mockCases.find((c) => c.id === caseId) || null;
}
