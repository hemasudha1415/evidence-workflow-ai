import { apiClient } from './client.js';
import { USE_MOCK, mockDelay } from '../config.js';
import { getAnalysisForEvidence } from '../../data/mockAnomalies.js';
import { mapAnalysis } from './mappers.js';

export async function getAnalysis(evidenceId) {
  if (USE_MOCK) {
    const result = getAnalysisForEvidence(evidenceId);
    return mockDelay(
      result || {
        evidenceId,
        caseId: null,
        score: 0,
        severity: 'LOW',
        scoreBreakdown: { missingSteps: 0, sequence: 0, delay: 0, incompleteRecords: 0, mlAnomaly: 0 },
        anomalies: [],
      }
    );
  }
  const raw = await apiClient.get(`/evidence/${evidenceId}/analysis`);
  return mapAnalysis(raw);
}

// Triggers (re-)analysis for one or more evidence items. In mock mode this
// simply returns the existing precomputed result, since there is no live
// detection engine on the frontend (PRD: detection results are supplied by
// the backend, never computed in the UI). In live mode this calls the
// backend's real rule-based + ML detection pipeline and persists fresh
// anomalies (POST /analyze, build spec Section 21).
export async function triggerAnalysis(evidenceIds) {
  if (USE_MOCK) {
    const ids = Array.isArray(evidenceIds) ? evidenceIds : [evidenceIds];
    return mockDelay(ids.map((id) => getAnalysisForEvidence(id)).filter(Boolean));
  }
  const ids = Array.isArray(evidenceIds) ? evidenceIds : [evidenceIds];
  const raw = await apiClient.post('/analyze', { evidence_ids: ids });
  return (raw || []).map(mapAnalysis);
}
