import Job from '../models/Job.js';

const FIELDS = ['company', 'role', 'status', 'location', 'jobLink', 'appliedDate', 'followUpDate', 'tags', 'notes'];

const csvCell = (value) => {
  const str = value == null ? '' : String(value);
  return `"${str.replace(/"/g, '""')}"`;
};

const formatCsvDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

// Copy only known fields so clients can't set _id, timestamps, etc.
const pickFields = (body) =>
  Object.fromEntries(FIELDS.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  company: { company: 1 },
  followup: { followUpDate: 1 },
};

export const listJobs = async (req, res) => {
  const search = (req.query.search || '').trim();
  const filter = search
    ? { $or: [{ company: new RegExp(escapeRegex(search), 'i') }, { role: new RegExp(escapeRegex(search), 'i') }] }
    : {};
  const sort = SORT_OPTIONS[req.query.sort] || SORT_OPTIONS.newest;
  const jobs = await Job.find(filter).sort(sort);
  res.json(jobs);
};

export const getJob = async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  res.json(job);
};

export const createJob = async (req, res) => {
  const job = await Job.create(pickFields(req.body));
  res.status(201).json(job);
};

export const updateJob = async (req, res) => {
  const job = await Job.findByIdAndUpdate(req.params.id, pickFields(req.body), {
    new: true,
    runValidators: true,
  });
  if (!job) return res.status(404).json({ message: 'Job not found' });
  res.json(job);
};

export const exportCsv = async (req, res) => {
  const jobs = await Job.find().sort({ createdAt: -1 });
  const header = ['Company', 'Role', 'Status', 'Location', 'Job Link', 'Applied Date', 'Follow-Up Date', 'Tags', 'Notes'];
  const rows = jobs.map((j) =>
    [j.company, j.role, j.status, j.location, j.jobLink, formatCsvDate(j.appliedDate), formatCsvDate(j.followUpDate), (j.tags || []).join(', '), j.notes]
      .map(csvCell)
      .join(',')
  );
  const csv = [header.map(csvCell).join(','), ...rows].join('\r\n');
  res.set({ 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="apptrack.csv"' });
  res.send(csv);
};

export const deleteJob = async (req, res) => {
  const job = await Job.findByIdAndDelete(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  res.status(204).end();
};
