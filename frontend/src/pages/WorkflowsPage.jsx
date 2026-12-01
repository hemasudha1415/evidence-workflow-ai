import { useEffect, useState } from 'react';
import Topbar from '../layout/Topbar.jsx';
import Breadcrumbs from '../components/common/Breadcrumbs.jsx';
import { STEP_LABELS, EVIDENCE_TYPE_LABELS } from '../constants/workflowSteps.js';
import { listWorkflows } from '../services/api/workflowsService.js';
import { formatDurationHours } from '../utils/formatters.js';
import './WorkflowsPage.css';

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listWorkflows().then((data) => {
      setWorkflows(data);
      setLoading(false);
    });
  }, []);

  return (
    <>
      <Topbar>
        <Breadcrumbs items={[{ label: 'Workflow Templates' }]} />
      </Topbar>
      <div className="page">
        <div className="page__header">
          <div className="page__title-group">
            <h1>Workflow Templates</h1>
            <p>
              Configured expected workflows by evidence type. Editing is a backend-integration milestone — this
              prototype view is read-only.
            </p>
          </div>
        </div>

        {loading ? (
          <p>Loading workflow templates…</p>
        ) : (
          <div className="workflows-page__grid">
            {workflows.map((wf) => (
              <div key={wf.id} className="card workflows-page__card">
                <div className="workflows-page__card-header">
                  <span className="eyebrow">{EVIDENCE_TYPE_LABELS[wf.evidenceType] || wf.evidenceType}</span>
                  <span className="mono workflows-page__version">
                    {wf.id} · v{wf.version}
                  </span>
                </div>
                <ol className="workflows-page__steps">
                  {wf.steps
                    .slice()
                    .sort((a, b) => a.orderIndex - b.orderIndex)
                    .map((step) => (
                      <li key={step.stepId}>
                        <div className="workflows-page__step-row">
                          <span className="workflows-page__step-label">{STEP_LABELS[step.stepId] || step.stepId}</span>
                          {!step.isMandatory ? <span className="workflows-page__optional">optional</span> : null}
                        </div>
                        <div className="workflows-page__step-meta">
                          {step.maxDurationFromPreviousHours ? (
                            <span>max {formatDurationHours(step.maxDurationFromPreviousHours)} from previous</span>
                          ) : (
                            <span>no configured max duration</span>
                          )}
                          {step.requiredFields?.length ? (
                            <span>requires: {step.requiredFields.join(', ')}</span>
                          ) : null}
                        </div>
                      </li>
                    ))}
                </ol>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
