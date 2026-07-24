import { UserModel } from "../models/User";
import { ProjectModel } from "../models/Project";
import { ProjectMemberModel } from "../models/ProjectMember";
import { TaskModel } from "../models/Task";
import type { TaskStatus, Priority } from "../../../shared/types";

export const db = {
  // ── Users ──
  findUserByEmail: (email: string) => UserModel.findOne({ email }).lean(),
  findUserById: (id: string) => UserModel.findOne({ id }).lean(),
  createUser: (data: { id: string; name: string; email: string; password: string; createdAt: string }) =>
    UserModel.create(data),

  // ── Projects ──
  createProject: (data: {
    id: string; name: string; description: string;
    ownerId: string; createdAt: string; updatedAt: string;
  }) => ProjectModel.create(data),

  findProjectsByUserId: async (userId: string) => {
    const memberships = await ProjectMemberModel.find({ userId }).lean();
    const projectIds = memberships.map((m) => m.projectId);
    return ProjectModel.find({ id: { $in: projectIds } }).lean();
  },

  findProjectById: (id: string) => ProjectModel.findOne({ id }).lean(),

  updateProject: (id: string, data: { name?: string; description?: string }) =>
    ProjectModel.findOneAndUpdate(
      { id },
      { ...data, updatedAt: new Date().toISOString() },
      { new: true }
    ).lean(),

  deleteProject: async (id: string) => {
    const result = await ProjectModel.deleteOne({ id });
    await ProjectMemberModel.deleteMany({ projectId: id });
    await TaskModel.deleteMany({ projectId: id });
    return result.deletedCount > 0;
  },

  // ── Members ──
  addMember: (data: { userId: string; projectId: string; role: "owner" | "member"; joinedAt: string }) =>
    ProjectMemberModel.create(data),

  findMembersByProjectId: (projectId: string) =>
    ProjectMemberModel.find({ projectId }).lean(),

  findMember: (projectId: string, userId: string) =>
    ProjectMemberModel.findOne({ projectId, userId }).lean(),

  // ── Tasks ──
  createTask: (data: {
    id: string; projectId: string; title: string; description: string;
    status: TaskStatus; priority: Priority; assigneeId: string | null;
    dueDate: string | null; position: number; createdAt: string; updatedAt: string;
  }) => TaskModel.create(data),

  findTasksByProjectId: (
    projectId: string,
    filters?: { status?: TaskStatus; assigneeId?: string }
  ) => {
    const query: Record<string, string> = { projectId };
    if (filters?.status) query.status = filters.status;
    if (filters?.assigneeId) query.assigneeId = filters.assigneeId;
    return TaskModel.find(query).sort({ position: 1 }).lean();
  },

  findTaskById: (id: string) => TaskModel.findOne({ id }).lean(),

  findMaxPositionByStatus: async (projectId: string, status: TaskStatus) => {
    const last = await TaskModel.findOne({ projectId, status })
      .sort({ position: -1 })
      .lean();
    return last?.position ?? -1;
  },

  reorderTasks: async (items: { taskId: string; status: TaskStatus; position: number }[]) => {
    const bulkOps = items.map(({ taskId, status, position }) => ({
      updateOne: {
        filter: { id: taskId },
        update: { $set: { status, position, updatedAt: new Date().toISOString() } },
      },
    }));
    if (bulkOps.length > 0) {
      await TaskModel.bulkWrite(bulkOps);
    }
  },

  updateTask: (
    id: string,
    data: Partial<{
      title: string; description: string; status: TaskStatus;
      priority: Priority; assigneeId: string | null; dueDate: string | null;
    }>
  ) =>
    TaskModel.findOneAndUpdate(
      { id },
      { ...data, updatedAt: new Date().toISOString() },
      { new: true }
    ).lean(),

  deleteTask: async (id: string) => {
    const result = await TaskModel.deleteOne({ id });
    return result.deletedCount > 0;
  },
};
