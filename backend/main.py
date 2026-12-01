"""
AI-Based Missing Evidence & Workflow Gap Detection System — Backend

FastAPI application entrypoint. Run with:

    uvicorn backend.main:app --reload

Swagger UI: http://127.0.0.1:8000/docs
ReDoc:      http://127.0.0.1:8000/redoc

This is a B.Tech academic prototype. It operates exclusively on synthetic,
demonstration data (see backend/seed/seed_data.py) and does not use, claim
to use, or connect to any real police or forensic investigation records.
Every anomaly it reports is a potential workflow gap for human review — the
system never asserts theft, tampering, or investigator misconduct.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from backend import models  # noqa: F401  (ensures models are registered on Base before create_all)
from backend.database import init_db
from backend.routes import (
    anomaly_routes,
    analysis_routes,
    auth_routes,
    case_routes,
    dashboard_routes,
    event_routes,
    evidence_routes,
    workflow_routes,
    blockchain_routes,)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: create any missing tables. Never drops existing data — see
    # database.init_db().
    init_db()
    yield
    # No shutdown work needed for this prototype.


app = FastAPI(
    title="Evidence Workflow Gap Detection API",
    description=(
        "Decision-support API for detecting missing, delayed, incomplete, and "
        "out-of-sequence events in evidence-handling workflows. Prototype build "
        "for academic demonstration — synthetic data only."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# --- CORS -------------------------------------------------------------------
# Local frontend development origins (Vite default + a couple of common
# alternates). Kept intentionally simple for a prototype — no wildcard, no
# production-grade origin management.
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Health"])
def root():
    return {
        "service": "Evidence Workflow Gap Detection API",
        "status": "ok",
        "docs": "/docs",
        "note": "Prototype — synthetic data only, not connected to any real investigation records.",
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok"}


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"message": "An unexpected server error occurred.", "detail": str(exc)},
    )

app.include_router(auth_routes.router)
app.include_router(case_routes.router)
app.include_router(evidence_routes.router)
app.include_router(event_routes.router)
app.include_router(workflow_routes.router)
app.include_router(anomaly_routes.router)
app.include_router(anomaly_routes.evidence_anomalies_router)
app.include_router(analysis_routes.router)
app.include_router(analysis_routes.bulk_router)
app.include_router(dashboard_routes.router)
app.include_router(blockchain_routes.router)    