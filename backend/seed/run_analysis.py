"""
Runs the full analysis pipeline (rule-based + ML) for every evidence item
currently in the database, so the Anomaly table — and therefore the
dashboard and anomaly review queue — is populated immediately after
seeding, without needing to call POST /analyze manually for each item via
Swagger first.

Run with:
    python -m backend.seed.run_analysis
"""

from backend.database import SessionLocal
from backend.models import Evidence
from backend.services import anomaly_service


def main():
    db = SessionLocal()
    try:
        items = db.query(Evidence).order_by(Evidence.id).all()
        if not items:
            print("No evidence items found — run `python -m backend.seed.seed_data` first.")
            return
        for ev in items:
            try:
                result = anomaly_service.run_full_analysis(db, ev)
                print(
                    f"{ev.evidence_number}: composite_score={result['composite_score']:.2f} "
                    f"severity={result['severity']} anomalies={len(result['anomalies'])} "
                    f"ml_status={result['ml_status']}"
                )
            except ValueError as exc:
                print(f"{ev.evidence_number}: SKIPPED — {exc}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
