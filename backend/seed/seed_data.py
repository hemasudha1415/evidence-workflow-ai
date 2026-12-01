"""
Synthetic demonstration data loader.

Everything in this file is SYNTHETIC and created purely for academic
demonstration (build spec Section 23 / PRD Section 25.3). It does not
represent, and must never be presented as, real police or forensic
investigation data.

Run with:
    python -m backend.seed.seed_data

Seeding is idempotent: if cases already exist in the database, this script
does nothing (prints a message) rather than creating duplicates. Use
reset_db.py first if you want a completely clean reseed.

Scenarios created (mirrors the project PRD's six demo scenarios and the
frontend's bundled mock data, so a live demo tells a consistent story
whether the frontend is pointed at the backend or running in its own
built-in mock mode):

  CASE-001 / EVD-001  Physical evidence, fully conformant workflow
  CASE-002 / EVD-002  Physical evidence, missing EXAMINATION record
  CASE-003 / EVD-003  Physical evidence, unusually long LAB_RECEIVED -> EXAMINATION delay
  CASE-004 / EVD-004  Physical evidence, incomplete TRANSFER record
  CASE-005 / EVD-005  Digital evidence, REPORT recorded before EXAMINATION (sequence anomaly)
  CASE-006 / EVD-006  Biological evidence, multiple simultaneous anomalies
"""

from datetime import datetime, timezone

from backend.database import SessionLocal, init_db
from backend.models import Case, Evidence, EvidenceEvent, Workflow, WorkflowStep


def dt(iso: str) -> datetime:
    return datetime.fromisoformat(iso.replace("Z", "+00:00"))


def hours(h: float) -> int:
    return round(h * 60)


# ---------------------------------------------------------------------------
# Workflow templates (mirrors frontend src/data/mockWorkflows.js exactly, so
# the same evidence type produces the same expected workflow whether the UI
# is running against this backend or its own bundled mock data).
# ---------------------------------------------------------------------------

WORKFLOW_DEFINITIONS = {
    "PHYSICAL": {
        "name": "Physical Evidence Workflow",
        "steps": [
            ("COLLECTION", "Collection", True, None, None),
            ("REGISTRATION", "Registration", True, None, hours(6)),
            ("PACKAGING", "Packaging", True, None, hours(12)),
            ("STORAGE", "Storage", True, None, hours(24)),
            ("TRANSFER", "Transfer", True, None, hours(240)),
            ("LAB_RECEIVED", "Laboratory Receipt", True, None, hours(24)),
            ("EXAMINATION", "Examination", True, hours(1), hours(72)),
            ("REPORT", "Report", True, None, hours(120)),
            ("CLOSURE", "Closure", True, None, hours(168)),
        ],
    },
    "DIGITAL": {
        "name": "Digital Evidence Workflow",
        "steps": [
            ("COLLECTION", "Collection", True, None, None),
            ("REGISTRATION", "Registration", True, None, hours(6)),
            ("HASH_GENERATION", "Hash Generation", True, None, hours(4)),
            ("SECURE_STORAGE", "Secure Storage", True, None, hours(12)),
            ("TRANSFER", "Transfer", True, None, hours(72)),
            ("EXAMINATION", "Examination", True, None, hours(48)),
            ("ANALYSIS", "Analysis", True, None, hours(96)),
            ("REPORT", "Report", True, None, hours(120)),
            ("CLOSURE", "Closure", True, None, hours(168)),
        ],
    },
    "BIOLOGICAL": {
        "name": "Biological Evidence Workflow",
        "steps": [
            ("COLLECTION", "Collection", True, None, None),
            ("REGISTRATION", "Registration", True, None, hours(4)),
            ("PACKAGING", "Packaging", True, None, hours(4)),
            ("STORAGE", "Storage", True, None, hours(8)),
            ("TRANSFER", "Transfer", True, None, hours(48)),
            ("LAB_RECEIVED", "Laboratory Receipt", True, None, hours(12)),
            ("EXAMINATION", "Examination", True, hours(1), hours(48)),
            ("REPORT", "Report", True, None, hours(96)),
            ("CLOSURE", "Closure", True, None, hours(168)),
        ],
    },
    "DOCUMENT": {
        "name": "Document Evidence Workflow",
        "steps": [
            ("COLLECTION", "Collection", True, None, None),
            ("REGISTRATION", "Registration", True, None, hours(6)),
            ("STORAGE", "Storage", True, None, hours(12)),
            ("TRANSFER", "Transfer", True, None, hours(72)),
            ("EXAMINATION", "Examination", True, None, hours(72)),
            ("REPORT", "Report", True, None, hours(120)),
            ("CLOSURE", "Closure", True, None, hours(168)),
        ],
    },
}


