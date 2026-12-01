import Badge from '../common/Badge.jsx';

export default function CaseStatusBadge({ status }) {
  return <Badge tone={status === 'OPEN' ? 'sequence' : 'neutral'} size="sm">{status === 'OPEN' ? 'Open' : 'Closed'}</Badge>;
}
