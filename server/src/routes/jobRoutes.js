import { Router } from 'express';
import validateId from '../middleware/validateId.js';
import { listJobs, getJob, createJob, updateJob, deleteJob, exportCsv } from '../controllers/jobController.js';

const router = Router();

router.route('/').get(listJobs).post(createJob);
router.get('/export.csv', exportCsv);
router.route('/:id').all(validateId).get(getJob).put(updateJob).delete(deleteJob);

export default router;
