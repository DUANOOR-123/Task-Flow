import { Router } from "express";
import { ProjectController } from "../controllers/ProjectController";
import { TaskController } from "../controllers/TaskController";
import { AuthController } from "../controllers/AuthController";
import { authMiddleware } from "../middleware/auth";

const router = Router();

// Public routes
router.use("/auth", AuthController.router);

// Protected routes
router.use(authMiddleware);
router.use("/projects", ProjectController.router);
router.use("/tasks", TaskController.router);

export default router;
