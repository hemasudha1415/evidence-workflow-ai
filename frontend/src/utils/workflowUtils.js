import { STEP_STATUS } from '../constants/anomalyTypes.js';

// Orders an evidence item's events chronologically (PRD Section 16.3):
// ascending by timestamp, with event_id as a stable tiebreaker.
export function sortEventsByTimestamp(events) {
  return [...events].sort((a, b) => {
    const diff = new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
    if (diff !== 0) return diff;
    return a.id.localeCompare(b.id);
  });
}

const ANOMALY_TO_STEP_STATUS_PRIORITY = ['SEQUENCE_ANOMALY', 'DELAY', 'INCOMPLETE_RECORD'];

/**
 * Builds the per-step rendering model used by the WorkflowTimeline and
 * ExpectedVsActual components. This is purely a DISPLAY-layer derivation —
 * it takes the expected workflow steps plus the events and anomalies already
 * returned by the (future) backend analysis engine, and does not perform any
 * anomaly detection itself.
 */
export function buildStepTimeline(workflowSteps, events, anomalies) {
  const sortedEvents = sortEventsByTimestamp(events);
  const eventsByType = new Map();
  sortedEvents.forEach((e) => {
    // If a step somehow has multiple events, keep the first chronologically.
    if (!eventsByType.has(e.eventType)) eventsByType.set(e.eventType, e);
  });

  return [...workflowSteps]
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((step) => {
      const event = eventsByType.get(step.stepId) || null;
      const stepAnomalies = anomalies.filter((a) => (a.relatedStepIds || []).includes(step.stepId));

      let status;
      if (!event) {
        status = STEP_STATUS.MISSING;
      } else {
        const matched = ANOMALY_TO_STEP_STATUS_PRIORITY.find((type) =>
          stepAnomalies.some((a) => a.anomalyType === type)
        );
        if (matched === 'SEQUENCE_ANOMALY') status = STEP_STATUS.OUT_OF_SEQUENCE;
        else if (matched === 'DELAY') status = STEP_STATUS.DELAYED;
        else if (matched === 'INCOMPLETE_RECORD') status = STEP_STATUS.INCOMPLETE;
        else status = STEP_STATUS.COMPLETED;
      }

      return {
        stepId: step.stepId,
        orderIndex: step.orderIndex,
        isMandatory: step.isMandatory,
        event,
        status,
        anomalies: stepAnomalies,
      };
    });
}

// Expected sequence is just the configured step order. Actual sequence is
// the chronological order evidence events actually occurred in (PRD Section
// 9.D / 18.1, "Expected vs Actual").
export function buildExpectedVsActual(workflowSteps, events) {
  const expectedSequence = [...workflowSteps].sort((a, b) => a.orderIndex - b.orderIndex).map((s) => s.stepId);
  const actualSequence = sortEventsByTimestamp(events).map((e) => e.eventType);
  return { expectedSequence, actualSequence };
}

// Missing-field detection for the record-completeness display (mirrors what
// the backend rule-based detector checks against a step's requiredFields).
export function getMissingFields(step, event) {
  if (!event || !step?.requiredFields?.length) return [];
  return step.requiredFields.filter((field) => {
    const value = event[field];
    if (typeof value === 'boolean') return value === false;
    return value === undefined || value === null || value === '';
  });
}
