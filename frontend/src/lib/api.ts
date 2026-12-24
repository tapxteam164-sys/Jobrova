import type { Category, Counts, Facets, JobDetail, JobKind, JobsPage, Job } from "../types";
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

export type JobsQuery = { kind: JobKind; q: string; category: string; region: string; jobType: string };

export function fetchJobs(params: JobsQuery & { page: number }) {
  const qs = new URLSearchParams();
  qs.set("kind", params.kind);
  if (params.q) qs.set("q", params.q);
  if (params.category) qs.set("category", params.category);
  if (params.region) qs.set("region", params.region);
  if (params.jobType) qs.set("jobType", params.jobType);
  qs.set("page", String(params.page));
  qs.set("limit", String(PAGE_SIZE));
  return get<JobsPage>(`/api/jobs?${qs.toString()}`);
}

export function fetchJob(id: string) {
  return get<JobDetail>(`/api/jobs/${encodeURIComponent(id)}`);
}

export function fetchCategories(kind: JobKind) {
  return get<Category[]>(`/api/categories?kind=${kind}`);
}

export function fetchFacets(kind: JobKind) {
  return get<Facets>(`/api/facets?kind=${kind}`);
}

export function fetchCounts() {
  return get<Counts>("/api/counts");
}

export async function fetchSaved(ids: number[]) {
  const data = await get<{ jobs: Job[] }>(`/api/jobs/saved?ids=${ids.join(",")}`);
  return data.jobs;
}

// A number that goes up whenever jobs are added or deleted
export async function fetchVersion() {
  const data = await get<{ v: number }>("/api/version");
  return data.v;
}
