// Must match server/src/constants.js
export const STATUSES = [
  { name: 'Wishlist', color: '#8b5cf6' },
  { name: 'Applied', color: '#3b82f6' },
  { name: 'Assessment', color: '#f59e0b' },
  { name: 'Interview', color: '#06b6d4' },
  { name: 'Offer', color: '#22c55e' },
  { name: 'Rejected', color: '#ef4444' },
];

export const MAX_TAGS = 5;
export const MAX_TAG_LENGTH = 20;

export const colorFor = (status) => STATUSES.find((s) => s.name === status)?.color || '#9ca3af';
