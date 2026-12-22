import { describe, it, expect, vi, afterEach } from 'vitest';
import { validateJob, parseTags, isFollowUpDue } from '../utils.js';

const form = { company: 'Acme', role: 'Dev', status: 'Applied', jobLink: '', tags: '' };

describe('validateJob', () => {
  it('accepts a minimal valid job', () => {
    expect(validateJob(form)).toEqual({});
  });

  it('requires company and role', () => {
    const errors = validateJob({ ...form, company: ' ', role: '' });
    expect(errors.company).toBeTruthy();
    expect(errors.role).toBeTruthy();
  });

  it('checks the link, the status and the tag limits', () => {
    expect(validateJob({ ...form, jobLink: 'example.com' }).jobLink).toBeTruthy();
    expect(validateJob({ ...form, status: 'Ghosted' }).status).toBeTruthy();
    expect(validateJob({ ...form, tags: 'a,b,c,d,e,f' }).tags).toMatch(/5/);
    expect(validateJob({ ...form, tags: 'x'.repeat(21) }).tags).toMatch(/20/);
  });
});

describe('parseTags', () => {
  it('trims, drops empties and removes duplicates', () => {
    expect(parseTags(' react, , node,react ')).toEqual(['react', 'node']);
  });
});

describe('isFollowUpDue', () => {
  afterEach(() => vi.useRealTimers());

  it('is due on or before today, but not for Offer or Rejected', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 22, 12)); // 22 Dec 2026, local noon
    expect(isFollowUpDue({ status: 'Applied', followUpDate: '2026-12-22T00:00:00.000Z' })).toBe(true);
    expect(isFollowUpDue({ status: 'Applied', followUpDate: '2026-12-21T00:00:00.000Z' })).toBe(true);
    expect(isFollowUpDue({ status: 'Applied', followUpDate: '2026-12-23T00:00:00.000Z' })).toBe(false);
    expect(isFollowUpDue({ status: 'Offer', followUpDate: '2026-12-01T00:00:00.000Z' })).toBe(false);
    expect(isFollowUpDue({ status: 'Applied', followUpDate: null })).toBe(false);
  });
});
