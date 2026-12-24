import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog";
import { useDebounceValue } from "../lib/useDebounceValue";
import { api } from "../lib/api";
import { fmtDateTime, fmtDay, SITE_URL } from "../lib/format";
import type { DayCount, JobsList } from "../types";

type Pending = { title: string; body: string; label: string; run: () => Promise<{ deleted: number }> };

export default function JobsPage() {
  const qc = useQueryClient();
  const [day, setDay] = useState("");
  const [kind, setKind] = useState("");
  const [text, setText] = useState("");
  const q = useDebounceValue(text, 400);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [pending, setPending] = useState<Pending | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [day, q, kind]);

  const days = useQuery({ queryKey: ["days"], queryFn: () => api<DayCount[]>("/api/admin/jobs/days") });
  const list = useQuery({
    queryKey: ["jobs", day, q, kind, page],
    queryFn: () => api<JobsList>(`/api/admin/jobs?page=${page}&day=${encodeURIComponent(day)}&q=${encodeURIComponent(q)}&kind=${kind}`),
    placeholderData: (prev) => prev,
  });

  const del = useMutation({
    mutationFn: (run: () => Promise<{ deleted: number }>) => run(),
    onSuccess: (res) => {
      setMessage(`Deleted ${res.deleted} ${res.deleted === 1 ? "job" : "jobs"}. They are gone from the website now.`);
      setSelected(new Set());
      qc.invalidateQueries({ queryKey: ["jobs"] });
      qc.invalidateQueries({ queryKey: ["days"] });
    },
  });

  const jobs = list.data?.jobs ?? [];
  const allOnPage = jobs.length > 0 && jobs.every((j) => selected.has(j.id));
  const dayCount = days.data?.find((d) => d.day === day)?.count ?? 0;

  function toggle(id: number) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  const note = " They will not be collected again.";

  return (
    <div>
      <h1 className="text-2xl font-bold">Manage jobs</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Jobs you delete disappear from the website at once, and are never collected again.
      </p>

      <div className="mt-5 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="block text-muted">Type</span>
          <select value={kind} onChange={(e) => setKind(e.target.value)} className="mt-1 h-10 rounded-md border border-line bg-card px-3">
            <option value="">All jobs</option>
            <option value="local">Nigeria jobs</option>
            <option value="remote">Remote jobs</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="block text-muted">Collected on</span>
          <select value={day} onChange={(e) => setDay(e.target.value)} className="mt-1 h-10 rounded-md border border-line bg-card px-3">
            <option value="">All days</option>
            {days.data?.map((d) => (
              <option key={d.day} value={d.day}>
                {fmtDay(d.day)} ({d.count})
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-48 flex-1 text-sm sm:max-w-xs">
          <span className="block text-muted">Search</span>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Title, company or channel"
            className="mt-1 h-10 w-full rounded-md border border-line bg-card px-3 outline-none focus:border-brand"
          />
        </label>

        <div className="ml-auto flex flex-wrap gap-2">
          {selected.size > 0 && (
            <button
              onClick={() =>
                setPending({
                  title: `Delete ${selected.size} selected ${selected.size === 1 ? "job" : "jobs"}?`,
                  body: "They will be removed from the website." + note,
                  label: "Delete",
                  run: () => api("/api/admin/jobs/delete", { method: "POST", body: { ids: [...selected] } }),
                })
              }
              className="h-10 rounded-md bg-bad px-4 text-sm font-semibold text-white hover:opacity-90"
            >
              Delete selected ({selected.size})
            </button>
          )}
          {day && dayCount > 0 && (
            <button
              onClick={() =>
                setPending({
                  title: `Delete all ${dayCount} jobs from ${fmtDay(day)}?`,
                  body: "Every job collected on this day will be removed from the website." + note,
                  label: `Delete ${dayCount} jobs`,
                  run: () => api(`/api/admin/jobs/day/${day}`, { method: "DELETE" }),
                })
              }
              className="h-10 rounded-md border border-bad px-4 text-sm font-semibold text-bad hover:bg-bad-soft"
            >
              Delete this whole day
            </button>
          )}
        </div>
      </div>

      {message && (
        <p className="mt-4 flex items-center justify-between rounded bg-good-soft px-3 py-2 text-sm text-good">
          {message}
          <button onClick={() => setMessage("")} className="ml-4 underline">
            Close
          </button>
        </p>
      )}
      {list.error && <p className="mt-4 rounded bg-bad-soft px-3 py-2 text-sm text-bad">{list.error.message}</p>}

      <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-paper/60 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="w-10 p-3">
                <input
                  type="checkbox"
                  aria-label="Select all on this page"
                  checked={allOnPage}
                  onChange={() => setSelected(allOnPage ? new Set() : new Set(jobs.map((j) => j.id)))}
                />
              </th>
              <th className="p-3">Job</th>
              <th className="p-3">Source</th>
              <th className="p-3">Collected</th>
              <th className="p-3">Posted</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {jobs.map((j) => (
              <tr key={j.id} className={selected.has(j.id) ? "bg-brand-soft/50" : ""}>
                <td className="p-3">
                  <input type="checkbox" aria-label={`Select ${j.title}`} checked={selected.has(j.id)} onChange={() => toggle(j.id)} />
                </td>
                <td className="p-3">
                  <a href={`${SITE_URL}/job/${j.id}`} target="_blank" rel="noopener noreferrer" className="font-medium underline-offset-4 hover:underline">
                    {j.title ?? "Untitled"}
                  </a>
                  <p className="text-xs text-muted">
                    <span className="mr-1.5 rounded bg-brand-soft px-1.5 py-0.5">{j.kind === "remote" ? "Remote" : "Nigeria"}</span>
                    {[j.company, j.location].filter(Boolean).join(" · ") || "-"}
                  </p>
                </td>
                <td className="p-3 text-muted">{j.sourceChannel}</td>
                <td className="whitespace-nowrap p-3">{fmtDateTime(j.createdAt)}</td>
                <td className="whitespace-nowrap p-3 text-muted">{fmtDateTime(j.postedAt)}</td>
                <td className="p-3 text-right">
                  <button
                    onClick={() =>
                      setPending({
                        title: "Delete this job?",
                        body: `"${j.title ?? "Untitled"}" will be removed from the website.` + note,
                        label: "Delete",
                        run: () => api(`/api/admin/jobs/${j.id}`, { method: "DELETE" }),
                      })
                    }
                    className="text-bad underline-offset-4 hover:underline"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
            {!list.isPending && jobs.length === 0 && (
              <tr>
                <td colSpan={6} className="p-8 text-center text-muted">
                  No jobs found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {list.data && list.data.pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted">
            {list.data.total.toLocaleString()} jobs · page {list.data.page} of {list.data.pages}
          </span>
          <div className="flex gap-2">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="rounded-md border border-line bg-card px-4 py-2 disabled:opacity-40">
              Previous
            </button>
            <button disabled={page >= list.data.pages} onClick={() => setPage((p) => p + 1)} className="rounded-md border border-line bg-card px-4 py-2 disabled:opacity-40">
              Next
            </button>
          </div>
        </div>
      )}

      {pending && (
        <ConfirmDialog
          title={pending.title}
          body={pending.body}
          confirmLabel={pending.label}
          onCancel={() => setPending(null)}
          onConfirm={async () => {
            try {
              await del.mutateAsync(pending.run);
            } finally {
              setPending(null);
            }
          }}
        />
      )}
    </div>
  );
}
