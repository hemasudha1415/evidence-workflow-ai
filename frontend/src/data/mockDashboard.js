import { mockCases } from './mockCases.js';
import { mockEvidence } from './mockEvidence.js';
import { mockAnalysisResults } from './mockAnomalies.js';
import { SEVERITY } from '../constants/severity.js';
import { ANOMALY_TYPES } from '../constants/anomalyTypes.js';

// Mock response shape for GET /dashboard/stats. In the real system this is
// computed server-side from stored Anomaly records (PRD Section 23.1); here
// it is derived once from the mock analysis results so the dashboard and the
// case list can never disagree with each other.
export function getDashboardStats() {
  const evidenceResults = Object.values(mockAnalysisResults);

  const totalCases = mockCases.length;
  const totalEvidence = mockEvidence.length;

  const normalEvidence = evidenceResults.filter((r) => r.anomalies.length === 0).length;
  const anomalousEvidence = evidenceResults.filter((r) => r.anomalies.length > 0).length;
  const highOrCriticalEvidence = evidenceResults.filter(
    (r) => r.severity === SEVERITY.HIGH || r.severity === SEVERITY.CRITICAL
  ).length;

  const anomalyTypeCounts = Object.fromEntries(Object.values(ANOMALY_TYPES).map((t) => [t, 0]));
  const severityCounts = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };

  evidenceResults.forEach((result) => {
    severityCounts[result.severity] = (severityCounts[result.severity] || 0) + 1;
    result.anomalies.forEach((a) => {
      anomalyTypeCounts[a.anomalyType] = (anomalyTypeCounts[a.anomalyType] || 0) + 1;
    });
  });

  const evidenceTypeBreakdown = {};
  mockEvidence.forEach((e) => {
    const result = mockAnalysisResults[e.id];
    if (!evidenceTypeBreakdown[e.evidenceType]) {
      evidenceTypeBreakdown[e.evidenceType] = { total: 0, anomalous: 0 };
    }
    evidenceTypeBreakdown[e.evidenceType].total += 1;
    if (result && result.anomalies.length > 0) {
      evidenceTypeBreakdown[e.evidenceType].anomalous += 1;
    }
  });

  return {
    totalCases,
    totalEvidence,
    normalEvidence,
    anomalousEvidence,
    highOrCriticalEvidence,
    anomalyTypeCounts,
    severityCounts,
    evidenceTypeBreakdown,
  };
}
