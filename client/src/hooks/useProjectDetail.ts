import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./useAuth";
import { useToast } from "../context/ToastContext";
import { projectsApi } from "../api/projects";
import { tasksApi } from "../api/tasks";
import type { CreateTaskDTO, ProjectWithMembers, Task } from "../types";

export function useProjectDetail(projectId?: string) {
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
    if (!projectId) return;

    let cancelled = false;

    const loadProject = async () => {
      try {
        const [projRes, taskRes] = await Promise.all([projectsApi.getOne(projectId), tasksApi.list(projectId)]);
        if (cancelled) return;

        if (projRes.success && projRes.data) {
          setProject(projRes.data);
        } else {
          setError(projRes.message || "Project not found");
        }

        if (taskRes.success && taskRes.data) {
          setTasks(taskRes.data);
        } else if (taskRes.message) {
          setError(taskRes.message);
        }
      } catch {
        if (!cancelled) {
          setError("Unable to load project data right now.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadProject();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const memberNames = useMemo(() => {
    if (!project) return new Map<string, string>();
    return new Map(
      project.members.map((member) => {
        const name = member.userId === user?.id ? user.name : member.userId.slice(0, 8);
        return [member.userId, name];
      })
    );
  }, [project, user]);

  const handleTaskClick = useCallback((task: Task) => {
    setSelectedTask(task);
  }, []);

  const handleDrawerClose = useCallback(() => {
    setSelectedTask(null);
  }, []);

  const handleTaskUpdate = useCallback(
    (updated: Task) => {
      setTasks((prev) => prev.map((task) => (task.id === updated.id ? updated : task)));
      setSelectedTask((prev) => (prev?.id === updated.id ? updated : prev));
      toast("success", "Task updated");
    },
    [toast]
  );

  const handleTaskDelete = useCallback(
    (taskId: string) => {
      setTasks((prev) => prev.filter((task) => task.id !== taskId));
      setSelectedTask(null);
      toast("success", "Task deleted");
    },
    [toast]
  );

  const handleReorderTasks = useCallback((updated: Task[]) => {
    setTasks(updated);
  }, []);

  const handleCreateTask = useCallback(
    async (dto: CreateTaskDTO): Promise<string | null> => {
      if (!projectId) return "No project ID";

      const res = await tasksApi.create(projectId, dto);
      if (res.success && res.data) {
        setTasks((prev) => [...prev, res.data!]);
        toast("success", "Task created");
        return null;
      }

      const message = res.message || "Failed to create task";
      toast("error", message);
      return message;
    },
    [projectId, toast]
  );

  const handleDeleteProject = useCallback(async () => {
    if (!projectId) return;

    setDeleting(true);
    const res = await projectsApi.delete(projectId);
    if (res.success) {
      toast("success", "Project deleted");
      navigate("/dashboard");
      return;
    }

    setError(res.message || "Failed to delete");
    toast("error", res.message || "Failed to delete project");
    setDeleting(false);
    setDeleteOpen(false);
  }, [navigate, projectId, toast]);

  const isOwner = project?.ownerId === user?.id;

  return {
    project,
    tasks,
    loading,
    error,
    deleteOpen,
    deleting,
    selectedTask,
    createOpen,
    setDeleteOpen,
    setCreateOpen,
    memberNames,
    handleTaskClick,
    handleDrawerClose,
    handleTaskUpdate,
    handleTaskDelete,
    handleReorderTasks,
    handleCreateTask,
    handleDeleteProject,
    isOwner,
  };
}
