import { useEffect, useMemo, useState } from "react";
import { projectsApi } from "../api/projects";
import { tasksApi } from "../api/tasks";
import { useToast } from "../context/ToastContext";
import { useAuth } from "./useAuth";
import type { Project, ProjectStats, Task } from "../types";

function computeStats(tasks: Task[]): ProjectStats {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.status === "done").length;
  const now = new Date();
  const overdue = tasks.filter(
    (task) => task.status !== "done" && task.dueDate && new Date(task.dueDate) < now
  ).length;
  const progress = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { total, completed, overdue, progress };
}

export function useDashboardData() {
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const [projects, setProjects] = useState<Project[]>([]);
  const [tasksByProject, setTasksByProject] = useState<Map<string, Task[]>>(() => new Map());
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadDashboard = async () => {
      try {
        const projRes = await projectsApi.list();
        if (cancelled) return;

        if (projRes.success && projRes.data) {
          setProjects(projRes.data);

          const results = await Promise.all(projRes.data.map((project) => tasksApi.list(project.id)));
          if (cancelled) return;

          const map = new Map<string, Task[]>();
          projRes.data.forEach((project, index) => {
            if (results[index].success && results[index].data) {
              map.set(project.id, results[index].data);
            }
          });
          setTasksByProject(map);
        } else if (projRes.message) {
          toast("error", projRes.message);
        }
      } catch {
        if (!cancelled) {
          toast("error", "Failed to load dashboard data");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [toast]);

  const projectStatsMap = useMemo(() => {
    const map = new Map<string, ProjectStats>();
    tasksByProject.forEach((tasks, projectId) => {
      map.set(projectId, computeStats(tasks));
    });
    return map;
  }, [tasksByProject]);

  const projectNameMap = useMemo(() => {
    const map = new Map<string, string>();
    projects.forEach((project) => map.set(project.id, project.name));
    return map;
  }, [projects]);

  const myTasks = useMemo(() => {
    if (!user) return [];

    const result: Array<{ task: Task; projectName: string }> = [];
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
  }, [projectNameMap, tasksByProject, user]);

  const handleCreate = async (name: string, description: string): Promise<string | null> => {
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

    const message = res.message || "Failed to create project";
    toast("error", message);
    return message;
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    setDeleting(true);
    const res = await projectsApi.delete(deleteTarget.id);
    if (res.success) {
      setProjects((prev) => prev.filter((project) => project.id !== deleteTarget.id));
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

  return {
    user,
    logout,
    projects,
    tasksByProject,
    loading,
    createOpen,
    deleteTarget,
    deleting,
    setCreateOpen,
    setDeleteTarget,
    handleCreate,
    handleDelete,
    projectStatsMap,
    myTasks,
  };
}
