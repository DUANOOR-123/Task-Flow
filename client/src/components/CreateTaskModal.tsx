import { useState, type FormEvent } from "react";
import { Modal } from "./Modal";
import type { CreateTaskDTO, TaskStatus, Priority, ProjectMember } from "../types";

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

interface CreateTaskModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (data: CreateTaskDTO) => Promise<string | null>;
  members: ProjectMember[];
  memberNames: Map<string, string>;
}

export function CreateTaskModal({
  open,
  onClose,
  onCreate,
  members,
  memberNames,
}: CreateTaskModalProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("todo");
  const [priority, setPriority] = useState<Priority>("medium");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ title?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const errs: { title?: string } = {};
    if (!title.trim()) errs.title = "Task title is required";
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const dto: CreateTaskDTO = {
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      assigneeId: assigneeId || null,
      dueDate: dueDate || null,
    };

    setSubmitting(true);
    const err = await onCreate(dto);
    if (err) {
      setError(err);
      setSubmitting(false);
    } else {
      resetForm();
      onClose();
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setStatus("todo");
    setPriority("medium");
    setAssigneeId("");
    setDueDate("");
    setError("");
    setFieldErrors({});
    setSubmitting(false);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title="New Task">
      <form onSubmit={handleSubmit} noValidate>
        {error && <div className="error">{error}</div>}

        <label htmlFor="task-title">Title</label>
        <input
          id="task-title"
          type="text"
          value={title}
          onChange={(e) => { setTitle(e.target.value); setFieldErrors({}); }}
          className={fieldErrors.title ? "input-error" : ""}
          placeholder="e.g. Fix login bug"
          autoFocus
        />
        {fieldErrors.title && <span className="field-error">{fieldErrors.title}</span>}

        <label htmlFor="task-desc">Description</label>
        <textarea
          id="task-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional details..."
          rows={3}
        />

        <div className="form-row">
          <div className="form-col">
            <label htmlFor="task-status">Status</label>
            <select
              id="task-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
            >
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-col">
            <label htmlFor="task-priority">Priority</label>
            <select
              id="task-priority"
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
        </div>

        <div className="form-row">
          <div className="form-col">
            <label htmlFor="task-assignee">Assignee</label>
            <select
              id="task-assignee"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
            >
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.userId} value={m.userId}>
                  {memberNames.get(m.userId) ?? m.userId.slice(0, 8)}
                </option>
              ))}
            </select>
          </div>
          <div className="form-col">
            <label htmlFor="task-due">Due Date</label>
            <input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
        </div>

        <button type="submit" disabled={submitting}>
          {submitting ? "Creating..." : "Create Task"}
        </button>
      </form>
    </Modal>
  );
}
