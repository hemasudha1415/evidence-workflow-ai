// Prototype severity bands (PRD Section 20.2). These thresholds are
// configurable defaults for demonstration purposes only — not a validated
// or legally recognized risk scale. In the real system this mapping is
// applied server-side; it is duplicated here only so mock data and any
// client-side re-labelling stay consistent with the documented defaults.

export const SEVERITY = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
};

export const SEVERITY_ORDER = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const SEVERITY_THRESHOLDS = [
  { max: 29, level: SEVERITY.LOW },
  { max: 59, level: SEVERITY.MEDIUM },
  { max: 79, level: SEVERITY.HIGH },
  { max: 100, level: SEVERITY.CRITICAL },
];

export function severityFromScore(score) {
  const band = SEVERITY_THRESHOLDS.find((t) => score <= t.max);
  return band ? band.level : SEVERITY.CRITICAL;
}

export const REVIEW_STATUS = {
  UNREVIEWED: 'UNREVIEWED',
  REVIEWED: 'REVIEWED',
  CONFIRMED_GAP: 'CONFIRMED_GAP',
  FALSE_POSITIVE: 'FALSE_POSITIVE',
};

export const REVIEW_STATUS_LABELS = {
  UNREVIEWED: 'Unreviewed',
  REVIEWED: 'Reviewed',
  CONFIRMED_GAP: 'Confirmed gap',
  FALSE_POSITIVE: 'False positive',
};
