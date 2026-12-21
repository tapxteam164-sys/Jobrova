import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import ApplyCard from "../components/ApplyCard";
import JobSections from "../components/JobSections";
import ShareBar from "../components/ShareBar";
import { usePageTitle } from "../hooks/usePageTitle";
import { ApiError, fetchJob } from "../lib/api";
import { DEADLINE_STYLES, deadlineInfo, timeAgo } from "../lib/format";
import NotFound from "./NotFound";

const FACTS: [string, string][] = [
  ["jobType", "Job type"],
  ["qualification", "Qualification"],
  ["experience", "Experience"],
  ["age", "Age"],
  ["accommodation", "Accommodation"],
];

export default function JobPage() {
  const { id = "" } = useParams();
  const { data: job, isPending, error, refetch } = useQuery({
    queryKey: ["job", id],
    queryFn: () => fetchJob(id),
    retry: (count, err) => !(err instanceof ApiError && err.status < 500) && count < 1,
  });

  usePageTitle(job ? [job.title, job.company].filter(Boolean).join(" at ") : undefined);

  if (isPending) {
    return (
      <main className="mx-auto max-w-5xl animate-pulse px-4 py-8 sm:px-6">
        <div className="h-4 w-24 rounded bg-line" />
        <div className="mt-6 h-36 rounded-lg bg-line/70" />
        <div className="mt-4 h-60 rounded-lg bg-line/50" />
      </main>
    );
  }

  if (error instanceof ApiError && error.status < 500) {
    return <NotFound message="This job may have been removed, or the link is wrong." />;
  }

  if (error || !job) {
    return (
      <main className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="text-lg font-semibold">We could not load this job.</p>
        <button
          onClick={() => refetch()}
          className="mt-5 rounded-md bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-strong"
        >
          Try again
        </button>
      </main>
    );
  }

  const deadline = deadlineInfo(job.deadline);
  const details = job.details;
  // If the parser understood most of the post, show it in sections.
  // If not, show the original post so nothing is lost.
  const showSections = !!details && details.sections.length > 0 && details.coverage >= 0.6;
  const facts = details ? FACTS.filter(([key]) => details.facts[key]) : [];
  const sourceIsPublic = /^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(job.sourceChannel);
  const line = [job.location, job.salary, job.postedAt ? `Posted ${timeAgo(job.postedAt)}` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <main className="mx-auto max-w-5xl animate-fade px-4 pb-16 pt-5 sm:px-6">
      <Link to="/" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
        ← All jobs
      </Link>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-6">
        {/* Heading */}
        <header className="rounded-lg border border-line bg-card p-5 sm:p-6 lg:col-start-1">
          <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{job.title ?? "Job opening"}</h1>
          <p className="mt-1 text-muted">{job.company ?? "Company not stated"}</p>
          {line && <p className="mt-3 text-sm">{line}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            {job.category && <span className="rounded bg-brand-soft px-2 py-0.5 text-muted">{job.category}</span>}
            {deadline && <span className={`rounded px-2 py-0.5 ${DEADLINE_STYLES[deadline.tone]}`}>{deadline.label}</span>}
          </div>

          {deadline?.tone === "closed" && (
            <p className="mt-4 rounded bg-hot-soft px-3 py-2 text-sm text-hot">
              The deadline for this job has passed. It may no longer be open.
            </p>
          )}
        </header>

        {/* Apply box: right side on big screens, right under the heading on phones */}
        <div className="lg:sticky lg:top-24 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:self-start">
          <ApplyCard job={job} />
        </div>

        {/* Details */}
        <div className="space-y-8 rounded-lg border border-line bg-card p-5 sm:p-6 lg:col-start-1">
          {facts.length > 0 && (
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {facts.map(([key, label]) => (
                <div key={key}>
                  <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
                  <dd className="mt-0.5 text-sm font-medium">{details!.facts[key]}</dd>
                </div>
              ))}
            </dl>
          )}

          {showSections ? (
            <>
              <JobSections sections={details!.sections} />
              <details className="rounded-md border border-line">
                <summary className="cursor-pointer select-none px-4 py-2.5 text-sm text-muted hover:text-ink">
                  View the original post
                </summary>
                <p className="whitespace-pre-line border-t border-line p-4 text-sm leading-relaxed text-muted">
                  {job.rawText}
                </p>
              </details>
            </>
          ) : (
            <section>
              <h2 className="text-lg font-semibold">Job details</h2>
              <p className="mt-2.5 whitespace-pre-line leading-relaxed">{job.rawText}</p>
            </section>
          )}
        </div>

        <div className="space-y-3 lg:col-start-1">
          <ShareBar title={job.title ?? "Job opening"} />
          <p className="text-xs text-muted">
            Source:{" "}
            {sourceIsPublic ? (
              <a
                href={`https://t.me/${job.sourceChannel}`}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="underline underline-offset-2 hover:text-ink"
              >
                @{job.sourceChannel}
              </a>
            ) : (
              "a public job channel"
            )}
            . Always check the details with the employer.
          </p>
        </div>
      </div>
    </main>
  );
}
