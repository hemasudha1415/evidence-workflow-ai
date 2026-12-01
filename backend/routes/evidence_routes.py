"""Evidence API routes — POST/GET/PUT/DELETE /api/evidence (build spec Section 9)."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import Case, Evidence
from backend.schemas import EvidenceCreate, EvidenceSummaryResponse, EvidenceUpdate
from backend.services.summary_service import evidence_score_and_severity, evidence_workflow_ref

router = APIRouter(prefix="/api/evidence", tags=["Evidence"])


def get_evidence_or_404(db: Session, evidence_id: str) -> Evidence:
    ev = db.query(Evidence).filter(Evidence.evidence_number == evidence_id.upper()).first()
    if not ev:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Evidence '{evidence_id}' not found.")
    return ev


def _to_summary(db: Session, ev: Evidence) -> EvidenceSummaryResponse:
    stats = evidence_score_and_severity(db, ev.id)
    wf_ref = evidence_workflow_ref(db, ev)
    return EvidenceSummaryResponse(
        id=ev.id,
        evidence_number=ev.evidence_number,
        case_id=ev.case_id,
        case_number=ev.case.case_number if ev.case else None,
        evidence_type=ev.evidence_type,
        description=ev.description,
        current_status=ev.current_status,
        created_at=ev.created_at,
        **stats,
        **wf_ref,
    )


@router.post("", response_model=EvidenceSummaryResponse, status_code=status.HTTP_201_CREATED)
def create_evidence(payload: EvidenceCreate, db: Session = Depends(get_db)):
    # Evidence may only be created for a case that already exists (build
    # spec Section 9). payload.case_id is the internal numeric Case id;
    # as a convenience for callers that only know the human case_number,
    # fall back to a case_number lookup if the numeric id doesn't match.
    case = db.query(Case).filter(Case.id == payload.case_id).first()
    if not case:
        case = db.query(Case).filter(Case.case_number == str(payload.case_id).upper()).first()
    if not case:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot create evidence: case_id '{payload.case_id}' does not reference an existing case.",
        )

    existing = db.query(Evidence).filter(Evidence.evidence_number == payload.evidence_number).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An evidence item with evidence_number '{payload.evidence_number}' already exists.",
        )

    data = payload.model_dump()
    data["case_id"] = case.id
    ev = Evidence(**data)
    db.add(ev)
    db.commit()
    db.refresh(ev)
    return _to_summary(db, ev)


@router.get("", response_model=List[EvidenceSummaryResponse])
def list_evidence(db: Session = Depends(get_db)):
    items = db.query(Evidence).order_by(Evidence.id).all()
    return [_to_summary(db, ev) for ev in items]


@router.get("/{evidence_id}", response_model=EvidenceSummaryResponse)
def get_evidence(evidence_id: str, db: Session = Depends(get_db)):
    ev = get_evidence_or_404(db, evidence_id)
    return _to_summary(db, ev)


@router.put("/{evidence_id}", response_model=EvidenceSummaryResponse)
def update_evidence(evidence_id: str, payload: EvidenceUpdate, db: Session = Depends(get_db)):
    ev = get_evidence_or_404(db, evidence_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(ev, field, value)
    db.commit()
    db.refresh(ev)
    return _to_summary(db, ev)


@router.delete("/{evidence_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_evidence(evidence_id: str, db: Session = Depends(get_db)):
    ev = get_evidence_or_404(db, evidence_id)
    db.delete(ev)
    db.commit()
    return None
