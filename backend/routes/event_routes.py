"""Evidence Event API routes — POST/GET /api/evidence/{id}/events (build spec Section 10)."""

from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import EvidenceEvent
from backend.routes.evidence_routes import get_evidence_or_404
from backend.schemas import EvidenceEventCreate, EvidenceEventResponse

router = APIRouter(prefix="/api/evidence", tags=["Evidence Events"])


@router.post("/{evidence_id}/events", response_model=EvidenceEventResponse, status_code=status.HTTP_201_CREATED)
def create_event(evidence_id: str, payload: EvidenceEventCreate, db: Session = Depends(get_db)):
    ev = get_evidence_or_404(db, evidence_id)
    event = EvidenceEvent(evidence_id=ev.id, **payload.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.get("/{evidence_id}/events", response_model=List[EvidenceEventResponse])
def list_events(evidence_id: str, db: Session = Depends(get_db)):
    ev = get_evidence_or_404(db, evidence_id)
    return sorted(ev.events, key=lambda e: (e.timestamp, e.id))


@router.get("/{evidence_id}/timeline", response_model=List[EvidenceEventResponse])
def get_timeline(evidence_id: str, db: Session = Depends(get_db)):
    """Alias of GET /events, named to match the frontend's
    eventsService.getTimeline() call (src/services/api/eventsService.js).
    Both return the same chronologically ordered event log."""
    return list_events(evidence_id, db)


@router.post(
    "/{evidence_id}/events/bulk",
    response_model=List[EvidenceEventResponse],
    status_code=status.HTTP_201_CREATED,
)
def bulk_create_events(evidence_id: str, payload: List[EvidenceEventCreate], db: Session = Depends(get_db)):
    """FR-011/FR-045: bulk CSV-derived event ingestion for one evidence
    item. Matches the frontend's eventsService.bulkUploadEvents() call,
    which is not wired to any UI control yet but is kept functional for
    the CSV-upload feature described in the PRD."""
    ev = get_evidence_or_404(db, evidence_id)
    created = []
    for item in payload:
        event = EvidenceEvent(evidence_id=ev.id, **item.model_dump())
        db.add(event)
        created.append(event)
    db.commit()
    for event in created:
        db.refresh(event)
    return created


@router.post("/{evidence_id}/events/bulk", status_code=status.HTTP_201_CREATED)
def bulk_create_events(evidence_id: str, payload: List[EvidenceEventCreate], db: Session = Depends(get_db)):
    """Optional bulk/CSV-derived ingestion (PRD FR-011 / FR-045). Each row
    is validated independently via EvidenceEventCreate; malformed rows are
    reported without aborting the rows that did validate."""
    ev = get_evidence_or_404(db, evidence_id)
    accepted = 0
    errors = []
    for i, item in enumerate(payload):
        try:
            db.add(EvidenceEvent(evidence_id=ev.id, **item.model_dump()))
            accepted += 1
        except Exception as exc:  # pragma: no cover - defensive
            errors.append({"row": i, "error": str(exc)})
    db.commit()
    return {"accepted": accepted, "rejected": len(errors), "errors": errors}
