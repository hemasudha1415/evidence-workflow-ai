"""
Anomaly Service: severity/score rules and anomaly persistence.

This module owns every scoring decision in the system. All formulas below
are deterministic functions of measurable inputs (counts, ratios, durations)
— there is no randomness anywhere in this file, per the build specification.
The exact formulas are also documented in README.md ("How Anomaly Scoring
Works") so they can be explained during project evaluation.

Score scale: 0.0 - 1.0 (per build spec Section 19). Severity bands:

    score < 0.30            -> LOW
    0.30 <= score < 0.60    -> MEDIUM
    0.60 <= score < 0.80    -> HIGH
    score >= 0.80           -> CRITICAL

These thresholds are prototype defaults for demonstration, not a validated
or legally recognized risk scale (PRD Section 20.2 / Section 32).
"""

import json
from typing import Dict, List, Optional

from sqlalchemy.orm import Session

from backend.models import Anomaly, Evidence
from backend.services import ml_service
from backend.services.workflow_service import analyze_workflow

SEVERITY_THRESHOLDS = (
    (0.30, "LOW"),
    (0.60, "MEDIUM"),
    (0.80, "HIGH"),
    (1.01, "CRITICAL"),
)

ML_ANOMALY_SCORE_THRESHOLD = 0.65


def severity_from_score(score: float) -> str:
    for ceiling, label in SEVERITY_THRESHOLDS:
        if score < ceiling:
            return label
    return "CRITICAL"


# --- Individual scoring formulas -------------------------------------------


def score_missing_step(missing_count: int) -> float:
    """Base 0.62 for a single missing required step (comfortably within the
    HIGH band, matching the build spec's own example: "missing critical
    required step: HIGH or CRITICAL"); +0.15 per additional missing step,
    capped at 0.97 (never a "perfect" 1.0 — a human always reviews before
    anything is treated as certain)."""
    return round(min(0.97, 0.62 + 0.15 * (missing_count - 1)), 3)


def score_delay(actual_minutes: float, max_minutes: int) -> float:
    """Scales with how far over the configured threshold the actual
    duration is. A transition that takes exactly the max allowed time
    scores ~0.30 (borderline); double the allowed time or more caps at
    0.95."""
    max_minutes = max(max_minutes, 1)
    overrun_ratio = (actual_minutes - max_minutes) / max_minutes
    score = 0.30 + min(overrun_ratio, 2.0) * 0.325
    return round(min(0.95, max(0.30, score)), 3)


def score_incomplete_record(missing_field_count: int, step_required: bool) -> float:
    base = 0.22 if step_required else 0.12
    return round(min(0.65, base + 0.18 * missing_field_count), 3)


def score_sequence_issue(position_in_batch: int) -> float:
    """position_in_batch: 1 for the first sequence issue detected on this
    evidence item, 2 for the second, etc. — later issues in the same
    evidence item add a small increment since they compound the workflow's
    unreliability."""
    return round(min(0.90, 0.50 + 0.10 * (position_in_batch - 1)), 3)


# --- Persistence -------------------------------------------------------------


def _existing_pending_anomalies(db: Session, evidence_id: int) -> Dict[tuple, Anomaly]:
    rows = (
        db.query(Anomaly)
        .filter(Anomaly.evidence_id == evidence_id, Anomaly.review_status == "PENDING")
        .all()
    )
    return {(a.anomaly_type, a.related_step or ""): a for a in rows}


def _upsert(
    db: Session,
    existing: Dict[tuple, Anomaly],
    seen_keys: set,
    evidence_id: int,
    anomaly_type: str,
    related_step: str,
    severity: str,
    score: float,
    explanation: str,
    recommended_action: str,
    expected_value: Optional[str] = None,
    actual_value: Optional[str] = None,
    supporting_event_ids: Optional[List[int]] = None,
):
    key = (anomaly_type, related_step or "")
    seen_keys.add(key)
    ids_json = json.dumps(supporting_event_ids or [])

    if key in existing:
        row = existing[key]
        row.severity = severity
        row.score = score
        row.explanation = explanation
        row.recommended_action = recommended_action
        row.expected_value = expected_value
        row.actual_value = actual_value
        row.supporting_event_ids = ids_json
        return row

    row = Anomaly(
        evidence_id=evidence_id,
        anomaly_type=anomaly_type,
        severity=severity,
        score=score,
        explanation=explanation,
        recommended_action=recommended_action,
        review_status="PENDING",
        expected_value=expected_value,
        actual_value=actual_value,
        related_step=related_step,
        supporting_event_ids=ids_json,
    )
    db.add(row)
    return row


