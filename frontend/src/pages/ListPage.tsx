import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import CategoryChips from "../components/CategoryChips";
import JobCard from "../components/JobCard";
import JobCardSkeleton from "../components/JobCardSkeleton";
import JobTabs from "../components/JobTabs";
import RemoteFilters from "../components/RemoteFilters";
import SourceCredit from "../components/SourceCredit";
import { useJobs } from "../hooks/useJobs";
import { usePageTitle } from "../hooks/usePageTitle";
import { TABS } from "../lib/config";
import type { Job, JobKind } from "../types";

// One page for both lists: Nigeria Jobs ("/") and Remote Jobs ("/remote")
export default function ListPage({ kind }: { kind: JobKind }) {
  const remote = kind === "remote";
  usePageTitle(remote ? "Remote Jobs" : undefined);

  // Remember the tab, so a search from another page goes to the right list
  useEffect(() => {
    try {
      sessionStorage.setItem("nj_tab", kind);
    } catch {
      /* ignore */
    }
  }, [kind]);

  // The search (typed in the top bar) and the filters live in the address,
  // so a link to a search can be shared and the back button works.
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const category = params.get("category") ?? "";
  const region = remote ? params.get("region") ?? "" : "";
  const jobType = remote ? params.get("type") ?? "" : "";

  const update = useCallback(
    (next: { q?: string; category?: string; region?: string; type?: string }) => {
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          for (const [key, value] of Object.entries(next)) {
            if (value) p.set(key, value);
            else p.delete(key);
          }
          return p;
        },
        { replace: true }
      );
    },
    [setParams]
  );

  const { data, isPending, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useJobs({
    kind,
    q,
    category,
    region,
    jobType,
  });

  // All loaded pages in one list (duplicates removed)
  const jobs = useMemo(() => {
    const map = new Map<number, Job>();
    data?.pages.forEach((page) => page.jobs.forEach((j) => map.set(j.id, j)));
    return [...map.values()];
  }, [data]);
  const total = data?.pages[0]?.total ?? 0;
  const filtered = !!(q || category || region || jobType);

  // Infinite scroll: when this invisible marker nears the screen, load 20 more
  const sentinel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasNextPage && !isFetchingNextPage) fetchNextPage();
      },
      { rootMargin: "600px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <main className="mx-auto max-w-5xl px-4 pb-16 pt-5 sm:px-6">
      <JobTabs active={kind} />

      {remote && (
        <p className="mt-3 text-sm text-muted">
          Every job here is open to applicants in Nigeria. Always check the details in the original post before you apply.
        </p>
      )}

      <div className="mt-4">
        {remote ? (
          <RemoteFilters
            region={region}
            jobType={jobType}
            category={category}
            onChange={(next) => update(next)}
          />
        ) : (
          <CategoryChips kind="local" active={category} onSelect={(c) => update({ category: c })} />
        )}
      </div>

      {!isPending && !isError && (
        <p className="mb-3 mt-5 flex flex-wrap items-baseline justify-between gap-2 text-sm text-muted">
          <span>
            {total.toLocaleString()} {remote ? "remote " : ""}
            {total === 1 ? "job" : "jobs"}
            {q && (
              <>
                {" "}
                for <strong className="font-semibold text-ink">“{q}”</strong>
              </>
            )}
            {category && <> in {category}</>}
          </span>
          <span>Newest first</span>
        </p>
      )}

      {isPending && (
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-lg border border-line bg-card">
          {Array.from({ length: 7 }).map((_, i) => (
            <JobCardSkeleton key={i} />
          ))}
        </ul>
      )}

      {isError && (
        <div className="mt-5 rounded-lg border border-line bg-card p-8 text-center">
          <p className="font-semibold">We could not load the jobs.</p>
          <p className="mt-1 text-sm text-muted">Check your internet and try again.</p>
          <button
            onClick={() => refetch()}
            className="mt-4 rounded-md bg-brand px-5 py-2 text-sm font-semibold text-on-brand hover:bg-brand-strong active:scale-95"
          >
            Try again
          </button>
        </div>
      )}

      {!isPending && !isError && jobs.length === 0 && (
        <div className="animate-fade rounded-lg border border-line bg-card px-6 py-14 text-center">
          <p className="text-lg font-semibold">{filtered ? "No jobs found" : remote ? "No remote jobs yet" : "No jobs yet"}</p>
          <p className="mt-1 text-sm text-muted">
            {filtered ? "Try a shorter word, or clear your filters." : "New jobs are added all day. Please check again soon."}
          </p>
          {filtered && (
            <button
              onClick={() => update({ q: "", category: "", region: "", type: "" })}
              className="mt-5 rounded-md border border-line px-4 py-2 text-sm font-medium hover:border-brand active:scale-95"
            >
              Clear search and filters
            </button>
          )}
        </div>
      )}

      {jobs.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-card">
          {jobs.map((job, i) => (
            <JobCard key={job.id} job={job} index={i} />
          ))}
          {isFetchingNextPage && (
            <>
              <JobCardSkeleton />
              <JobCardSkeleton />
            </>
          )}
        </ul>
      )}

      <div ref={sentinel} className="h-px" />

      {jobs.length > 0 && !hasNextPage && !isFetchingNextPage && (
        <p className="mt-8 text-center text-sm text-muted">That is all the {TABS[kind].label.toLowerCase()} for now.</p>
      )}

      {remote && <SourceCredit className="mt-8 text-center" />}
    </main>
  );
}
