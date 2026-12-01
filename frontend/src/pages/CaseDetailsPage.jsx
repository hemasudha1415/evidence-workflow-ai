import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Topbar from '../layout/Topbar.jsx';
import Breadcrumbs from '../components/common/Breadcrumbs.jsx';
import CaseStatusBadge from '../components/cases/CaseStatusBadge.jsx';
import SeverityBadge from '../components/common/SeverityBadge.jsx';
import EvidenceCard from '../components/evidence/EvidenceCard.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { getCase } from '../services/api/casesService.js';
import { listEvidenceForCase } from '../services/api/evidenceService.js';
import { formatDateTime } from '../utils/formatters.js';
import './CaseDetailsPage.css';

export default function CaseDetailsPage() {
  const { caseId } = useParams();
  const [caseRecord, setCaseRecord] = useState(null);
  const [evidence, setEvidence] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([getCase(caseId), listEvidenceForCase(caseId)]).then(([c, e]) => {
      if (active) {
        setCaseRecord(c);
        setEvidence(e);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [caseId]);

  if (loading) {
    return (
      <>
        <Topbar>
          <Breadcrumbs items={[{ label: 'Cases', to: '/cases' }, { label: caseId }]} />
        </Topbar>
        <div className="page">
          <p>Loading case…</p>
        </div>
      </>
    );
  }

  if (!caseRecord) {
    return (
      <>
        <Topbar>
          <Breadcrumbs items={[{ label: 'Cases', to: '/cases' }, { label: 'Not found' }]} />
        </Topbar>
        <div className="page">
          <EmptyState title="Case not found" description={`No case exists with ID ${caseId}.`} />
        </div>
      </>
    );
  }

  const anomalyTotal = evidence.reduce((sum, e) => sum + e.anomalyCount, 0);

  return (
    <>
      <Topbar>
        <Breadcrumbs items={[{ label: 'Cases', to: '/cases' }, { label: caseRecord.id }]} />
      </Topbar>
      <div className="page">
        <div className="page__header">
          <div className="page__title-group">
            <span className="eyebrow">{caseRecord.id}</span>
            <h1>{caseRecord.title}</h1>
          </div>
          <div className="case-details__badges">
            <CaseStatusBadge status={caseRecord.status} />
            <SeverityBadge severity={caseRecord.highestSeverity} />
          </div>
        </div>

        <dl className="case-details__info">
          <div>
            <dt>Case type</dt>
            <dd>{caseRecord.caseType}</dd>
          </div>
          <div>
            <dt>Opened</dt>
            <dd>{formatDateTime(caseRecord.createdAt)}</dd>
          </div>
          <div>
            <dt>Evidence items</dt>
            <dd>{caseRecord.evidenceCount}</dd>
          </div>
          <div>
            <dt>Total anomalies flagged</dt>
            <dd>{anomalyTotal}</dd>
          </div>
        </dl>

        <h2 style={{ marginTop: 32, marginBottom: 14 }}>Evidence in this case</h2>
        {evidence.length === 0 ? (
          <EmptyState title="No evidence items recorded for this case yet." />
        ) : (
          <div className="case-details__evidence-grid">
            {evidence.map((e) => (
              <EvidenceCard key={e.id} evidence={e} />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
