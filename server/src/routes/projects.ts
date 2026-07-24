import { Router, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import { db } from "../utils/inMemoryStore";
import { authenticate, AuthRequest } from "../middleware/auth";
import type { ApiResponse, Project, ProjectWithMembers, CreateProjectDTO, UpdateProjectDTO } from "../../../shared/types";

const router = Router();

router.use(authenticate);

router.post("/", async (req: AuthRequest, res: Response) => {
  const { name, description } = req.body as CreateProjectDTO;

  if (!name) {
    const response: ApiResponse = { success: false, message: "Project name is required" };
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

  const response: ApiResponse<Project> = {
    success: true,
    message: "Project created",
    data: project,
  };
  res.status(201).json(response);
});

router.get("/", async (req: AuthRequest, res: Response) => {
  const projects = await db.findProjectsByUserId(req.user!.userId);

  const response: ApiResponse<Project[]> = {
    success: true,
    message: "Projects retrieved",
    data: projects,
  };
  res.json(response);
});

router.get("/:id", async (req: AuthRequest, res: Response) => {
  const projectId = req.params.id as string;
  const project = await db.findProjectById(projectId);

  if (!project) {
    const response: ApiResponse = { success: false, message: "Project not found" };
    res.status(404).json(response);
    return;
  }

  const membership = await db.findMember(project.id, req.user!.userId);
  if (!membership) {
    const response: ApiResponse = { success: false, message: "Not a member of this project" };
    res.status(403).json(response);
    return;
  }

  const members = await db.findMembersByProjectId(project.id);

  const response: ApiResponse<ProjectWithMembers> = {
    success: true,
    message: "Project retrieved",
    data: { ...project, members },
  };
  res.json(response);
});

router.patch("/:id", async (req: AuthRequest, res: Response) => {
  const projectId = req.params.id as string;
  const project = await db.findProjectById(projectId);

  if (!project) {
    const response: ApiResponse = { success: false, message: "Project not found" };
    res.status(404).json(response);
    return;
  }

  if (project.ownerId !== req.user!.userId) {
    const response: ApiResponse = { success: false, message: "Only the owner can update this project" };
    res.status(403).json(response);
    return;
  }

  const { name, description } = req.body as UpdateProjectDTO;
  if (name === undefined && description === undefined) {
    const response: ApiResponse = { success: false, message: "Nothing to update" };
    res.status(400).json(response);
    return;
  }

  const updated = await db.updateProject(project.id, { name, description });

  const response: ApiResponse<Project> = {
    success: true,
    message: "Project updated",
    data: updated,
  };
  res.json(response);
});

router.delete("/:id", async (req: AuthRequest, res: Response) => {
  const projectId = req.params.id as string;
  const project = await db.findProjectById(projectId);

  if (!project) {
    const response: ApiResponse = { success: false, message: "Project not found" };
    res.status(404).json(response);
    return;
  }

  if (project.ownerId !== req.user!.userId) {
    const response: ApiResponse = { success: false, message: "Only the owner can delete this project" };
    res.status(403).json(response);
    return;
  }

  await db.deleteProject(project.id);

  const response: ApiResponse = { success: true, message: "Project deleted" };
  res.json(response);
});

export default router;
