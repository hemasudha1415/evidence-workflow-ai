import { STEP_LABELS } from '../../constants/workflowSteps.js';
import './ExpectedVsActual.css';

export default function ExpectedVsActual({ expectedSequence, actualSequence, anomalies }) {
  const actualSet = new Set(actualSequence);
  const missingSteps = expectedSequence.filter((s) => !actualSet.has(s));
  const outOfSequenceSteps = new Set(
    anomalies.filter((a) => a.anomalyType === 'SEQUENCE_ANOMALY').flatMap((a) => a.relatedStepIds || [])
  );

  return (
    <div className="expected-actual">
      <div className="expected-actual__column">
        <span className="eyebrow">Expected workflow</span>
        <div className="expected-actual__chips">
          {expectedSequence.map((stepId, index) => (
            <span key={stepId} className="expected-actual__chip-wrap">
              {index > 0 ? <span className="expected-actual__arrow" aria-hidden="true">→</span> : null}
              <span
                className={`expected-actual__chip${missingSteps.includes(stepId) ? ' expected-actual__chip--ghost' : ''}`}
              >
                {STEP_LABELS[stepId] || stepId}
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="expected-actual__column">
        <span className="eyebrow">Actual recorded workflow</span>
        <div className="expected-actual__chips">
          {actualSequence.map((stepId, index) => (
            <span key={`${stepId}-${index}`} className="expected-actual__chip-wrap">
              {index > 0 ? <span className="expected-actual__arrow" aria-hidden="true">→</span> : null}
              <span
                className={`expected-actual__chip${outOfSequenceSteps.has(stepId) ? ' expected-actual__chip--flagged' : ''}`}
              >
                {STEP_LABELS[stepId] || stepId}
              </span>
            </span>
          ))}
        </div>
      </div>

      {missingSteps.length > 0 ? (
        <div className="expected-actual__callout expected-actual__callout--missing">
          <span className="eyebrow">Missing step{missingSteps.length > 1 ? 's' : ''}</span>
          <p>{missingSteps.map((s) => STEP_LABELS[s] || s).join(', ')}</p>
        </div>
      ) : null}
    </div>
  );
}
