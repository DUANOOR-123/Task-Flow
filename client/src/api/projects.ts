import { apiClient } from "./client";
import type { Project, ProjectWithMembers, CreateProjectDTO, UpdateProjectDTO } from "../types";

export const projectsApi = {
  list: () => apiClient.get<Project[]>("/projects"),

  getOne: (id: string) => apiClient.get<ProjectWithMembers>(`/projects/${id}`),

  create: (data: CreateProjectDTO) => apiClient.post<Project>("/projects", data),

  update: (id: string, data: UpdateProjectDTO) =>
    apiClient.patch<Project>(`/projects/${id}`, data),

  delete: (id: string) => apiClient.delete<void>(`/projects/${id}`),
};
