import SearchInput from '../common/SearchInput.jsx';
import './CaseFilters.css';

export default function CaseFilters({ filters, onChange }) {
  return (
    <div className="case-filters">
      <SearchInput
        value={filters.search}
        onChange={(value) => onChange({ ...filters, search: value })}
        placeholder="Search by case ID or title…"
        label="Search cases"
      />
      <label className="case-filters__select">
        <span className="visually-hidden">Filter by status</span>
        <select value={filters.status} onChange={(e) => onChange({ ...filters, status: e.target.value })}>
          <option value="ALL">All statuses</option>
          <option value="OPEN">Open</option>
          <option value="CLOSED">Closed</option>
        </select>
      </label>
      <label className="case-filters__select">
        <span className="visually-hidden">Filter by severity</span>
        <select value={filters.severity} onChange={(e) => onChange({ ...filters, severity: e.target.value })}>
          <option value="ALL">All severities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="CRITICAL">Critical</option>
        </select>
      </label>
    </div>
  );
}
