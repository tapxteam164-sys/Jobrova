import type { Category, JobDetail, JobsPage } from "../types";
import { PAGE_SIZE } from "./config";

// In development "/api" is forwarded to Express by the Vite proxy.
// When the site is live, set VITE_API_URL to your backend address.
const BASE = import.meta.env.VITE_API_URL ?? "";

export class ApiError extends Error {
  status: number;
  constructor(status: number) {
    super(`Request failed (${status})`);
    this.status = status;
  }
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new ApiError(res.status);
  return res.json() as Promise<T>;
}

export function fetchJobs(params: { q: string; category: string; page: number }) {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.category) qs.set("category", params.category);
  qs.set("page", String(params.page));
  qs.set("limit", String(PAGE_SIZE));
  return get<JobsPage>(`/api/jobs?${qs.toString()}`);
}

export function fetchJob(id: string) {
  return get<JobDetail>(`/api/jobs/${encodeURIComponent(id)}`);
}

export function fetchCategories() {
  return get<Category[]>("/api/categories");
}

// A number that goes up whenever jobs are added or deleted
export async function fetchVersion() {
  const data = await get<{ v: number }>("/api/version");
  return data.v;
}
