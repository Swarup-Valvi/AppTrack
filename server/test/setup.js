// Shared test setup: in-memory MongoDB plus a helper that returns a logged-in agent.
import { before, after } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET = 'test-secret';
process.env.AUTH_RATE_LIMIT = '1000'; // tests log in many times; the limiter has its own test

const { default: app } = await import('../src/app.js');
export { app };

let mongo;
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});
after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

let counter = 0;
// Registers a fresh user; the agent keeps the session cookie for later requests.
export async function loggedInAgent() {
  const agent = request.agent(app);
  const res = await agent
    .post('/api/auth/register')
    .send({ email: `user${++counter}@example.com`, password: 'password123' })
    .expect(201);
  return { agent, user: res.body.user };
}
