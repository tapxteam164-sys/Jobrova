import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import ConfirmDialog from "../components/ConfirmDialog";
import { api } from "../lib/api";
import { fmtDateTime } from "../lib/format";
import type { SocialDraft, SocialHistoryRow, SocialPlatform, SocialPrepare, SocialResult } from "../types";

const X_LIMIT = 280;
// X counts every link as 23 characters
const xLength = (text: string) => [...text.replace(/https?:\/\/\S+/g, "x".repeat(23))].length;

const box = "rounded-lg border border-line bg-card p-5";
const field = "mt-1 w-full rounded-md border border-line bg-paper px-3 py-2 text-sm outline-none focus:border-brand";

function Light({ ok, off }: { ok: boolean; off?: boolean }) {
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${off ? "bg-line" : ok ? "bg-good" : "bg-bad"}`} />;
}

export default function SocialPage() {
  const qc = useQueryClient();
  const [drafts, setDrafts] = useState<SocialDraft[] | null>(null);
  const [pools, setPools] = useState<SocialPrepare["pools"] | null>(null);
  const [skipped, setSkipped] = useState<number[]>([]);
  const [useTelegram, setUseTelegram] = useState(true);
  const [useFacebook, setUseFacebook] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [results, setResults] = useState<SocialResult[] | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const [xDone, setXDone] = useState<number[]>([]);

  const status = useQuery({ queryKey: ["social-status"], queryFn: () => api<{ platforms: SocialPlatform[] }>("/api/admin/social/status"), staleTime: 30_000 });
  const history = useQuery({ queryKey: ["social-history"], queryFn: () => api<{ posts: SocialHistoryRow[] }>("/api/admin/social/history") });

  const platform = (id: string) => status.data?.platforms.find((p) => p.id === id);
  const tgOk = platform("telegram")?.ok ?? false;
  const fbOk = platform("facebook")?.ok ?? false;

  const prepare = useMutation({
    mutationFn: (exclude: number[]) => api<SocialPrepare>("/api/admin/social/prepare", { method: "POST", body: { exclude } }),
    onSuccess: (data) => {
      setDrafts(data.drafts);
      setPools(data.pools);
      setResults(null);
      setXDone([]);
    },
  });

  const send = useMutation({
    mutationFn: () =>
      api<{ results: SocialResult[] }>("/api/admin/social/send", {
        method: "POST",
        body: {
          platforms: [useTelegram && tgOk ? "telegram" : null, useFacebook && fbOk ? "facebook" : null].filter(Boolean),
          // only the texts are sent back. The server draws the pictures itself.
          drafts: drafts!.map((d) => ({ jobId: d.jobId, telegram: d.telegram, facebook: d.facebook })),
        },
      }),
    onSuccess: (data) => {
      setResults(data.results);
      qc.invalidateQueries({ queryKey: ["social-history"] });
    },
  });

  const retry = useMutation({
    mutationFn: (id: number) => api("/api/admin/social/retry", { method: "POST", body: { id } }),
    onSettled: () => qc.invalidateQueries({ queryKey: ["social-history"] }),
  });

  const markX = useMutation({
    mutationFn: (jobId: number) => api("/api/admin/social/x-posted", { method: "POST", body: { jobId } }),
    onSuccess: (_d, jobId) => {
      setXDone((x) => [...x, jobId]);
      qc.invalidateQueries({ queryKey: ["social-history"] });
    },
  });

  function change(jobId: number, fn: (d: SocialDraft) => SocialDraft) {
    setDrafts((list) => list?.map((d) => (d.jobId === jobId ? fn(d) : d)) ?? null);
  }

  async function copy(jobId: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(jobId);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      /* clipboard blocked */
    }
  }

  const platformsChosen = [useTelegram && tgOk, useFacebook && fbOk].filter(Boolean).length;
  const names = [useTelegram && tgOk ? "Telegram" : "", useFacebook && fbOk ? "Facebook" : ""].filter(Boolean).join(" and ");

  return (
    <div>
      <h1 className="text-2xl font-bold">Social posts</h1>
      <p className="mt-2 max-w-3xl text-sm text-muted">
        Picks one new Nigeria job and one new remote job, writes the posts and draws the pictures. You check them first, then post. Telegram and
        Facebook are posted for you. For X you copy the text and download the picture.
      </p>

      {/* Connections */}
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {(status.data?.platforms ?? []).map((p) => (
          <div key={p.id} className={box}>
            <p className="flex items-center gap-2 font-semibold">
              <Light ok={p.ok} off={p.id === "x"} /> {p.name}
            </p>
            <p className="mt-1.5 text-sm text-muted">{p.detail}</p>
          </div>
        ))}
        {status.isPending && <p className="text-sm text-muted">Checking the connections...</p>}
      </div>
      <button onClick={() => status.refetch()} className="mt-2 text-sm text-muted underline underline-offset-4 hover:text-ink">
        Check the connections again
      </button>

      {/* Prepare */}
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          onClick={() => {
            setSkipped([]);
            prepare.mutate([]);
          }}
          disabled={prepare.isPending}
          className="h-12 rounded-md bg-brand px-8 text-base font-semibold text-on-brand transition hover:bg-brand-strong active:scale-[0.98] disabled:opacity-50"
        >
          {prepare.isPending ? "Preparing..." : drafts ? "Start again" : "Prepare posts"}
        </button>
        {prepare.error && <span className="text-sm text-bad">{prepare.error.message}</span>}
      </div>

      {drafts && drafts.length === 0 && (
        <p className="mt-6 rounded bg-warn-soft px-3 py-2 text-sm">
          There are no new jobs to post right now. Collect more jobs first, or all the new ones were already posted.
        </p>
      )}

      {drafts && drafts.length > 0 && pools && (
        <>
          {(pools.local === 0 || pools.remote === 0) && (
            <p className="mt-6 rounded bg-warn-soft px-3 py-2 text-sm">
              {pools.local === 0 ? "No new Nigeria job to post." : "No new remote job to post."} Only the other one is prepared.
            </p>
          )}

          <div className="mt-6 space-y-6">
            {drafts.map((d) => {
              const xLen = xLength(d.x.text);
              return (
                <section key={d.jobId} className={box}>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="rounded bg-brand-soft px-2 py-0.5 text-xs font-semibold">{d.kind === "remote" ? "Remote job" : "Nigeria job"}</span>
                    <span className="font-semibold">{d.title}</span>
                    <span className="text-muted">{[d.company, d.kind === "local" ? d.location : null].filter(Boolean).join(" · ")}</span>
                  </div>

                  <div className="mt-4 grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
                    <div>
                      <img src={d.image} alt="Picture for the post" className="w-full rounded-md border border-line" />
                      <p className="mt-1.5 text-xs text-muted">The picture for Facebook and X</p>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <p className="text-sm font-semibold">Telegram channel</p>
                        <textarea
                          rows={9}
                          value={d.telegram.text}
                          onChange={(e) => change(d.jobId, (x) => ({ ...x, telegram: { ...x.telegram, text: e.target.value } }))}
                          className={field}
                        />
                        <div className="mt-2 grid gap-2 sm:grid-cols-[180px_minmax(0,1fr)]">
                          <label className="text-xs text-muted">
                            Button text
                            <input
                              value={d.telegram.buttonText}
                              onChange={(e) => change(d.jobId, (x) => ({ ...x, telegram: { ...x.telegram, buttonText: e.target.value } }))}
                              className={field}
                            />
                          </label>
                          <label className="text-xs text-muted">
                            Button link (leave both empty for no button)
                            <input
                              value={d.telegram.buttonUrl}
                              onChange={(e) => change(d.jobId, (x) => ({ ...x, telegram: { ...x.telegram, buttonUrl: e.target.value } }))}
                              className={field}
                            />
                          </label>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm font-semibold">Facebook Page (with the picture)</p>
                        <textarea rows={6} value={d.facebook.text} onChange={(e) => change(d.jobId, (x) => ({ ...x, facebook: { text: e.target.value } }))} className={field} />
                      </div>

                      <div>
                        <p className="flex items-baseline justify-between text-sm font-semibold">
                          <span>X (you post this yourself)</span>
                          <span className={`text-xs font-normal ${xLen > X_LIMIT ? "text-bad" : "text-muted"}`}>
                            {xLen} / {X_LIMIT}
                          </span>
                        </p>
                        <textarea rows={5} value={d.x.text} onChange={(e) => change(d.jobId, (x) => ({ ...x, x: { text: e.target.value } }))} className={field} />
                        <div className="mt-2 flex flex-wrap gap-2 text-sm">
                          <button onClick={() => copy(d.jobId, d.x.text)} className="rounded-md border border-line px-3 py-1.5 hover:border-brand">
                            {copied === d.jobId ? "Copied" : "Copy the text"}
                          </button>
                          <a href={d.image} download={`jobrova-${d.jobId}.png`} className="rounded-md border border-line px-3 py-1.5 hover:border-brand">
                            Download the picture
                          </a>
                          <a href="https://x.com/compose/post" target="_blank" rel="noopener noreferrer" className="rounded-md border border-line px-3 py-1.5 hover:border-brand">
                            Open X
                          </a>
                          <button
                            onClick={() => markX.mutate(d.jobId)}
                            disabled={xDone.includes(d.jobId) || markX.isPending}
                            className="rounded-md border border-line px-3 py-1.5 hover:border-brand disabled:opacity-50"
                          >
                            {xDone.includes(d.jobId) ? "Marked as posted on X" : "I posted this on X"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              );
            })}
          </div>

          {/* Send */}
          <div className={`${box} mt-6`}>
            <p className="font-semibold">Post to</p>
            <div className="mt-2 flex flex-wrap gap-5 text-sm">
              <label className={`flex items-center gap-2 ${!tgOk ? "opacity-50" : ""}`}>
                <input type="checkbox" checked={useTelegram && tgOk} disabled={!tgOk} onChange={(e) => setUseTelegram(e.target.checked)} /> Telegram channel
                {!tgOk && <span className="text-xs text-bad">(not connected)</span>}
              </label>
              <label className={`flex items-center gap-2 ${!fbOk ? "opacity-50" : ""}`}>
                <input type="checkbox" checked={useFacebook && fbOk} disabled={!fbOk} onChange={(e) => setUseFacebook(e.target.checked)} /> Facebook Page
                {!fbOk && <span className="text-xs text-bad">(not connected)</span>}
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                onClick={() => setConfirm(true)}
                disabled={platformsChosen === 0 || send.isPending}
                className="h-12 rounded-md bg-brand px-8 text-base font-semibold text-on-brand transition hover:bg-brand-strong active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Post to social media
              </button>
              <button
                onClick={() => {
                  const next = [...skipped, ...drafts.map((d) => d.jobId)];
                  setSkipped(next);
                  prepare.mutate(next);
                }}
                disabled={prepare.isPending}
                className="h-12 rounded-md border border-line px-6 text-sm font-medium hover:border-brand"
              >
                Pick other jobs
              </button>
            </div>
            {send.error && <p className="mt-3 text-sm text-bad">{send.error.message}</p>}
          </div>
        </>
      )}

      {/* Results */}
      {results && (
        <section className={`${box} mt-6`}>
          <h2 className="font-semibold">Result</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {results.map((r, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className={`rounded px-2 py-0.5 text-xs font-semibold ${r.status === "sent" ? "bg-good-soft text-good" : r.status === "skipped" ? "bg-warn-soft" : "bg-bad-soft text-bad"}`}>
                  {r.status}
                </span>
                <span className="capitalize">{r.platform}</span>
                <span className="text-muted">{r.title}</span>
                {r.url && (
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                    Open the post
                  </a>
                )}
                {r.error && <span className="text-bad">{r.error}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* History */}
      <h2 className="mt-10 text-lg font-semibold">History</h2>
      <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-card">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-paper/60 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="p-3">When</th>
              <th className="p-3">Job</th>
              <th className="p-3">Where</th>
              <th className="p-3">Result</th>
              <th className="p-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {history.data?.posts.map((p) => (
              <tr key={p.id}>
                <td className="whitespace-nowrap p-3 text-muted">{fmtDateTime(p.createdAt)}</td>
                <td className="p-3">
                  <span className="font-medium">{p.title}</span>
                  {p.company && <span className="text-muted"> · {p.company}</span>}
                </td>
                <td className="p-3 capitalize">{p.platform}</td>
                <td className="p-3">
                  {p.status === "sent" ? (
                    p.url ? (
                      <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-good underline underline-offset-4">
                        Posted
                      </a>
                    ) : (
                      <span className="text-good">Posted</span>
                    )
                  ) : (
                    <span className="text-bad">{p.error ?? "Failed"}</span>
                  )}
                </td>
                <td className="p-3 text-right">
                  {p.status === "failed" && p.platform !== "x" && (
                    <button onClick={() => retry.mutate(p.id)} disabled={retry.isPending} className="underline underline-offset-4 hover:text-ink">
                      Try again
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {history.data?.posts.length === 0 && (
              <tr>
                <td colSpan={5} className="p-8 text-center text-muted">
                  Nothing posted yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {retry.error && <p className="mt-2 text-sm text-bad">{retry.error.message}</p>}

      {confirm && drafts && (
        <ConfirmDialog
          tone="normal"
          busyLabel="Posting..."
          title={`Post ${drafts.length} ${drafts.length === 1 ? "job" : "jobs"} to ${names}?`}
          body={`${drafts.map((d) => `"${d.title}"`).join(" and ")} will be published now. Posts cannot be taken back from here.`}
          confirmLabel="Post now"
          onCancel={() => setConfirm(false)}
          onConfirm={async () => {
            try {
              await send.mutateAsync();
            } finally {
              setConfirm(false);
            }
          }}
        />
      )}
    </div>
  );
}
