import Badge from '../common/Badge.jsx';
import { ANOMALY_TYPE_LABELS } from '../../constants/anomalyTypes.js';

const TONE_BY_TYPE = {
  MISSING_STEP: 'critical',
  DELAY: 'high',
  INCOMPLETE_RECORD: 'warn',
  SEQUENCE_ANOMALY: 'sequence',
  ML_ANOMALY: 'brass',
  OTHER: 'neutral',
};

export default function AnomalyTypeBadge({ type, size = 'md' }) {
  return (
    <Badge tone={TONE_BY_TYPE[type] || 'neutral'} size={size}>
      {ANOMALY_TYPE_LABELS[type] || type}
    </Badge>
  );
}
