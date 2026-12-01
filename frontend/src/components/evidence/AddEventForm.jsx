import { useState } from 'react';
import { STEP_LABELS } from '../../constants/workflowSteps.js';
import './AddEventForm.css';

const EMPTY_FORM = {
  eventType: '',
  timestamp: '',
  performedBy: '',
  department: '',
  location: '',
  notes: '',
  documentAvailable: true,
  metadataComplete: true,
};

export default function AddEventForm({ workflowSteps, onSubmit, submitting }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [open, setOpen] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.eventType || !form.timestamp || !form.performedBy) return;
    await onSubmit({ ...form, timestamp: new Date(form.timestamp).toISOString() });
    setForm(EMPTY_FORM);
    setOpen(false);
  }

  if (!open) {
    return (
      <button type="button" className="add-event-form__toggle" onClick={() => setOpen(true)}>
        + Record a new evidence event
      </button>
    );
  }

  return (
    <form className="add-event-form card" onSubmit={handleSubmit}>
      <div className="add-event-form__header">
        <h3>Record evidence event</h3>
        <button type="button" className="add-event-form__close" onClick={() => setOpen(false)} aria-label="Cancel">
          ×
        </button>
      </div>

      <div className="add-event-form__grid">
        <label>
          <span>Workflow step *</span>
          <select value={form.eventType} onChange={(e) => update('eventType', e.target.value)} required>
            <option value="" disabled>
              Select a step…
            </option>
            {workflowSteps.map((s) => (
              <option key={s.stepId} value={s.stepId}>
                {STEP_LABELS[s.stepId] || s.stepId}
              </option>
            ))}
          </select>
        </label>

        <label>
          <span>Timestamp *</span>
          <input
            type="datetime-local"
            value={form.timestamp}
            onChange={(e) => update('timestamp', e.target.value)}
            required
          />
        </label>

        <label>
          <span>Performed by *</span>
          <input
            type="text"
            value={form.performedBy}
            onChange={(e) => update('performedBy', e.target.value)}
            placeholder="e.g. Clerk T. Osei"
            required
          />
        </label>

        <label>
          <span>Department</span>
          <input type="text" value={form.department} onChange={(e) => update('department', e.target.value)} />
        </label>

        <label>
          <span>Location</span>
          <input type="text" value={form.location} onChange={(e) => update('location', e.target.value)} />
        </label>

        <label className="add-event-form__notes">
          <span>Notes</span>
          <textarea rows={2} value={form.notes} onChange={(e) => update('notes', e.target.value)} />
        </label>

        <label className="add-event-form__checkbox">
          <input
            type="checkbox"
            checked={form.documentAvailable}
            onChange={(e) => update('documentAvailable', e.target.checked)}
          />
          <span>Supporting document available</span>
        </label>

        <label className="add-event-form__checkbox">
          <input
            type="checkbox"
            checked={form.metadataComplete}
            onChange={(e) => update('metadataComplete', e.target.checked)}
          />
          <span>Metadata complete</span>
        </label>
      </div>

      <div className="add-event-form__actions">
        <button type="button" className="add-event-form__cancel" onClick={() => setOpen(false)}>
          Cancel
        </button>
        <button type="submit" className="add-event-form__submit" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save event'}
        </button>
      </div>
    </form>
  );
}
