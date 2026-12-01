"""
Pydantic schemas: request validation and response shaping.

Naming convention: fields are snake_case, matching the SQLAlchemy models and
Python/FastAPI conventions. The frontend's API service layer
(src/services/api/*.js) is responsible for adapting these to the camelCase
shape its components expect — see FRONTEND_INTEGRATION.md for the exact
field mapping.
"""

from __future__ import annotations

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

# ---------------------------------------------------------------------------
# Case
# ---------------------------------------------------------------------------


class CaseCreate(BaseModel):
    case_number: str = Field(..., min_length=3, max_length=40)
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    case_type: str = Field(..., min_length=1, max_length=60)
    status: Optional[str] = "ACTIVE"

    @field_validator("case_number")
    @classmethod
    def case_number_no_whitespace(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("case_number must not be blank")
        return v.strip().upper()


class CaseUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    case_type: Optional[str] = None
    status: Optional[str] = None


class CaseResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    case_number: str
    title: str
    description: Optional[str] = None
    case_type: str
    status: str
    created_at: datetime


class CaseSummaryResponse(CaseResponse):
    """Case response enriched with evidence/anomaly rollups, used by the
    case list and case-detail endpoints so the frontend doesn't need a
    second round trip to compute severity/anomaly counts."""

    evidence_count: int = 0
    anomaly_count: int = 0
    highest_severity: str = "LOW"
    highest_score: float = 0.0


# ---------------------------------------------------------------------------
# Evidence
# ---------------------------------------------------------------------------


class EvidenceCreate(BaseModel):
    evidence_number: str = Field(..., min_length=3, max_length=40)
    case_id: int
    evidence_type: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = None
    current_status: Optional[str] = "IN_PROGRESS"

    @field_validator("evidence_number")
    @classmethod
    def evidence_number_no_whitespace(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("evidence_number must not be blank")
        return v.strip().upper()

    @field_validator("evidence_type")
    @classmethod
    def evidence_type_upper(cls, v: str) -> str:
        return v.strip().upper()


class EvidenceUpdate(BaseModel):
    description: Optional[str] = None
    current_status: Optional[str] = None


class EvidenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    evidence_number: str
    case_id: int
    case_number: Optional[str] = None
    evidence_type: str
    description: Optional[str] = None
    current_status: str
    created_at: datetime


class EvidenceSummaryResponse(EvidenceResponse):
    score: float = 0.0
    severity: str = "LOW"
    anomaly_count: int = 0
    workflow_id: Optional[int] = None
    workflow_name: Optional[str] = None


# ---------------------------------------------------------------------------
# Evidence Event
# ---------------------------------------------------------------------------


class EvidenceEventCreate(BaseModel):
    event_type: str = Field(..., min_length=1, max_length=60)
    timestamp: datetime
    performed_by: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    status: Optional[str] = "COMPLETED"
    notes: Optional[str] = None
    document_available: bool = True
    metadata_complete: bool = True

    @field_validator("event_type")
    @classmethod
    def event_type_upper(cls, v: str) -> str:
        return v.strip().upper().replace(" ", "_")


class EvidenceEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    evidence_id: int
    event_type: str
    timestamp: datetime
    performed_by: Optional[str] = None
    department: Optional[str] = None
    location: Optional[str] = None
    status: Optional[str] = None
    notes: Optional[str] = None
    document_available: bool
    metadata_complete: bool


# ---------------------------------------------------------------------------
# Workflow / Workflow Step
# ---------------------------------------------------------------------------


class WorkflowStepCreate(BaseModel):
    step_order: int
    step_code: str = Field(..., min_length=1, max_length=60)
    step_name: str = Field(..., min_length=1, max_length=120)
    required: bool = True
    min_duration_minutes: Optional[int] = None
    max_duration_minutes: Optional[int] = None

    @field_validator("step_code")
    @classmethod
    def step_code_upper(cls, v: str) -> str:
        return v.strip().upper().replace(" ", "_")

    @field_validator("max_duration_minutes")
    @classmethod
    def max_after_min(cls, v, info):
        min_v = info.data.get("min_duration_minutes")
        if v is not None and min_v is not None and v < min_v:
            raise ValueError("max_duration_minutes must be >= min_duration_minutes")
        return v


class WorkflowStepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    workflow_id: int
    step_order: int
    step_code: str
    step_name: str
    required: bool
    min_duration_minutes: Optional[int] = None
    max_duration_minutes: Optional[int] = None


class WorkflowCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    evidence_type: str = Field(..., min_length=1, max_length=40)
    description: Optional[str] = None
    version: int = 1
    active: bool = True
    steps: List[WorkflowStepCreate] = Field(default_factory=list)

    @field_validator("evidence_type")
    @classmethod
    def evidence_type_upper(cls, v: str) -> str:
        return v.strip().upper()


class WorkflowUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    version: Optional[int] = None
    active: Optional[bool] = None


class WorkflowResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    evidence_type: str
    description: Optional[str] = None
    version: int
    active: bool
    steps: List[WorkflowStepResponse] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Anomaly
# ---------------------------------------------------------------------------


class AnomalyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    evidence_id: int
    evidence_number: Optional[str] = None
    anomaly_type: str
    severity: str
    score: float
    explanation: str
    recommended_action: str
    review_status: str
    created_at: datetime
    expected_value: Optional[str] = None
    actual_value: Optional[str] = None
    related_step: Optional[str] = None
    supporting_event_ids: Optional[str] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    review_note: Optional[str] = None


class AnomalyReviewUpdate(BaseModel):
    review_status: str = Field(..., description="PENDING | REVIEWED | DISMISSED | CONFIRMED")
    reviewed_by: Optional[str] = None
    review_note: Optional[str] = None

    @field_validator("review_status")
    @classmethod
    def valid_status(cls, v: str) -> str:
        allowed = {"PENDING", "REVIEWED", "DISMISSED", "CONFIRMED"}
        v = v.strip().upper()
        if v not in allowed:
            raise ValueError(f"review_status must be one of {sorted(allowed)}")
        return v


# ---------------------------------------------------------------------------
# Analysis
# ---------------------------------------------------------------------------


class AnalysisResponse(BaseModel):
    evidence_id: int
    evidence_number: str
    evidence_type: str
    workflow_id: Optional[int] = None
    workflow_name: Optional[str] = None
    expected_steps: List[str]
    completed_steps: List[str]
    missing_steps: List[str]
    sequence_issues: List[dict]
    delays: List[dict]
    incomplete_records: List[dict]
    ml_status: str  # "OK" | "INSUFFICIENT_DATA"
    ml_score: Optional[float] = None
    anomalies: List[AnomalyResponse]
    composite_score: float
    severity: str
    score_breakdown: dict


# ---------------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------------


class DashboardResponse(BaseModel):
    total_cases: int
    total_evidence: int
    total_anomalies: int
    high_severity_anomalies: int
    pending_reviews: int
    normal_evidence: int
    anomalous_evidence: int
    high_or_critical_evidence: int
    delayed_evidence: int
    missing_step_evidence: int
    anomaly_type_counts: dict
    severity_counts: dict
    evidence_type_breakdown: dict
