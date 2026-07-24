import { Router, type Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "../data/store";
import { authenticate, type AuthRequest } from "../middleware/auth";
import type { Project, ProjectWithMembers, CreateProjectDTO, UpdateProjectDTO } from "../../../shared/types";
import { createErrorResponse, createSuccessResponse } from "../utils/response";

const router = Router();

router.use(authenticate);

router.post("/", async (req: AuthRequest, res: Response) => {
  try {
    const { name, description } = req.body as CreateProjectDTO;

    if (!name) {
      const response = createErrorResponse("Project name is required");
      res.status(400).json(response);
      return;
    }

    const now = new Date().toISOString();
    const project = await db.createProject({
      id: uuidv4(),
      name,
      description: description || "",
      ownerId: req.user!.userId,
      createdAt: now,
      updatedAt: now,
    });

    await db.addMember({
      userId: req.user!.userId,
      projectId: project.id,
      role: "owner",
      joinedAt: now,
    });

    const response = createSuccessResponse<Project>("Project created", project as Project);
    res.status(201).json(response);
  } catch (error) {
    console.error("Create project error:", error);
    const response = createErrorResponse("Failed to create project");
    res.status(500).json(response);
  }
});

router.get("/", async (req: AuthRequest, res: Response) => {
  try {
    const projects = await db.findProjectsByUserId(req.user!.userId);

    const response = createSuccessResponse<Project[]>("Projects retrieved", projects as Project[]);
    res.json(response);
  } catch (error) {
    console.error("Get projects error:", error);
    const response = createErrorResponse("Failed to get projects");
    res.status(500).json(response);
  }
});

router.get("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.id as string;
    const project = await db.findProjectById(projectId);

    if (!project) {
      const response = createErrorResponse("Project not found");
      res.status(404).json(response);
      return;
    }

    const membership = await db.findMember(project.id, req.user!.userId);
    if (!membership) {
      const response = createErrorResponse("Not a member of this project");
      res.status(403).json(response);
      return;
    }

    const members = await db.findMembersByProjectId(project.id);

    const response = createSuccessResponse<ProjectWithMembers>("Project retrieved", { ...project, members });
    res.json(response);
  } catch (error) {
    console.error("Get project error:", error);
    const response = createErrorResponse("Failed to get project");
    res.status(500).json(response);
  }
});

router.patch("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.id as string;
    const project = await db.findProjectById(projectId);

    if (!project) {
      const response = createErrorResponse("Project not found");
      res.status(404).json(response);
      return;
    }

    if (project.ownerId !== req.user!.userId) {
      const response = createErrorResponse("Only the owner can update this project");
      res.status(403).json(response);
      return;
    }

    const { name, description } = req.body as UpdateProjectDTO;
    if (name === undefined && description === undefined) {
      const response = createErrorResponse("Nothing to update");
      res.status(400).json(response);
      return;
    }

    const updated = await db.updateProject(project.id, { name, description });

    const response = createSuccessResponse<Project>("Project updated", updated as Project);
    res.json(response);
  } catch (error) {
    console.error("Update project error:", error);
    const response = createErrorResponse("Failed to update project");
    res.status(500).json(response);
  }
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.id as string;
    const project = await db.findProjectById(projectId);

    if (!project) {
      const response = createErrorResponse("Project not found");
      res.status(404).json(response);
      return;
    }

    if (project.ownerId !== req.user!.userId) {
      const response = createErrorResponse("Only the owner can delete this project");
      res.status(403).json(response);
      return;
    }

    await db.deleteProject(project.id);

    const response = createSuccessResponse("Project deleted");
    res.json(response);
  } catch (error) {
    console.error("Delete project error:", error);
    const response = createErrorResponse("Failed to delete project");
    res.status(500).json(response);
  }
});

export default router;
