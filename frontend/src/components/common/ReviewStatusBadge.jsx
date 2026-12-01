import Badge from './Badge.jsx';
import { REVIEW_STATUS_LABELS } from '../../constants/severity.js';

const TONE_BY_STATUS = {
  UNREVIEWED: 'warn',
  REVIEWED: 'sequence',
  CONFIRMED_GAP: 'critical',
  FALSE_POSITIVE: 'ok',
};

export default function ReviewStatusBadge({ status, size = 'sm' }) {
  return (
    <Badge tone={TONE_BY_STATUS[status] || 'neutral'} size={size}>
      {REVIEW_STATUS_LABELS[status] || status}
    </Badge>
  );
}
