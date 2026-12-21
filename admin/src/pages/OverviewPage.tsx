import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import BarChart from "../components/BarChart";
import StatCard from "../components/StatCard";
import { api } from "../lib/api";
import { fmtDateTime, fmtShortDay } from "../lib/format";
import type { Stats } from "../types";

function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-card p-5">
      <h2 className="font-semibold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Empty() {
  return <p className="text-sm text-muted">Nothing yet.</p>;
}

// A row with a label, a number and a thin bar
function BarRow({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div className="py-1.5">
      <div className="flex justify-between gap-3 text-sm">
        <span className="truncate">{label}</span>
        <span className="font-medium">{value.toLocaleString()}</span>
      </div>
      <div className="mt-1 h-1.5 rounded bg-line">
        <div className="h-full rounded bg-brand/80" style={{ width: `${(value / Math.max(1, max)) * 100}%` }} />
      </div>
    </div>
  );
}

export default function OverviewPage() {
  const [days, setDays] = useState(30);
  const { data, isPending, error } = useQuery({
    queryKey: ["stats", days],
    queryFn: () => api<Stats>(`/api/admin/stats?days=${days}`),
    refetchInterval: 60_000,
  });

  const range = (
    <div className="flex gap-1">
      {[7, 30, 90].map((d) => (
        <button
          key={d}
          onClick={() => setDays(d)}
          className={`rounded-md border px-3 py-1.5 text-sm ${days === d ? "border-brand bg-brand text-on-brand" : "border-line bg-card hover:border-brand"}`}
        >
          {d} days
        </button>
      ))}
    </div>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Visitors</h1>
        {range}
      </div>
      <p className="mt-2 max-w-3xl text-sm text-muted">
        A <strong>visitor</strong> is one phone or computer (counted anonymously). A <strong>visit</strong> is one time someone opens the
        site and uses it. One visitor can make many visits.
      </p>

      {isPending && <p className="mt-8 text-muted">Loading...</p>}
      {error && <p className="mt-8 rounded bg-bad-soft px-3 py-2 text-bad">{error.message}</p>}

      {data && (
        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label={`Visitors (${days} days)`} value={data.totals.visitors} note={`${data.today.visitors} today`} />
            <StatCard label="Visits" value={data.totals.visits} note={`${data.today.visits} today`} />
            <StatCard label="Pages viewed" value={data.totals.views} note={`${data.today.views} today`} />
            <StatCard label="On the site now" value={data.activeNow} note="last 5 minutes" />
          </div>

          <Box title="Visitors each day">
            <BarChart data={data.daily.map((d) => ({ label: fmtShortDay(d.day), value: d.visitors }))} />
          </Box>

          <div className="grid gap-5 md:grid-cols-2">
            <Box title="New and returning visitors">
              {data.newVisitors + data.returningVisitors === 0 ? (
                <Empty />
              ) : (
                <>
                  <BarRow label="New visitors (first time on the site)" value={data.newVisitors} max={data.newVisitors + data.returningVisitors} />
                  <BarRow label="Returning visitors (came before)" value={data.returningVisitors} max={data.newVisitors + data.returningVisitors} />
                  <p className="mt-3 text-xs text-muted">Returning visitors are the best sign that people like the site.</p>
                </>
              )}
            </Box>

            <Box title="How often people visit">
              {data.frequency.every((f) => f.visitors === 0) ? (
                <Empty />
              ) : (
                data.frequency.map((f) => <BarRow key={f.bucket} label={f.bucket} value={f.visitors} max={Math.max(...data.frequency.map((x) => x.visitors))} />)
              )}
            </Box>
          </div>

          <Box title="Most frequent visitors">
            {data.topVisitors.length === 0 ? (
              <Empty />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th className="py-2 pr-4">Visitor</th>
                      <th className="py-2 pr-4">Visits</th>
                      <th className="py-2 pr-4">Pages viewed</th>
                      <th className="py-2 pr-4">Device</th>
                      <th className="py-2 pr-4">First seen</th>
                      <th className="py-2">Last seen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.topVisitors.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2 pr-4 font-mono text-xs">#{v.id}</td>
                        <td className="py-2 pr-4 font-semibold">{v.visits}</td>
                        <td className="py-2 pr-4">{v.views}</td>
                        <td className="py-2 pr-4 capitalize">{v.device ?? "-"}</td>
                        <td className="py-2 pr-4">{fmtDateTime(v.firstSeen)}</td>
                        <td className="py-2">{fmtDateTime(v.lastSeen)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-3 text-xs text-muted">Visitors have no names. The # is a short random code for one browser, so you can see who keeps coming back.</p>
          </Box>

          <div className="grid gap-5 md:grid-cols-2">
            <Box title="Jobs people opened most">
              {data.topJobs.length === 0 ? (
                <Empty />
              ) : (
                data.topJobs.map((j) => <BarRow key={j.id} label={`${j.title ?? "Job"}${j.company ? " · " + j.company : ""}`} value={j.views} max={data.topJobs[0].views} />)
              )}
            </Box>
            <Box title="What people search for">
              {data.topSearches.length === 0 ? <Empty /> : data.topSearches.map((s) => <BarRow key={s.term} label={s.term} value={s.searches} max={data.topSearches[0].searches} />)}
            </Box>
            <Box title="Where visitors come from">
              {data.sources.length === 0 ? <Empty /> : data.sources.map((s) => <BarRow key={s.name} label={s.name} value={s.visits} max={data.sources[0].visits} />)}
            </Box>
            <Box title="Phone or computer">
              {data.devices.length === 0 ? <Empty /> : data.devices.map((d) => <BarRow key={d.name} label={d.name} value={d.visitors} max={data.devices[0].visitors} />)}
            </Box>
          </div>
        </div>
      )}
    </div>
  );
}
