import mongoose from 'mongoose';
import { STATUSES, MAX_TAGS, MAX_TAG_LENGTH } from '../constants.js';

const jobSchema = new mongoose.Schema(
  {
    company: { type: String, required: [true, 'Company is required'], trim: true, maxlength: 100 },
    role: { type: String, required: [true, 'Role is required'], trim: true, maxlength: 100 },
    status: {
      type: String,
      enum: { values: STATUSES, message: `Status must be one of: ${STATUSES.join(', ')}` },
      default: 'Wishlist',
    },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    jobLink: {
      type: String,
      trim: true,
      default: '',
      match: [/^$|^https?:\/\/\S+$/i, 'Job link must start with http:// or https://'],
    },
    appliedDate: { type: Date, default: null },
    followUpDate: { type: Date, default: null },
    tags: {
      type: [{ type: String, trim: true, maxlength: [MAX_TAG_LENGTH, `Tags can be at most ${MAX_TAG_LENGTH} characters`] }],
      validate: { validator: (tags) => tags.length <= MAX_TAGS, message: `At most ${MAX_TAGS} tags` },
      default: [],
    },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Job', jobSchema);
