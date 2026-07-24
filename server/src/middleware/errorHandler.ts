import { Request, Response, NextFunction } from "express";
import { createErrorResponse } from "../utils/response";

export interface ErrorWithStatus extends Error {
  status?: number;
}

export const errorHandler = (
  err: ErrorWithStatus,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error("Error:", err);

  const status = err.status || 500;
  const message = err.message || "Internal server error";

  const response = createErrorResponse(message);
  res.status(status).json(response);
};
