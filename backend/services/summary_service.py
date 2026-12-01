"""
Small aggregation helpers used by multiple route modules — kept separate
from anomaly_service.py (which owns scoring/persistence) so routes don't
need to duplicate rollup logic for case/evidence summaries and dashboard
counts.
"""

from typing import Dict

from sqlalchemy.orm import Session

from backend.models import Anomaly, Case, Evidence
from backend.services.workflow_service import get_active_workflow

SEVERITY_RANK = {"LOW": 0, "MEDIUM": 1, "HIGH": 2, "CRITICAL": 3}


def evidence_score_and_severity(db: Session, evidence_id: int) -> Dict:
    anomalies = db.query(Anomaly).filter(Anomaly.evidence_id == evidence_id).all()
    if not anomalies:
        return {"score": 0.0, "severity": "LOW", "anomaly_count": 0}

    scores = [a.score for a in anomalies]
    composite = min(0.98, round(max(scores) + 0.05 * (len(scores) - 1), 3))
    severity = "LOW"
    for ceiling, label in ((0.30, "LOW"), (0.60, "MEDIUM"), (0.80, "HIGH"), (1.01, "CRITICAL")):
        if composite < ceiling:
            severity = label
            break
    return {"score": composite, "severity": severity, "anomaly_count": len(anomalies)}


def evidence_workflow_ref(db: Session, evidence: Evidence) -> Dict:
    """Resolves the active workflow template for an evidence item's type,
    so list/detail responses can hand the frontend a workflow id to fetch
    (mirrors the frontend's evidence.workflowTemplateId field)."""
    wf = get_active_workflow(db, evidence.evidence_type)
    return {"workflow_id": wf.id if wf else None, "workflow_name": wf.name if wf else None}


def case_summary(db: Session, case: Case) -> Dict:
    evidence_items = db.query(Evidence).filter(Evidence.case_id == case.id).all()
    highest_severity = "LOW"
    highest_score = 0.0
    anomaly_count = 0

    for ev in evidence_items:
        stats = evidence_score_and_severity(db, ev.id)
        anomaly_count += stats["anomaly_count"]
        if SEVERITY_RANK[stats["severity"]] > SEVERITY_RANK[highest_severity]:
            highest_severity = stats["severity"]
            highest_score = stats["score"]
        elif stats["score"] > highest_score and stats["severity"] == highest_severity:
            highest_score = stats["score"]

    return {
        "evidence_count": len(evidence_items),
        "anomaly_count": anomaly_count,
        "highest_severity": highest_severity,
        "highest_score": highest_score,
    }
