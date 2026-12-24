import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import ApplyCard from "../components/ApplyCard";
import JobSections from "../components/JobSections";
import SaveButton from "../components/SaveButton";
import ShareBar from "../components/ShareBar";
import { usePageTitle } from "../hooks/usePageTitle";
import { ApiError, fetchJob } from "../lib/api";
import { SOURCES } from "../lib/config";
import { DEADLINE_STYLES, deadlineInfo, timeAgo } from "../lib/format";
import NotFound from "./NotFound";

const FACTS: [string, string][] = [
  ["jobType", "Job type"],
  ["qualification", "Qualification"],
  ["experience", "Experience"],
  ["age", "Age"],
  ["accommodation", "Accommodation"],
];

const REGION_TEXT: Record<string, string> = {
  Worldwide: "Applicants anywhere in the world",
  Africa: "Applicants in Africa",
  EMEA: "Applicants in Europe, the Middle East and Africa",
};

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

  const remote = job.kind === "remote";
  const source = remote ? SOURCES[job.sourceChannel] : undefined;
  const deadline = remote ? null : deadlineInfo(job.deadline);
  const details = job.details;
  // If the parser understood most of the post, show it in sections.
  // If not, show the original post so nothing is lost.
  const showSections = !!details && details.sections.length > 0 && details.coverage >= 0.6;

  const facts: [string, string][] = [];
  if (remote && job.region) facts.push(["Open to", REGION_TEXT[job.region] ?? job.region]);
  for (const [key, label] of FACTS) {
    const value = details?.facts[key] ?? (key === "jobType" && remote ? job.jobType : null);
    if (value) facts.push([label, value]);
  }

  const sourceIsPublic = /^[A-Za-z][A-Za-z0-9_]{3,31}$/.test(job.sourceChannel);
  const line = [remote ? null : job.location, job.salary, job.postedAt ? `Posted ${timeAgo(job.postedAt)}` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <main className="mx-auto max-w-5xl animate-fade px-4 pb-16 pt-5 sm:px-6">
      <Link to={remote ? "/remote" : "/"} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">
        ← {remote ? "All remote jobs" : "All jobs"}
      </Link>

      <div className="mt-4 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-6">
        {/* Heading */}
        <header className="rounded-lg border border-line bg-card p-5 sm:p-6 lg:col-start-1">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{job.title ?? "Job opening"}</h1>
              <p className="mt-1 text-muted">{job.company ?? "Company not stated"}</p>
            </div>
            <SaveButton id={job.id} withLabel className="shrink-0" />
          </div>
          {line && <p className="mt-3 text-sm">{line}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
            {remote && <span className="rounded bg-brand px-2 py-0.5 font-medium text-on-brand">Remote</span>}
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
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
                  <dd className="mt-0.5 text-sm font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {remote && (
            <p className="rounded bg-brand-soft px-3 py-2 text-sm">
              This remote job is listed as open to applicants in Nigeria. Please confirm any location or time zone rules in
              the original post before you apply.
            </p>
          )}

          {showSections ? (
            <>
              <JobSections sections={details!.sections} />
              <details className="rounded-md border border-line">
                <summary className="cursor-pointer select-none px-4 py-2.5 text-sm text-muted hover:text-ink">
                  View the original post
                </summary>
                <p className="whitespace-pre-line border-t border-line p-4 text-sm leading-relaxed text-muted">{job.rawText}</p>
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
            {source ? (
              <a href={job.applyLink ?? source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
                {source.name}
              </a>
            ) : sourceIsPublic ? (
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
