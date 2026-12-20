import { API_URL } from "@/app/lib/portfolioApi";

export async function portfolioRequest(path: string, fallback: string, options?: RequestInit) {
  const headers = new Headers(options?.headers);
  const token = localStorage.getItem("admin_token");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_URL}${path}`, { ...options, headers, cache: "no-store" });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(typeof result?.detail === "string" ? result.detail : fallback);
  }
  return response;
}
