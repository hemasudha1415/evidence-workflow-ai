
import { NavLink } from 'react-router-dom';
import { useRole, ROLES } from '../context/RoleContext.jsx';
import './Sidebar.css';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: '▤', end: true },
  { to: '/cases', label: 'Cases', icon: '▥' },
];

export default function Sidebar() {
  const { role } = useRole();

  const canReviewAnomalies =
    role === ROLES.INVESTIGATOR ||
    role === ROLES.ADMINISTRATOR;

  const canConfigureWorkflows =
    role === ROLES.ADMINISTRATOR;

  return (
    <aside className="sidebar">
      <div className="sidebar__brand">
        <span className="sidebar__mark" aria-hidden="true">
          ⌗
        </span>
        <div>
          <div className="sidebar__brand-title">
            Evidence Workflow
          </div>
          <div className="sidebar__brand-subtitle">
            Gap Detection
          </div>
        </div>
      </div>

      <nav className="sidebar__nav" aria-label="Primary">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `sidebar__link${isActive ? ' sidebar__link--active' : ''}`
            }
          >
            <span className="sidebar__link-icon" aria-hidden="true">
              {item.icon}
            </span>
            {item.label}
          </NavLink>
        ))}

        {canReviewAnomalies && (
          <NavLink
            to="/anomalies"
            className={({ isActive }) =>
              `sidebar__link${isActive ? ' sidebar__link--active' : ''}`
            }
          >
            <span className="sidebar__link-icon" aria-hidden="true">
              ◈
            </span>
            Anomaly Review
          </NavLink>
        )}

        {canConfigureWorkflows && (
          <NavLink
            to="/workflows"
            className={({ isActive }) =>
              `sidebar__link${isActive ? ' sidebar__link--active' : ''}`
            }
          >
            <span className="sidebar__link-icon" aria-hidden="true">
              ⚙
            </span>
            Workflow Templates
          </NavLink>
        )}
      </nav>

      <div className="sidebar__footer">
        <p>
          Prototype build. Synthetic data only — not connected to any
          real investigation records.
        </p>
      </div>
    </aside>
  );
}
