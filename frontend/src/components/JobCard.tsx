import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { SOURCES } from "../lib/config";
import { DEADLINE_STYLES, deadlineInfo, isNew, timeAgo } from "../lib/format";
import type { Job } from "../types";
import SaveButton from "./SaveButton";

// One row in the job list
export default function JobCard({ job, index = 0 }: { job: Job; index?: number }) {
  const remote = job.kind === "remote";
  const deadline = remote ? null : deadlineInfo(job.deadline);
  const source = remote ? SOURCES[job.sourceChannel] : undefined;
  const where = remote
    ? job.company ?? "Company not stated"
    : [job.company ?? "Company not stated", job.location].filter(Boolean).join(" · ");

  const tag = "rounded bg-brand-soft px-2 py-0.5 text-muted";

  return (
    <li style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }} className="relative animate-rise">
      <Link
        to={`/job/${job.id}`}
        className="group relative block px-4 py-4 pr-14 transition-colors before:absolute before:left-0 before:top-0 before:h-full before:w-[3px] before:origin-top before:scale-y-0 before:bg-brand before:transition-transform hover:bg-paper/60 hover:before:scale-y-100 sm:px-5 sm:pr-16"
      >
        <h3 className="font-semibold leading-snug">
          {job.title ?? "Job opening"}
          {isNew(job.postedAt) && (
            <span className="ml-2 align-middle text-[11px] font-bold uppercase tracking-wide text-accent">New</span>
          )}
        </h3>
        <p className="mt-0.5 text-sm text-muted">{where}</p>
        {job.salary && <p className="mt-1.5 text-sm">{job.salary}</p>}

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
          {remote && job.region && <span className={tag}>Open to: {job.region}</span>}
          {remote && job.jobType && <span className={tag}>{job.jobType}</span>}
          {job.category && <span className={tag}>{job.category}</span>}
          {deadline && <span className={`rounded px-2 py-0.5 ${DEADLINE_STYLES[deadline.tone]}`}>{deadline.label}</span>}
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-3">
          <span className="text-xs text-muted">
            {timeAgo(job.postedAt)}
            {source && ` · via ${source.name}`}
          </span>
          {/* Looks like a button so people know the row opens the job */}
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-line bg-card px-3 py-1.5 text-sm font-medium transition group-hover:border-brand group-hover:bg-brand group-hover:text-on-brand">
            View details
            <ArrowRight size={14} className="transition group-hover:translate-x-0.5" />
          </span>
        </div>
      </Link>
      <SaveButton id={job.id} className="absolute right-2.5 top-3 z-10 sm:right-4" />
    </li>
  );
}
