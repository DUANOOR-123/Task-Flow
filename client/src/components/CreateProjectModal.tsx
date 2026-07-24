import { useState, type FormEvent } from "react";
import { Modal } from "./Modal";

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, description: string) => Promise<string | null>;
}

export function CreateProjectModal({
  open,
  onClose,
  onCreate,
}: CreateProjectModalProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ name?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    const errs: { name?: string } = {};
    if (!name.trim()) errs.name = "Project name is required";
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    const err = await onCreate(name, description);
    if (err) {
      setError(err);
      setSubmitting(false);
    } else {
      setName("");
      setDescription("");
      setError("");
      setFieldErrors({});
      setSubmitting(false);
      onClose();
    }
  };

  const handleClose = () => {
    if (submitting) return;
    setName("");
    setDescription("");
    setError("");
    setFieldErrors({});
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title="New Project">
      <form onSubmit={handleSubmit} noValidate>
        {error && <div className="error">{error}</div>}

        <label htmlFor="project-name">Name</label>
        <input
          id="project-name"
          type="text"
          value={name}
          onChange={(e) => { setName(e.target.value); setFieldErrors({}); }}
          className={fieldErrors.name ? "input-error" : ""}
          placeholder="e.g. Website Redesign"
          autoFocus
        />
        {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}

        <label htmlFor="project-desc">Description</label>
        <input
          id="project-desc"
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional description"
        />

        <button type="submit" disabled={submitting}>
          {submitting ? "Creating..." : "Create Project"}
        </button>
      </form>
    </Modal>
  );
}
