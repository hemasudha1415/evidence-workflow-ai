import './BarBreakdown.css';

// items: [{ label, value, tone }] — tone matches the Badge tone system so
// chart colors stay consistent with badges elsewhere in the app.
export default function BarBreakdown({ items, title }) {
  const max = Math.max(1, ...items.map((i) => i.value));

  return (
    <div className="bar-breakdown">
      {title ? <span className="eyebrow">{title}</span> : null}
      <ul className="bar-breakdown__list">
        {items.map((item) => (
          <li key={item.label} className="bar-breakdown__row">
            <span className="bar-breakdown__label">{item.label}</span>
            <div className="bar-breakdown__track">
              <div
                className={`bar-breakdown__fill bar-breakdown__fill--${item.tone || 'neutral'}`}
                style={{ width: `${(item.value / max) * 100}%` }}
              />
            </div>
            <span className="bar-breakdown__value mono">{item.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
