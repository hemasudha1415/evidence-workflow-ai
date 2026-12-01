import './Badge.css';

// tone maps to a token pair defined in tokens.css: ok / warn / critical /
// sequence / neutral / brass. Kept generic so severity, review-status, and
// anomaly-type badges can all share one implementation.
export default function Badge({ children, tone = 'neutral', icon = null, size = 'md' }) {
  return (
    <span className={`badge badge--${tone} badge--${size}`}>
      {icon ? <span className="badge__icon" aria-hidden="true">{icon}</span> : null}
      <span>{children}</span>
    </span>
  );
}
