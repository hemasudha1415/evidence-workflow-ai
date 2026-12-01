import { Link } from 'react-router-dom';
import SeverityBadge from '../common/SeverityBadge.jsx';
import { EVIDENCE_TYPE_LABELS } from '../../constants/workflowSteps.js';
import './EvidenceCard.css';

export default function EvidenceCard({ evidence }) {
  return (
    <Link to={`/evidence/${evidence.id}`} className="evidence-card card">
      <div className="evidence-card__top">
        <span className="mono evidence-card__id">{evidence.id}</span>
        <SeverityBadge severity={evidence.severity} size="sm" />
      </div>
      <p className="evidence-card__description">{evidence.description}</p>
      <div className="evidence-card__footer">
        <span className="evidence-card__type">{EVIDENCE_TYPE_LABELS[evidence.evidenceType] || evidence.evidenceType}</span>
        <span className="evidence-card__anomaly-count">
          {evidence.anomalyCount} anomal{evidence.anomalyCount === 1 ? 'y' : 'ies'}
        </span>
      </div>
    </Link>
  );
}
