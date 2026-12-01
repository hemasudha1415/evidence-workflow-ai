"""Dashboard API routes — build spec Section 22.

Every number returned here is a live query/aggregation over the SQLite
database — nothing is hard-coded (build spec Section 33 explicitly
prohibits that).
"""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import Anomaly, Case, Evidence
from backend.schemas import DashboardResponse
from backend.services.summary_service import evidence_score_and_severity

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])

ANOMALY_TYPES = ["MISSING_STEP", "DELAY", "INCOMPLETE_RECORD", "WRONG_SEQUENCE", "ML_ANOMALY"]
SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]


def _build_summary(db: Session) -> DashboardResponse:
    total_cases = db.query(Case).count()
    evidence_items = db.query(Evidence).all()
    total_evidence = len(evidence_items)

    all_anomalies = db.query(Anomaly).all()
    total_anomalies = len(all_anomalies)
    high_severity_anomalies = sum(1 for a in all_anomalies if a.severity in ("HIGH", "CRITICAL"))
    pending_reviews = sum(1 for a in all_anomalies if a.review_status == "PENDING")

    anomaly_type_counts = {t: 0 for t in ANOMALY_TYPES}
    for a in all_anomalies:
        anomaly_type_counts[a.anomaly_type] = anomaly_type_counts.get(a.anomaly_type, 0) + 1

    severity_counts = {s: 0 for s in SEVERITIES}
    normal_evidence = 0
    anomalous_evidence = 0
    high_or_critical_evidence = 0
    delayed_evidence = 0
    missing_step_evidence = 0
    evidence_type_breakdown: dict = {}

    for ev in evidence_items:
        stats = evidence_score_and_severity(db, ev.id)
        severity_counts[stats["severity"]] = severity_counts.get(stats["severity"], 0) + 1

        if stats["anomaly_count"] == 0:
            normal_evidence += 1
        else:
            anomalous_evidence += 1

        if stats["severity"] in ("HIGH", "CRITICAL"):
            high_or_critical_evidence += 1

        ev_anomaly_types = {a.anomaly_type for a in all_anomalies if a.evidence_id == ev.id}
        if "DELAY" in ev_anomaly_types:
            delayed_evidence += 1
        if "MISSING_STEP" in ev_anomaly_types:
            missing_step_evidence += 1

        bucket = evidence_type_breakdown.setdefault(ev.evidence_type, {"total": 0, "anomalous": 0})
        bucket["total"] += 1
        if stats["anomaly_count"] > 0:
            bucket["anomalous"] += 1

    return DashboardResponse(
        total_cases=total_cases,
        total_evidence=total_evidence,
        total_anomalies=total_anomalies,
        high_severity_anomalies=high_severity_anomalies,
        pending_reviews=pending_reviews,
        normal_evidence=normal_evidence,
        anomalous_evidence=anomalous_evidence,
        high_or_critical_evidence=high_or_critical_evidence,
        delayed_evidence=delayed_evidence,
        missing_step_evidence=missing_step_evidence,
        anomaly_type_counts=anomaly_type_counts,
        severity_counts=severity_counts,
        evidence_type_breakdown=evidence_type_breakdown,
    )


@router.get("/summary", response_model=DashboardResponse)
def dashboard_summary(db: Session = Depends(get_db)):
    return _build_summary(db)


@router.get("/stats", response_model=DashboardResponse)
def dashboard_stats(db: Session = Depends(get_db)):
    """Alias of /summary, named to match the frontend's
    dashboardService.fetchDashboardStats() call."""
    return _build_summary(db)
