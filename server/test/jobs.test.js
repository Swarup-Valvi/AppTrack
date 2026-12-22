import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { app, loggedInAgent } from './setup.js';
import Job from '../src/models/Job.js';
import User from '../src/models/User.js';

let agent;
let user;
// Insert jobs straight into the database, owned by the logged-in user.
const createJob = (data) =>
  Job.create(Array.isArray(data) ? data.map((d) => ({ ...d, user: user._id })) : { ...data, user: user._id });

beforeEach(async () => {
  await Promise.all([Job.deleteMany({}), User.deleteMany({})]);
  ({ agent, user } = await loggedInAgent());
});

const validJob = { company: 'Acme', role: 'Frontend Developer', status: 'Applied', tags: ['react', 'remote'] };

test('POST /api/jobs creates a job', async () => {
  const res = await agent.post('/api/jobs').send(validJob).expect(201);
  assert.equal(res.body.company, 'Acme');
  assert.deepEqual(res.body.tags, ['react', 'remote']);
  assert.ok(res.body._id);
});

test('POST /api/jobs defaults status to Wishlist', async () => {
  const res = await agent.post('/api/jobs').send({ company: 'Acme', role: 'Dev' }).expect(201);
  assert.equal(res.body.status, 'Wishlist');
});

test('POST /api/jobs rejects missing company and role', async () => {
  const res = await agent.post('/api/jobs').send({}).expect(400);
  assert.ok(res.body.errors.company);
  assert.ok(res.body.errors.role);
});

test('POST /api/jobs rejects an unknown status', async () => {
  const res = await agent.post('/api/jobs').send({ ...validJob, status: 'Ghosted' }).expect(400);
  assert.ok(res.body.errors.status);
});

test('POST /api/jobs rejects more than 5 tags', async () => {
  const tags = ['a', 'b', 'c', 'd', 'e', 'f'];
  await agent.post('/api/jobs').send({ ...validJob, tags }).expect(400);
});

test('POST /api/jobs rejects a tag longer than 20 characters', async () => {
  await agent.post('/api/jobs').send({ ...validJob, tags: ['x'.repeat(21)] }).expect(400);
});

test('POST /api/jobs rejects a job link without http(s)', async () => {
  const res = await agent.post('/api/jobs').send({ ...validJob, jobLink: 'example.com' }).expect(400);
  assert.ok(res.body.errors.jobLink);
});

test('GET /api/jobs lists jobs and searches by company or role', async () => {
  await createJob([validJob, { company: 'Globex', role: 'Backend Engineer' }]);
  const all = await agent.get('/api/jobs').expect(200);
  assert.equal(all.body.length, 2);
  const byCompany = await agent.get('/api/jobs?search=glob').expect(200);
  assert.deepEqual(byCompany.body.map((j) => j.company), ['Globex']);
  const byRole = await agent.get('/api/jobs?search=frontend').expect(200);
  assert.deepEqual(byRole.body.map((j) => j.company), ['Acme']);
});

test('PUT /api/jobs/:id updates the status (used by drag and drop)', async () => {
  const job = await createJob(validJob);
  const res = await agent.put(`/api/jobs/${job._id}`).send({ status: 'Interview' }).expect(200);
  assert.equal(res.body.status, 'Interview');
  assert.equal(res.body.company, 'Acme');
});

test('PUT /api/jobs/:id validates the new status', async () => {
  const job = await createJob(validJob);
  await agent.put(`/api/jobs/${job._id}`).send({ status: 'Ghosted' }).expect(400);
});

test('DELETE /api/jobs/:id removes the job', async () => {
  const job = await createJob(validJob);
  await agent.delete(`/api/jobs/${job._id}`).expect(204);
  assert.equal(await Job.countDocuments(), 0);
});

test('returns 400 for a malformed id and 404 for a missing job', async () => {
  await agent.get('/api/jobs/not-an-id').expect(400);
  await agent.get(`/api/jobs/${new mongoose.Types.ObjectId()}`).expect(404);
});

test('GET /api/jobs?sort=company sorts alphabetically by company', async () => {
  await createJob([
    { company: 'Zebra', role: 'Dev' },
    { company: 'Acme', role: 'Dev' },
    { company: 'Middle', role: 'Dev' },
  ]);
  const res = await agent.get('/api/jobs?sort=company').expect(200);
  assert.deepEqual(res.body.map((j) => j.company), ['Acme', 'Middle', 'Zebra']);
});