def run_full_analysis(db: Session, evidence: Evidence) -> dict:
    """
    Runs the complete detection pipeline for one evidence item:
    deterministic rule-based checks + ML outlier check, persists the
    resulting Anomaly rows (auto-managed PENDING anomalies are refreshed;
    human-reviewed anomalies are left untouched), and returns a structured
    result matching schemas.AnalysisResponse.

    Raises ValueError if no active workflow is configured for the
    evidence item's evidence_type.
    """
    analysis = analyze_workflow(db, evidence)
    if analysis.workflow is None:
        raise ValueError(
            f"No active workflow is configured for evidence_type '{evidence.evidence_type}'. "
            "An Administrator must configure a workflow template before this evidence item can be analyzed."
        )

    existing = _existing_pending_anomalies(db, evidence.id)
    seen_keys: set = set()

    # 1. Missing steps
    missing_count = len(analysis.missing_steps)
    for step_code in analysis.missing_steps:
        score = score_missing_step(missing_count)
        neighbors = _neighbors_of(analysis.expected_steps, step_code, analysis.events_by_step)
        _upsert(
            db,
            existing,
            seen_keys,
            evidence.id,
            "MISSING_STEP",
            step_code,
            severity_from_score(score),
            score,
            explanation=(
                f"The required {step_code} step is missing from the recorded evidence workflow. "
                f"Expected sequence: {neighbors['expected']}. Actual recorded sequence around this "
                f"point: {neighbors['actual']}."
            ),
            recommended_action=(
                f"Verify whether {step_code} was performed but not logged, and record it if so; "
                "otherwise flag this evidence item for follow-up with the responsible department."
            ),
            expected_value=neighbors["expected"],
            actual_value=neighbors["actual"],
            supporting_event_ids=neighbors["supporting_event_ids"],
        )

    # 2. Delays
    for d in analysis.delays:
        score = score_delay(d.actual_duration_minutes, d.max_duration_minutes)
        _upsert(
            db,
            existing,
            seen_keys,
            evidence.id,
            "DELAY",
            d.to_step,
            severity_from_score(score),
            score,
            explanation=(
                f"The transition from {d.from_step} to {d.to_step} took "
                f"{_format_minutes(d.actual_duration_minutes)}, exceeding the configured maximum of "
                f"{_format_minutes(d.max_duration_minutes)}."
            ),
            recommended_action=(
                f"Confirm the reason for the extended interval between {d.from_step} and {d.to_step} "
                "(e.g. backlog, reprioritization) and document it in the case notes."
            ),
            expected_value=f"Within {_format_minutes(d.max_duration_minutes)} of {d.from_step}",
            actual_value=f"{_format_minutes(d.actual_duration_minutes)} after {d.from_step}",
            supporting_event_ids=[d.from_event_id, d.to_event_id],
        )

    # 3. Sequence issues
    for i, s in enumerate(analysis.sequence_issues, start=1):
        score = score_sequence_issue(i)
        _upsert(
            db,
            existing,
            seen_keys,
            evidence.id,
            "WRONG_SEQUENCE",
            s.step_code,
            severity_from_score(score),
            score,
            explanation=s.reasoning,
            recommended_action=(
                f"Confirm the correct chronological order of {s.step_code} and {s.expected_after}, "
                "and verify neither record has an incorrect timestamp."
            ),
            expected_value=f"{s.step_code} before {s.expected_after}",
            actual_value=f"{s.step_code} recorded after {s.expected_after}",
            supporting_event_ids=[s.event_id],
        )

    # 4. Incomplete records
    for f in analysis.incomplete_records:
        step_required = f.step_code in {
            st.step_code for st in analysis.workflow.steps if st.required
        }
        score = score_incomplete_record(len(f.missing_fields), step_required)
        field_list = ", ".join(f.missing_fields)
        _upsert(
            db,
            existing,
            seen_keys,
            evidence.id,
            "INCOMPLETE_RECORD",
            f.step_code,
            severity_from_score(score),
            score,
            explanation=(
                f"The {f.step_code} record is missing required information: {field_list}."
            ),
            recommended_action=(
                f"Follow up with the recording department to supply the missing {field_list} "
                f"for the {f.step_code} event."
            ),
            expected_value=f"{f.step_code} record complete (document available, metadata complete)",
            actual_value=f"{f.step_code} record missing: {field_list}",
            supporting_event_ids=[f.event_id],
        )

    # 5. ML anomaly (only when the model is confident AND enough data exists)
    ml_result = ml_service.run_ml_analysis(db, evidence)
    if ml_result.status == "OK" and (ml_result.is_outlier or ml_result.score >= ML_ANOMALY_SCORE_THRESHOLD):
        feature_desc = ", ".join(f"{k}={v:g}" for k, v in (ml_result.features or {}).items())
        _upsert(
            db,
            existing,
            seen_keys,
            evidence.id,
            "ML_ANOMALY",
            "",
            severity_from_score(ml_result.score),
            round(ml_result.score, 3),
            explanation=(
                "No single rule threshold was necessarily exceeded, but the unsupervised anomaly "
                "model (Isolation Forest) flagged this evidence item's overall feature pattern as a "
                f"statistical outlier relative to the {ml_result.sample_size} comparable evidence "
                f"items currently in the system. Feature values: {feature_desc}."
            ),
            recommended_action="Review the overall handling timeline for unrecorded delays or informal handoffs.",
            expected_value="Feature pattern comparable to other evidence items of this type.",
            actual_value=f"Statistical outlier (normalized anomaly score {ml_result.score:.2f}).",
            supporting_event_ids=[],
        )

    # Remove auto-managed (PENDING) anomalies that are no longer detected —
    # e.g. a missing event was subsequently recorded. Anomalies a human has
    # already reviewed/confirmed/dismissed are never touched or deleted.
    for key, row in existing.items():
        if key not in seen_keys:
            db.delete(row)

    db.commit()

    current_anomalies = (
        db.query(Anomaly)
        .filter(Anomaly.evidence_id == evidence.id)
        .order_by(Anomaly.created_at)
        .all()
    )

    composite_score, severity, breakdown = compute_composite(current_anomalies)

    return {
        "evidence_id": evidence.id,
        "evidence_number": evidence.evidence_number,
        "evidence_type": evidence.evidence_type,
        "workflow_id": analysis.workflow.id,
        "workflow_name": analysis.workflow.name,
        "expected_steps": analysis.expected_steps,
        "completed_steps": analysis.completed_steps,
        "missing_steps": analysis.missing_steps,
        "sequence_issues": [s.__dict__ for s in analysis.sequence_issues],
        "delays": [d.__dict__ for d in analysis.delays],
        "incomplete_records": [f.__dict__ for f in analysis.incomplete_records],
        "ml_status": ml_result.status,
        "ml_score": ml_result.score,
        "anomalies": current_anomalies,
        "composite_score": composite_score,
        "severity": severity,
        "score_breakdown": breakdown,
    }


