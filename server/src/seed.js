// Sets up a demo account with fictional sample jobs. Safe to run more than once:
// - creates the demo user if missing
// - gives jobs without an owner (from before login existed) to the demo user
// - fills in an empty status history with the job's current status
// - adds the sample jobs only if the demo user has no jobs yet
import 'dotenv/config';
import mongoose from 'mongoose';
import Job from './models/Job.js';
import User from './models/User.js';

const DEMO_EMAIL = 'demo@apptrack.test';
const DEMO_PASSWORD = 'demo-password';

const daysFromToday = (days) => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};

const samples = [
  { company: 'Northwind Labs', role: 'Frontend Developer', status: 'Wishlist', location: 'Remote', tags: ['react', 'remote'] },
  { company: 'Bluepeak Software', role: 'Junior Full-Stack Engineer', status: 'Wishlist', location: 'Pune', tags: ['mern'] },
  { company: 'Lumen Analytics', role: 'Software Engineer Intern', status: 'Applied', location: 'Bengaluru', appliedDate: daysFromToday(-10), followUpDate: daysFromToday(-1), tags: ['internship', 'node'], notes: 'Applied via careers page.' },
  { company: 'Orbit Health', role: 'React Developer', status: 'Applied', location: 'Hybrid · Mumbai', jobLink: 'https://example.com/jobs/react-developer', appliedDate: daysFromToday(-4), followUpDate: daysFromToday(5), tags: ['react', 'healthcare'] },
  { company: 'Quarry Systems', role: 'Backend Developer', status: 'Assessment', location: 'Remote', appliedDate: daysFromToday(-14), followUpDate: daysFromToday(0), tags: ['node', 'mongodb'], notes: 'Take-home assignment due Friday.' },
  { company: 'Tidewater Tech', role: 'Full-Stack Developer', status: 'Interview', location: 'Hyderabad', appliedDate: daysFromToday(-20), followUpDate: daysFromToday(2), tags: ['mern', 'aws'], notes: 'Second round with engineering manager.' },
  { company: 'Kestrel Cloud', role: 'Graduate Software Engineer', status: 'Offer', location: 'Bengaluru', appliedDate: daysFromToday(-35), tags: ['graduate'] },
  { company: 'Maple Commerce', role: 'UI Engineer', status: 'Rejected', location: 'Remote', appliedDate: daysFromToday(-30), tags: ['css', 'react'] },
];

await mongoose.connect(process.env.MONGO_URI);

let demo = await User.findOne({ email: DEMO_EMAIL });
if (!demo) {
  demo = await User.create({ email: DEMO_EMAIL, passwordHash: await User.hashPassword(DEMO_PASSWORD) });
  console.log(`Created demo user ${DEMO_EMAIL} (password: ${DEMO_PASSWORD})`);
}

const claimed = await Job.updateMany({ user: { $exists: false } }, { $set: { user: demo._id } });
if (claimed.modifiedCount) console.log(`Gave ${claimed.modifiedCount} job(s) without an owner to the demo user.`);

// Pipeline update: copy each job's own status and updatedAt into its history.
const backfilled = await Job.updateMany({ $or: [{ statusHistory: { $exists: false } }, { statusHistory: { $size: 0 } }] }, [
  { $set: { statusHistory: [{ status: '$status', changedAt: '$updatedAt' }] } },
], { updatePipeline: true });
if (backfilled.modifiedCount) console.log(`Filled in status history for ${backfilled.modifiedCount} job(s).`);

if (await Job.exists({ user: demo._id })) {
  console.log('Demo user already has jobs; no samples added.');
} else {
  await Job.create(samples.map((job) => ({ ...job, user: demo._id })));
  console.log(`Added ${samples.length} sample jobs.`);
}

await mongoose.disconnect();