def create_workflows(db):
    created = {}
    for evidence_type, definition in WORKFLOW_DEFINITIONS.items():
        wf = Workflow(
            name=definition["name"],
            evidence_type=evidence_type,
            description=f"Default expected workflow for {evidence_type.title()} evidence (prototype configuration).",
            version=1,
            active=True,
        )
        db.add(wf)
        db.flush()
        for order, (code, name, required, min_m, max_m) in enumerate(definition["steps"], start=1):
            db.add(
                WorkflowStep(
                    workflow_id=wf.id,
                    step_order=order,
                    step_code=code,
                    step_name=name,
                    required=required,
                    min_duration_minutes=min_m,
                    max_duration_minutes=max_m,
                )
            )
        created[evidence_type] = wf
    db.flush()
    return created


def add_event(db, evidence, event_type, timestamp, performed_by, department="", location="",
              notes="", document_available=True, metadata_complete=True, status="COMPLETED"):
    db.add(
        EvidenceEvent(
            evidence_id=evidence.id,
            event_type=event_type,
            timestamp=dt(timestamp),
            performed_by=performed_by,
            department=department,
            location=location,
            status=status,
            notes=notes,
            document_available=document_available,
            metadata_complete=metadata_complete,
        )
    )


def seed(db):
    if db.query(Case).count() > 0:
        print("Seed data already present — skipping (use reset_db.py for a clean reseed).")
        return

    create_workflows(db)

    # ---------------------------------------------------------------
    # CASE-001 / EVD-001 — Normal, fully conformant physical workflow
    # ---------------------------------------------------------------
    case1 = Case(
        case_number="CASE-001",
        title="Residential Burglary — Birchwood Lane",
        description="Synthetic demonstration case.",
        case_type="Theft",
        status="ACTIVE",
    )
    db.add(case1)
    db.flush()
    evd1 = Evidence(
        evidence_number="EVD-001",
        case_id=case1.id,
        evidence_type="PHYSICAL",
        description="Pry bar recovered from rear entry point",
        current_status="CLOSED",
    )
    db.add(evd1)
    db.flush()
    add_event(db, evd1, "COLLECTION", "2026-06-02T08:10:00Z", "Ofc. R. Nakamura", "Patrol Division", "14 Birchwood Lane", "Recovered from rear garden")
    add_event(db, evd1, "REGISTRATION", "2026-06-02T09:00:00Z", "Clerk T. Osei", "Evidence Intake", "Central Evidence Room", "Logged into register as EVD-001")
    add_event(db, evd1, "PACKAGING", "2026-06-02T10:15:00Z", "Clerk T. Osei", "Evidence Intake", "Central Evidence Room", "Sealed in tamper-evident bag #4471")
    add_event(db, evd1, "STORAGE", "2026-06-02T11:00:00Z", "Clerk T. Osei", "Evidence Intake", "Secure Storage — Shelf B12")
    add_event(db, evd1, "TRANSFER", "2026-06-03T09:00:00Z", "Ofc. L. Marsh", "Evidence Intake", "Transit to Regional Forensic Lab", "Transport log #TR-2231")
    add_event(db, evd1, "LAB_RECEIVED", "2026-06-03T15:00:00Z", "Tech. S. Aldana", "Regional Forensic Lab", "Lab Receiving Bay", "Seal verified intact")
    add_event(db, evd1, "EXAMINATION", "2026-06-04T10:00:00Z", "Analyst P. Novak", "Toolmark Unit", "Regional Forensic Lab", "Toolmark comparison performed")
    add_event(db, evd1, "REPORT", "2026-06-05T09:00:00Z", "Analyst P. Novak", "Toolmark Unit", "Regional Forensic Lab", "Report #RPT-1188 finalized")
    add_event(db, evd1, "CLOSURE", "2026-06-06T09:00:00Z", "Investigator D. Cho", "Investigations")

    # ---------------------------------------------------------------
    # CASE-002 / EVD-002 — Missing EXAMINATION record
    # ---------------------------------------------------------------
    case2 = Case(case_number="CASE-002", title="Assault Investigation — Elmfield District",
                 description="Synthetic demonstration case.", case_type="Assault", status="ACTIVE")
    db.add(case2)
    db.flush()
    evd2 = Evidence(evidence_number="EVD-002", case_id=case2.id, evidence_type="PHYSICAL",
                     description="Clothing item recovered from complainant", current_status="IN_PROGRESS")
    db.add(evd2)
    db.flush()
    add_event(db, evd2, "COLLECTION", "2026-06-04T09:20:00Z", "Ofc. M. Reyes", "Patrol Division", "Elmfield District Clinic", "Recovered per complainant consent")
    add_event(db, evd2, "REGISTRATION", "2026-06-04T10:00:00Z", "Clerk T. Osei", "Evidence Intake", "Central Evidence Room")
    add_event(db, evd2, "PACKAGING", "2026-06-04T10:45:00Z", "Clerk T. Osei", "Evidence Intake", "Central Evidence Room", "Sealed in paper evidence bag #4502")
    add_event(db, evd2, "STORAGE", "2026-06-04T11:30:00Z", "Clerk T. Osei", "Evidence Intake", "Secure Storage — Shelf C04")
    add_event(db, evd2, "TRANSFER", "2026-06-05T08:00:00Z", "Ofc. L. Marsh", "Evidence Intake", "Transit to Regional Forensic Lab", "Transport log #TR-2244")
    add_event(db, evd2, "LAB_RECEIVED", "2026-06-05T13:00:00Z", "Tech. S. Aldana", "Regional Forensic Lab", "Lab Receiving Bay")
    # EXAMINATION intentionally not recorded
    add_event(db, evd2, "REPORT", "2026-06-06T09:00:00Z", "Analyst P. Novak", "Biology Unit", "Regional Forensic Lab", "Report #RPT-1201 finalized")
    add_event(db, evd2, "CLOSURE", "2026-06-07T09:00:00Z", "Investigator A. Whitfield", "Investigations")

    # ---------------------------------------------------------------
    # CASE-003 / EVD-003 — Unusually long LAB_RECEIVED -> EXAMINATION delay
    # ---------------------------------------------------------------
    case3 = Case(case_number="CASE-003", title="Vehicle Theft — Harbor Road",
                 description="Synthetic demonstration case.", case_type="Theft", status="ACTIVE")
    db.add(case3)
    db.flush()
    evd3 = Evidence(evidence_number="EVD-003", case_id=case3.id, evidence_type="PHYSICAL",
                     description="Ignition lock cylinder removed from vehicle", current_status="IN_PROGRESS")
    db.add(evd3)
    db.flush()
    add_event(db, evd3, "COLLECTION", "2026-06-06T10:40:00Z", "Ofc. K. Bianchi", "Patrol Division", "Harbor Road Lot 7", "Recovered from vehicle interior")
    add_event(db, evd3, "REGISTRATION", "2026-06-06T11:20:00Z", "Clerk T. Osei", "Evidence Intake", "Central Evidence Room")
    add_event(db, evd3, "PACKAGING", "2026-06-06T12:00:00Z", "Clerk T. Osei", "Evidence Intake", "Central Evidence Room", "Sealed in evidence box #1187")
    add_event(db, evd3, "STORAGE", "2026-06-06T12:45:00Z", "Clerk T. Osei", "Evidence Intake", "Secure Storage — Shelf A09")
    add_event(db, evd3, "TRANSFER", "2026-06-07T09:00:00Z", "Ofc. L. Marsh", "Evidence Intake", "Transit to Regional Forensic Lab", "Transport log #TR-2255")
    add_event(db, evd3, "LAB_RECEIVED", "2026-06-07T14:00:00Z", "Tech. S. Aldana", "Regional Forensic Lab", "Lab Receiving Bay")
    add_event(db, evd3, "EXAMINATION", "2026-06-21T16:00:00Z", "Analyst J. Farrow", "Toolmark Unit", "Regional Forensic Lab", "Examination performed after backlog delay")
    add_event(db, evd3, "REPORT", "2026-06-22T10:00:00Z", "Analyst J. Farrow", "Toolmark Unit", "Regional Forensic Lab", "Report #RPT-1219 finalized")
    add_event(db, evd3, "CLOSURE", "2026-06-23T10:00:00Z", "Investigator D. Cho", "Investigations")

    # ---------------------------------------------------------------
    # CASE-004 / EVD-004 — Incomplete TRANSFER record
    # ---------------------------------------------------------------
    case4 = Case(case_number="CASE-004", title="Fraud Inquiry — Meridian Trading Co.",
                 description="Synthetic demonstration case.", case_type="Fraud", status="ACTIVE")
    db.add(case4)
    db.flush()
    evd4 = Evidence(evidence_number="EVD-004", case_id=case4.id, evidence_type="PHYSICAL",
                     description="Financial ledger — 3 volumes, seized from office", current_status="IN_PROGRESS")
    db.add(evd4)
    db.flush()
    add_event(db, evd4, "COLLECTION", "2026-06-08T11:10:00Z", "Ofc. N. Petrova", "Fraud Division", "Meridian Trading Co. — Office 3", "Seized under warrant")
    add_event(db, evd4, "REGISTRATION", "2026-06-08T12:00:00Z", "Clerk R. Boyd", "Evidence Intake", "Central Evidence Room")
    add_event(db, evd4, "PACKAGING", "2026-06-08T13:00:00Z", "Clerk R. Boyd", "Evidence Intake", "Central Evidence Room", "Boxed — 3 ledger volumes")
    add_event(db, evd4, "STORAGE", "2026-06-08T14:00:00Z", "Clerk R. Boyd", "Evidence Intake", "Secure Storage — Shelf D02")
    add_event(db, evd4, "TRANSFER", "2026-06-09T09:00:00Z", "Ofc. L. Marsh", "Evidence Intake", "",
              "Handover to forensic accounting courier", document_available=False, metadata_complete=False)
    add_event(db, evd4, "LAB_RECEIVED", "2026-06-09T15:00:00Z", "Tech. C. Odum", "Forensic Accounting Unit", "Lab Receiving Bay")
    add_event(db, evd4, "EXAMINATION", "2026-06-10T11:00:00Z", "Analyst F. Guillory", "Forensic Accounting Unit", "Regional Forensic Lab", "Ledger entries cross-referenced")
    add_event(db, evd4, "REPORT", "2026-06-11T10:00:00Z", "Analyst F. Guillory", "Forensic Accounting Unit", "Regional Forensic Lab", "Report #RPT-1233 finalized")
    add_event(db, evd4, "CLOSURE", "2026-06-12T10:00:00Z", "Investigator A. Whitfield", "Investigations")

    # ---------------------------------------------------------------
    # CASE-005 / EVD-005 — Report generated before examination (digital)
    # ---------------------------------------------------------------
    case5 = Case(case_number="CASE-005", title="Cybercrime Referral — Unauthorized Access",
                 description="Synthetic demonstration case.", case_type="Cybercrime", status="ACTIVE")
    db.add(case5)
    db.flush()
    evd5 = Evidence(evidence_number="EVD-005", case_id=case5.id, evidence_type="DIGITAL",
                     description="Server access log export (.evtx, 480 MB)", current_status="IN_PROGRESS")
    db.add(evd5)
    db.flush()
    add_event(db, evd5, "COLLECTION", "2026-06-10T13:50:00Z", "Ofc. H. Delgado", "Cybercrime Unit", "Meridian Trading Co. — Server Room", "Server access log exported")
    add_event(db, evd5, "REGISTRATION", "2026-06-10T14:30:00Z", "Clerk R. Boyd", "Evidence Intake", "Digital Evidence Vault")
    add_event(db, evd5, "HASH_GENERATION", "2026-06-10T15:00:00Z", "Tech. I. Solberg", "Digital Forensics Unit", "Digital Forensics Lab", "SHA-256 hash recorded")
    add_event(db, evd5, "SECURE_STORAGE", "2026-06-10T15:30:00Z", "Tech. I. Solberg", "Digital Forensics Unit", "Encrypted Evidence Server")
    add_event(db, evd5, "TRANSFER", "2026-06-11T09:00:00Z", "Tech. I. Solberg", "Digital Forensics Unit", "Transfer to Analysis Workstation", "Internal transfer, chain logged")
    add_event(db, evd5, "REPORT", "2026-06-11T18:00:00Z", "Analyst Q. Ibrahim", "Digital Forensics Unit", "Digital Forensics Lab", "Report #RPT-1240 drafted")
    add_event(db, evd5, "EXAMINATION", "2026-06-12T10:00:00Z", "Analyst Q. Ibrahim", "Digital Forensics Unit", "Digital Forensics Lab", "Log examination performed after report drafted")
    add_event(db, evd5, "ANALYSIS", "2026-06-12T15:00:00Z", "Analyst Q. Ibrahim", "Digital Forensics Unit", "Digital Forensics Lab", "Access pattern analysis completed")
    add_event(db, evd5, "CLOSURE", "2026-06-13T10:00:00Z", "Investigator S. Marchetti", "Investigations")

    # ---------------------------------------------------------------
    # CASE-006 / EVD-006 — Multiple anomalies (missing step + delay + incomplete record)
    # ---------------------------------------------------------------
    case6 = Case(case_number="CASE-006", title="Assault Investigation — Fenwick Park",
                 description="Synthetic demonstration case.", case_type="Assault", status="ACTIVE")
    db.add(case6)
    db.flush()
    evd6 = Evidence(evidence_number="EVD-006", case_id=case6.id, evidence_type="BIOLOGICAL",
                     description="Trace sample swab from scene", current_status="IN_PROGRESS")
    db.add(evd6)
    db.flush()
    add_event(db, evd6, "COLLECTION", "2026-06-12T14:30:00Z", "Ofc. G. Ferreira", "Patrol Division", "Fenwick Park — North Trail", "Swab collected at scene")
    add_event(db, evd6, "REGISTRATION", "2026-06-12T15:00:00Z", "Clerk T. Osei", "Evidence Intake", "Central Evidence Room")
    add_event(db, evd6, "PACKAGING", "2026-06-12T15:30:00Z", "Clerk T. Osei", "Evidence Intake", "Central Evidence Room", "", metadata_complete=False)
    add_event(db, evd6, "STORAGE", "2026-06-12T16:00:00Z", "Clerk T. Osei", "Evidence Intake", "Refrigerated Storage — Unit 2")
    add_event(db, evd6, "TRANSFER", "2026-06-13T08:00:00Z", "Ofc. L. Marsh", "Evidence Intake", "Transit to Regional Forensic Lab", "Transport log #TR-2270")
    add_event(db, evd6, "LAB_RECEIVED", "2026-06-15T20:00:00Z", "Tech. S. Aldana", "Regional Forensic Lab", "Lab Receiving Bay", "Received well past routine intake window")
    # EXAMINATION intentionally not recorded
    add_event(db, evd6, "REPORT", "2026-06-17T10:00:00Z", "Analyst P. Novak", "Biology Unit", "Regional Forensic Lab", "Report #RPT-1258 finalized")
    add_event(db, evd6, "CLOSURE", "2026-06-18T10:00:00Z", "Investigator D. Cho", "Investigations")

    db.commit()
    print("Seed data created: 6 cases, 6 evidence items, 4 workflow templates, ~55 events.")
    print("Run POST /api/evidence/{id}/analyze for EVD-001..EVD-006 to generate anomalies,")
    print("or use `python -m backend.seed.run_analysis` to analyze all seeded evidence at once.")


def main():
    init_db()
    db = SessionLocal()
    try:
        seed(db)
    finally:
        db.close()


if __name__ == "__main__":
    main()
