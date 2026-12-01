"""Anomaly API routes — build spec Section 12.

Note: the build spec asks for `PUT /api/anomalies/{id}/review`; the
existing frontend (built before this backend) calls `PATCH
.../review`. Both verbs are wired to the same handler below so neither
side needs to change for the other — see FRONTEND_INTEGRATION.md.
"""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import Anomaly
from backend.routes.evidence_routes import get_evidence_or_404
from backend.schemas import AnomalyResponse, AnomalyReviewUpdate

router = APIRouter(prefix="/api/anomalies", tags=["Anomalies"])
evidence_anomalies_router = APIRouter(prefix="/api/evidence", tags=["Anomalies"])


def _get_anomaly_or_404(db: Session, anomaly_id: int) -> Anomaly:
    a = db.query(Anomaly).filter(Anomaly.id == anomaly_id).first()
    if not a:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Anomaly {anomaly_id} not found.")
    return a


@router.get("", response_model=List[AnomalyResponse])
def list_anomalies(
    db: Session = Depends(get_db),
    anomaly_type: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    review_status: Optional[str] = Query(None),
):
    query = db.query(Anomaly)
    if anomaly_type and anomaly_type != "ALL":
        query = query.filter(Anomaly.anomaly_type == anomaly_type.upper())
    if severity and severity != "ALL":
        query = query.filter(Anomaly.severity == severity.upper())
    if review_status and review_status != "ALL":
        query = query.filter(Anomaly.review_status == review_status.upper())
    return query.order_by(Anomaly.created_at.desc()).all()


@router.get("/{anomaly_id}", response_model=AnomalyResponse)
def get_anomaly(anomaly_id: int, db: Session = Depends(get_db)):
    return _get_anomaly_or_404(db, anomaly_id)


def _review_handler(anomaly_id: int, payload: AnomalyReviewUpdate, db: Session):
    anomaly = _get_anomaly_or_404(db, anomaly_id)
    anomaly.review_status = payload.review_status
    anomaly.reviewed_by = payload.reviewed_by or "Unspecified reviewer"
    anomaly.reviewed_at = datetime.now(timezone.utc)
    if payload.review_note is not None:
        anomaly.review_note = payload.review_note
    db.commit()
    db.refresh(anomaly)
    return anomaly


@router.put("/{anomaly_id}/review", response_model=AnomalyResponse)
def review_anomaly_put(anomaly_id: int, payload: AnomalyReviewUpdate, db: Session = Depends(get_db)):
    return _review_handler(anomaly_id, payload, db)


@router.patch("/{anomaly_id}/review", response_model=AnomalyResponse)
def review_anomaly_patch(anomaly_id: int, payload: AnomalyReviewUpdate, db: Session = Depends(get_db)):
    return _review_handler(anomaly_id, payload, db)


@evidence_anomalies_router.get("/{evidence_id}/anomalies", response_model=List[AnomalyResponse])
def list_anomalies_for_evidence(evidence_id: str, db: Session = Depends(get_db)):
    ev = get_evidence_or_404(db, evidence_id)
    return (
        db.query(Anomaly)
        .filter(Anomaly.evidence_id == ev.id)
        .order_by(Anomaly.created_at)
        .all()
    )
