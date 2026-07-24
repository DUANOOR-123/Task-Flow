import { apiClient } from "./client";
import type { AuthResponseData, UserData } from "../types";

export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    apiClient.post<AuthResponseData>("/auth/register", data),

  login: (data: { email: string; password: string }) =>
    apiClient.post<AuthResponseData>("/auth/login", data),

  me: () => apiClient.get<UserData>("/auth/me"),
};
