import type { User, CreateUserDTO, LoginUserDTO, UpdateUserDTO } from "../../../shared/types";
import type { Project, CreateProjectDTO, UpdateProjectDTO } from "../../../shared/types";
import type { Task, CreateTaskDTO, UpdateTaskDTO, ReorderTasksDTO } from "../../../shared/types";
import type { ProjectMember, Role } from "../../../shared/types";

export interface ProjectService {
  createProject(data: CreateProjectDTO & { ownerId: string }): Promise<Project>;
  getUserProjects(userId: string): Promise<Project[]>;
  getProjectDetails(projectId: string, userId: string): Promise<Project & { members: ProjectMember[] }>;
  updateProject(projectId: string, userId: string, data: UpdateProjectDTO): Promise<Project>;
  deleteProject(projectId: string, userId: string): Promise<void>;
}

export interface TaskService {
  createTask(projectId: string, userId: string, data: CreateTaskDTO): Promise<Task>;
  getProjectTasks(projectId: string, userId: string, filters?: { status?: string; assigneeId?: string }): Promise<Task[]>;
  updateTask(taskId: string, userId: string, data: UpdateTaskDTO): Promise<Task>;
  updateTaskStatus(taskId: string, userId: string, status: string): Promise<Task>;
  deleteTask(taskId: string, userId: string): Promise<void>;
  reorderTasks(userId: string, items: ReorderTasksDTO): Promise<void>;
}

export interface AuthService {
  register(data: CreateUserDTO): Promise<{ user: User; token: string }>;
  login(data: LoginUserDTO): Promise<{ user: User; token: string }>;
  validateToken(token: string): Promise<{ valid: boolean; userId?: string }>;
  getCurrentUser(userId: string): Promise<User>;
}

export class ProjectServiceImpl {
  constructor(private db: any) {}

  async createProject(data: CreateProjectDTO & { ownerId: string }): Promise<Project> {
    const now = new Date().toISOString();
    const project = await this.db.createProject({
      id: generateId(),
      name: data.name,
      description: data.description || "",
      ownerId: data.ownerId,
      createdAt: now,
      updatedAt: now,
    });

    await this.db.addMember({
      userId: data.ownerId,
      projectId: project.id,
      role: "owner" as Role,
      joinedAt: now,
    });

    return project;
  }

  async getUserProjects(userId: string): Promise<Project[]> {
    return this.db.findProjectsByUserId(userId);
  }

  async getProjectDetails(projectId: string, userId: string): Promise<Project & { members: ProjectMember[] }> {
    const project = await this.db.findProjectById(projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    const membership = await this.db.findMember(project.id, userId);
    if (!membership) {
      throw new Error("Not a member of this project");
    }

    const members = await this.db.findMembersByProjectId(project.id);
    return { ...project, members };
  }

  async updateProject(projectId: string, userId: string, data: UpdateProjectDTO): Promise<Project> {
    const project = await this.db.findProjectById(projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    if (project.ownerId !== userId) {
      throw new Error("Only the owner can update this project");
    }

    return this.db.updateProject(project.id, data);
  }

  async deleteProject(projectId: string, userId: string): Promise<void> {
    const project = await this.db.findProjectById(projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    if (project.ownerId !== userId) {
      throw new Error("Only the owner can delete this project");
    }

    await this.db.deleteProject(project.id);
  }
}

export class TaskServiceImpl {
  constructor(private db: any) {}

  async createTask(projectId: string, userId: string, data: CreateTaskDTO): Promise<Task> {
    const project = await this.db.findProjectById(projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    const membership = await this.db.findMember(projectId, userId);
    if (!membership) {
      throw new Error("Not a member of this project");
    }

    const validatedStatus = validateStatus(data.status);
    const now = new Date().toISOString();
    const maxPosition = await this.db.findMaxPositionByStatus(projectId, validatedStatus);

    return this.db.createTask({
      id: generateId(),
      projectId,
      title: data.title,
      description: data.description || "",
      status: validatedStatus,
      priority: data.priority || "medium",
      assigneeId: data.assigneeId ?? null,
      dueDate: data.dueDate ?? null,
      position: maxPosition + 1,
      createdAt: now,
      updatedAt: now,
    });
  }

  async getProjectTasks(projectId: string, userId: string, filters?: { status?: string; assigneeId?: string }): Promise<Task[]> {
    const project = await this.db.findProjectById(projectId);
    if (!project) {
      throw new Error("Project not found");
    }

    const membership = await this.db.findMember(projectId, userId);
    if (!membership) {
      throw new Error("Not a member of this project");
    }

    return this.db.findTasksByProjectId(projectId, filters);
  }

  async updateTask(taskId: string, userId: string, data: UpdateTaskDTO): Promise<Task> {
    const task = await this.db.findTaskById(taskId);
    if (!task) {
      throw new Error("Task not found");
    }

    const membership = await this.db.findMember(task.projectId, userId);
    if (!membership) {
      throw new Error("Not a member of this project");
    }

    return this.db.updateTask(taskId, data);
  }

  async updateTaskStatus(taskId: string, userId: string, status: string): Promise<Task> {
    const task = await this.db.findTaskById(taskId);
    if (!task) {
      throw new Error("Task not found");
    }

    const membership = await this.db.findMember(task.projectId, userId);
    if (!membership) {
      throw new Error("Not a member of this project");
    }

    return this.db.updateTask(taskId, { status });
  }

  async deleteTask(taskId: string, userId: string): Promise<void> {
    const task = await this.db.findTaskById(taskId);
    if (!task) {
      throw new Error("Task not found");
    }

    const membership = await this.db.findMember(task.projectId, userId);
    if (!membership) {
      throw new Error("Not a member of this project");
    }

    await this.db.deleteTask(taskId);
  }

  async reorderTasks(userId: string, items: ReorderTasksDTO): Promise<void> {
    if (!items || !Array.isArray(items) || items.length === 0) {
      throw new Error("items array is required");
    }

    for (const item of items) {
      if (!["todo", "in-progress", "review", "done"].includes(item.status)) {
        throw new Error(`Invalid status '${item.status}'. Must be one of: todo, in-progress, review, done`);
      }
      if (typeof item.position !== "number" || item.position < 0) {
        throw new Error("Each item must have a non-negative numeric position");
      }
    }

    const firstTask = await this.db.findTaskById(items[0].taskId);
    if (!firstTask) {
      throw new Error("Task not found");
    }

    const membership = await this.db.findMember(firstTask.projectId, userId);
    if (!membership) {
      throw new Error("Not a member of this project");
    }

    await this.db.reorderTasks(items);
  }
}

function validateStatus(status?: string): string {
  const validStatuses = ["todo", "in-progress", "review", "done"];
  if (status && !validStatuses.includes(status)) {
    throw new Error(`Invalid status. Must be one of: ${validStatuses.join(", ")}`);
  }
  return status || "todo";
}

function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}
