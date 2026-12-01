import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Topbar from '../layout/Topbar.jsx';
import Breadcrumbs from '../components/common/Breadcrumbs.jsx';
import DisclaimerBanner from '../components/common/DisclaimerBanner.jsx';
import EvidenceMetadata from '../components/evidence/EvidenceMetadata.jsx';
import AddEventForm from '../components/evidence/AddEventForm.jsx';
import WorkflowTimeline from '../components/workflow/WorkflowTimeline.jsx';
import ExpectedVsActual from '../components/workflow/ExpectedVsActual.jsx';
import ScoreGauge from '../components/common/ScoreGauge.jsx';
import SeverityBadge from '../components/common/SeverityBadge.jsx';
import AnomalyList from '../components/anomaly/AnomalyList.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { useRole } from '../context/RoleContext.jsx';
import { getEvidence } from '../services/api/evidenceService.js';
import { getCase } from '../services/api/casesService.js';
import { getTimeline, createEvent } from '../services/api/eventsService.js';
import { getWorkflow } from '../services/api/workflowsService.js';
import { getAnalysis } from '../services/api/analysisService.js';
import { updateAnomalyReview } from '../services/api/anomaliesService.js';
import { buildStepTimeline, buildExpectedVsActual } from '../utils/workflowUtils.js';
import './EvidenceDetailsPage.css';

export default function EvidenceDetailsPage() {
  const { evidenceId } = useParams();
  const { canEnterEvents } = useRole();

  const [evidence, setEvidence] = useState(null);
  const [caseRecord, setCaseRecord] = useState(null);
  const [events, setEvents] = useState([]);
  const [workflow, setWorkflow] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submittingEvent, setSubmittingEvent] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const evd = await getEvidence(evidenceId);
    if (!evd) {
      setEvidence(null);
      setLoading(false);
      return;
    }
    const [c, evts, wf, an] = await Promise.all([
      getCase(evd.caseId),
      getTimeline(evidenceId),
      getWorkflow(evd.workflowTemplateId),
      getAnalysis(evidenceId),
    ]);
    setEvidence(evd);
    setCaseRecord(c);
    setEvents(evts);
    setWorkflow(wf);
    setAnalysis(an);
    setLoading(false);
  }, [evidenceId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAddEvent(payload) {
    setSubmittingEvent(true);
    await createEvent({ ...payload, caseId: evidence.caseId, evidenceId });
    const evts = await getTimeline(evidenceId);
    setEvents(evts);
    setSubmittingEvent(false);
  }

  async function handleReview(anomalyId, reviewStatus) {
    await updateAnomalyReview(anomalyId, { reviewStatus, reviewedBy: 'Current User' });
    const an = await getAnalysis(evidenceId);
    setAnalysis(an);
  }

  if (loading) {
    return (
      <>
        <Topbar>
          <Breadcrumbs items={[{ label: 'Cases', to: '/cases' }, { label: evidenceId }]} />
        </Topbar>
        <div className="page">
          <p>Loading evidence item…</p>
        </div>
      </>
    );
  }

  if (!evidence || !workflow) {
    return (
      <>
        <Topbar>
          <Breadcrumbs items={[{ label: 'Cases', to: '/cases' }, { label: 'Not found' }]} />
        </Topbar>
        <div className="page">
          <EmptyState title="Evidence item not found" description={`No evidence item exists with ID ${evidenceId}.`} />
        </div>
      </>
    );
  }

  const stepTimeline = buildStepTimeline(workflow.steps, events, analysis?.anomalies || []);
  const { expectedSequence, actualSequence } = buildExpectedVsActual(workflow.steps, events);

  return (
    <>
      <Topbar>
        <Breadcrumbs
          items={[
            { label: 'Cases', to: '/cases' },
            caseRecord ? { label: caseRecord.id, to: `/cases/${caseRecord.id}` } : { label: evidence.caseId },
            { label: evidence.id },
          ]}
        />
      </Topbar>
      <div className="page">
        <div className="page__header">
          <div className="page__title-group">
            <span className="eyebrow">{evidence.id}</span>
            <h1>Evidence Workflow Analysis</h1>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <DisclaimerBanner />
        </div>

        <div className="card" style={{ padding: 24, marginBottom: 24 }}>
          <EvidenceMetadata evidence={evidence} caseRecord={caseRecord} />
        </div>

        <div className="evidence-details__grid">
          <div className="evidence-details__main">
            <section style={{ marginBottom: 28 }}>
              <h2 style={{ marginBottom: 14 }}>Expected vs. actual workflow</h2>
              <div className="card" style={{ padding: 22 }}>
                <ExpectedVsActual
                  expectedSequence={expectedSequence}
                  actualSequence={actualSequence}
                  anomalies={analysis?.anomalies || []}
                />
              </div>
            </section>

            <section style={{ marginBottom: 28 }}>
              <h2 style={{ marginBottom: 14 }}>Evidence workflow timeline</h2>
              <div className="card" style={{ padding: 24 }}>
                <WorkflowTimeline steps={stepTimeline} />
              </div>
            </section>

            {canEnterEvents ? (
              <section style={{ marginBottom: 28 }}>
                <h2 style={{ marginBottom: 14 }}>Add a record</h2>
                <AddEventForm workflowSteps={workflow.steps} onSubmit={handleAddEvent} submitting={submittingEvent} />
              </section>
            ) : null}

            <section>
              <h2 style={{ marginBottom: 14 }}>
                Detected anomalies {analysis?.anomalies?.length ? `(${analysis.anomalies.length})` : ''}
              </h2>
              <AnomalyList anomalies={analysis?.anomalies || []} events={events} onReview={handleReview} />
            </section>
          </div>

          <aside className="evidence-details__side">
            <div className="card evidence-details__score-card">
              <span className="eyebrow">Composite anomaly score</span>
              <ScoreGauge score={analysis?.score ?? 0} severity={analysis?.severity ?? 'LOW'} />
              <SeverityBadge severity={analysis?.severity ?? 'LOW'} />
              <p className="evidence-details__score-note">
                Prototype risk indicator only — not a legal or forensic conclusion.
              </p>
              {analysis?.scoreBreakdown ? (
                <dl className="evidence-details__breakdown">
                  <div>
                    <dt>Missing steps</dt>
                    <dd>{analysis.scoreBreakdown.missingSteps}</dd>
                  </div>
                  <div>
                    <dt>Sequence</dt>
                    <dd>{analysis.scoreBreakdown.sequence}</dd>
                  </div>
                  <div>
                    <dt>Delay</dt>
                    <dd>{analysis.scoreBreakdown.delay}</dd>
                  </div>
                  <div>
                    <dt>Incomplete records</dt>
                    <dd>{analysis.scoreBreakdown.incompleteRecords}</dd>
                  </div>
                  <div>
                    <dt>ML anomaly indicator</dt>
                    <dd>{analysis.scoreBreakdown.mlAnomaly}</dd>
                  </div>
                </dl>
              ) : null}
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
