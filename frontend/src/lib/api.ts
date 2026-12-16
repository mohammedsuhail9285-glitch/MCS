import type { ApiResponse, PaginationMeta } from "@/types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";
const API_PREFIX = `${API_BASE}/api`;

export class ApiError extends Error {
  status: number;
  errors: { path?: string; message: string }[];

  constructor(message: string, status: number, errors: { path?: string; message: string }[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_PREFIX}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        setTimeout(() => {
          refreshPromise = null;
        }, 0);
      });
  }
  return refreshPromise;
}

async function request<T>(
  path: string,
  options: RequestInit & { skipRefresh?: boolean } = {},
): Promise<ApiResponse<T>> {
  const { skipRefresh, ...init } = options;
  const url = path.startsWith("http") ? path : `${API_PREFIX}${path}`;
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response = await fetch(url, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (response.status === 401 && !skipRefresh && !path.startsWith("/auth/")) {
    const refreshed = await refreshSession();
    if (refreshed) {
      response = await fetch(url, {
        ...init,
        headers,
        credentials: "include",
        cache: "no-store",
      });
    }
  }

  let payload: ApiResponse<T> | null = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text) as ApiResponse<T>;
    } catch {
      throw new ApiError("The server returned an unexpected response", response.status);
    }
  }

  if (!response.ok || (payload && payload.success === false)) {
    throw new ApiError(
      payload?.message || `Request failed (${response.status})`,
      response.status,
      payload?.errors || [],
    );
  }

  return payload as ApiResponse<T>;
}

export async function api<T>(
  path: string,
  options: RequestInit & { skipRefresh?: boolean } = {},
): Promise<T> {
  const payload = await request<T>(path, options);
  return (payload?.data ?? null) as T;
}

export async function apiWithMeta<T>(
  path: string,
  options: RequestInit & { skipRefresh?: boolean } = {},
): Promise<{ data: T; meta?: PaginationMeta }> {
  const payload = await request<T>(path, options);
  return { data: (payload?.data ?? null) as T, meta: payload?.meta };
}

export function apiMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.errors?.length) {
      return error.errors.map((e) => e.message).join(". ");
    }
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}
