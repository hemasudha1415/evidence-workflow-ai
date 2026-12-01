"""
ML Anomaly Detection Service.

This is the AI/ML half of the detection engine (PRD Section 10/19/20 of the
build spec). It is intentionally lightweight and unsupervised:

  - Algorithm: Isolation Forest (scikit-learn), trained fresh on every
    /analyze call using the numeric feature vectors of every evidence item
    that currently has an active workflow and at least one event.
  - There is no "training dataset" beyond the synthetic seed/demo data
    already in the database — this project does NOT use, and does not
    claim to use, any real police or forensic training data.
  - If there are too few evidence items to fit a meaningful model, this
    module reports INSUFFICIENT_DATA and the caller (anomaly_service /
    analysis routes) simply skips the ML anomaly type — the deterministic
    rule-based engine keeps working regardless, and the application never
    crashes for lack of data.

How this differs from the rule-based engine:
  Rule-based detectors (workflow_service.py) check exact, well-defined
  conditions (a step is present or absent; a duration is over a configured
  threshold or not). The ML detector instead looks at the *combination* of
  several moderately-unusual numeric features across an evidence item and
  flags items that are statistical outliers relative to the rest of the
  dataset — patterns that no single fixed rule captures.
"""

from dataclasses import dataclass
from typing import Dict, List, Optional

import numpy as np
from sklearn.ensemble import IsolationForest
from sqlalchemy.orm import Session

from backend.models import Evidence
from backend.services.workflow_service import analyze_workflow, total_duration_minutes

MIN_SAMPLES_FOR_ML = 5

FEATURE_NAMES = [
    "completed_step_count",
    "missing_step_count",
    "total_duration_minutes",
    "max_delay_overrun_minutes",
    "incomplete_record_count",
    "sequence_deviation_count",
]


@dataclass
class MLResult:
    status: str  # "OK" | "INSUFFICIENT_DATA"
    score: Optional[float] = None  # 0.0 (typical) - 1.0 (highly anomalous)
    is_outlier: bool = False
    sample_size: int = 0
    features: Optional[Dict[str, float]] = None


def extract_features(db: Session, evidence: Evidence) -> Optional[Dict[str, float]]:
    analysis = analyze_workflow(db, evidence)
    if analysis.workflow is None:
        return None

    max_overrun = 0.0
    for d in analysis.delays:
        overrun = d.actual_duration_minutes - d.max_duration_minutes
        max_overrun = max(max_overrun, overrun)

    return {
        "completed_step_count": float(len(analysis.completed_steps)),
        "missing_step_count": float(len(analysis.missing_steps)),
        "total_duration_minutes": float(total_duration_minutes(evidence)),
        "max_delay_overrun_minutes": float(max_overrun),
        "incomplete_record_count": float(len(analysis.incomplete_records)),
        "sequence_deviation_count": float(len(analysis.sequence_issues)),
    }


def _feature_matrix(db: Session) -> "tuple[list[int], np.ndarray]":
    """Builds the training matrix from every evidence item in the database
    that currently has an active workflow configured. Returns (evidence_ids,
    matrix) in matching row order."""
    all_evidence = db.query(Evidence).all()
    evidence_ids: List[int] = []
    rows: List[List[float]] = []

    for ev in all_evidence:
        feats = extract_features(db, ev)
        if feats is None:
            continue
        evidence_ids.append(ev.id)
        rows.append([feats[name] for name in FEATURE_NAMES])

    if not rows:
        return [], np.empty((0, len(FEATURE_NAMES)))
    return evidence_ids, np.array(rows, dtype=float)


def run_ml_analysis(db: Session, evidence: Evidence) -> MLResult:
    """Fits an Isolation Forest across all comparable evidence items in the
    database and returns this evidence item's anomaly score. Deterministic
    given a fixed dataset (random_state is pinned)."""
    evidence_ids, matrix = _feature_matrix(db)

    if len(evidence_ids) < MIN_SAMPLES_FOR_ML or evidence.id not in evidence_ids:
        feats = extract_features(db, evidence)
        return MLResult(status="INSUFFICIENT_DATA", sample_size=len(evidence_ids), features=feats)

    model = IsolationForest(n_estimators=200, contamination="auto", random_state=42)
    model.fit(matrix)

    # decision_function: higher = more "normal". We invert and min-max
    # normalize across the current dataset so the reported score is always
    # a stable 0-1 range regardless of how spread out decision_function's
    # raw values happen to be for this particular dataset.
    raw_scores = model.decision_function(matrix)
    inverted = -raw_scores
    lo, hi = float(inverted.min()), float(inverted.max())
    span = hi - lo if hi > lo else 1.0
    normalized = (inverted - lo) / span

    predictions = model.predict(matrix)  # -1 = outlier, 1 = inlier

    row_index = evidence_ids.index(evidence.id)
    score = float(normalized[row_index])
    is_outlier = bool(predictions[row_index] == -1)

    feats = dict(zip(FEATURE_NAMES, matrix[row_index].tolist()))

    return MLResult(
        status="OK",
        score=round(score, 4),
        is_outlier=is_outlier,
        sample_size=len(evidence_ids),
        features=feats,
    )
