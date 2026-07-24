import express, { type Express } from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth";
import projectRoutes from "./routes/projects";
import { projectTasksRouter, taskRouter } from "./routes/tasks";
import { errorHandler } from "./middleware/errorHandler";

dotenv.config();

const app: Express = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get("/health", (_req, res) => {
  res.json({ success: true, message: "Server is healthy" });
});

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/projects/:id/tasks", projectTasksRouter);
app.use("/api/tasks", taskRouter);

// Error handler (must be last)
app.use(errorHandler);

export default app;
