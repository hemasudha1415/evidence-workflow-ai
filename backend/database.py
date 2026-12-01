"""
Database configuration for the Evidence Workflow Gap Detection backend.

Uses SQLite for a B.Tech prototype (PRD Section 2 / build-spec Section 2):
no external database server is required. The database file lives at the
project root as `evidence_workflow.db` and is created automatically the
first time the application starts — existing data is never dropped by
`init_db()`. Use `reset_db.py` for a deliberate development reset.
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATABASE_PATH = os.path.join(BASE_DIR, "evidence_workflow.db")
DATABASE_URL = f"sqlite:///{DATABASE_PATH}"

# check_same_thread=False is required for SQLite + FastAPI's threaded
# request handling; SQLAlchemy still serializes access safely for this
# prototype's request volume.
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """FastAPI dependency that yields a request-scoped DB session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """
    Creates any tables that don't already exist. Safe to call on every
    application startup — it never drops or truncates existing tables/data.
    Models must be imported before this runs so Base.metadata is populated
    (see main.py).
    """
    Base.metadata.create_all(bind=engine)
