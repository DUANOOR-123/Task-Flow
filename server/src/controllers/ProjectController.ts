import { Router, Request, Response, NextFunction } from "express";
import { ProjectServiceImpl } from "../services/index";
import { db } from "../utils/inMemoryStore";
import { authenticate } from "../middleware/auth";
import type { AuthRequest } from "../middleware/auth";
import type { CreateProjectDTO, UpdateProjectDTO } from "../../../shared/types";

const projectService = new ProjectServiceImpl(db);

const router = Router();

router.use(authenticate);

router.post("/", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const projectData: CreateProjectDTO = req.body;
    const project = await projectService.createProject({
      ...projectData,
      ownerId: req.user!.userId,
    });
    res.status(201).json({ success: true, message: "Project created", data: project });
  } catch (error) {
    next(error);
  }
});

router.get("/", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const projects = await projectService.getUserProjects(req.user!.userId);
    res.json({ success: true, message: "Projects retrieved", data: projects });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const project = await projectService.getProjectDetails(id, req.user!.userId);
    res.json({ success: true, message: "Project retrieved", data: project });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const updates: UpdateProjectDTO = req.body;
    const updated = await projectService.updateProject(id, req.user!.userId, updates);
    res.json({ success: true, message: "Project updated", data: updated });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    await projectService.deleteProject(id, req.user!.userId);
    res.json({ success: true, message: "Project deleted" });
  } catch (error) {
    next(error);
  }
});

export const ProjectController = {
  router,
};
