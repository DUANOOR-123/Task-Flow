import type { ApiResponse } from "../../../shared/types";

export function createSuccessResponse<T>(message: string, data?: T): ApiResponse<T> {
  return data === undefined ? { success: true, message } : { success: true, message, data };
}

export function createErrorResponse(message: string): ApiResponse {
  return { success: false, message };
}
