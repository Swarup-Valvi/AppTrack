import Job from '../models/Job.js';

const FIELDS = ['company', 'role', 'status', 'location', 'jobLink', 'appliedDate', 'followUpDate', 'tags', 'notes'];

// Copy only known fields so clients can't set _id, timestamps, etc.
const pickFields = (body) =>
  Object.fromEntries(FIELDS.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listJobs = async (req, res) => {
  const search = (req.query.search || '').trim();
  const filter = search
    ? { $or: [{ company: new RegExp(escapeRegex(search), 'i') }, { role: new RegExp(escapeRegex(search), 'i') }] }
    : {};
  const jobs = await Job.find(filter).sort({ updatedAt: -1 });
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

export const deleteJob = async (req, res) => {
  const job = await Job.findByIdAndDelete(req.params.id);
  if (!job) return res.status(404).json({ message: 'Job not found' });
  res.status(204).end();
};
