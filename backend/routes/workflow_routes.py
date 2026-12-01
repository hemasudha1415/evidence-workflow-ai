"""Workflow API routes — configurable expected-workflow templates
(build spec Section 11 / PRD Section 11.4: workflows must be configurable
per evidence type, not hardcoded)."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import Workflow, WorkflowStep
from backend.schemas import (
    WorkflowCreate,
    WorkflowResponse,
    WorkflowStepCreate,
    WorkflowStepResponse,
    WorkflowUpdate,
)

router = APIRouter(prefix="/api/workflows", tags=["Workflows"])


def _get_workflow_or_404(db: Session, workflow_id: int) -> Workflow:
    wf = db.query(Workflow).filter(Workflow.id == workflow_id).first()
    if not wf:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Workflow {workflow_id} not found.")
    return wf


@router.post("", response_model=WorkflowResponse, status_code=status.HTTP_201_CREATED)
def create_workflow(payload: WorkflowCreate, db: Session = Depends(get_db)):
    data = payload.model_dump(exclude={"steps"})
    wf = Workflow(**data)
    db.add(wf)
    db.flush()  # assigns wf.id without committing yet

    for step in payload.steps:
        db.add(WorkflowStep(workflow_id=wf.id, **step.model_dump()))

    db.commit()
    db.refresh(wf)
    return wf


@router.get("", response_model=List[WorkflowResponse])
def list_workflows(db: Session = Depends(get_db), evidence_type: str | None = None, active_only: bool = False):
    query = db.query(Workflow)
    if evidence_type:
        query = query.filter(Workflow.evidence_type == evidence_type.upper())
    if active_only:
        query = query.filter(Workflow.active.is_(True))
    return query.order_by(Workflow.evidence_type, Workflow.version.desc()).all()


@router.get("/{workflow_id}", response_model=WorkflowResponse)
def get_workflow(workflow_id: int, db: Session = Depends(get_db)):
    return _get_workflow_or_404(db, workflow_id)


@router.put("/{workflow_id}", response_model=WorkflowResponse)
def update_workflow(workflow_id: int, payload: WorkflowUpdate, db: Session = Depends(get_db)):
    wf = _get_workflow_or_404(db, workflow_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(wf, field, value)
    db.commit()
    db.refresh(wf)
    return wf


@router.delete("/{workflow_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_workflow(workflow_id: int, db: Session = Depends(get_db)):
    wf = _get_workflow_or_404(db, workflow_id)
    db.delete(wf)
    db.commit()
    return None


@router.post("/{workflow_id}/steps", response_model=WorkflowStepResponse, status_code=status.HTTP_201_CREATED)
def add_workflow_step(workflow_id: int, payload: WorkflowStepCreate, db: Session = Depends(get_db)):
    wf = _get_workflow_or_404(db, workflow_id)
    step = WorkflowStep(workflow_id=wf.id, **payload.model_dump())
    db.add(step)
    db.commit()
    db.refresh(step)
    return step


@router.get("/{workflow_id}/steps", response_model=List[WorkflowStepResponse])
def list_workflow_steps(workflow_id: int, db: Session = Depends(get_db)):
    _get_workflow_or_404(db, workflow_id)
    return (
        db.query(WorkflowStep)
        .filter(WorkflowStep.workflow_id == workflow_id)
        .order_by(WorkflowStep.step_order)
        .all()
    )
