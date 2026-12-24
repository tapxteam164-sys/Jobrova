import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { api } from "../lib/api";
import { fmtDateTime } from "../lib/format";
import type { RemoteResult, RemoteStatus } from "../types";

function Summary({ results }: { results: RemoteResult[] }) {
  return (
    <ul className="space-y-0.5 text-sm text-muted">
      {results.map((r) => (
        <li key={r.source}>
          <span className="font-medium capitalize text-ink">{r.source}</span>:{" "}
          {r.skipped ? (
            <>skipped, {r.skipped}</>
          ) : r.error ? (
            <span className="text-bad">error, {r.error}</span>
          ) : (
            <>
              {r.fetched} read, {r.notOpen} not open to Nigeria, {r.saved} new jobs saved
              {r.blocked > 0 && `, ${r.blocked} skipped (deleted by you)`}
            </>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function RemotePanel() {
  const qc = useQueryClient();
  const logRef = useRef<HTMLDivElement>(null);
  const wasRunning = useRef(false);

  const { data, error } = useQuery({
    queryKey: ["remote"],
    queryFn: () => api<RemoteStatus>("/api/admin/remote/status"),
    refetchInterval: (q) => (q.state.data?.running ? 1500 : 15_000),
  });

  const start = useMutation({
    mutationFn: () => api("/api/admin/remote", { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["remote"] }),
  });

  useEffect(() => {
    if (wasRunning.current && data && !data.running) {
      qc.invalidateQueries({ queryKey: ["jobs"] });
      qc.invalidateQueries({ queryKey: ["days"] });
    }
    wasRunning.current = !!data?.running;
  }, [data, qc]);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [data?.log.length]);

  const running = !!data?.running;
  const last = data?.runs[0];

  return (
    <section className="mt-8 rounded-lg border border-line bg-card p-5">
      <h2 className="text-lg font-semibold">Remote jobs</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Reads Jobicy and Remote OK, and saves only the jobs that are open to applicants in Nigeria. Each site may be read once an hour, so if you
        press the button too soon it skips that site.
      </p>

      {error && <p className="mt-4 rounded bg-bad-soft px-3 py-2 text-sm text-bad">{error.message}</p>}

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button
          onClick={() => start.mutate()}
          disabled={running || start.isPending}
          className="h-12 rounded-md bg-brand px-8 text-base font-semibold text-on-brand transition hover:bg-brand-strong active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running ? "Fetching..." : "Fetch remote jobs now"}
        </button>
        <div className="space-y-0.5 text-sm text-muted">
          {data?.sources.map((s) => (
            <p key={s.id}>
              {s.name}: {s.lastFetchAt ? `last read ${fmtDateTime(s.lastFetchAt)}` : "never read"}
              {s.nextAllowedAt && ` (can be read again after ${fmtDateTime(s.nextAllowedAt)})`}
            </p>
          ))}
        </div>
      </div>
      {start.error && <p className="mt-3 text-sm text-bad">{start.error.message}</p>}

      {data && (running || data.log.length > 0) && (
        <div ref={logRef} className="mt-5 max-h-56 overflow-y-auto rounded-md bg-ink p-4 font-mono text-xs leading-relaxed text-paper">
          {data.log.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
          {running && <p className="animate-pulse">...</p>}
        </div>
      )}

      {last && !running && (
        <div className="mt-5 border-t border-line pt-4">
          <p className="text-sm">
            <span className="font-medium">Last run:</span> {fmtDateTime(last.startedAt)}, <span className="capitalize">{last.status}</span>,{" "}
            {last.saved} new remote jobs
          </p>
          <div className="mt-2">
            {last.error ? <p className="text-sm text-bad">{last.error}</p> : last.summary && <Summary results={last.summary} />}
          </div>
        </div>
      )}
    </section>
  );
}
