import { Link } from 'react-router-dom';
import CaseStatusBadge from './CaseStatusBadge.jsx';
import SeverityBadge from '../common/SeverityBadge.jsx';
import EmptyState from '../common/EmptyState.jsx';
import { formatDate } from '../../utils/formatters.js';
import './CaseTable.css';

export default function CaseTable({ cases }) {
  if (!cases || cases.length === 0) {
    return <EmptyState title="No cases match these filters" description="Try adjusting the search term, status, or severity filter." />;
  }

  return (
    <div className="case-table card">
      <table>
        <thead>
          <tr>
            <th>Case</th>
            <th>Type</th>
            <th>Status</th>
            <th>Evidence</th>
            <th>Highest severity</th>
            <th>Score</th>
            <th>Opened</th>
          </tr>
        </thead>
        <tbody>
          {cases.map((c) => (
            <tr key={c.id}>
              <td>
                <Link to={`/cases/${c.id}`} className="case-table__title-link">
                  <span className="mono case-table__id">{c.id}</span>
                  <span className="case-table__title">{c.title}</span>
                </Link>
              </td>
              <td>{c.caseType}</td>
              <td><CaseStatusBadge status={c.status} /></td>
              <td>{c.evidenceCount}</td>
              <td><SeverityBadge severity={c.highestSeverity} size="sm" /></td>
              <td className="mono">{c.highestScore}</td>
              <td>{formatDate(c.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
