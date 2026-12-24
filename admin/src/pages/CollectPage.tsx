import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { api } from "../lib/api";
import RemotePanel from "../components/RemotePanel";
import { fmtDateTime } from "../lib/format";
import type { CollectRun, CollectStatus } from "../types";

const STATUS_STYLE = {
  running: "bg-warn-soft text-ink",
  done: "bg-good-soft text-good",
  failed: "bg-bad-soft text-bad",
};

function RunSummary({ run }: { run: CollectRun }) {
  if (run.error) return <p className="text-sm text-bad">{run.error}</p>;
  if (!run.summary) return null;
  return (
    <ul className="space-y-0.5 text-sm text-muted">
      {run.summary.map((c) => (
        <li key={c.channel}>
          <span className="font-medium text-ink">{c.channel}</span>: {c.newPosts} new posts, {c.saved} jobs saved, {c.notJobs} not jobs, {c.expired} expired
          {c.blocked > 0 && `, ${c.blocked} skipped (deleted by you)`}
          {c.error && <span className="text-bad"> (error: {c.error})</span>}
        </li>
      ))}
    </ul>
  );
}

export default function CollectPage() {
  const qc = useQueryClient();
  const logRef = useRef<HTMLDivElement>(null);
  const wasRunning = useRef(false);

  const { data, error } = useQuery({
    queryKey: ["collect"],
    queryFn: () => api<CollectStatus>("/api/admin/collect/status"),
    refetchInterval: (q) => (q.state.data?.running ? 1500 : 15_000),
  });

  const start = useMutation({
    mutationFn: () => api("/api/admin/collect", { method: "POST" }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["collect"] }),
  });

  // When a run finishes, refresh the job lists on the other page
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
  const ready = !!data?.configured.telegram && (data?.configured.channels.length ?? 0) > 0;
  const last = data?.runs[0];

  return (
    <div>
      <h1 className="text-2xl font-bold">Collect jobs</h1>
      <h2 className="mt-6 text-lg font-semibold">Nigeria jobs (Telegram)</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted">
        Press the button to read your Telegram channels now. New jobs are saved and show on the website straight away. Only posts that are new since
        the last time are read.
      </p>

      {data && !data.configured.telegram && (
        <p className="mt-5 rounded bg-warn-soft px-3 py-2 text-sm">
          Telegram is not set up on the server. Add <code>TG_API_ID</code>, <code>TG_API_HASH</code> and <code>TG_SESSION</code> to <code>backend/.env</code>.
        </p>
      )}
      {data && data.configured.telegram && data.configured.channels.length === 0 && (
        <p className="mt-5 rounded bg-warn-soft px-3 py-2 text-sm">
          No channels are set. Add <code>TG_CHANNELS=channel_one,channel_two</code> to <code>backend/.env</code>.
        </p>
      )}
      {error && <p className="mt-5 rounded bg-bad-soft px-3 py-2 text-sm text-bad">{error.message}</p>}

      <div className="mt-6 rounded-lg border border-line bg-card p-5">
        <div className="flex flex-wrap items-center gap-4">
          <button
            onClick={() => start.mutate()}
            disabled={running || !ready || start.isPending}
            className="h-12 rounded-md bg-brand px-8 text-base font-semibold text-on-brand transition hover:bg-brand-strong active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {running ? "Collecting..." : "Collect jobs now"}
          </button>
          <div className="text-sm text-muted">
            {data && data.configured.channels.length > 0 && <p>Channels: {data.configured.channels.join(", ")}</p>}
            {last && !running && <p>Last run: {fmtDateTime(last.startedAt)}</p>}
          </div>
        </div>
        {start.error && <p className="mt-3 text-sm text-bad">{start.error.message}</p>}

        {data && (running || data.log.length > 0) && (
          <div ref={logRef} className="mt-5 max-h-64 overflow-y-auto rounded-md bg-ink p-4 font-mono text-xs leading-relaxed text-paper">
            {data.log.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
            {running && <p className="animate-pulse">...</p>}
          </div>
        )}
      </div>

      <RemotePanel />

      <h2 className="mt-8 text-lg font-semibold">Earlier Telegram runs</h2>
      <div className="mt-3 space-y-3">
        {data?.runs.length === 0 && <p className="text-sm text-muted">No runs yet.</p>}
        {data?.runs.map((run) => (
          <div key={run.id} className="rounded-lg border border-line bg-card p-4">
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className={`rounded px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[run.status]}`}>{run.status}</span>
              <span>{fmtDateTime(run.startedAt)}</span>
              <span className="font-semibold">{run.saved} new jobs</span>
            </div>
            <div className="mt-2">
              <RunSummary run={run} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
