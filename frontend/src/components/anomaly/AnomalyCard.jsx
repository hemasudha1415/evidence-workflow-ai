import { Link } from 'react-router-dom';
import AnomalyTypeBadge from './AnomalyTypeBadge.jsx';
import SeverityBadge from '../common/SeverityBadge.jsx';
import ReviewStatusBadge from '../common/ReviewStatusBadge.jsx';
import { useRole } from '../../context/RoleContext.jsx';
import { REVIEW_STATUS } from '../../constants/severity.js';
import { formatDateTime } from '../../utils/formatters.js';
import './AnomalyCard.css';

export default function AnomalyCard({ anomaly, events = [], onReview, showEvidenceLink = false }) {
  const { canReviewAnomalies } = useRole();
  const supportingEvents = events.filter((e) => (anomaly.supportingEventIds || []).includes(e.id));

  return (
    <article className="anomaly-card card">
      <header className="anomaly-card__header">
        <div className="anomaly-card__badges">
          <AnomalyTypeBadge type={anomaly.anomalyType} />
          <SeverityBadge severity={anomaly.severity} />
          <ReviewStatusBadge status={anomaly.reviewStatus} />
        </div>
        <div className="anomaly-card__meta">
          <span className="mono">{anomaly.id}</span>
          {showEvidenceLink ? (
            <Link to={`/evidence/${anomaly.evidenceId}`} className="anomaly-card__evidence-link mono">
              {anomaly.evidenceId}
            </Link>
          ) : null}
        </div>
      </header>

      <dl className="anomaly-card__grid">
        <div>
          <dt>Expected</dt>
          <dd>{anomaly.expected}</dd>
        </div>
        <div>
          <dt>Actual</dt>
          <dd>{anomaly.actual}</dd>
        </div>
      </dl>

      <div className="anomaly-card__section">
        <span className="eyebrow">Why this was flagged</span>
        <p>{anomaly.reasoning}</p>
      </div>

      {anomaly.contributingFeatures ? (
        <div className="anomaly-card__section">
          <span className="eyebrow">Contributing features (ML)</span>
          <ul className="anomaly-card__features">
            {anomaly.contributingFeatures.map((f) => (
              <li key={f.feature}>
                <span className="mono">{f.feature}</span> = <span className="mono">{f.value}</span>
                <span className="anomaly-card__feature-note"> — {f.note}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {supportingEvents.length > 0 ? (
        <div className="anomaly-card__section">
          <span className="eyebrow">Supporting events</span>
          <ul className="anomaly-card__events">
            {supportingEvents.map((e) => (
              <li key={e.id}>
                <span className="mono">{formatDateTime(e.timestamp)}</span> — {e.eventType.replaceAll('_', ' ')}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="anomaly-card__section anomaly-card__action">
        <span className="eyebrow">Suggested review action</span>
        <p>{anomaly.suggestedAction}</p>
      </div>

      {canReviewAnomalies ? (
        <footer className="anomaly-card__footer">
          <span className="eyebrow">Mark as</span>
          <div className="anomaly-card__review-buttons">
            {Object.values(REVIEW_STATUS).map((status) => (
              <button
                key={status}
                type="button"
                className={`anomaly-card__review-btn${anomaly.reviewStatus === status ? ' anomaly-card__review-btn--active' : ''}`}
                onClick={() => onReview && onReview(anomaly.id, status)}
                disabled={anomaly.reviewStatus === status}
              >
                {status.replaceAll('_', ' ').toLowerCase()}
              </button>
            ))}
          </div>
          {anomaly.reviewedBy ? (
            <p className="anomaly-card__reviewed-by">
              Last updated by {anomaly.reviewedBy} · {formatDateTime(anomaly.reviewedAt)}
            </p>
          ) : null}
        </footer>
      ) : null}
    </article>
  );
}
