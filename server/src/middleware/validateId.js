import mongoose from 'mongoose';

export default function validateId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Invalid job id' });
  }
  next();
}
