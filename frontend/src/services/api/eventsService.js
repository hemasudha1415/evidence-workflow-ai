import { apiClient } from './client.js';
import { USE_MOCK, mockDelay } from '../config.js';
import { mockEvents, getEventsForEvidence } from '../../data/mockEvents.js';
import { sortEventsByTimestamp } from '../../utils/workflowUtils.js';
import { mapEvent, toEventPayload } from './mappers.js';

let mockEventCounter = 9000;

export async function getTimeline(evidenceId) {
  if (USE_MOCK) {
    return mockDelay(sortEventsByTimestamp(getEventsForEvidence(evidenceId)));
  }
  const raw = await apiClient.get(`/evidence/${evidenceId}/timeline`);
  return (raw || []).map(mapEvent);
}

// FR-010: manual single-event entry (Forensic/Department User). In mock
// mode this appends directly to the in-memory event log so the timeline
// reflects the new entry immediately. In live mode this posts to the
// path-based backend route (POST /evidence/{id}/events) — the only URL
// change required anywhere in the frontend to connect to this backend,
// see FRONTEND_INTEGRATION.md Section 4.
export async function createEvent(payload) {
  if (USE_MOCK) {
    const record = {
      id: `EVT-${mockEventCounter++}`,
      department: '',
      location: '',
      status: 'COMPLETED',
      notes: '',
      documentAvailable: true,
      metadataComplete: true,
      ...payload,
    };
    if (!mockEvents[payload.evidenceId]) mockEvents[payload.evidenceId] = [];
    mockEvents[payload.evidenceId].push(record);
    return mockDelay(record);
  }
  const raw = await apiClient.post(`/evidence/${payload.evidenceId}/events`, toEventPayload(payload));
  return mapEvent(raw);
}

// FR-011 / FR-045: bulk CSV-derived event ingestion. Not wired to any UI
// control today; kept functional for future use.
export async function bulkUploadEvents(events) {
  if (USE_MOCK) {
    return mockDelay({ accepted: events.length, rejected: 0, errors: [] });
  }
  if (!events.length) return { accepted: 0, rejected: 0, errors: [] };
  const evidenceId = events[0].evidenceId;
  return apiClient.post(`/evidence/${evidenceId}/events/bulk`, events.map(toEventPayload));
}
