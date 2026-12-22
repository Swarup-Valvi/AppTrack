import { Droppable } from '@hello-pangea/dnd';
import JobCard from './JobCard.jsx';

export default function Column({ status, color, jobs, onAdd, onEdit, onDelete }) {
  return (
    <section className="column" aria-label={`${status} column`}>
      <header className="column-header" style={{ background: color }}>
        <span>{status}</span>
        <span className="count">{jobs.length}</span>
      </header>
      <Droppable droppableId={status}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`column-body${snapshot.isDraggingOver ? ' drag-over' : ''}`}
          >
            {jobs.map((job, index) => (
              <JobCard key={job._id} job={job} index={index} onEdit={onEdit} onDelete={onDelete} />
            ))}
            {provided.placeholder}
            {jobs.length === 0 && !snapshot.isDraggingOver && <p className="empty">No jobs yet</p>}
          </div>
        )}
      </Droppable>
      <button className="add-job" onClick={() => onAdd(status)}>+ Add job</button>
    </section>
  );
}
