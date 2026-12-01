// Mock response shape for GET /workflows. Mirrors the Workflow + WorkflowStep
// entities in PRD Section 15.4–15.5. maxDurationFromPreviousHours /
// minDurationFromPreviousHours are the configurable delay-detection
// thresholds referenced in FR-022–FR-024 — presented in the UI as
// configurable prototype defaults, never as fixed legal/operational rules.

function step(stepId, orderIndex, overrides = {}) {
  return {
    stepId,
    orderIndex,
    isMandatory: true,
    maxDurationFromPreviousHours: null,
    minDurationFromPreviousHours: null,
    requiredFields: [],
    ...overrides,
  };
}

export const mockWorkflowTemplates = [
  {
    id: 'WF-PHYSICAL-V2',
    evidenceType: 'PHYSICAL',
    version: 2,
    createdAt: '2025-01-10T09:00:00Z',
    steps: [
      step('COLLECTION', 1, {
        maxDurationFromPreviousHours: null,
        requiredFields: ['performedBy', 'location'],
      }),
      step('REGISTRATION', 2, {
        maxDurationFromPreviousHours: 6,
        requiredFields: ['performedBy', 'department'],
      }),
      step('PACKAGING', 3, {
        maxDurationFromPreviousHours: 12,
        requiredFields: ['performedBy', 'notes'],
      }),
      step('STORAGE', 4, {
        maxDurationFromPreviousHours: 24,
        requiredFields: ['location'],
      }),
      step('TRANSFER', 5, {
        maxDurationFromPreviousHours: 240,
        requiredFields: ['location', 'documentAvailable'],
      }),
      step('LAB_RECEIVED', 6, {
        maxDurationFromPreviousHours: 24,
        requiredFields: ['performedBy', 'department'],
      }),
      step('EXAMINATION', 7, {
        maxDurationFromPreviousHours: 72,
        minDurationFromPreviousHours: 1,
        requiredFields: ['performedBy', 'department', 'notes'],
      }),
      step('REPORT', 8, {
        maxDurationFromPreviousHours: 120,
        requiredFields: ['performedBy', 'documentAvailable'],
      }),
      step('CLOSURE', 9, {
        maxDurationFromPreviousHours: 168,
        requiredFields: ['performedBy'],
      }),
    ],
  },
  {
    id: 'WF-DIGITAL-V1',
    evidenceType: 'DIGITAL',
    version: 1,
    createdAt: '2025-01-10T09:00:00Z',
    steps: [
      step('COLLECTION', 1, { requiredFields: ['performedBy', 'location'] }),
      step('REGISTRATION', 2, {
        maxDurationFromPreviousHours: 6,
        requiredFields: ['performedBy', 'department'],
      }),
      step('HASH_GENERATION', 3, {
        maxDurationFromPreviousHours: 4,
        requiredFields: ['performedBy', 'notes'],
      }),
      step('SECURE_STORAGE', 4, {
        maxDurationFromPreviousHours: 12,
        requiredFields: ['location'],
      }),
      step('TRANSFER', 5, {
        maxDurationFromPreviousHours: 72,
        requiredFields: ['location', 'documentAvailable'],
      }),
      step('EXAMINATION', 6, {
        maxDurationFromPreviousHours: 48,
        requiredFields: ['performedBy', 'department', 'notes'],
      }),
      step('ANALYSIS', 7, {
        maxDurationFromPreviousHours: 96,
        requiredFields: ['performedBy', 'notes'],
      }),
      step('REPORT', 8, {
        maxDurationFromPreviousHours: 120,
        requiredFields: ['performedBy', 'documentAvailable'],
      }),
      step('CLOSURE', 9, {
        maxDurationFromPreviousHours: 168,
        requiredFields: ['performedBy'],
      }),
    ],
  },
  {
    id: 'WF-BIOLOGICAL-V1',
    evidenceType: 'BIOLOGICAL',
    version: 1,
    createdAt: '2025-01-10T09:00:00Z',
    steps: [
      step('COLLECTION', 1, { requiredFields: ['performedBy', 'location'] }),
      step('REGISTRATION', 2, {
        maxDurationFromPreviousHours: 4,
        requiredFields: ['performedBy', 'department'],
      }),
      step('PACKAGING', 3, {
        maxDurationFromPreviousHours: 4,
        requiredFields: ['performedBy', 'notes'],
      }),
      step('STORAGE', 4, {
        maxDurationFromPreviousHours: 8,
        requiredFields: ['location'],
      }),
      step('TRANSFER', 5, {
        maxDurationFromPreviousHours: 48,
        requiredFields: ['location', 'documentAvailable'],
      }),
      step('LAB_RECEIVED', 6, {
        maxDurationFromPreviousHours: 12,
        requiredFields: ['performedBy', 'department'],
      }),
      step('EXAMINATION', 7, {
        maxDurationFromPreviousHours: 48,
        minDurationFromPreviousHours: 1,
        requiredFields: ['performedBy', 'department', 'notes'],
      }),
      step('REPORT', 8, {
        maxDurationFromPreviousHours: 96,
        requiredFields: ['performedBy', 'documentAvailable'],
      }),
      step('CLOSURE', 9, {
        maxDurationFromPreviousHours: 168,
        requiredFields: ['performedBy'],
      }),
    ],
  },
  {
    id: 'WF-DOCUMENT-V1',
    evidenceType: 'DOCUMENT',
    version: 1,
    createdAt: '2025-01-10T09:00:00Z',
    steps: [
      step('COLLECTION', 1, { requiredFields: ['performedBy', 'location'] }),
      step('REGISTRATION', 2, {
        maxDurationFromPreviousHours: 6,
        requiredFields: ['performedBy', 'department'],
      }),
      step('STORAGE', 3, {
        maxDurationFromPreviousHours: 12,
        requiredFields: ['location'],
      }),
      step('TRANSFER', 4, {
        maxDurationFromPreviousHours: 72,
        requiredFields: ['location', 'documentAvailable'],
      }),
      step('EXAMINATION', 5, {
        maxDurationFromPreviousHours: 72,
        requiredFields: ['performedBy', 'department', 'notes'],
      }),
      step('REPORT', 6, {
        maxDurationFromPreviousHours: 120,
        requiredFields: ['performedBy', 'documentAvailable'],
      }),
      step('CLOSURE', 7, {
        maxDurationFromPreviousHours: 168,
        requiredFields: ['performedBy'],
      }),
    ],
  },
];

export function getWorkflowTemplateById(id) {
  return mockWorkflowTemplates.find((w) => w.id === id) || null;
}
