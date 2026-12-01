import './ScoreGauge.css';

const TONE_BY_SEVERITY = {
  LOW: 'var(--status-ok)',
  MEDIUM: 'var(--status-warn)',
  HIGH: 'var(--status-high)',
  CRITICAL: 'var(--status-critical)',
};

// Semi-circular gauge, 0–100, drawn as a stroked arc. Deliberately styled
// like a measurement instrument (tick marks + mono numerals) rather than a
// generic dashboard "KPI donut" — the score is explicitly a prototype risk
// indicator, not a percentage of anything.
export default function ScoreGauge({ score, severity, size = 128 }) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 52;
  const circumference = Math.PI * radius; // half circle
  const offset = circumference * (1 - clamped / 100);
  const color = TONE_BY_SEVERITY[severity] || 'var(--text-500)';

  return (
    <div className="score-gauge" style={{ width: size }}>
      <svg viewBox="0 0 140 84" className="score-gauge__svg" role="img" aria-label={`Anomaly score ${clamped} out of 100`}>
        <path
          d="M 14 78 A 56 56 0 0 1 126 78"
          fill="none"
          stroke="var(--line-300)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 14 78 A 56 56 0 0 1 126 78"
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
        {/* tick marks at 0/25/50/75/100 */}
        {[0, 25, 50, 75, 100].map((tick) => {
          const angle = Math.PI - (tick / 100) * Math.PI;
          const x1 = 70 + Math.cos(angle) * 60;
          const y1 = 78 - Math.sin(angle) * 60;
          const x2 = 70 + Math.cos(angle) * 65;
          const y2 = 78 - Math.sin(angle) * 65;
          return <line key={tick} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--text-500)" strokeWidth="1" />;
        })}
      </svg>
      <div className="score-gauge__readout">
        <span className="score-gauge__value mono" style={{ color }}>{clamped}</span>
        <span className="score-gauge__max mono">/100</span>
      </div>
    </div>
  );
}
