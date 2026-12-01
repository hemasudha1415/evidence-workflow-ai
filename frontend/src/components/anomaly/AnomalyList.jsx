import AnomalyCard from './AnomalyCard.jsx';
import EmptyState from '../common/EmptyState.jsx';

export default function AnomalyList({ anomalies, events = [], onReview, showEvidenceLink = false }) {
  if (!anomalies || anomalies.length === 0) {
    return (
      <EmptyState
        icon="✓"
        title="No anomalies detected"
        description="This evidence item's recorded workflow conforms to the expected sequence, timing, and completeness checks."
      />
    );
  }

  return (
    <div className="anomaly-list">
      {anomalies.map((a) => (
        <div key={a.id} style={{ marginBottom: 16 }}>
          <AnomalyCard anomaly={a} events={events} onReview={onReview} showEvidenceLink={showEvidenceLink} />
        </div>
      ))}
    </div>
  );
}
