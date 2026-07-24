import { Router, type Request, type Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import { db } from "../data/store";
import { authenticate, type AuthRequest } from "../middleware/auth";
import type { AuthPayload, CreateUserDTO, LoginUserDTO } from "../../../shared/types";
import { createErrorResponse, createSuccessResponse } from "../utils/response";

const router = Router();

router.post("/register", async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body as CreateUserDTO;

    if (!name || !email || !password) {
      const response = createErrorResponse("Name, email, and password are required");
      res.status(400).json(response);
      return;
    }

    const existing = await db.findUserByEmail(email);
    if (existing) {
      const response = createErrorResponse("Email already registered");
      res.status(409).json(response);
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await db.createUser({
      id: uuidv4(),
      name,
      email,
      password: hashedPassword,
      createdAt: new Date().toISOString(),
    });

    const payload: AuthPayload = { userId: user.id, email: user.email };
    const token = jwt.sign(payload, process.env.JWT_SECRET as string, {
      expiresIn: "7d",
    });

    const response = createSuccessResponse("User registered successfully", {
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
    res.status(201).json(response);
  } catch (error) {
    console.error("Register error:", error);
    const response = createErrorResponse("Registration failed");
    res.status(500).json(response);
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body as LoginUserDTO;

    if (!email || !password) {
      const response = createErrorResponse("Email and password are required");
      res.status(400).json(response);
      return;
    }

    const user = await db.findUserByEmail(email);
    if (!user) {
      const response = createErrorResponse("Invalid credentials");
      res.status(401).json(response);
      return;
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      const response = createErrorResponse("Invalid credentials");
      res.status(401).json(response);
      return;
    }

    const payload: AuthPayload = { userId: user.id, email: user.email };
    const token = jwt.sign(payload, process.env.JWT_SECRET as string, {
      expiresIn: "7d",
    });

    const response = createSuccessResponse("Login successful", {
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
    res.json(response);
  } catch (error) {
    console.error("Login error:", error);
    const response = createErrorResponse("Login failed");
    res.status(500).json(response);
  }
});

router.get("/me", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const user = await db.findUserById(req.user!.userId);

    if (!user) {
      const response = createErrorResponse("User not found");
      res.status(404).json(response);
      return;
    }

    const response = createSuccessResponse("User retrieved", {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
    });
    res.json(response);
  } catch (error) {
    console.error("Get user error:", error);
    const response = createErrorResponse("Failed to get user");
    res.status(500).json(response);
  }
});

export default router;
