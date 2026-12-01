
import { useRole, ROLES, ROLE_LABELS } from '../context/RoleContext.jsx';
import './Topbar.css';

export default function Topbar({ children }) {
  const { role, setRole } = useRole();

  return (
    <header className="topbar">
      <div className="topbar__crumbs">{children}</div>

      <div className="topbar__actions">
        <label className="topbar__role">
          <span className="eyebrow">Viewing as</span>
          <select
            value={role || ''}
            onChange={(e) => setRole(e.target.value)}
            aria-label="Switch role"
          >
            {Object.values(ROLES).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        </label>
      </div>
    </header>
  );
}
