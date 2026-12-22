import { Draggable } from '@hello-pangea/dnd';
import { colorFor } from '../constants.js';
import { formatDate, isFollowUpDue } from '../utils.js';

export default function JobCard({ job, index, onEdit, onDelete }) {
  const color = colorFor(job.status);
  const due = isFollowUpDue(job);

  return (
    <Draggable draggableId={job._id} index={index}>
      {(provided, snapshot) => (
        <article
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          className={`card${snapshot.isDragging ? ' dragging' : ''}`}
          style={{ ...provided.draggableProps.style, borderLeftColor: color }}
        >
          <div className="card-top">
            <span className="avatar" style={{ background: color }} aria-hidden="true">
              {job.company.charAt(0).toUpperCase()}
            </span>
            <div className="card-title">
              <h3>{job.role}</h3>
              <p className="muted">{job.company}</p>
            </div>
          </div>

          {job.location && <p className="meta">📍 {job.location}</p>}
          {job.appliedDate && <p className="meta">Applied {formatDate(job.appliedDate)}</p>}
          {job.followUpDate && (
            <p className={due ? 'due' : 'meta'}>
              {due ? 'Follow-up due' : 'Follow up'} {formatDate(job.followUpDate)}
            </p>
          )}

          {job.tags.length > 0 && (
            <ul className="tags">
              {job.tags.map((tag) => <li key={tag}>{tag}</li>)}
            </ul>
          )}

          <div className="card-actions">
            {job.jobLink && (
              <a href={job.jobLink} target="_blank" rel="noreferrer">Link</a>
            )}
            <button className="link-button" onClick={() => onEdit(job)}>Edit</button>
            <button className="link-button danger" onClick={() => onDelete(job)}>Delete</button>
          </div>
        </article>
      )}
    </Draggable>
  );
}
