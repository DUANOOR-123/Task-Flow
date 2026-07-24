import type { LoginUserDTO, Priority, TaskStatus } from "../../../shared/types";

export type {
  ApiResponse,
  CreateProjectDTO,
  CreateTaskDTO,
  LoginUserDTO,
  Project,
  ProjectMember,
  ProjectWithMembers,
  Priority,
  ReorderTaskItem,
  ReorderTasksDTO,
  Role,
  Task,
  TaskStatus,
  UpdateProjectDTO,
  UpdateTaskDTO,
  User,
} from "../../../shared/types";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

export interface AuthResponseData {
  token: string;
  user: AuthUser;
}

export interface LoginRequest extends LoginUserDTO {}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface UserData extends AuthUser {
  createdAt: string;
}

export interface TaskFilters {
  search: string;
  assigneeId: string;
  status: TaskStatus;
  priority: Priority;
  dueFrom: string;
  dueTo: string;
}

export interface ProjectStats {
  total: number;
  completed: number;
  overdue: number;
  progress: number;
}
