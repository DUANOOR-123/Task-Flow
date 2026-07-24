import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";
import { db } from "../utils/inMemoryStore";
import { authenticate, AuthRequest } from "../middleware/auth";
import type { AuthPayload, CreateUserDTO, LoginUserDTO, User } from "../../../shared/types";
import type { ApiResponse } from "../../../shared/types";

const router = Router();

router.post("/register", async (req: Request, res: Response) => {
  const { name, email, password } = req.body as CreateUserDTO;

  if (!name || !email || !password) {
    const response: ApiResponse = { success: false, message: "Name, email, and password are required" };
    res.status(400).json(response);
    return;
  }

  const existing = await db.findUserByEmail(email);
  if (existing) {
    const response: ApiResponse = { success: false, message: "Email already registered" };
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

  const response: ApiResponse<{ token: string; user: { id: string; name: string; email: string } }> = {
    success: true,
    message: "User registered successfully",
    data: { token, user: { id: user.id, name: user.name, email: user.email } },
  };
  res.status(201).json(response);
});

router.post("/login", async (req: Request, res: Response) => {
  const { email, password } = req.body as LoginUserDTO;

  if (!email || !password) {
    const response: ApiResponse = { success: false, message: "Email and password are required" };
    res.status(400).json(response);
    return;
  }

  const user = await db.findUserByEmail(email);
  if (!user) {
    const response: ApiResponse = { success: false, message: "Invalid credentials" };
    res.status(401).json(response);
    return;
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    const response: ApiResponse = { success: false, message: "Invalid credentials" };
    res.status(401).json(response);
    return;
  }

  const payload: AuthPayload = { userId: user.id, email: user.email };
  const token = jwt.sign(payload, process.env.JWT_SECRET as string, {
    expiresIn: "7d",
  });

  const response: ApiResponse<{ token: string; user: { id: string; name: string; email: string } }> = {
    success: true,
    message: "Login successful",
    data: { token, user: { id: user.id, name: user.name, email: user.email } },
  };
  res.json(response);
});

router.get("/me", authenticate, async (req: AuthRequest, res: Response) => {
  const user = await db.findUserById(req.user!.userId);

  if (!user) {
    const response: ApiResponse = { success: false, message: "User not found" };
    res.status(404).json(response);
    return;
  }

  const response: ApiResponse<{ id: string; name: string; email: string; createdAt: string }> = {
    success: true,
    message: "User retrieved",
    data: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt },
  };
  res.json(response);
});

export default router;
