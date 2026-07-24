import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import type { Task, TaskStatus } from "../types";
import { SortableTaskCard } from "./TaskCard";

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  "in-progress": "In Progress",
  review: "Review",
  done: "Done",
};

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: Task[];
  memberNames: Map<string, string>;
  onTaskClick: (task: Task) => void;
}

export function KanbanColumn({
  status,
  tasks,
  memberNames,
  onTaskClick,
}: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div className={`kanban-column ${isOver ? "kanban-column-over" : ""}`}>
      <div className="kanban-column-header">
        <h3>{STATUS_LABELS[status]}</h3>
        <span className="kanban-column-count">{tasks.length}</span>
      </div>
      <div ref={setNodeRef} className="kanban-column-body">
        <SortableContext
          items={tasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          {tasks.length === 0 ? (
            <div className="kanban-empty">
              <span>No tasks</span>
            </div>
          ) : (
            tasks.map((task) => (
              <SortableTaskCard
                key={task.id}
                task={task}
                assigneeName={
                  task.assigneeId
                    ? (memberNames.get(task.assigneeId) ?? null)
                    : null
                }
                onClick={() => onTaskClick(task)}
              />
            ))
          )}
        </SortableContext>
      </div>
    </div>
  );
}
