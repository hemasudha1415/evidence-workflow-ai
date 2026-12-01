
"""
SQLAlchemy models for Evidence Workflow AI.

Existing models:
    Case, Evidence, EvidenceEvent, Workflow, WorkflowStep, Anomaly

Added models:
    User, BlockchainBlock, AuditLog
"""

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from backend.database import Base


def utcnow():
    return datetime.now(timezone.utc)


# ---------------------------------------------------------
# USER ACCOUNTS AND ROLE-BASED ACCESS
# ---------------------------------------------------------

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True, nullable=False)
    email = Column(String, unique=True, index=True, nullable=True)
    password_hash = Column(String, nullable=False)
    role = Column(String, nullable=False, default="USER")
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)


# ---------------------------------------------------------
# EXISTING CASE AND EVIDENCE MODELS
# ---------------------------------------------------------

class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True, index=True)
    case_number = Column(String, unique=True, index=True, nullable=False)
    title = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    case_type = Column(String, nullable=False)
    status = Column(String, nullable=False, default="ACTIVE")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    evidence_items = relationship(
        "Evidence",
        back_populates="case",
        cascade="all, delete-orphan",
        order_by="Evidence.id",
    )


class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(Integer, primary_key=True, index=True)
    evidence_number = Column(String, unique=True, index=True, nullable=False)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    evidence_type = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    current_status = Column(String, nullable=False, default="IN_PROGRESS")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    case = relationship("Case", back_populates="evidence_items")
    events = relationship(
        "EvidenceEvent",
        back_populates="evidence",
        cascade="all, delete-orphan",
        order_by="EvidenceEvent.timestamp",
    )
    anomalies = relationship(
        "Anomaly",
        back_populates="evidence",
        cascade="all, delete-orphan",
        order_by="Anomaly.created_at",
    )

    @property
    def case_number(self):
        """Return the human-facing case number."""
        return self.case.case_number if self.case else None


class EvidenceEvent(Base):
    __tablename__ = "evidence_events"

    id = Column(Integer, primary_key=True, index=True)
    evidence_id = Column(Integer, ForeignKey("evidence.id"), nullable=False)
    event_type = Column(String, nullable=False)
    timestamp = Column(DateTime(timezone=True), nullable=False)
    performed_by = Column(String, nullable=True)
    department = Column(String, nullable=True)
    location = Column(String, nullable=True)
    status = Column(String, nullable=True, default="COMPLETED")
    notes = Column(Text, nullable=True)
    document_available = Column(Boolean, nullable=False, default=True)
    metadata_complete = Column(Boolean, nullable=False, default=True)

    evidence = relationship("Evidence", back_populates="events")


class Workflow(Base):
    __tablename__ = "workflows"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    evidence_type = Column(String, nullable=False, index=True)
    description = Column(Text, nullable=True)
    version = Column(Integer, nullable=False, default=1)
    active = Column(Boolean, nullable=False, default=True)

    steps = relationship(
        "WorkflowStep",
        back_populates="workflow",
        cascade="all, delete-orphan",
        order_by="WorkflowStep.step_order",
    )


class WorkflowStep(Base):
    __tablename__ = "workflow_steps"

    id = Column(Integer, primary_key=True, index=True)
    workflow_id = Column(Integer, ForeignKey("workflows.id"), nullable=False)
    step_order = Column(Integer, nullable=False)
    step_code = Column(String, nullable=False)
    step_name = Column(String, nullable=False)
    required = Column(Boolean, nullable=False, default=True)
    min_duration_minutes = Column(Integer, nullable=True)
    max_duration_minutes = Column(Integer, nullable=True)

    workflow = relationship("Workflow", back_populates="steps")


class Anomaly(Base):
    __tablename__ = "anomalies"

    id = Column(Integer, primary_key=True, index=True)
    evidence_id = Column(Integer, ForeignKey("evidence.id"), nullable=False)
    anomaly_type = Column(String, nullable=False)
    severity = Column(String, nullable=False)
    score = Column(Float, nullable=False)
    explanation = Column(Text, nullable=False)
    recommended_action = Column(Text, nullable=False)
    review_status = Column(String, nullable=False, default="PENDING")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    expected_value = Column(Text, nullable=True)
    actual_value = Column(Text, nullable=True)
    related_step = Column(String, nullable=True)
    supporting_event_ids = Column(Text, nullable=True)
    reviewed_by = Column(String, nullable=True)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    review_note = Column(Text, nullable=True)

    evidence = relationship("Evidence", back_populates="anomalies")

    @property
    def evidence_number(self):
        """Return the human-facing evidence number."""
        return self.evidence.evidence_number if self.evidence else None


# ---------------------------------------------------------
# TAMPER-EVIDENT BLOCKCHAIN-STYLE LEDGER
# ---------------------------------------------------------

class BlockchainBlock(Base):
    __tablename__ = "blockchain_blocks"

    id = Column(Integer, primary_key=True, index=True)
    block_number = Column(Integer, unique=True, index=True, nullable=False)
    timestamp = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    record_type = Column(String, nullable=False)
    record_id = Column(String, nullable=False)
    data_hash = Column(String, nullable=False)
    previous_hash = Column(String, nullable=False)
    block_hash = Column(String, unique=True, nullable=False)
    created_by = Column(String, nullable=True)


# ---------------------------------------------------------
# SECURITY AND AUDIT HISTORY
# ---------------------------------------------------------

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    username = Column(String, nullable=True)
    action = Column(String, nullable=False)
    resource_type = Column(String, nullable=False)
    resource_id = Column(String, nullable=True)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    ip_address = Column(String, nullable=True)

    user = relationship("User")
