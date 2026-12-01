// Shared, presentation-only formatting helpers. Pure functions — no data
// fetching or business logic lives here.

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: '2-digit' });
}

export function formatTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

// Returns whole hours between two ISO timestamps (a -> b).
export function hoursBetween(isoA, isoB) {
  const a = new Date(isoA).getTime();
  const b = new Date(isoB).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round(((b - a) / (1000 * 60 * 60)) * 10) / 10;
}

// Formats a duration given in hours as a compact, human-readable string,
// e.g. 336 -> "14d 0h", 5.5 -> "5h 30m".
export function formatDurationHours(hours) {
  if (hours === null || hours === undefined || Number.isNaN(hours)) return '—';
  const totalMinutes = Math.round(hours * 60);
  const days = Math.floor(totalMinutes / (60 * 24));
  const remHoursMinutes = totalMinutes % (60 * 24);
  const hrs = Math.floor(remHoursMinutes / 60);
  const mins = remHoursMinutes % 60;

  if (days > 0) return `${days}d ${hrs}h`;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${mins}m`;
}

export function titleCase(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .split(/[_\s]+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
