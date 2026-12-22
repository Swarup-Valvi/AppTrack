import { DragDropContext } from '@hello-pangea/dnd';
import { STATUSES } from '../constants.js';
import Column from './Column.jsx';

export default function Board({ jobs, onMove, onAdd, onEdit, onDelete }) {
  function handleDragEnd({ draggableId, source, destination }) {
    // Ignore drops outside a column and reordering within the same column.
    if (!destination || destination.droppableId === source.droppableId) return;
    onMove(draggableId, destination.droppableId);
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="board">
        {STATUSES.map(({ name, color }) => (
          <Column
            key={name}
            status={name}
            color={color}
            jobs={jobs.filter((job) => job.status === name)}
            onAdd={onAdd}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    </DragDropContext>
  );
}
