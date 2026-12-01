import Badge from './Badge.jsx';

const TONE_BY_SEVERITY = {
  LOW: 'ok',
  MEDIUM: 'warn',
  HIGH: 'high',
  CRITICAL: 'critical',
};

const LABEL_BY_SEVERITY = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  CRITICAL: 'Critical',
};

export default function SeverityBadge({ severity, size = 'md' }) {
  return (
    <Badge tone={TONE_BY_SEVERITY[severity] || 'neutral'} size={size}>
      {LABEL_BY_SEVERITY[severity] || severity}
    </Badge>
  );
}
