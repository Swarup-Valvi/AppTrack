import { isFollowUpDue } from '../utils.js';

const PROGRESSED = ['Assessment', 'Interview', 'Offer'];

export default function StatsBar({ jobs, dueOnly, onToggleDue }) {
  const applied = jobs.filter((job) => job.status !== 'Wishlist').length;
  const progressed = jobs.filter((job) => PROGRESSED.includes(job.status)).length;
  const rate = applied ? Math.round((progressed / applied) * 100) : 0;
  const due = jobs.filter(isFollowUpDue).length;

  const stats = [
    { label: 'Total', value: jobs.length },
    { label: 'Applied', value: applied },
    { label: 'Progress rate', value: `${rate}%`, title: 'Share of applied jobs now in Assessment, Interview or Offer' },
    { label: 'Interviews', value: jobs.filter((job) => job.status === 'Interview').length },
    { label: 'Offers', value: jobs.filter((job) => job.status === 'Offer').length },
  ];

  return (
    <div className="stats">
      {stats.map(({ label, value, title }) => (
        <div key={label} className="stat" title={title}>
          <span className="stat-value">{value}</span>
          <span className="stat-label">{label}</span>
        </div>
      ))}
      <button
        className={`stat stat-toggle${due ? ' has-due' : ''}`}
        aria-pressed={dueOnly}
        onClick={onToggleDue}
        title="Show only jobs whose follow-up is due"
      >
        <span className="stat-value">{due}</span>
        <span className="stat-label">{dueOnly ? 'Showing due only ✕' : 'Follow-ups due'}</span>
      </button>
    </div>
  );
}
