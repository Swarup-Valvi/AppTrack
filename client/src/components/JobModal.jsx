import { useEffect, useState } from 'react';
import { STATUSES } from '../constants.js';
import { parseTags, toInputDate, validateJob } from '../utils.js';
import Field from './Field.jsx';
import StatusHistory from './StatusHistory.jsx';

const toForm = (job, status) => ({
  company: job?.company || '',
  role: job?.role || '',
  status: job?.status || status,
  location: job?.location || '',
  jobLink: job?.jobLink || '',
  appliedDate: toInputDate(job?.appliedDate),
  followUpDate: toInputDate(job?.followUpDate),
  tags: job?.tags.join(', ') || '',
  notes: job?.notes || '',
});

export default function JobModal({ job, defaultStatus, onSave, onClose }) {
  const [form, setForm] = useState(() => toForm(job, defaultStatus));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const update = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validateJob(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setServerError('');
    try {
      await onSave({
        ...form,
        appliedDate: form.appliedDate || null,
        followUpDate: form.followUpDate || null,
        tags: parseTags(form.tags),
      });
    } catch (err) {
      setErrors(err.fields || {});
      setServerError(err.message);
      setSaving(false);
    }
  }

  const fieldProps = (name) => ({ name, value: form[name], onChange: update, error: errors[name] });

  return (
    <div className="backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={handleSubmit} noValidate role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <h2 id="modal-title">{job ? 'Edit job' : 'Add job'}</h2>
        {serverError && <p className="alert">{serverError}</p>}

        <div className="grid">
          <Field label="Company *" {...fieldProps('company')} autoFocus />
          <Field label="Role *" {...fieldProps('role')} />
          <Field label="Status" as="select" {...fieldProps('status')}>
            {STATUSES.map(({ name }) => <option key={name}>{name}</option>)}
          </Field>
          <Field label="Location" {...fieldProps('location')} />
          <Field label="Applied date" type="date" {...fieldProps('appliedDate')} />
          <Field label="Follow-up date" type="date" {...fieldProps('followUpDate')} />
        </div>
        <Field label="Job link" type="url" placeholder="https://…" {...fieldProps('jobLink')} />
        <Field label="Tags (comma separated, max 5)" placeholder="react, remote" {...fieldProps('tags')} />
        <Field label="Notes" as="textarea" rows="3" {...fieldProps('notes')} />
        <StatusHistory history={job?.statusHistory} />

        <div className="modal-actions">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </div>
  );
}
