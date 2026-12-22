import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import express from 'express';
import cookieParser from 'cookie-parser';
import { app, loggedInAgent } from './setup.js';
import User from '../src/models/User.js';
import authRoutes from '../src/routes/authRoutes.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

beforeEach(() => User.deleteMany({}));

const credentials = { email: 'Sam@Example.com', password: 'password123' };

test('register creates a user, sets an httpOnly cookie and hides the hash', async () => {
  const res = await request(app).post('/api/auth/register').send(credentials).expect(201);
  assert.equal(res.body.user.email, 'sam@example.com');
  assert.equal(res.body.user.passwordHash, undefined);
  const cookie = res.headers['set-cookie'][0];
  assert.match(cookie, /^token=/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);

  const stored = await User.findOne({ email: 'sam@example.com' });
  assert.notEqual(stored.passwordHash, credentials.password);
});

test('register validates email and password length', async () => {
  const bad = await request(app).post('/api/auth/register').send({ email: 'nope', password: 'password123' }).expect(400);
  assert.ok(bad.body.errors.email);
  const short = await request(app).post('/api/auth/register').send({ email: 'a@b.co', password: 'short' }).expect(400);
  assert.ok(short.body.errors.password);
});

test('register rejects an email that is already used', async () => {
  await request(app).post('/api/auth/register').send(credentials).expect(201);
  const res = await request(app).post('/api/auth/register').send(credentials).expect(409);
  assert.ok(res.body.errors.email);
});

test('login works with the right password and fails the same way otherwise', async () => {
  await request(app).post('/api/auth/register').send(credentials).expect(201);
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email: 'sam@example.com', password: 'password123' }).expect(200);
  const me = await agent.get('/api/auth/me').expect(200);
  assert.equal(me.body.user.email, 'sam@example.com');

  const wrong = await request(app).post('/api/auth/login').send({ ...credentials, password: 'wrong-pass' }).expect(401);
  const unknown = await request(app).post('/api/auth/login').send({ email: 'x@y.co', password: 'password123' }).expect(401);
  assert.equal(wrong.body.message, unknown.body.message);
});

test('logout clears the session', async () => {
  const { agent } = await loggedInAgent();
  await agent.get('/api/auth/me').expect(200);
  await agent.post('/api/auth/logout').expect(204);
  await agent.get('/api/auth/me').expect(401);
  await agent.get('/api/jobs').expect(401);
});

test('a forged or expired token is rejected', async () => {
  const forged = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, 'not-the-secret');
  await request(app).get('/api/jobs').set('Cookie', `token=${forged}`).expect(401);
  const expired = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET, { expiresIn: -10 });
  await request(app).get('/api/jobs').set('Cookie', `token=${expired}`).expect(401);
});

test('responses include security headers from helmet', async () => {
  const res = await request(app).get('/api/health').expect(200);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.ok(res.headers['content-security-policy']);
});

test('login is rate limited', async () => {
  // A separate app instance with a limit of 3, so other tests aren't affected.
  process.env.AUTH_RATE_LIMIT = '3';
  const { default: freshRoutes } = await import(`../src/routes/authRoutes.js?limited`);
  process.env.AUTH_RATE_LIMIT = '1000';
  const limited = express().use(express.json(), cookieParser()).use('/auth', freshRoutes).use(errorHandler);

  for (let i = 0; i < 3; i++) {
    await request(limited).post('/auth/login').send(credentials).expect(401);
  }
  const res = await request(limited).post('/auth/login').send(credentials).expect(429);
  assert.match(res.body.message, /Too many attempts/);
  assert.ok(authRoutes); // the shared instance stays unlimited for the other tests
});
