import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../context/ToastContext";
import { projectsApi } from "../api/projects";
import { tasksApi } from "../api/tasks";
import { Skeleton } from "../components/Skeleton";
import { EmptyState } from "../components/EmptyState";
import { CreateProjectModal } from "../components/CreateProjectModal";
import { ConfirmDialog } from "../components/ConfirmDialog";
import type { Project, Task, ProjectStats, TaskStatus, Priority } from "../types";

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

function computeStats(tasks: Task[]): ProjectStats {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === "done").length;
  const now = new Date();
  const overdue = tasks.filter(
    (t) => t.status !== "done" && t.dueDate && new Date(t.dueDate) < now
  ).length;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, overdue, progress };
}

export function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasksByProject, setTasksByProject] = useState<Map<string, Task[]>>(
    () => new Map()
  );
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const projRes = await projectsApi.list();
        if (cancelled) return;
        if (projRes.success && projRes.data) {
          setProjects(projRes.data);
          const results = await Promise.all(
            projRes.data.map((p) => tasksApi.list(p.id))
          );
          if (cancelled) return;
          const map = new Map<string, Task[]>();
          projRes.data.forEach((p, i) => {
            if (results[i].success && results[i].data) {
              map.set(p.id, results[i].data!);
            }
          });
          setTasksByProject(map);
        }
      } catch {
        toast("error", "Failed to load dashboard data");
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const projectStatsMap = useMemo(() => {
    const map = new Map<string, ProjectStats>();
    tasksByProject.forEach((tasks, projectId) => {
      map.set(projectId, computeStats(tasks));
    });
    return map;
  }, [tasksByProject]);

  const projectNameMap = useMemo(() => {
    const map = new Map<string, string>();
    projects.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [projects]);

  const myTasks = useMemo(() => {
    if (!user) return [];
    const result: { task: Task; projectName: string }[] = [];
    tasksByProject.forEach((tasks, projectId) => {
      for (const task of tasks) {
        if (task.assigneeId === user.id) {
          result.push({ task, projectName: projectNameMap.get(projectId) ?? "" });
        }
      }
    });
    result.sort((a, b) => {
      if (a.task.status === "done" && b.task.status !== "done") return 1;
      if (a.task.status !== "done" && b.task.status === "done") return -1;
      if (a.task.dueDate && b.task.dueDate) return a.task.dueDate.localeCompare(b.task.dueDate);
      if (a.task.dueDate) return -1;
      if (b.task.dueDate) return 1;
      return 0;
    });
    return result;
  }, [tasksByProject, user, projectNameMap]);

  const handleCreate = async (
    name: string,
    description: string
  ): Promise<string | null> => {
    const res = await projectsApi.create({ name, description });
    if (res.success && res.data) {
      setProjects((prev) => [...prev, res.data!]);
      setTasksByProject((prev) => {
        const next = new Map(prev);
        next.set(res.data!.id, []);
        return next;
      });
      toast("success", `Project "${name}" created`);
      return null;
    }
    const msg = res.message || "Failed to create project";
    toast("error", msg);
    return msg;
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await projectsApi.delete(deleteTarget.id);
    if (res.success) {
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setTasksByProject((prev) => {
        const next = new Map(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      toast("success", `Project "${deleteTarget.name}" deleted`);
    } else {
      toast("error", res.message || "Failed to delete project");
    }
    setDeleting(false);
    setDeleteTarget(null);
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  return (
    <div className="dashboard">
      <header>
        <h1>Projects</h1>
        <div>
          <span>Hi, {user?.name}</span>
          <button className="btn-secondary" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      {loading ? (
        <Skeleton count={3} height={120} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon="📁"
          title="No projects yet"
          description="Create your first project to get started."
          action={
            <button
              className="btn-primary"
              onClick={() => setCreateOpen(true)}
            >
              New Project
            </button>
          }
        />
      ) : (
        <>
          <div className="toolbar">
            <button
              className="btn-primary"
              onClick={() => setCreateOpen(true)}
            >
              + New Project
            </button>
          </div>
          <div className="project-grid">
            {projects.map((project) => {
              const stats = projectStatsMap.get(project.id);
              return (
                <div
                  key={project.id}
                  className="project-card"
                  onClick={() => navigate(`/projects/${project.id}`)}
                >
                  <div className="project-card-header">
                    <h3>{project.name}</h3>
                    <button
                      className="btn-icon"
                      title="Delete project"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(project);
                      }}
                    >
                      &times;
                    </button>
                  </div>
                  {project.description && (
                    <p className="project-card-desc">{project.description}</p>
                  )}
                  {stats && (
                    <div className="project-card-stats">
                      <div className="project-stats-row">
                        <span className="stat-item">
                          <span className="stat-value">{stats.total}</span>
                          <span className="stat-label">Total</span>
                        </span>
                        <span className="stat-item">
                          <span className="stat-value stat-completed">{stats.completed}</span>
                          <span className="stat-label">Done</span>
                        </span>
                        <span className="stat-item">
                          <span
                            className={`stat-value ${stats.overdue > 0 ? "stat-overdue" : ""}`}
                          >
                            {stats.overdue}
                          </span>
                          <span className="stat-label">Overdue</span>
                        </span>
                      </div>
                      <div className="progress-bar">
                        <div
                          className="progress-bar-fill"
                          style={{ width: `${stats.progress}%` }}
                        />
                      </div>
                      <span className="progress-label">{stats.progress}%</span>
                    </div>
                  )}
                  <span className="project-card-date">
                    Created {formatDate(project.createdAt)}
                  </span>
                </div>
              );
            })}
          </div>

          {myTasks.length > 0 && (
            <div className="my-tasks-section">
              <h2>My Tasks</h2>
              <div className="my-tasks-list">
                {myTasks.map(({ task, projectName }) => (
                  <div
                    key={task.id}
                    className="my-task-item"
                    onClick={() => navigate(`/projects/${task.projectId}`)}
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
                          className={`my-task-due ${
                            new Date(task.dueDate) < new Date() && task.status !== "done"
                              ? "overdue"
                              : ""
                          }`}
                        >
                          {formatDate(task.dueDate)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreate}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete project"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This cannot be undone.`}
        confirmLabel={deleting ? "Deleting..." : "Delete"}
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
