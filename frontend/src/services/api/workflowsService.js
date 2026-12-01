import { apiClient } from './client.js';
import { USE_MOCK, mockDelay } from '../config.js';
import { mockWorkflowTemplates, getWorkflowTemplateById } from '../../data/mockWorkflows.js';
import { mapWorkflow } from './mappers.js';

export async function listWorkflows() {
  if (USE_MOCK) {
    return mockDelay(mockWorkflowTemplates);
  }
  const raw = await apiClient.get('/workflows');
  return (raw || []).map(mapWorkflow);
}

// `workflowTemplateId` may be either the backend's numeric workflow id
// (e.g. fetched from evidence.workflowTemplateId) or an evidence_type
// string (e.g. "BIOLOGICAL") — the mapped Evidence object hands back the
// evidence_type here, since the backend doesn't store a workflow id
// directly on Evidence rows. Both forms resolve to the same workflow.
export async function getWorkflow(workflowTemplateId) {
  if (USE_MOCK) {
    return mockDelay(getWorkflowTemplateById(workflowTemplateId));
  }
  const isNumericId = /^\d+$/.test(String(workflowTemplateId));
  if (isNumericId) {
    const raw = await apiClient.get(`/workflows/${workflowTemplateId}`);
    return mapWorkflow(raw);
  }
  const matches = await apiClient.get(
    `/workflows?evidence_type=${encodeURIComponent(workflowTemplateId)}&active_only=true`
  );
  return matches && matches.length ? mapWorkflow(matches[0]) : null;
}

// Admin-only (FR-012–FR-016). Not wired to any UI control today; kept
// functional for future use.
export async function saveWorkflow(payload) {
  if (USE_MOCK) {
    return mockDelay({ ...payload, id: payload.id || `WF-${Date.now()}` });
  }
  const body = {
    name: payload.name,
    evidence_type: payload.evidenceType,
    version: payload.version || 1,
    active: payload.active !== false,
    steps: (payload.steps || []).map((s) => ({
      step_order: s.orderIndex,
      step_code: s.stepId,
      step_name: s.stepName || s.stepId,
      required: s.isMandatory !== false,
      min_duration_minutes: s.minDurationFromPreviousHours != null ? Math.round(s.minDurationFromPreviousHours * 60) : null,
      max_duration_minutes: s.maxDurationFromPreviousHours != null ? Math.round(s.maxDurationFromPreviousHours * 60) : null,
    })),
  };
  const raw = await apiClient.post('/workflows', body);
  return mapWorkflow(raw);
}
