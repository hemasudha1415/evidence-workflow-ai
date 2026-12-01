// Mock response shape for GET /evidence/{id} and evidence lists nested under
// a case. Mirrors the Evidence entity in PRD Section 15.2.

export const mockEvidence = [
  {
    id: 'EVD-001',
    caseId: 'CASE-001',
    evidenceType: 'PHYSICAL',
    description: 'Pry bar recovered from rear entry point',
    workflowTemplateId: 'WF-PHYSICAL-V2',
    createdAt: '2026-06-02T08:10:00Z',
  },
  {
    id: 'EVD-002',
    caseId: 'CASE-002',
    evidenceType: 'PHYSICAL',
    description: 'Clothing item recovered from complainant',
    workflowTemplateId: 'WF-PHYSICAL-V2',
    createdAt: '2026-06-04T09:20:00Z',
  },
  {
    id: 'EVD-003',
    caseId: 'CASE-003',
    evidenceType: 'PHYSICAL',
    description: 'Ignition lock cylinder removed from vehicle',
    workflowTemplateId: 'WF-PHYSICAL-V2',
    createdAt: '2026-06-06T10:40:00Z',
  },
  {
    id: 'EVD-004',
    caseId: 'CASE-004',
    evidenceType: 'PHYSICAL',
    description: 'Financial ledger — 3 volumes, seized from office',
    workflowTemplateId: 'WF-PHYSICAL-V2',
    createdAt: '2026-06-08T11:10:00Z',
  },
  {
    id: 'EVD-005',
    caseId: 'CASE-005',
    evidenceType: 'DIGITAL',
    description: 'Server access log export (.evtx, 480 MB)',
    workflowTemplateId: 'WF-DIGITAL-V1',
    createdAt: '2026-06-10T13:50:00Z',
  },
  {
    id: 'EVD-006',
    caseId: 'CASE-006',
    evidenceType: 'BIOLOGICAL',
    description: 'Trace sample swab from scene',
    workflowTemplateId: 'WF-BIOLOGICAL-V1',
    createdAt: '2026-06-12T14:30:00Z',
  },
  {
    id: 'EVD-007',
    caseId: 'CASE-007',
    evidenceType: 'PHYSICAL',
    description: 'Bolt cutters recovered near loading dock',
    workflowTemplateId: 'WF-PHYSICAL-V2',
    createdAt: '2026-05-18T08:15:00Z',
  },
  {
    id: 'EVD-008',
    caseId: 'CASE-008',
    evidenceType: 'DOCUMENT',
    description: 'Signed lease agreement, pages 1–6',
    workflowTemplateId: 'WF-DOCUMENT-V1',
    createdAt: '2026-06-14T09:10:00Z',
  },
  {
    id: 'EVD-009',
    caseId: 'CASE-009',
    evidenceType: 'PHYSICAL',
    description: 'Sealed sample bag recovered during roadside stop',
    workflowTemplateId: 'WF-PHYSICAL-V2',
    createdAt: '2026-05-22T07:40:00Z',
  },
  {
    id: 'EVD-010',
    caseId: 'CASE-010',
    evidenceType: 'DIGITAL',
    description: 'Work laptop — imaged drive',
    workflowTemplateId: 'WF-DIGITAL-V1',
    createdAt: '2026-06-16T10:10:00Z',
  },
];

export function getEvidenceById(evidenceId) {
  return mockEvidence.find((e) => e.id === evidenceId) || null;
}

export function getEvidenceForCase(caseId) {
  return mockEvidence.filter((e) => e.caseId === caseId);
}
