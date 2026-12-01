import { Link } from 'react-router-dom';
import { EVIDENCE_TYPE_LABELS } from '../../constants/workflowSteps.js';
import { formatDateTime } from '../../utils/formatters.js';
import './EvidenceMetadata.css';

export default function EvidenceMetadata({ evidence, caseRecord }) {
  return (
    <dl className="evidence-metadata">
      <div>
        <dt>Evidence ID</dt>
        <dd className="mono">{evidence.id}</dd>
      </div>
      <div>
        <dt>Evidence type</dt>
        <dd>{EVIDENCE_TYPE_LABELS[evidence.evidenceType] || evidence.evidenceType}</dd>
      </div>
      <div>
        <dt>Associated case</dt>
        <dd>
          {caseRecord ? (
            <Link to={`/cases/${caseRecord.id}`}>
              {caseRecord.id} — {caseRecord.title}
            </Link>
          ) : (
            evidence.caseId
          )}
        </dd>
      </div>
      <div>
        <dt>Description</dt>
        <dd>{evidence.description}</dd>
      </div>
      <div>
        <dt>Registered</dt>
        <dd>{formatDateTime(evidence.createdAt)}</dd>
      </div>
      <div>
        <dt>Workflow template</dt>
        <dd className="mono">{evidence.workflowTemplateId}</dd>
      </div>
    </dl>
  );
}
