
"""Case API routes — POST/GET/PUT/DELETE /api/cases."""

from typing import List, Optional
import hashlib
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import Case, Evidence, BlockchainBlock
from backend.schemas import (
    CaseCreate,
    CaseSummaryResponse,
    CaseUpdate,
    EvidenceSummaryResponse,
)
from backend.routes.auth_routes import require_roles
from backend.routes.blockchain_routes import (
    calculate_case_data_hash,
    calculate_block_hash,
)
from backend.services.summary_service import (
    case_summary,
    evidence_score_and_severity,
    evidence_workflow_ref,
)

router = APIRouter(prefix="/api/cases", tags=["Cases"])


def _to_summary(db: Session, case: Case) -> CaseSummaryResponse:
    return CaseSummaryResponse(
        id=case.id,
        case_number=case.case_number,
        title=case.title,
        description=case.description,
        case_type=case.case_type,
        status=case.status,
        created_at=case.created_at,
        **case_summary(db, case),
    )


def _get_case_or_404(db: Session, case_id: str) -> Case:
    case = (
        db.query(Case)
        .filter(Case.case_number == case_id.upper())
        .first()
    )
    if not case:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Case '{case_id}' not found.",
        )
    return case


def _append_case_block(db: Session, case: Case, current_user):
    """Append a hash-linked block for the current case data."""
    previous_block = (
        db.query(BlockchainBlock)
        .order_by(BlockchainBlock.block_number.desc())
        .first()
    )

    block_number = previous_block.block_number + 1 if previous_block else 1
    previous_hash = (
        previous_block.block_hash if previous_block else "0" * 64
    )

    timestamp = datetime.now(timezone.utc)
    data_hash = calculate_case_data_hash(case)
    created_by = getattr(current_user, "username", None)

    # Build the block with exactly the fields used by verification.
    block = BlockchainBlock(
        block_number=block_number,
        timestamp=timestamp,
        record_type="CASE",
        record_id=str(case.id),
        data_hash=data_hash,
        previous_hash=previous_hash,
        block_hash="",
        created_by=created_by,
    )

    block.block_hash = calculate_block_hash(block)
    db.add(block)


@router.post(
    "",
    response_model=CaseSummaryResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_case(
    payload: CaseCreate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN")),
):
    existing = (
        db.query(Case)
        .filter(Case.case_number == payload.case_number)
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"A case with case_number "
                f"'{payload.case_number}' already exists."
            ),
        )

    try:
        case = Case(**payload.model_dump())
        db.add(case)
        db.flush()

        # Record the registered case in the hash-linked ledger.
        _append_case_block(db, case, current_user)

        db.commit()
        db.refresh(case)

    except Exception:
        db.rollback()
        raise

    return _to_summary(db, case)


@router.get("", response_model=List[CaseSummaryResponse])
def list_cases(
    db: Session = Depends(get_db),
    search: Optional[str] = Query(
        None,
        description="Matches case_number or title (case-insensitive)",
    ),
    status_filter: Optional[str] = Query(None, alias="status"),
    severity: Optional[str] = Query(
        None,
        description="LOW | MEDIUM | HIGH | CRITICAL",
    ),
):
    query = db.query(Case)

    if status_filter and status_filter != "ALL":
        query = query.filter(Case.status == status_filter.upper())

    cases = query.order_by(Case.created_at.desc()).all()
    results = [_to_summary(db, case) for case in cases]

    if search:
        search_text = search.strip().lower()
        results = [
            item
            for item in results
            if search_text in item.case_number.lower()
            or search_text in item.title.lower()
        ]

    if severity and severity != "ALL":
        results = [
            item
            for item in results
            if item.highest_severity == severity.upper()
        ]

    return results


@router.get("/{case_id}", response_model=CaseSummaryResponse)
def get_case(
    case_id: str,
    db: Session = Depends(get_db),
):
    case = _get_case_or_404(db, case_id)
    return _to_summary(db, case)


@router.put("/{case_id}", response_model=CaseSummaryResponse)
def update_case(
    case_id: str,
    payload: CaseUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN")),
):
    case = _get_case_or_404(db, case_id)

    try:
        for field, value in payload.model_dump(exclude_unset=True).items():
            setattr(case, field, value)

        db.flush()

        # Append a new block containing the updated case hash.
        _append_case_block(db, case, current_user)

        db.commit()
        db.refresh(case)

    except Exception:
        db.rollback()
        raise

    return _to_summary(db, case)


@router.delete("/{case_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_case(
    case_id: str,
    db: Session = Depends(get_db),
    current_user=Depends(require_roles("ADMIN")),
):
    case = _get_case_or_404(db, case_id)

    try:
        # Preserve the ledger. A subsequent verification will flag
        # the missing case referenced by its existing block.
        db.delete(case)
        db.commit()

    except Exception:
        db.rollback()
        raise

    return None


@router.get(
    "/{case_id}/evidence",
    response_model=List[EvidenceSummaryResponse],
)
def list_evidence_for_case(
    case_id: str,
    db: Session = Depends(get_db),
):
    """Return evidence for a case with workflow scores and severity."""
    case = _get_case_or_404(db, case_id)

    items = (
        db.query(Evidence)
        .filter(Evidence.case_id == case.id)
        .order_by(Evidence.id)
        .all()
    )

    results = []

    for evidence in items:
        stats = evidence_score_and_severity(db, evidence.id)
        workflow_ref = evidence_workflow_ref(db, evidence)

        results.append(
            EvidenceSummaryResponse(
                id=evidence.id,
                evidence_number=evidence.evidence_number,
                case_id=evidence.case_id,
                case_number=case.case_number,
                evidence_type=evidence.evidence_type,
                description=evidence.description,
                current_status=evidence.current_status,
                created_at=evidence.created_at,
                score=stats["score"],
                severity=stats["severity"],
                anomaly_count=stats["anomaly_count"],
                **workflow_ref,
            )
        )

    return results
