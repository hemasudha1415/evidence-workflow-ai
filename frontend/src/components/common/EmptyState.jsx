import './EmptyState.css';

export default function EmptyState({ title, description, icon = '◇' }) {
  return (
    <div className="empty-state">
      <div className="empty-state__icon" aria-hidden="true">{icon}</div>
      <h3 className="empty-state__title">{title}</h3>
      {description ? <p className="empty-state__description">{description}</p> : null}
    </div>
  );
}
