import express from 'express';
import cors from 'cors';
import jobRoutes from './routes/jobRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/jobs', jobRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
