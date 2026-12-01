import './StatCard.css';

export default function StatCard({ label, value, tone = 'neutral', hint }) {
  return (
    <div className={`stat-card stat-card--${tone}`}>
      <span className="stat-card__label eyebrow">{label}</span>
      <span className="stat-card__value mono">{value}</span>
      {hint ? <span className="stat-card__hint">{hint}</span> : null}
    </div>
  );
}
