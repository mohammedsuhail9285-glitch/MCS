import type { ApiResponse } from "@/types";

const RAW_API_URL = process.env.API_URL || "http://127.0.0.1:4000";
const SERVER_API = `${RAW_API_URL.replace(/\/$/, "")}/api`;
const SSR_TIMEOUT_MS = 4500;

function createTimeoutSignal(ms: number): AbortSignal {
  if (typeof AbortSignal !== "undefined" && "timeout" in AbortSignal) {
    return AbortSignal.timeout(ms);
  }
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

/**
 * Fetch public data during server rendering with a strict 4.5s timeout.
 * Returns null instead of throwing so SSR renders immediately even if the
 * backend or PostgreSQL is temporarily offline.
 */
export async function serverFetch<T>(path: string, revalidate = 60): Promise<T | null> {
  try {
    const res = await fetch(`${SERVER_API}${path}`, {
      next: { revalidate },
      headers: { Accept: "application/json" },
      signal: createTimeoutSignal(SSR_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const payload = (await res.json()) as ApiResponse<T>;
    return payload.data ?? null;
  } catch {
    return null;
  }
}

export async function serverFetchWithMeta<T>(
  path: string,
  revalidate = 60,
): Promise<{ data: T | null; meta?: ApiResponse<T>["meta"] }> {
  try {
    const res = await fetch(`${SERVER_API}${path}`, {
      next: { revalidate },
      headers: { Accept: "application/json" },
      signal: createTimeoutSignal(SSR_TIMEOUT_MS),
    });
    if (!res.ok) return { data: null };
    const payload = (await res.json()) as ApiResponse<T>;
    return { data: payload.data ?? null, meta: payload.meta };
  } catch {
    return { data: null };
  }
}
