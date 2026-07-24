import type { ApiResponse } from "../../../shared/types";

// ── Auth types ──
export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponseData {
  token: string;
  user: AuthUser;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface UserData extends AuthUser {
  createdAt: string;
}

// ── Project types ──
export type Role = "owner" | "member";

export interface ProjectMember {
  userId: string;
  projectId: string;
  role: Role;
  joinedAt: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectWithMembers = Project & { members: ProjectMember[] };

export interface CreateProjectDTO {
  name: string;
  description?: string;
}

export type UpdateProjectDTO = Partial<Pick<Project, "name" | "description">>;

// ── Task types ──
export type TaskStatus = "todo" | "in-progress" | "review" | "done";
export type Priority = "low" | "medium" | "high" | "urgent";

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  assigneeId: string | null;
  dueDate: string | null;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskDTO {
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  assigneeId?: string | null;
  dueDate?: string | null;
}

export type UpdateTaskDTO = Partial<
  Pick<Task, "title" | "description" | "status" | "priority" | "assigneeId" | "dueDate">
>;

// ── Reorder types ──
export interface ReorderTaskItem {
  taskId: string;
  status: TaskStatus;
  position: number;
}

// ── Filter types ──
export interface TaskFilters {
  search: string;
  assigneeId: string;
  status: TaskStatus;
  priority: Priority;
  dueFrom: string;
  dueTo: string;
}

// ── Dashboard types ──
export interface ProjectStats {
  total: number;
  completed: number;
  overdue: number;
  progress: number;
}

// ── Re-exports ──
export type { ApiResponse };
