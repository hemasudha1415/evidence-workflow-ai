import { useEffect, useMemo, useState } from 'react';
import Topbar from '../layout/Topbar.jsx';
import Breadcrumbs from '../components/common/Breadcrumbs.jsx';
import AnomalyCard from '../components/anomaly/AnomalyCard.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { ANOMALY_TYPE_LABELS } from '../constants/anomalyTypes.js';
import { listAnomalies, updateAnomalyReview } from '../services/api/anomaliesService.js';
import { getTimeline } from '../services/api/eventsService.js';
import './AnomaliesPage.css';

export default function AnomaliesPage() {
  const [filters, setFilters] = useState({ anomalyType: 'ALL', severity: 'ALL', reviewStatus: 'ALL' });
  const [anomalies, setAnomalies] = useState([]);
  const [eventsByEvidence, setEventsByEvidence] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listAnomalies(filters).then(async (results) => {
      if (!active) return;
      setAnomalies(results);
      const uniqueEvidenceIds = [...new Set(results.map((a) => a.evidenceId))];
      const entries = await Promise.all(
        uniqueEvidenceIds.map(async (id) => [id, await getTimeline(id)])
      );
      if (active) {
        setEventsByEvidence(Object.fromEntries(entries));
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [filters]);

  async function handleReview(anomalyId, reviewStatus) {
    await updateAnomalyReview(anomalyId, { reviewStatus, reviewedBy: 'Current User' });
    const results = await listAnomalies(filters);
    setAnomalies(results);
  }

  const counts = useMemo(() => {
    return anomalies.reduce((acc, a) => {
      acc[a.reviewStatus] = (acc[a.reviewStatus] || 0) + 1;
      return acc;
    }, {});
  }, [anomalies]);

  return (
    <>
      <Topbar>
        <Breadcrumbs items={[{ label: 'Anomaly Review' }]} />
      </Topbar>
      <div className="page">
        <div className="page__header">
          <div className="page__title-group">
            <h1>Anomaly Review Queue</h1>
            <p>Every detected workflow anomaly across all cases, in one review list.</p>
          </div>
        </div>

        <div className="anomalies-page__filters">
          <label>
            <span className="visually-hidden">Anomaly type</span>
            <select value={filters.anomalyType} onChange={(e) => setFilters({ ...filters, anomalyType: e.target.value })}>
              <option value="ALL">All anomaly types</option>
              {Object.entries(ANOMALY_TYPE_LABELS).map(([type, label]) => (
                <option key={type} value={type}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="visually-hidden">Severity</span>
            <select value={filters.severity} onChange={(e) => setFilters({ ...filters, severity: e.target.value })}>
              <option value="ALL">All severities</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
          </label>
          <label>
            <span className="visually-hidden">Review status</span>
            <select value={filters.reviewStatus} onChange={(e) => setFilters({ ...filters, reviewStatus: e.target.value })}>
              <option value="ALL">All review statuses</option>
              <option value="UNREVIEWED">Unreviewed</option>
              <option value="REVIEWED">Reviewed</option>
              <option value="CONFIRMED_GAP">Confirmed gap</option>
              <option value="FALSE_POSITIVE">False positive</option>
            </select>
          </label>
          <span className="anomalies-page__count mono">
            {anomalies.length} result{anomalies.length === 1 ? '' : 's'} · {counts.UNREVIEWED || 0} unreviewed
          </span>
        </div>

        {loading ? (
          <p>Loading anomalies…</p>
        ) : anomalies.length === 0 ? (
          <EmptyState title="No anomalies match these filters" />
        ) : (
          anomalies.map((a) => (
            <div key={a.id} style={{ marginBottom: 16 }}>
              <AnomalyCard
                anomaly={a}
                events={eventsByEvidence[a.evidenceId] || []}
                onReview={handleReview}
                showEvidenceLink
              />
            </div>
          ))
        )}
      </div>
    </>
  );
}
