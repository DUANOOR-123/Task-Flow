import { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useTaskFilters } from "../hooks/useTaskFilters";
import { useToast } from "../context/ToastContext";
import { projectsApi } from "../api/projects";
import { tasksApi } from "../api/tasks";
import { Skeleton } from "../components/Skeleton";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { FilterBar } from "../components/FilterBar";
import { KanbanBoard } from "../components/KanbanBoard";
import { TaskDrawer } from "../components/TaskDrawer";
import { CreateTaskModal } from "../components/CreateTaskModal";
import type { ProjectWithMembers, Task, CreateTaskDTO } from "../types";

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [project, setProject] = useState<ProjectWithMembers | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    Promise.all([projectsApi.getOne(id), tasksApi.list(id)]).then(
      ([projRes, taskRes]) => {
        if (projRes.success && projRes.data) {
          setProject(projRes.data);
        } else {
          setError(projRes.message || "Project not found");
        }
        if (taskRes.success && taskRes.data) {
          setTasks(taskRes.data);
        }
        setLoading(false);
      }
    );
  }, [id]);

  const memberNames = useMemo(() => {
    if (!project) return new Map<string, string>();
    return new Map(
      project.members.map((m) => {
        const name = m.userId === user?.id ? user.name : m.userId.slice(0, 8);
        return [m.userId, name];
      })
    );
  }, [project, user]);

  const { filters, filtered, update: updateFilter, reset: resetFilters, activeCount } =
    useTaskFilters(tasks);

  const handleTaskClick = useCallback((task: Task) => {
    setSelectedTask(task);
  }, []);

  const handleDrawerClose = useCallback(() => {
    setSelectedTask(null);
  }, []);

  const handleTaskUpdate = useCallback(
    (updated: Task) => {
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setSelectedTask((prev) => (prev?.id === updated.id ? updated : prev));
      toast("success", "Task updated");
    },
    [toast]
  );

  const handleTaskDelete = useCallback(
    (taskId: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setSelectedTask(null);
      toast("success", "Task deleted");
    },
    [toast]
  );

  const handleCreateTask = async (dto: CreateTaskDTO): Promise<string | null> => {
    if (!id) return "No project ID";
    const res = await tasksApi.create(id, dto);
    if (res.success && res.data) {
      setTasks((prev) => [...prev, res.data!]);
      toast("success", "Task created");
      return null;
    }
    const msg = res.message || "Failed to create task";
    toast("error", msg);
    return msg;
  };

  const handleDelete = async () => {
    if (!id) return;
    setDeleting(true);
    const res = await projectsApi.delete(id);
    if (res.success) {
      toast("success", "Project deleted");
      navigate("/dashboard");
    } else {
      setError(res.message || "Failed to delete");
      toast("error", res.message || "Failed to delete project");
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  const isOwner = project?.ownerId === user?.id;

  if (loading) {
    return (
      <div className="project-detail">
        <Skeleton count={1} height={48} />
        <div className="kanban-board">
          {(["todo", "in-progress", "review", "done"] as const).map((col) => (
            <div key={col} className="kanban-column">
              <Skeleton count={3} height={80} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="project-detail">
        <div className="error-banner">
          <p>{error || "Project not found"}</p>
          <button
            className="btn-secondary"
            onClick={() => navigate("/dashboard")}
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="project-detail">
      <header className="project-detail-header">
        <div>
          <button
            className="btn-link"
            onClick={() => navigate("/dashboard")}
          >
            &larr; Projects
          </button>
          <h1>{project.name}</h1>
          {project.description && (
            <p className="project-description">{project.description}</p>
          )}
        </div>
        <div className="project-detail-actions">
          <span className="member-count">
            {project.members.length} member
            {project.members.length !== 1 && "s"}
          </span>
          {isOwner && (
            <button
              className="btn-danger"
              onClick={() => setDeleteOpen(true)}
            >
              Delete
            </button>
          )}
        </div>
      </header>

      <div className="kanban-toolbar">
        <button
          className="btn-primary"
          onClick={() => setCreateOpen(true)}
        >
          + New Task
        </button>
      </div>

      <FilterBar
        filters={filters}
        memberNames={memberNames}
        members={project.members}
        activeCount={activeCount}
        onUpdate={updateFilter}
        onReset={resetFilters}
      />

      <KanbanBoard
        tasks={filtered}
        memberNames={memberNames}
        onTaskClick={handleTaskClick}
        onReorder={(updated) => setTasks(updated)}
      />

      <TaskDrawer
        task={selectedTask}
        assigneeName={
          selectedTask?.assigneeId
            ? (memberNames.get(selectedTask.assigneeId) ?? null)
            : null
        }
        onClose={handleDrawerClose}
        onUpdate={handleTaskUpdate}
        onDelete={handleTaskDelete}
      />

      <CreateTaskModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateTask}
        members={project.members}
        memberNames={memberNames}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete project"
        message={`Are you sure you want to delete "${project.name}"? All tasks will be removed.`}
        confirmLabel={deleting ? "Deleting..." : "Delete"}
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
