// Adds fictional sample jobs. Only runs when the collection is empty, so it never touches real data.
import 'dotenv/config';
import mongoose from 'mongoose';
import Job from './models/Job.js';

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
const existing = await Job.countDocuments();
if (existing > 0) {
  console.log(`Skipped: ${existing} job(s) already exist.`);
} else {
  await Job.insertMany(samples);
  console.log(`Added ${samples.length} sample jobs.`);
}
await mongoose.disconnect();
