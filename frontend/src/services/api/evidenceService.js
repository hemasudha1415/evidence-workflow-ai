import { apiClient } from './client.js';
import { USE_MOCK, mockDelay } from '../config.js';
import { getEvidenceById, getEvidenceForCase } from '../../data/mockEvidence.js';
import { mockAnalysisResults } from '../../data/mockAnomalies.js';
import { mapEvidence } from './mappers.js';

function withSummary(evidenceRecord) {
  const result = mockAnalysisResults[evidenceRecord.id];
  return {
    ...evidenceRecord,
    score: result ? result.score : 0,
    severity: result ? result.severity : 'LOW',
    anomalyCount: result ? result.anomalies.length : 0,
  };
}

export async function getEvidence(evidenceId) {
  if (USE_MOCK) {
    const record = getEvidenceById(evidenceId);
    return mockDelay(record ? withSummary(record) : null);
  }
  const raw = await apiClient.get(`/evidence/${evidenceId}`);
  return mapEvidence(raw);
}

export async function listEvidenceForCase(caseId) {
  if (USE_MOCK) {
    return mockDelay(getEvidenceForCase(caseId).map(withSummary));
  }
  const raw = await apiClient.get(`/cases/${caseId}/evidence`);
  return (raw || []).map(mapEvidence);
}

export async function createEvidence(payload) {
  if (USE_MOCK) {
    // Prototype note: mock mode does not persist writes.
    return mockDelay({ ...payload, id: `EVD-${Date.now()}` });
  }
  const body = {
    evidence_number: payload.id || payload.evidenceNumber,
    case_id: payload.caseId,
    evidence_type: payload.evidenceType,
    description: payload.description,
  };
  const raw = await apiClient.post('/evidence', body);
  return mapEvidence(raw);
}