test('GET /api/jobs?sort=followup sorts by follow-up date', async () => {
  await createJob([
    { company: 'Later', role: 'Dev', followUpDate: '2025-03-01' },
    { company: 'Sooner', role: 'Dev', followUpDate: '2025-01-01' },
    { company: 'NoDate', role: 'Dev' },
  ]);
  const res = await agent.get('/api/jobs?sort=followup').expect(200);
  // null dates sort first in Mongo ascending
  assert.equal(res.body[0].company, 'NoDate');
  assert.equal(res.body[1].company, 'Sooner');
  assert.equal(res.body[2].company, 'Later');
});

test('GET /api/jobs?sort=newest sorts by creation date descending', async () => {
  const past = new Date('2024-01-01');
  const recent = new Date('2025-06-01');
  await createJob([
    { company: 'Old', role: 'Dev', createdAt: past },
    { company: 'New', role: 'Dev', createdAt: recent },
  ]);
  const res = await agent.get('/api/jobs?sort=newest').expect(200);
  assert.equal(res.body[0].company, 'New');
  assert.equal(res.body[1].company, 'Old');
});

test('GET /api/jobs/export.csv returns valid CSV with quoted fields', async () => {
  await createJob({ company: 'Acme, Inc.', role: 'Dev', notes: 'Has "quotes" and, commas' });
  const res = await agent.get('/api/jobs/export.csv').expect(200);
  assert.match(res.headers['content-type'], /text\/csv/);
  assert.match(res.headers['content-disposition'], /attachment/);
  const lines = res.text.split('\r\n');
  assert.equal(lines.length, 2); // header + 1 row
  // The company field with a comma must be quoted and intact as one cell
  assert.ok(lines[1].includes('"Acme, Inc."'));
  // Embedded quotes must be doubled per RFC 4180
  assert.ok(lines[1].includes('"Has ""quotes"" and, commas"'));
});

test('GET /api/jobs/export.csv starts with a UTF-8 BOM', async () => {
  const res = await agent.get('/api/jobs/export.csv').buffer(true).parse((r, cb) => {
    const chunks = [];
    r.on('data', (c) => chunks.push(c));
    r.on('end', () => cb(null, Buffer.concat(chunks)));
  });
  assert.deepEqual([...res.body.subarray(0, 3)], [0xef, 0xbb, 0xbf]);
});

test('GET /api/jobs/export.csv neutralises spreadsheet formulas', async () => {
  await createJob({ company: '=HYPERLINK("http://evil")', role: '+Dev', notes: '@SUM(A1)' });
  const res = await agent.get('/api/jobs/export.csv').expect(200);
  const row = res.text.split('\r\n')[1];
  assert.ok(row.includes(`"'=HYPERLINK(""http://evil"")"`));
  assert.ok(row.includes(`"'+Dev"`));
  assert.ok(row.includes(`"'@SUM(A1)"`));
});

test('PUT /api/jobs/:id rejects an empty-string status', async () => {
  const job = await createJob(validJob);
  const res = await agent.put(`/api/jobs/${job._id}`).send({ status: '' }).expect(400);
  assert.ok(res.body.errors.status);
  // Verify the original status is unchanged
  const unchanged = await Job.findById(job._id);
  assert.equal(unchanged.status, 'Applied');
});

test('POST /api/jobs rejects an empty-string status', async () => {
  const res = await agent.post('/api/jobs').send({ ...validJob, status: '' }).expect(400);
  assert.ok(res.body.errors.status);
});

test('PUT /api/jobs/:id rejects a made-up status value', async () => {
  const job = await createJob(validJob);
  const res = await agent.put(`/api/jobs/${job._id}`).send({ status: 'Hired' }).expect(400);
  assert.ok(res.body.errors.status);
});

test('POST /api/jobs rejects an oversized JSON body', async () => {
  const huge = { company: 'A', role: 'B', notes: 'x'.repeat(200_000) };
  await agent.post('/api/jobs').send(huge).expect(413);
});

test('returns 404 JSON for unknown routes', async () => {
  const res = await request(app).get('/api/nope').expect(404);
  assert.match(res.body.message, /Route not found/);
});