def compute_composite(anomalies: List[Anomaly]) -> tuple:
    """Composite per-evidence score: the single highest anomaly score,
    plus a small increment for each additional co-occurring anomaly
    (multiple simultaneous gaps compound risk), capped at 0.98. This
    aggregation rule is a documented prototype default — see README.md."""
    if not anomalies:
        return 0.0, "LOW", _empty_breakdown()

    scores = [a.score for a in anomalies]
    composite = min(0.98, max(scores) + 0.05 * (len(scores) - 1))
    composite = round(composite, 3)
    severity = severity_from_score(composite)

    breakdown = _empty_breakdown()
    type_key_map = {
        "MISSING_STEP": "missing_steps",
        "WRONG_SEQUENCE": "sequence",
        "DELAY": "delay",
        "INCOMPLETE_RECORD": "incomplete_records",
        "ML_ANOMALY": "ml_anomaly",
    }
    for a in anomalies:
        key = type_key_map.get(a.anomaly_type, "other")
        breakdown[key] = breakdown.get(key, 0) + round(a.score * 100)

    return composite, severity, breakdown


def _empty_breakdown() -> dict:
    return {"missing_steps": 0, "sequence": 0, "delay": 0, "incomplete_records": 0, "ml_anomaly": 0}


def _format_minutes(minutes: float) -> str:
    minutes = round(minutes)
    days, rem = divmod(minutes, 1440)
    hours, mins = divmod(rem, 60)
    parts = []
    if days:
        parts.append(f"{days}d")
    if hours:
        parts.append(f"{hours}h")
    if mins or not parts:
        parts.append(f"{mins}m")
    return " ".join(parts)


def _neighbors_of(expected_steps: List[str], step_code: str, events_by_step: dict) -> dict:
    """Builds a small 'expected sequence' / 'actual sequence' snippet around
    a missing step, for the anomaly's expected_value/actual_value fields."""
    idx = expected_steps.index(step_code)
    prev_step = expected_steps[idx - 1] if idx > 0 else None
    next_step = expected_steps[idx + 1] if idx + 1 < len(expected_steps) else None

    expected_snippet = " -> ".join([s for s in [prev_step, step_code, next_step] if s])

    actual_parts = []
    supporting_ids = []
    if prev_step and prev_step in events_by_step:
        actual_parts.append(prev_step)
        supporting_ids.append(events_by_step[prev_step].id)
    if next_step and next_step in events_by_step:
        actual_parts.append(next_step)
        supporting_ids.append(events_by_step[next_step].id)
    actual_snippet = " -> ".join(actual_parts) if actual_parts else "(no surrounding events recorded)"

    return {"expected": expected_snippet, "actual": actual_snippet, "supporting_event_ids": supporting_ids}
