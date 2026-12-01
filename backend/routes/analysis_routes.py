"""
Analysis API routes — build spec Section 21.

POST /api/evidence/{id}/analyze runs the full detection pipeline (rule-based
+ ML) and persists the resulting anomalies. GET /api/evidence/{id}/analysis
is an additive, read-only convenience endpoint (not in the original build
spec, added for frontend compatibility — see FRONTEND_INTEGRATION.md) that
returns the same response shape from whatever anomalies are already stored,
without re-running or mutating anything.
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import Anomaly
from backend.routes.evidence_routes import get_evidence_or_404
from backend.schemas import AnalysisResponse
from backend.services import anomaly_service
from backend.services.workflow_service import analyze_workflow

router = APIRouter(prefix="/api/evidence", tags=["Analysis"])
bulk_router = APIRouter(prefix="/api", tags=["Analysis"])


@router.post("/{evidence_id}/analyze", response_model=AnalysisResponse)
def analyze_evidence(evidence_id: str, db: Session = Depends(get_db)):
    ev = get_evidence_or_404(db, evidence_id)
    try:
        result = anomaly_service.run_full_analysis(db, ev)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return result


@router.get("/{evidence_id}/analysis", response_model=AnalysisResponse)
def get_analysis(evidence_id: str, db: Session = Depends(get_db)):
    """Read-only: returns the current stored anomalies and a freshly
    computed (but not persisted) workflow comparison. Use POST .../analyze
    to actually (re-)run detection and refresh stored anomalies."""
    ev = get_evidence_or_404(db, evidence_id)
    analysis = analyze_workflow(db, ev)
    if analysis.workflow is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"No active workflow is configured for evidence_type '{ev.evidence_type}'.",
        )

    anomalies = (
        db.query(Anomaly).filter(Anomaly.evidence_id == ev.id).order_by(Anomaly.created_at).all()
    )
    composite_score, severity, breakdown = anomaly_service.compute_composite(anomalies)

    return {
        "evidence_id": ev.id,
        "evidence_number": ev.evidence_number,
        "evidence_type": ev.evidence_type,
        "workflow_id": analysis.workflow.id,
        "workflow_name": analysis.workflow.name,
        "expected_steps": analysis.expected_steps,
        "completed_steps": analysis.completed_steps,
        "missing_steps": analysis.missing_steps,
        "sequence_issues": [s.__dict__ for s in analysis.sequence_issues],
        "delays": [d.__dict__ for d in analysis.delays],
        "incomplete_records": [f.__dict__ for f in analysis.incomplete_records],
        "ml_status": "NOT_RUN",
        "ml_score": None,
        "anomalies": anomalies,
        "composite_score": composite_score,
        "severity": severity,
        "score_breakdown": breakdown,
    }


class BulkAnalyzeRequest(BaseModel):
    evidence_ids: List[str]


@bulk_router.post("/analyze", response_model=List[AnalysisResponse])
def analyze_many(payload: BulkAnalyzeRequest, db: Session = Depends(get_db)):
    """Convenience bulk endpoint matching the frontend's
    analysisService.triggerAnalysis(evidenceIds) call."""
    results = []
    for evidence_id in payload.evidence_ids:
        ev = get_evidence_or_404(db, evidence_id)
        try:
            results.append(anomaly_service.run_full_analysis(db, ev))
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return results