test('status history records the first status and each change', async () => {
  const created = await agent.post('/api/jobs').send(validJob).expect(201);
  assert.deepEqual(created.body.statusHistory.map((h) => h.status), ['Applied']);

  const id = created.body._id;
  await agent.put(`/api/jobs/${id}`).send({ notes: 'no status change' }).expect(200);
  const res = await agent.put(`/api/jobs/${id}`).send({ status: 'Interview' }).expect(200);
  assert.deepEqual(res.body.statusHistory.map((h) => h.status), ['Applied', 'Interview']);
  assert.ok(res.body.statusHistory.every((h) => h.changedAt));
});

test('status history cannot be set by the client', async () => {
  const res = await agent
    .post('/api/jobs')
    .send({ ...validJob, statusHistory: [{ status: 'Offer' }] })
    .expect(201);
  assert.deepEqual(res.body.statusHistory.map((h) => h.status), ['Applied']);
});

const importCsv = (csv) => agent.post('/api/jobs/import').set('Content-Type', 'text/csv').send(csv);

test('POST /api/jobs/import saves valid rows and reports invalid ones', async () => {
  const csv = [
    'Company,Role,Status,Tags,Notes',
    '"Acme, Inc.",Dev,Interview,"react, node","Line one\nline two"',
    ',Missing company,Applied,,',
    'Globex,QA,Ghosted,,',
  ].join('\r\n');
  const res = await importCsv(csv).expect(201);
  assert.equal(res.body.imported, 1);
  assert.deepEqual(res.body.skipped.map((s) => s.row), [3, 4]);

  const job = await Job.findOne({ company: 'Acme, Inc.' });
  assert.equal(job.status, 'Interview');
  assert.deepEqual(job.tags, ['react', 'node']);
  assert.equal(job.notes, 'Line one\nline two');
  assert.equal(job.statusHistory.length, 1);
});

test('export then import round-trips jobs, including formula-like text', async () => {
  await createJob({ company: '=Acme', role: 'Dev', location: 'Hybrid · Pune', tags: ['a', 'b'], notes: 'Say "hi", ok' });
  const exported = await agent.get('/api/jobs/export.csv').expect(200);
  await Job.deleteMany({});

  const res = await importCsv(exported.text).expect(201);
  assert.equal(res.body.imported, 1);
  const job = await Job.findOne();
  assert.equal(job.company, '=Acme');
  assert.equal(job.location, 'Hybrid · Pune');
  assert.deepEqual(job.tags, ['a', 'b']);
  assert.equal(job.notes, 'Say "hi", ok');
});

test('POST /api/jobs/import rejects a CSV without Company and Role columns', async () => {
  const res = await importCsv('Name,Title\nAcme,Dev').expect(400);
  assert.match(res.body.message, /Company/);
  assert.equal(await Job.countDocuments(), 0);
});

test('POST /api/jobs/import skips duplicates of existing jobs and earlier rows', async () => {
  await createJob({ company: 'Acme', role: 'Dev' });
  const csv = ['Company,Role', 'acme,DEV', 'Globex,QA', 'globex,qa'].join('\r\n');
  const res = await importCsv(csv).expect(201);
  assert.equal(res.body.imported, 1);
  assert.deepEqual(res.body.skipped.map((s) => s.row), [2, 4]);
  assert.match(res.body.skipped[0].errors[0], /Duplicate/);
});

test('job routes require login', async () => {
  await request(app).get('/api/jobs').expect(401);
  await request(app).post('/api/jobs').send(validJob).expect(401);
  await request(app).get('/api/jobs/export.csv').expect(401);
});

test("users can't see or change each other's jobs", async () => {
  const job = await createJob(validJob);
  const { agent: other } = await loggedInAgent();

  const list = await other.get('/api/jobs').expect(200);
  assert.equal(list.body.length, 0);
  await other.get(`/api/jobs/${job._id}`).expect(404);
  await other.put(`/api/jobs/${job._id}`).send({ status: 'Offer' }).expect(404);
  await other.delete(`/api/jobs/${job._id}`).expect(404);
  const csv = await other.get('/api/jobs/export.csv').expect(200);
  assert.ok(!csv.text.includes('Acme'));

  const unchanged = await Job.findById(job._id);
  assert.equal(unchanged.status, 'Applied');
});

test("a job's owner can't be changed through the API", async () => {
  const job = await createJob(validJob);
  const { user: other } = await loggedInAgent();
  await agent.put(`/api/jobs/${job._id}`).send({ user: other._id }).expect(200);
  assert.equal(String((await Job.findById(job._id)).user), String(user._id));
});
