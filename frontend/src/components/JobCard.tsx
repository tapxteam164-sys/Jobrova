import { Link } from "react-router-dom";
import { DEADLINE_STYLES, deadlineInfo, isNew, timeAgo } from "../lib/format";
import type { Job } from "../types";

// One row in the job list
export default function JobCard({ job, index = 0 }: { job: Job; index?: number }) {
  const deadline = deadlineInfo(job.deadline);
  const where = [job.company ?? "Company not stated", job.location].filter(Boolean).join(" · ");

  return (
    <li style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }} className="animate-rise">
      <Link
        to={`/job/${job.id}`}
        className="group relative block px-4 py-4 transition-colors before:absolute before:left-0 before:top-0 before:h-full before:w-[3px] before:origin-top before:scale-y-0 before:bg-brand before:transition-transform hover:bg-paper/60 hover:before:scale-y-100 sm:px-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-semibold leading-snug">
              {job.title ?? "Job opening"}
              {isNew(job.postedAt) && (
                <span className="ml-2 align-middle text-[11px] font-bold uppercase tracking-wide text-accent">New</span>
              )}
            </h3>
            <p className="mt-0.5 text-sm text-muted">{where}</p>
            {job.salary && <p className="mt-1.5 text-sm">{job.salary}</p>}
            {(job.category || deadline) && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
                {job.category && <span className="rounded bg-brand-soft px-2 py-0.5 text-muted">{job.category}</span>}
                {deadline && (
                  <span className={`rounded px-2 py-0.5 ${DEADLINE_STYLES[deadline.tone]}`}>{deadline.label}</span>
                )}
              </div>
            )}
          </div>
          <span className="shrink-0 pt-0.5 text-xs text-muted">{timeAgo(job.postedAt)}</span>
        </div>
      </Link>
    </li>
  );
}
