import Job from '../models/Job.js';
import { csvCell, uncsvCell, parseCsv } from '../utils/csv.js';

const FIELDS = ['company', 'role', 'status', 'location', 'jobLink', 'appliedDate', 'followUpDate', 'tags', 'notes'];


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

// Load then save (instead of findByIdAndUpdate) so the model's save hook can
// record status changes in statusHistory.
export const updateJob = async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  job.set(pickFields(req.body));
  await job.save();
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
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="apptrack.csv"' });
  res.send(`\uFEFF${csv}`); // BOM so Excel reads the file as UTF-8
};

const CSV_COLUMNS = {
  Company: 'company',
  Role: 'role',
  Status: 'status',
  Location: 'location',
  'Job Link': 'jobLink',
  'Applied Date': 'appliedDate',
  'Follow-Up Date': 'followUpDate',
  Tags: 'tags',
  Notes: 'notes',
};
const MAX_IMPORT_ROWS = 500;

// Accepts a CSV in the export's format. Valid rows are saved; invalid rows are
// reported back with their row number (row 1 is the header) and are skipped.
export const importCsv = async (req, res) => {
  const rows = parseCsv(typeof req.body === 'string' ? req.body : '');
  const [header = [], ...data] = rows;
  const keys = header.map((name) => CSV_COLUMNS[name.trim()]);

  if (!keys.includes('company') || !keys.includes('role')) {
    return res.status(400).json({ message: 'CSV needs at least "Company" and "Role" columns, as in the export' });
  }
  if (data.length > MAX_IMPORT_ROWS) {
    return res.status(400).json({ message: `At most ${MAX_IMPORT_ROWS} rows per import` });
  }

  const valid = [];
  const skipped = [];
  data.forEach((cells, index) => {
    const fields = {};
    keys.forEach((key, col) => {
      const value = uncsvCell((cells[col] || '').trim());
      if (!key || value === '') return;
      fields[key] = key === 'tags' ? value.split(',').map((t) => t.trim()).filter(Boolean) : value;
    });
    const job = new Job(fields);
    const error = job.validateSync();
    if (error) {
      skipped.push({ row: index + 2, errors: Object.values(error.errors).map((e) => e.message) });
    } else {
      valid.push(job);
    }
  });

  // save() (not insertMany) so each job gets its first statusHistory entry.
  await Promise.all(valid.map((job) => job.save()));
  res.status(201).json({ imported: valid.length, skipped });
};

export const deleteJob = async (req, res) => {
  const job = await Job.findByIdAndDelete(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  res.status(204).end();
};
