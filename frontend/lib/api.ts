export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

export async function api<T = unknown>(
  url: string,
  options: { method?: string; body?: unknown } = {}
):
  Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method: options.method ?? "GET",
      cache: "no-store",
      headers: options.body ? { "Content-Type": "application/json" } : undefined,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return { ok: false, error: data.error ?? "Request failed. Please try again." };
    }
    return { ok: true, data: data as T };
  } catch {
    return { ok: false, error: "Network error. Please check your connection." };
  }
}
