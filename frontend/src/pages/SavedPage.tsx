import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import JobCard from "../components/JobCard";
import JobCardSkeleton from "../components/JobCardSkeleton";
import { usePageTitle } from "../hooks/usePageTitle";
import { fetchSaved } from "../lib/api";
import { removeSaved, useSaved } from "../lib/saved";

export default function SavedPage() {
  usePageTitle("Saved jobs");
  const { ids } = useSaved();
  const [removed, setRemoved] = useState(0);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["saved", ids.join(",")],
    queryFn: () => fetchSaved(ids),
    enabled: ids.length > 0,
    staleTime: 60_000,
    placeholderData: (prev) => prev,
  });

  // Jobs that were deleted since they were saved are cleaned out
  useEffect(() => {
    if (!data || isPending) return;
    const found = new Set(data.map((j) => j.id));
    const missing = ids.filter((id) => !found.has(id));
    if (missing.length > 0) {
      removeSaved(missing);
      setRemoved((n) => n + missing.length);
    }
  }, [data, ids, isPending]);

  const jobs = (data ?? []).filter((j) => ids.includes(j.id));

  return (
    <main className="mx-auto max-w-5xl animate-fade px-4 pb-16 pt-6 sm:px-6">
      <h1 className="text-2xl font-bold">Saved jobs</h1>
      <p className="mt-1 text-sm text-muted">
        Your saved jobs stay on this phone or browser. They are removed if you clear your browser data, and they do not
        show on other devices.
      </p>

      {removed > 0 && (
        <p className="mt-4 rounded bg-brand-soft px-3 py-2 text-sm">
          {removed} saved {removed === 1 ? "job is" : "jobs are"} no longer available and {removed === 1 ? "was" : "were"} removed.
        </p>
      )}

      {ids.length === 0 && (
        <div className="mt-6 rounded-lg border border-line bg-card px-6 py-14 text-center">
          <p className="text-lg font-semibold">No saved jobs yet</p>
          <p className="mt-1 text-sm text-muted">Tap the bookmark on any job to keep it here and come back to it later.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link to="/" className="rounded-md bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-strong">
              Nigeria Jobs
            </Link>
            <Link to="/remote" className="rounded-md border border-line px-5 py-2.5 text-sm font-semibold hover:border-brand">
              Remote Jobs
            </Link>
          </div>
        </div>
      )}

      {ids.length > 0 && isPending && (
        <ul className="mt-6 divide-y divide-line overflow-hidden rounded-lg border border-line bg-card">
          {ids.slice(0, 5).map((id) => (
            <JobCardSkeleton key={id} />
          ))}
        </ul>
      )}

      {isError && (
        <div className="mt-6 rounded-lg border border-line bg-card p-8 text-center">
          <p className="font-semibold">We could not load your saved jobs.</p>
          <button onClick={() => refetch()} className="mt-4 rounded-md bg-brand px-5 py-2 text-sm font-semibold text-on-brand">
            Try again
          </button>
        </div>
      )}

      {jobs.length > 0 && (
        <>
          <p className="mb-3 mt-6 text-sm text-muted">
            {jobs.length} saved {jobs.length === 1 ? "job" : "jobs"}
          </p>
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-card">
            {jobs.map((job, i) => (
              <JobCard key={job.id} job={job} index={i} />
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
