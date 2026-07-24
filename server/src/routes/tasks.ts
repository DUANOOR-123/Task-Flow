import { Router, type Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "../data/store";
import { authenticate, type AuthRequest } from "../middleware/auth";
import type { TaskStatus, Priority, ReorderTaskItem, CreateTaskDTO, UpdateTaskDTO, Task } from "../../../shared/types";
import { createErrorResponse, createSuccessResponse } from "../utils/response";

const VALID_STATUSES: TaskStatus[] = ["todo", "in-progress", "review", "done"];
const VALID_PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];

const projectTasksRouter = Router({ mergeParams: true });
const taskRouter = Router();

projectTasksRouter.use(authenticate);
taskRouter.use(authenticate);

projectTasksRouter.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.id as string;
    const project = await db.findProjectById(projectId);

    if (!project) {
      const response = createErrorResponse("Project not found");
      res.status(404).json(response);
      return;
    }

    if (!(await db.findMember(projectId, req.user!.userId))) {
      const response = createErrorResponse("Not a member of this project");
      res.status(403).json(response);
      return;
    }

    const { title, description, status, priority, assigneeId, dueDate } = req.body as CreateTaskDTO;

    if (!title) {
      const response = createErrorResponse("Task title is required");
      res.status(400).json(response);
      return;
    }

    if (status && !VALID_STATUSES.includes(status)) {
      const response = createErrorResponse(`Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`);
      res.status(400).json(response);
      return;
    }

    const now = new Date().toISOString();
    const taskStatus: TaskStatus = status || "todo";
    const maxPosition = await db.findMaxPositionByStatus(projectId, taskStatus);
    const task = await db.createTask({
      id: uuidv4(),
      projectId,
      title,
      description: description || "",
      status: taskStatus,
      priority: priority || "medium",
      assigneeId: assigneeId ?? null,
      dueDate: dueDate ?? null,
      position: maxPosition + 1,
      createdAt: now,
      updatedAt: now,
    });

    const response = createSuccessResponse<Task>("Task created", task as Task);
    res.status(201).json(response);
  } catch (error) {
    console.error("Create task error:", error);
    const response = createErrorResponse("Failed to create task");
    res.status(500).json(response);
  }
});

projectTasksRouter.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.id as string;
    const project = await db.findProjectById(projectId);

    if (!project) {
      const response = createErrorResponse("Project not found");
      res.status(404).json(response);
      return;
    }

    if (!(await db.findMember(projectId, req.user!.userId))) {
      const response = createErrorResponse("Not a member of this project");
      res.status(403).json(response);
      return;
    }

    const { status, assignee } = req.query as { status?: string; assignee?: string };

    const filters: { status?: TaskStatus; assigneeId?: string } = {};

    if (status) {
      if (!VALID_STATUSES.includes(status as TaskStatus)) {
        const response = createErrorResponse(`Invalid status filter. Must be one of: ${VALID_STATUSES.join(", ")}`);
        res.status(400).json(response);
        return;
      }
      filters.status = status as TaskStatus;
    }

    if (assignee) {
      filters.assigneeId = assignee;
    }

    const projectTasks = await db.findTasksByProjectId(projectId, filters);

    const response = createSuccessResponse<Task[]>("Tasks retrieved", projectTasks as Task[]);
    res.json(response);
  } catch (error) {
    console.error("Get tasks error:", error);
    const response = createErrorResponse("Failed to get tasks");
    res.status(500).json(response);
  }
});

