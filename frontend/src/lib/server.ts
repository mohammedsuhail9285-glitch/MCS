import type { ApiResponse } from "@/types";

const SERVER_API = `${process.env.API_URL || "http://localhost:4000"}/api`;

/**
 * Fetch public data during server rendering. Returns null instead of throwing
 * so a transient API failure degrades gracefully instead of breaking the page.
 */
export async function serverFetch<T>(path: string, revalidate = 60): Promise<T | null> {
  try {
    const res = await fetch(`${SERVER_API}${path}`, {
      next: { revalidate },
      headers: { Accept: "application/json" },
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
    });
    if (!res.ok) return { data: null };
    const payload = (await res.json()) as ApiResponse<T>;
    return { data: payload.data ?? null, meta: payload.meta };
  } catch {
    return { data: null };
  }
}
