import type { ApiResponse } from "../types";

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? "/api";

class ApiClient {
  private token: string | null = null;

  setToken(token: string | null) {
    this.token = token;
  }

  async request<T>(
    path: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }

    const url = path.startsWith("http") ? path : `${BASE_URL}${path}`;

    let res: Response;
    try {
      res = await fetch(url, { ...options, headers });
    } catch (err) {
      return {
        success: false,
        message: err instanceof Error ? err.message : "Network error — is the server running?",
      };
    }

    const contentType = res.headers.get("content-type") || "";
    let payload: Record<string, unknown>;

    try {
      payload = contentType.includes("application/json")
        ? await res.json()
        : {};
    } catch {
      payload = {};
    }

    if (!res.ok) {
      const message =
        (payload.message as string) ||
        (payload.error as string) ||
        `Request failed (${res.status})`;
      return { success: false, message } as ApiResponse<T>;
    }

    return payload as unknown as ApiResponse<T>;
  }

  get<T>(path: string) {
    return this.request<T>(path, { method: "GET" });
  }

  post<T>(path: string, body: unknown) {
    return this.request<T>(path, {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  patch<T>(path: string, body: unknown) {
    return this.request<T>(path, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  }

  delete<T>(path: string) {
    return this.request<T>(path, { method: "DELETE" });
  }
}

export const apiClient = new ApiClient();