taskRouter.patch("/:taskId", async (req: AuthRequest, res: Response) => {
  try {
    const taskId = req.params.taskId as string;
    const task = await db.findTaskById(taskId);

    if (!task) {
      const response = createErrorResponse("Task not found");
      res.status(404).json(response);
      return;
    }

    if (!(await db.findMember(task.projectId, req.user!.userId))) {
      const response = createErrorResponse("Not a member of this project");
      res.status(403).json(response);
      return;
    }

    const { title, description, status, priority, assigneeId, dueDate } = req.body as UpdateTaskDTO;

    if (status !== undefined && !VALID_STATUSES.includes(status as TaskStatus)) {
      const response = createErrorResponse(`Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`);
      res.status(400).json(response);
      return;
    }

    if (priority !== undefined && !VALID_PRIORITIES.includes(priority as Priority)) {
      const response = createErrorResponse(`Invalid priority. Must be one of: ${VALID_PRIORITIES.join(", ")}`);
      res.status(400).json(response);
      return;
    }

    if (title === undefined && description === undefined && status === undefined && priority === undefined && assigneeId === undefined && dueDate === undefined) {
      const response = createErrorResponse("Nothing to update");
      res.status(400).json(response);
      return;
    }

    const updated = await db.updateTask(taskId, { title, description, status, priority, assigneeId, dueDate });

    const response = createSuccessResponse<Task>("Task updated", updated as Task);
    res.json(response);
  } catch (error) {
    console.error("Update task error:", error);
    const response = createErrorResponse("Failed to update task");
    res.status(500).json(response);
  }
});

taskRouter.delete("/:taskId", async (req: AuthRequest, res: Response) => {
  try {
    const taskId = req.params.taskId as string;
    const task = await db.findTaskById(taskId);

    if (!task) {
      const response = createErrorResponse("Task not found");
      res.status(404).json(response);
      return;
    }

    if (!(await db.findMember(task.projectId, req.user!.userId))) {
      const response = createErrorResponse("Not a member of this project");
      res.status(403).json(response);
      return;
    }

    await db.deleteTask(taskId);

    const response = createSuccessResponse("Task deleted");
    res.json(response);
  } catch (error) {
    console.error("Delete task error:", error);
    const response = createErrorResponse("Failed to delete task");
    res.status(500).json(response);
  }
});

taskRouter.patch("/:taskId/status", async (req: AuthRequest, res: Response) => {
  try {
    const taskId = req.params.taskId as string;
    const task = await db.findTaskById(taskId);

    if (!task) {
      const response = createErrorResponse("Task not found");
      res.status(404).json(response);
      return;
    }

    if (!(await db.findMember(task.projectId, req.user!.userId))) {
      const response = createErrorResponse("Not a member of this project");
      res.status(403).json(response);
      return;
    }

    const { status } = req.body as { status?: TaskStatus };

    if (!status) {
      const response = createErrorResponse("Status is required");
      res.status(400).json(response);
      return;
    }

    if (!VALID_STATUSES.includes(status)) {
      const response = createErrorResponse(`Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`);
      res.status(400).json(response);
      return;
    }

    const updated = await db.updateTask(taskId, { status });

    const response = createSuccessResponse<Task>("Task status updated", updated as Task);
    res.json(response);
  } catch (error) {
    console.error("Update task status error:", error);
    const response = createErrorResponse("Failed to update task status");
    res.status(500).json(response);
  }
});

taskRouter.patch("/reorder/batch", async (req: AuthRequest, res: Response) => {
  try {
    const { items } = req.body as { items?: ReorderTaskItem[] };

    if (!items || !Array.isArray(items) || items.length === 0) {
      const response = createErrorResponse("items array is required");
      res.status(400).json(response);
      return;
    }

    for (const item of items) {
      if (!VALID_STATUSES.includes(item.status)) {
        const response = createErrorResponse(`Invalid status '${item.status}'. Must be one of: ${VALID_STATUSES.join(", ")}`);
        res.status(400).json(response);
        return;
      }
      if (typeof item.position !== "number" || item.position < 0) {
        const response = createErrorResponse("Each item must have a non-negative numeric position");
        res.status(400).json(response);
        return;
      }
    }

    const firstTask = await db.findTaskById(items[0].taskId);
    if (!firstTask) {
      const response = createErrorResponse("Task not found");
      res.status(404).json(response);
      return;
    }

    if (!(await db.findMember(firstTask.projectId, req.user!.userId))) {
      const response = createErrorResponse("Not a member of this project");
      res.status(403).json(response);
      return;
    }

    await db.reorderTasks(items);

    const response = createSuccessResponse("Tasks reordered");
    res.json(response);
  } catch (error) {
    console.error("Reorder tasks error:", error);
    const response = createErrorResponse("Failed to reorder tasks");
    res.status(500).json(response);
  }
});

export { projectTasksRouter, taskRouter };
