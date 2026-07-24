import { apiClient } from "./client";
import type { Task, CreateTaskDTO, UpdateTaskDTO, ReorderTaskItem } from "../types";

export const tasksApi = {
  list: (projectId: string) =>
    apiClient.get<Task[]>(`/projects/${projectId}/tasks`),

  create: (projectId: string, data: CreateTaskDTO) =>
    apiClient.post<Task>(`/projects/${projectId}/tasks`, data),

  update: (taskId: string, data: UpdateTaskDTO) =>
    apiClient.patch<Task>(`/tasks/${taskId}`, data),

  updateStatus: (taskId: string, status: Task["status"]) =>
    apiClient.patch<Task>(`/tasks/${taskId}/status`, { status }),

  reorder: (items: ReorderTaskItem[]) =>
    apiClient.patch<void>("/tasks/reorder/batch", { items }),

  delete: (taskId: string) =>
    apiClient.delete<void>(`/tasks/${taskId}`),
};
