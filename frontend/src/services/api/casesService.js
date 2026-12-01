import { apiClient } from './client.js';
import { USE_MOCK, mockDelay } from '../config.js';
import { mockCases, getCaseById } from '../../data/mockCases.js';
import { getEvidenceForCase } from '../../data/mockEvidence.js';
import { mockAnalysisResults } from '../../data/mockAnomalies.js';
import { mapCase } from './mappers.js';

// Attaches the highest-severity result across a case's evidence items, so
// the case list can show anomaly status without a second round trip. The
// real backend computes/stores this the same way server-side (see
// backend/services/summary_service.py) — mock mode replicates it here.
function withCaseSummary(caseRecord) {
  const evidenceItems = getEvidenceForCase(caseRecord.id);
  const results = evidenceItems.map((e) => mockAnalysisResults[e.id]).filter(Boolean);
  const severityRank = { LOW: 0, MEDIUM: 1, HIGH: 2, CRITICAL: 3 };
  const highest = results.reduce((max, r) => (severityRank[r.severity] > severityRank[max?.severity ?? 'LOW'] ? r : max), null);
  const anomalyCount = results.reduce((sum, r) => sum + r.anomalies.length, 0);

  return {
    ...caseRecord,
    evidenceCount: evidenceItems.length,
    anomalyCount,
    highestSeverity: highest ? highest.severity : 'LOW',
    highestScore: highest ? highest.score : 0,
  };
}

// Frontend filter values (OPEN/CLOSED) -> backend values (ACTIVE/CLOSED).
// There is no case-status editor in the UI today, so only this read-side
// (filter) translation is needed — see FRONTEND_INTEGRATION.md Section 3.
const STATUS_FILTER_TO_BACKEND = { OPEN: 'ACTIVE', CLOSED: 'CLOSED' };

export async function listCases({ search, status, severity } = {}) {
  if (USE_MOCK) {
    let results = mockCases.map(withCaseSummary);
    if (search) {
      const q = search.trim().toLowerCase();
      results = results.filter((c) => c.id.toLowerCase().includes(q) || c.title.toLowerCase().includes(q));
    }
    if (status && status !== 'ALL') {
      results = results.filter((c) => c.status === status);
    }
    if (severity && severity !== 'ALL') {
      results = results.filter((c) => c.highestSeverity === severity);
    }
    return mockDelay(results);
  }
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (status && status !== 'ALL') params.set('status', STATUS_FILTER_TO_BACKEND[status] || status);
  if (severity && severity !== 'ALL') params.set('severity', severity);
  const qs = params.toString();
  const raw = await apiClient.get(`/cases${qs ? `?${qs}` : ''}`);
  return (raw || []).map(mapCase);
}

export async function getCase(caseId) {
  if (USE_MOCK) {
    const record = getCaseById(caseId);
    return mockDelay(record ? withCaseSummary(record) : null);
  }
  const raw = await apiClient.get(`/cases/${caseId}`);
  return mapCase(raw);
}
