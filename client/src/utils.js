import { STATUSES, MAX_TAGS, MAX_TAG_LENGTH } from './constants.js';

// Dates are stored as UTC midnight, so read them back in UTC to avoid off-by-one days.
export const toInputDate = (value) => (value ? new Date(value).toISOString().slice(0, 10) : '');

export const formatDate = (value) =>
  new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });

const todayString = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

export const isFollowUpDue = (job) =>
  Boolean(job.followUpDate) && !['Offer', 'Rejected'].includes(job.status) && toInputDate(job.followUpDate) <= todayString();

export const parseTags = (text) =>
  [...new Set(text.split(',').map((tag) => tag.trim()).filter(Boolean))];

// Client-side checks mirror the server so users get instant feedback.
export function validateJob(form) {
  const errors = {};
  const tags = parseTags(form.tags);
  if (!form.company.trim()) errors.company = 'Company is required';
  if (!form.role.trim()) errors.role = 'Role is required';
  if (!STATUSES.some((s) => s.name === form.status)) errors.status = 'Pick a status';
  if (form.jobLink && !/^https?:\/\/\S+$/i.test(form.jobLink.trim())) {
    errors.jobLink = 'Link must start with http:// or https://';
  }
  if (tags.length > MAX_TAGS) errors.tags = `At most ${MAX_TAGS} tags`;
  else if (tags.some((tag) => tag.length > MAX_TAG_LENGTH)) errors.tags = `Each tag max ${MAX_TAG_LENGTH} characters`;
  return errors;
}
