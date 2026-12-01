"""
Deterministic Workflow Analysis Service.

This module implements the rule-based half of the detection engine
described in the PRD (Sections 9, 10, 13-17): it compares an evidence
item's actual recorded events against its expected workflow and returns a
structured, explainable comparison. It performs NO database writes and
assigns no severity/score — that scoring/persistence responsibility
belongs to anomaly_service.py, keeping "what happened" (this module)
cleanly separate from "how bad is it" (anomaly_service).

Nothing here is random or hard-coded per evidence item — every result is
derived directly from the Workflow/WorkflowStep configuration and the
EvidenceEvent rows for the evidence item being analyzed.
"""

from dataclasses import dataclass, field
from datetime import datetime
from typing import Dict, List, Optional

from sqlalchemy.orm import Session

from backend.models import Evidence, EvidenceEvent, Workflow, WorkflowStep


@dataclass
class DelayFinding:
    from_step: str
    to_step: str
    from_event_id: int
    to_event_id: int
    max_duration_minutes: int
    actual_duration_minutes: float


@dataclass
class SequenceFinding:
    step_code: str
    event_id: int
    expected_after: str
    reasoning: str


@dataclass
class IncompleteFinding:
    step_code: str
    event_id: int
    missing_fields: List[str]


@dataclass
class WorkflowAnalysis:
    workflow: Optional[Workflow]
    expected_steps: List[str] = field(default_factory=list)
    completed_steps: List[str] = field(default_factory=list)
    missing_steps: List[str] = field(default_factory=list)
    delays: List[DelayFinding] = field(default_factory=list)
    sequence_issues: List[SequenceFinding] = field(default_factory=list)
    incomplete_records: List[IncompleteFinding] = field(default_factory=list)
    events_by_step: Dict[str, EvidenceEvent] = field(default_factory=dict)


def get_active_workflow(db: Session, evidence_type: str) -> Optional[Workflow]:
    """Finds the active workflow template configured for an evidence type.
    If multiple active versions somehow exist, the highest version wins."""
    return (
        db.query(Workflow)
        .filter(Workflow.evidence_type == evidence_type.upper(), Workflow.active.is_(True))
        .order_by(Workflow.version.desc())
        .first()
    )


def sorted_events(evidence: Evidence) -> List[EvidenceEvent]:
    """Chronological event log for one evidence item (PRD Section 16.3):
    ascending by timestamp, event id as a stable tiebreaker."""
    return sorted(evidence.events, key=lambda e: (e.timestamp, e.id))


def analyze_workflow(db: Session, evidence: Evidence) -> WorkflowAnalysis:
    workflow = get_active_workflow(db, evidence.evidence_type)
    if workflow is None:
        return WorkflowAnalysis(workflow=None)

    steps = sorted(workflow.steps, key=lambda s: s.step_order)
    expected_steps = [s.step_code for s in steps]

    events = sorted_events(evidence)
    # First recorded event per step code (mirrors the frontend's
    # buildStepTimeline logic in workflowUtils.js, so both layers agree on
    # "the" event representing a step when duplicates exist).
    events_by_step: Dict[str, EvidenceEvent] = {}
    for e in events:
        if e.event_type not in events_by_step:
            events_by_step[e.event_type] = e

    completed_steps = [s.step_code for s in steps if s.step_code in events_by_step]
    missing_steps = [s.step_code for s in steps if s.required and s.step_code not in events_by_step]

    # --- Delay detection: only for consecutive REQUIRED step pairs where
    # both steps actually have a recorded event (a genuinely missing step
    # is reported once, as MISSING_STEP, not double-counted as a delay).
    delays: List[DelayFinding] = []
    required_steps = [s for s in steps if s.required]
    for prev_step, next_step in zip(required_steps, required_steps[1:]):
        prev_event = events_by_step.get(prev_step.step_code)
        next_event = events_by_step.get(next_step.step_code)
        if not prev_event or not next_event or next_step.max_duration_minutes is None:
            continue
        duration_minutes = (next_event.timestamp - prev_event.timestamp).total_seconds() / 60
        if duration_minutes > next_step.max_duration_minutes:
            delays.append(
                DelayFinding(
                    from_step=prev_step.step_code,
                    to_step=next_step.step_code,
                    from_event_id=prev_event.id,
                    to_event_id=next_event.id,
                    max_duration_minutes=next_step.max_duration_minutes,
                    actual_duration_minutes=round(duration_minutes, 1),
                )
            )

    # --- Sequence detection: walk the actual chronological event order,
    # restricted to steps that belong to the expected workflow, and flag
    # any step whose expected order is lower than the highest expected
    # order seen so far (i.e. it was recorded "too late" relative to a
    # step that should have followed it).
    order_by_step = {s.step_code: s.step_order for s in steps}
    sequence_issues: List[SequenceFinding] = []
    running_max_step = None
    running_max_order = -1
    for e in events:
        if e.event_type not in order_by_step:
            continue
        order = order_by_step[e.event_type]
        if order < running_max_order:
            sequence_issues.append(
                SequenceFinding(
                    step_code=e.event_type,
                    event_id=e.id,
                    expected_after=running_max_step,
                    reasoning=(
                        f"{e.event_type} was recorded after {running_max_step}, "
                        f"but the expected workflow requires {e.event_type} before {running_max_step}."
                    ),
                )
            )
        else:
            running_max_order = order
            running_max_step = e.event_type

    # --- Record completeness: required steps whose event is missing
    # document_available and/or metadata_complete.
    incomplete_records: List[IncompleteFinding] = []
    for s in steps:
        ev = events_by_step.get(s.step_code)
        if not ev:
            continue
        missing_fields = []
        if not ev.document_available:
            missing_fields.append("document_available")
        if not ev.metadata_complete:
            missing_fields.append("metadata_complete")
        if missing_fields:
            incomplete_records.append(
                IncompleteFinding(step_code=s.step_code, event_id=ev.id, missing_fields=missing_fields)
            )

    return WorkflowAnalysis(
        workflow=workflow,
        expected_steps=expected_steps,
        completed_steps=completed_steps,
        missing_steps=missing_steps,
        delays=delays,
        sequence_issues=sequence_issues,
        incomplete_records=incomplete_records,
        events_by_step=events_by_step,
    )


def total_duration_minutes(evidence: Evidence) -> float:
    events = sorted_events(evidence)
    if len(events) < 2:
        return 0.0
    return (events[-1].timestamp - events[0].timestamp).total_seconds() / 60
