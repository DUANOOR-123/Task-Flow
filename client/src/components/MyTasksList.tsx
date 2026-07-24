import type { Task, Priority, TaskStatus } from "../types";

interface MyTasksListProps {
  tasks: Array<{ task: Task; projectName: string }>;
  onOpen: (projectId: string) => void;
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  "in-progress": "In Progress",
  review: "Review",
  done: "Done",
};

const PRIORITY_COLORS: Record<Priority, string> = {
  low: "#6b7280",
  medium: "#3b82f6",
  high: "#f59e0b",
  urgent: "#ef4444",
};

export function MyTasksList({ tasks, onOpen }: MyTasksListProps) {
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div className="my-tasks-section">
      <h2>My Tasks</h2>
      <div className="my-tasks-list">
        {tasks.map(({ task, projectName }) => (
          <div
            key={task.id}
            className="my-task-item"
            onClick={() => onOpen(task.projectId)}
          >
            <div className="my-task-main">
              <span className="my-task-title">{task.title}</span>
              <span className="my-task-project">{projectName}</span>
            </div>
            <div className="my-task-meta">
              <span
                className="priority-badge"
                style={{
                  color: PRIORITY_COLORS[task.priority],
                  borderColor: PRIORITY_COLORS[task.priority],
                }}
              >
                {task.priority}
              </span>
              <span className={`status-badge status-${task.status}`}>
                {STATUS_LABELS[task.status]}
              </span>
              {task.dueDate && (
                <span
                  className={`my-task-due ${new Date(task.dueDate) < new Date() && task.status !== "done" ? "overdue" : ""}`}
                >
                  {formatDate(task.dueDate)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
