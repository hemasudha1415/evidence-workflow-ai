import { STEP_LABELS } from '../../constants/workflowSteps.js';
import { STEP_STATUS, STEP_STATUS_LABELS, ANOMALY_TYPE_LABELS } from '../../constants/anomalyTypes.js';
import { formatDateTime } from '../../utils/formatters.js';
import './WorkflowTimeline.css';

const GLYPH_BY_STATUS = {
  [STEP_STATUS.COMPLETED]: '●',
  [STEP_STATUS.MISSING]: '○',
  [STEP_STATUS.DELAYED]: '▲',
  [STEP_STATUS.INCOMPLETE]: '◐',
  [STEP_STATUS.OUT_OF_SEQUENCE]: '◆',
};

// A step "breaks the chain" (dashed connector, not solid) when it did not
// complete cleanly — this is the component's signature visual: the reader
// can see exactly where the recorded chain of events stops behaving as
// expected, without reading a single word.
const BREAKS_CHAIN = new Set([
  STEP_STATUS.MISSING,
  STEP_STATUS.DELAYED,
  STEP_STATUS.OUT_OF_SEQUENCE,
]);

export default function WorkflowTimeline({ steps }) {
  return (
    <ol className="wf-timeline" aria-label="Evidence workflow timeline">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        const breaksChain = BREAKS_CHAIN.has(step.status);

        return (
          <li key={step.stepId} className="wf-timeline__row">
            <div className="wf-timeline__time mono">
              {step.event ? (
                <>
                  <div>{formatDateTime(step.event.timestamp).split(',')[0]}</div>
                  <div className="wf-timeline__time-secondary">
                    {formatDateTime(step.event.timestamp).split(',').slice(1).join(',').trim()}
                  </div>
                </>
              ) : (
                <span className="wf-timeline__time-empty">not recorded</span>
              )}
            </div>

            <div className="wf-timeline__rail">
              <span
                className={`wf-timeline__glyph wf-timeline__glyph--${step.status.toLowerCase()}`}
                aria-hidden="true"
              >
                {GLYPH_BY_STATUS[step.status]}
              </span>
              {!isLast ? (
                <span
                  className={`wf-timeline__connector${breaksChain ? ' wf-timeline__connector--break' : ''}`}
                  aria-hidden="true"
                />
              ) : null}
            </div>

            <div className="wf-timeline__content">
              <div className="wf-timeline__heading">
                <span className="wf-timeline__step-label">{STEP_LABELS[step.stepId] || step.stepId}</span>
                <span className={`wf-timeline__status-tag wf-timeline__status-tag--${step.status.toLowerCase()}`}>
                  {STEP_STATUS_LABELS[step.status]}
                </span>
              </div>

              {step.event ? (
                <div className="wf-timeline__meta">
                  {step.event.performedBy ? <span>{step.event.performedBy}</span> : null}
                  {step.event.department ? <span>{step.event.department}</span> : null}
                  {step.event.location ? <span>{step.event.location}</span> : null}
                </div>
              ) : (
                <p className="wf-timeline__missing-note">
                  Expected event not recorded. No {STEP_LABELS[step.stepId]?.toLowerCase() || step.stepId} record
                  exists for this evidence item.
                </p>
              )}

              {step.event?.notes ? <p className="wf-timeline__notes">{step.event.notes}</p> : null}

              {step.anomalies.length > 0 ? (
                <ul className="wf-timeline__anomaly-tags">
                  {step.anomalies.map((a) => (
                    <li key={a.id}>{ANOMALY_TYPE_LABELS[a.anomalyType]}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
