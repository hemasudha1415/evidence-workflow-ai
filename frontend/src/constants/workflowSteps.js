// Stable internal workflow step identifiers, as defined in PRD Section 11.2.
// These must match whatever the backend/analysis engine emits — the frontend
// never invents its own step vocabulary.

export const STEP_LABELS = {
  COLLECTION: 'Collection',
  REGISTRATION: 'Registration',
  PACKAGING: 'Packaging',
  STORAGE: 'Storage',
  TRANSFER: 'Transfer',
  LAB_RECEIVED: 'Laboratory Receipt',
  EXAMINATION: 'Examination',
  ANALYSIS: 'Analysis',
  REPORT: 'Report',
  CLOSURE: 'Closure',
  HASH_GENERATION: 'Hash Generation',
  SECURE_STORAGE: 'Secure Storage',
};

// Default workflow templates by evidence type (PRD Section 11.3). In the real
// system these come from GET /workflows and are configurable by an
// Administrator; these defaults exist only so the mock layer and empty states
// have something realistic to fall back on.
export const DEFAULT_WORKFLOW_TEMPLATES = {
  PHYSICAL: [
    'COLLECTION',
    'REGISTRATION',
    'PACKAGING',
    'STORAGE',
    'TRANSFER',
    'LAB_RECEIVED',
    'EXAMINATION',
    'REPORT',
    'CLOSURE',
  ],
  DIGITAL: [
    'COLLECTION',
    'REGISTRATION',
    'HASH_GENERATION',
    'SECURE_STORAGE',
    'TRANSFER',
    'EXAMINATION',
    'ANALYSIS',
    'REPORT',
    'CLOSURE',
  ],
  BIOLOGICAL: [
    'COLLECTION',
    'REGISTRATION',
    'PACKAGING',
    'STORAGE',
    'TRANSFER',
    'LAB_RECEIVED',
    'EXAMINATION',
    'REPORT',
    'CLOSURE',
  ],
  DOCUMENT: [
    'COLLECTION',
    'REGISTRATION',
    'STORAGE',
    'TRANSFER',
    'EXAMINATION',
    'REPORT',
    'CLOSURE',
  ],
};

export const EVIDENCE_TYPE_LABELS = {
  PHYSICAL: 'Physical Evidence',
  DIGITAL: 'Digital Evidence',
  BIOLOGICAL: 'Biological Evidence',
  DOCUMENT: 'Document Evidence',
};
