import { Router, Request, Response, NextFunction } from "express";
import { TaskServiceImpl } from "../services/index";
import { db } from "../utils/inMemoryStore";
import { authenticate } from "../middleware/auth";
import type { AuthRequest } from "../middleware/auth";
import type { CreateTaskDTO, UpdateTaskDTO, ReorderTasksDTO } from "../../../shared/types";

const taskService = new TaskServiceImpl(db);

const taskRouter = Router();
const projectTasksRouter = Router({ mergeParams: true });

taskRouter.use(authenticate);
projectTasksRouter.use(authenticate);

// Project-level task operations
projectTasksRouter.post("/", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id: projectId } = req.params;
    const taskData: CreateTaskDTO = req.body;
    const task = await taskService.createTask(projectId, req.user!.userId, taskData);
    res.status(201).json({ success: true, message: "Task created", data: task });
  } catch (error) {
    next(error);
  }
});

projectTasksRouter.get("/", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id: projectId } = req.params;
    const { status, assignee } = req.query;
    const filters = {
      status: status as string || undefined,
      assigneeId: assignee as string || undefined,
    };
    const tasks = await taskService.getProjectTasks(projectId, req.user!.userId, filters);
    res.json({ success: true, message: "Tasks retrieved", data: tasks });
  } catch (error) {
    next(error);
  }
});

// General task operations

taskRouter.patch("/:taskId", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { taskId } = req.params;
    const updates: UpdateTaskDTO = req.body;
    const updated = await taskService.updateTask(taskId, req.user!.userId, updates);
    res.json({ success: true, message: "Task updated", data: updated });
  } catch (error) {
    next(error);
  }
});

taskRouter.delete("/:taskId", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { taskId } = req.params;
    await taskService.deleteTask(taskId, req.user!.userId);
    res.json({ success: true, message: "Task deleted" });
  } catch (error) {
    next(error);
  }
});

taskRouter.patch("/:taskId/status", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { taskId } = req.params;
    const { status } = req.body;
    const updated = await taskService.updateTaskStatus(taskId, req.user!.userId, status);
    res.json({ success: true, message: "Task status updated", data: updated });
  } catch (error) {
    next(error);
  }
});

taskRouter.patch("/reorder/batch", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { items } = req.body as { items?: ReorderTasksDTO };
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "items array is required" });
    }
    await taskService.reorderTasks(req.user!.userId, items);
    res.json({ success: true, message: "Tasks reordered" });
  } catch (error) {
    next(error);
  }
});

export const TaskController = {
  taskRouter,
  projectTasksRouter,
};
