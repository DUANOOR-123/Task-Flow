import { useState, useEffect, useRef, type FormEvent } from "react";
import type { Task, TaskStatus, Priority, UpdateTaskDTO } from "../types";
import { tasksApi } from "../api/tasks";
import { useToast } from "../context/ToastContext";
import { ConfirmDialog } from "./ConfirmDialog";

const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: "todo", label: "To Do" },
  { value: "in-progress", label: "In Progress" },
  { value: "review", label: "Review" },
  { value: "done", label: "Done" },
];

const PRIORITIES: { value: Priority; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

interface TaskDrawerProps {
  task: Task | null;
  assigneeName: string | null;
  onClose: () => void;
  onUpdate: (task: Task) => void;
  onDelete: (taskId: string) => void;
}

export function TaskDrawer({
  task,
  assigneeName,
  onClose,
  onUpdate,
  onDelete,
}: TaskDrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description);
      setStatus(task.status);
      setPriority(task.priority);
      setDueDate(task.dueDate ? task.dueDate.slice(0, 10) : "");
      setEditing(false);
      setError("");
    }
  }, [task]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (editing) {
          setEditing(false);
        } else {
          onClose();
        }
      }
    };
    if (task) {
      document.addEventListener("keydown", handleEsc);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "";
    };
  }, [task, editing, onClose]);

  if (!task) return null;

  const handleStatusChange = async (newStatus: TaskStatus) => {
    const res = await tasksApi.updateStatus(task.id, newStatus);
    if (res.success && res.data) {
      onUpdate(res.data);
      setStatus(newStatus);
    } else {
      toast("error", res.message || "Failed to update status");
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required");
      return;
    }

    setSaving(true);
    setError("");

    const dto: UpdateTaskDTO = {
      title: title.trim(),
      description: description.trim(),
      priority,
      dueDate: dueDate || null,
    };

    const res = await tasksApi.update(task.id, dto);
    if (res.success && res.data) {
      onUpdate(res.data);
      setEditing(false);
    } else {
      setError(res.message || "Failed to update");
      toast("error", res.message || "Failed to update task");
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    setDeleting(true);
    const res = await tasksApi.delete(task.id);
    if (res.success) {
      onDelete(task.id);
      setDeleteOpen(false);
      onClose();
    } else {
      setDeleting(false);
      toast("error", res.message || "Failed to delete task");
    }
  };

  const created = new Date(task.createdAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const displayDueDate = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const isOverdue =
    task.dueDate &&
    task.status !== "done" &&
    new Date(task.dueDate) < new Date();

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="task-drawer" ref={drawerRef}>
        <div className="drawer-header">
          {editing ? (
            <input
              className="drawer-title-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          ) : (
            <h2>{task.title}</h2>
          )}
          <button
            className="modal-close"
            onClick={editing ? () => setEditing(false) : onClose}
            type="button"
          >
            &times;
          </button>
        </div>

        <div className="drawer-body">
          {error && <div className="error">{error}</div>}

          <div className="drawer-field">
            <label>Status</label>
            <select
              className="drawer-select"
              value={status}
              onChange={(e) => handleStatusChange(e.target.value as TaskStatus)}
            >
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          {editing ? (
            <form onSubmit={handleSave} className="drawer-edit-form">
              {error && <div className="error">{error}</div>}
              <div className="drawer-field">
                <label>Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                />
              </div>

              <div className="drawer-field">
                <label>Priority</label>
                <select
                  className="drawer-select"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as Priority)}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="drawer-field">
                <label>Due Date</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              <div className="drawer-edit-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? "Saving..." : "Save"}
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="drawer-field">
                <label>Priority</label>
                <span className={`priority-badge priority-${task.priority}`}>
                  {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                </span>
              </div>

              <div className="drawer-field">
                <label>Assignee</label>
                <span className="drawer-value">{assigneeName ?? "Unassigned"}</span>
              </div>

              {displayDueDate && (
                <div className="drawer-field">
                  <label>Due Date</label>
                  <span className={`drawer-value ${isOverdue ? "overdue" : ""}`}>
                    {displayDueDate}
                    {isOverdue && " (overdue)"}
                  </span>
                </div>
              )}

              <div className="drawer-field">
                <label>Created</label>
                <span className="drawer-value">{created}</span>
              </div>

              {task.description && (
                <div className="drawer-field drawer-description">
                  <label>Description</label>
                  <p>{task.description}</p>
                </div>
              )}

              <div className="drawer-view-actions">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setEditing(true)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => setDeleteOpen(true)}
                >
                  Delete
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete task"
        message={`Are you sure you want to delete "${task.title}"?`}
        confirmLabel={deleting ? "Deleting..." : "Delete"}
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </>
  );
}
