"""
End-to-end API tests. Each test builds its own minimal workflow/case/
evidence/events via the real HTTP API (not by poking the ORM directly), so
these tests double as executable documentation of how to use the API.
"""

from datetime import datetime, timedelta, timezone


def make_workflow(client, evidence_type="PHYSICAL"):
    payload = {
        "name": f"{evidence_type.title()} Test Workflow",
        "evidence_type": evidence_type,
        "version": 1,
        "active": True,
        "steps": [
            {"step_order": 1, "step_code": "COLLECTION", "step_name": "Collection", "required": True},
            {"step_order": 2, "step_code": "REGISTRATION", "step_name": "Registration", "required": True,
             "max_duration_minutes": 360},
            {"step_order": 3, "step_code": "TRANSFER", "step_name": "Transfer", "required": True,
             "max_duration_minutes": 240},
            {"step_order": 4, "step_code": "EXAMINATION", "step_name": "Examination", "required": True,
             "max_duration_minutes": 4320},
            {"step_order": 5, "step_code": "REPORT", "step_name": "Report", "required": True,
             "max_duration_minutes": 7200},
        ],
    }
    resp = client.post("/api/workflows", json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()


def make_case(client, case_number="CASE-T01"):
    resp = client.post(
        "/api/cases",
        json={"case_number": case_number, "title": "Test Case", "case_type": "Theft"},
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def make_evidence(client, case_id, evidence_number="EVD-T01", evidence_type="PHYSICAL"):
    resp = client.post(
        "/api/evidence",
        json={"evidence_number": evidence_number, "case_id": case_id, "evidence_type": evidence_type},
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def add_event(client, evidence_number, event_type, timestamp, **kwargs):
    payload = {"event_type": event_type, "timestamp": timestamp.isoformat(), **kwargs}
    resp = client.post(f"/api/evidence/{evidence_number}/events", json=payload)
    assert resp.status_code == 201, resp.text
    return resp.json()


BASE_TIME = datetime(2026, 1, 1, 9, 0, 0, tzinfo=timezone.utc)


# ---------------------------------------------------------------------------
# CRUD
# ---------------------------------------------------------------------------


def test_case_creation(client):
    case = make_case(client)
    assert case["case_number"] == "CASE-T01"
    assert case["status"] == "ACTIVE"
    assert case["evidence_count"] == 0

    dup = client.post("/api/cases", json={"case_number": "CASE-T01", "title": "Dup", "case_type": "Theft"})
    assert dup.status_code == 409


def test_evidence_creation(client):
    case = make_case(client)
    ev = make_evidence(client, case["id"])
    assert ev["evidence_number"] == "EVD-T01"
    assert ev["case_number"] == "CASE-T01"

    bad = client.post(
        "/api/evidence",
        json={"evidence_number": "EVD-BAD", "case_id": 99999, "evidence_type": "PHYSICAL"},
    )
    assert bad.status_code == 400


def test_event_creation_and_chronological_order(client):
    case = make_case(client)
    ev = make_evidence(client, case["id"])
    add_event(client, "EVD-T01", "REGISTRATION", BASE_TIME + timedelta(hours=2), performed_by="Clerk A")
    add_event(client, "EVD-T01", "COLLECTION", BASE_TIME, performed_by="Officer A")

    resp = client.get("/api/evidence/EVD-T01/events")
    assert resp.status_code == 200
    events = resp.json()
    assert [e["event_type"] for e in events] == ["COLLECTION", "REGISTRATION"]


def test_workflow_creation_with_steps(client):
    wf = make_workflow(client)
    assert wf["evidence_type"] == "PHYSICAL"
    assert len(wf["steps"]) == 5
    assert wf["steps"][0]["step_code"] == "COLLECTION"


# ---------------------------------------------------------------------------
# Detection engine
# ---------------------------------------------------------------------------


def test_missing_step_detection(client):
    make_workflow(client)
    case = make_case(client, "CASE-M01")
    ev = make_evidence(client, case["id"], "EVD-M01")

    add_event(client, "EVD-M01", "COLLECTION", BASE_TIME)
    add_event(client, "EVD-M01", "REGISTRATION", BASE_TIME + timedelta(hours=1))
    add_event(client, "EVD-M01", "TRANSFER", BASE_TIME + timedelta(hours=2))
    # EXAMINATION intentionally skipped
    add_event(client, "EVD-M01", "REPORT", BASE_TIME + timedelta(hours=3))

    resp = client.post("/api/evidence/EVD-M01/analyze")
    assert resp.status_code == 200, resp.text
    result = resp.json()

    assert "EXAMINATION" in result["missing_steps"]
    types = [a["anomaly_type"] for a in result["anomalies"]]
    assert "MISSING_STEP" in types
    missing = next(a for a in result["anomalies"] if a["anomaly_type"] == "MISSING_STEP")
    assert missing["severity"] in ("HIGH", "CRITICAL")
    assert "EXAMINATION" in missing["explanation"]


def test_delay_detection(client):
    make_workflow(client)
    case = make_case(client, "CASE-D01")
    make_evidence(client, case["id"], "EVD-D01")

    add_event(client, "EVD-D01", "COLLECTION", BASE_TIME)
    add_event(client, "EVD-D01", "REGISTRATION", BASE_TIME + timedelta(hours=1))
    # TRANSFER max_duration_minutes = 240 (4h); actual gap ~10 days
    add_event(client, "EVD-D01", "TRANSFER", BASE_TIME + timedelta(days=10))

    resp = client.post("/api/evidence/EVD-D01/analyze")
    assert resp.status_code == 200, resp.text
    result = resp.json()

    delay_anomalies = [a for a in result["anomalies"] if a["anomaly_type"] == "DELAY"]
    assert len(delay_anomalies) == 1
    assert delay_anomalies[0]["related_step"] == "TRANSFER"


def test_incomplete_record_detection(client):
    make_workflow(client)
    case = make_case(client, "CASE-I01")
    make_evidence(client, case["id"], "EVD-I01")

    add_event(client, "EVD-I01", "COLLECTION", BASE_TIME)
    add_event(
        client,
        "EVD-I01",
        "REGISTRATION",
        BASE_TIME + timedelta(hours=1),
        document_available=False,
        metadata_complete=False,
    )

    resp = client.post("/api/evidence/EVD-I01/analyze")
    assert resp.status_code == 200, resp.text
    result = resp.json()

    incomplete = [a for a in result["anomalies"] if a["anomaly_type"] == "INCOMPLETE_RECORD"]
    assert len(incomplete) == 1
    assert incomplete[0]["related_step"] == "REGISTRATION"


def test_wrong_sequence_detection(client):
    make_workflow(client)
    case = make_case(client, "CASE-S01")
    make_evidence(client, case["id"], "EVD-S01")

    add_event(client, "EVD-S01", "COLLECTION", BASE_TIME)
    add_event(client, "EVD-S01", "REGISTRATION", BASE_TIME + timedelta(hours=1))
    add_event(client, "EVD-S01", "TRANSFER", BASE_TIME + timedelta(hours=2))
    # REPORT recorded before EXAMINATION -> sequence anomaly
    add_event(client, "EVD-S01", "REPORT", BASE_TIME + timedelta(hours=3))
    add_event(client, "EVD-S01", "EXAMINATION", BASE_TIME + timedelta(hours=4))

    resp = client.post("/api/evidence/EVD-S01/analyze")
    assert resp.status_code == 200, resp.text
    result = resp.json()

    sequence_anomalies = [a for a in result["anomalies"] if a["anomaly_type"] == "WRONG_SEQUENCE"]
    assert len(sequence_anomalies) == 1
    assert sequence_anomalies[0]["related_step"] == "EXAMINATION"


def test_anomaly_creation_is_persisted_and_reviewable(client):
    make_workflow(client)
    case = make_case(client, "CASE-A01")
    make_evidence(client, case["id"], "EVD-A01")
    add_event(client, "EVD-A01", "COLLECTION", BASE_TIME)
    add_event(client, "EVD-A01", "REGISTRATION", BASE_TIME + timedelta(hours=1))

    analyze_resp = client.post("/api/evidence/EVD-A01/analyze")
    anomaly_id = analyze_resp.json()["anomalies"][0]["id"]

    listed = client.get("/api/anomalies")
    assert listed.status_code == 200
    assert any(a["id"] == anomaly_id for a in listed.json())

    review = client.put(f"/api/anomalies/{anomaly_id}/review", json={"review_status": "CONFIRMED", "reviewed_by": "Investigator D. Cho"})
    assert review.status_code == 200
    assert review.json()["review_status"] == "CONFIRMED"
    assert review.json()["reviewed_by"] == "Investigator D. Cho"


def test_dashboard_summary_reflects_real_data(client):
    make_workflow(client)
    case = make_case(client, "CASE-DASH")
    make_evidence(client, case["id"], "EVD-DASH")
    add_event(client, "EVD-DASH", "COLLECTION", BASE_TIME)
    add_event(client, "EVD-DASH", "REGISTRATION", BASE_TIME + timedelta(hours=1))
    client.post("/api/evidence/EVD-DASH/analyze")

    resp = client.get("/api/dashboard/summary")
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_cases"] == 1
    assert data["total_evidence"] == 1
    assert data["total_anomalies"] >= 1
    assert data["missing_step_evidence"] == 1
