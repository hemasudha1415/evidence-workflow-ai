import { apiClient } from './client.js';
import { USE_MOCK, mockDelay } from '../config.js';
import { mockAnalysisResults, getAllAnomalies } from '../../data/mockAnomalies.js';
import { mapAnomaly, mapReviewStatusToBackend, toReviewPayload } from './mappers.js';

export async function listAnomalies({ anomalyType, severity, reviewStatus } = {}) {
  if (USE_MOCK) {
    let results = getAllAnomalies();
    if (anomalyType && anomalyType !== 'ALL') results = results.filter((a) => a.anomalyType === anomalyType);
    if (severity && severity !== 'ALL') results = results.filter((a) => a.severity === severity);
    if (reviewStatus && reviewStatus !== 'ALL') results = results.filter((a) => a.reviewStatus === reviewStatus);
    return mockDelay(results);
  }
  const params = new URLSearchParams();
  // anomalyType arrives in frontend vocabulary (e.g. SEQUENCE_ANOMALY);
  // translate back to the backend's WRONG_SEQUENCE before sending.
  const BACKEND_ANOMALY_TYPE = { SEQUENCE_ANOMALY: 'WRONG_SEQUENCE' };
  if (anomalyType && anomalyType !== 'ALL') {
    params.set('anomaly_type', BACKEND_ANOMALY_TYPE[anomalyType] || anomalyType);
  }
  if (severity && severity !== 'ALL') params.set('severity', severity);
  if (reviewStatus && reviewStatus !== 'ALL') params.set('review_status', mapReviewStatusToBackend(reviewStatus));
  const qs = params.toString();
  const raw = await apiClient.get(`/anomalies${qs ? `?${qs}` : ''}`);
  return (raw || []).map(mapAnomaly);
}

// FR-038/FR-039: investigator marks an anomaly reviewed/confirmed/false-positive.
export async function updateAnomalyReview(anomalyId, { reviewStatus, reviewedBy, note }) {
  if (USE_MOCK) {
    for (const result of Object.values(mockAnalysisResults)) {
      const found = result.anomalies.find((a) => a.id === anomalyId);
      if (found) {
        found.reviewStatus = reviewStatus;
        found.reviewedBy = reviewedBy || 'Current User';
        found.reviewedAt = new Date().toISOString();
        found.reviewNote = note || found.reviewNote || '';
        return mockDelay({ ...found });
      }
    }
    return mockDelay(null);
  }
  const raw = await apiClient.patch(`/anomalies/${anomalyId}/review`, toReviewPayload({ reviewStatus, reviewedBy, note }));
  return mapAnomaly(raw);
}
