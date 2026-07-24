import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { Task, Priority } from "../types";

const PRIORITY_LABELS: Record<Priority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Med",
  low: "Low",
};

interface TaskCardProps {
  task: Task;
  assigneeName: string | null;
  onClick: () => void;
  isDragOverlay?: boolean;
}

export function TaskCard({
  task,
  assigneeName,
  onClick,
  isDragOverlay,
}: TaskCardProps) {
  const initials = assigneeName
    ? assigneeName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : null;

  const dueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : null;

  const isOverdue =
    task.dueDate && task.status !== "done" && new Date(task.dueDate) < new Date();

  return (
    <div
      className={`task-card ${isOverdue ? "task-card-overdue" : ""} ${isDragOverlay ? "task-card-dragging" : ""}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
    >
      <div className="task-card-top">
        <span className={`priority-badge priority-${task.priority}`}>
          {PRIORITY_LABELS[task.priority]}
        </span>
        {isOverdue && <span className="overdue-badge">Overdue</span>}
      </div>
      <h4 className="task-card-title">{task.title}</h4>
      <div className="task-card-footer">
        {dueDate && (
          <span className={`task-due-date ${isOverdue ? "overdue" : ""}`}>
            {dueDate}
          </span>
        )}
        <div className="task-card-right">
          {initials && (
            <span className="assignee-avatar" title={assigneeName ?? ""}>
              {initials}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface SortableTaskCardProps {
  task: Task;
  assigneeName: string | null;
  onClick: () => void;
}

export function SortableTaskCard({
  task,
  assigneeName,
  onClick,
}: SortableTaskCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 10 : undefined,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <TaskCard
        task={task}
        assigneeName={assigneeName}
        onClick={onClick}
      />
    </div>
  );
}
