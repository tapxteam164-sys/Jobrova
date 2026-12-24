import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { fetchCounts } from "../lib/api";
import { TABS } from "../lib/config";
import type { JobKind } from "../types";

// The switch between the two lists. Only one list shows at a time.
export default function JobTabs({ active }: { active: JobKind }) {
  const [params] = useSearchParams();
  const q = params.get("q") ?? "";
  const { data } = useQuery({ queryKey: ["counts"], queryFn: fetchCounts, staleTime: 5 * 60 * 1000 });

  return (
    <nav aria-label="Type of jobs" className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-card p-1 sm:inline-grid sm:w-auto">
      {(Object.keys(TABS) as JobKind[]).map((kind) => {
        const on = kind === active;
        const count = data?.[kind];
        return (
          <Link
            key={kind}
            to={`${TABS[kind].path}${q ? `?q=${encodeURIComponent(q)}` : ""}`}
            aria-current={on ? "page" : undefined}
            className={`flex items-center justify-center gap-2 rounded-md px-3 py-2.5 text-sm font-semibold transition active:scale-[0.98] sm:px-6 ${
              on ? "bg-brand text-on-brand shadow-sm" : "text-muted hover:bg-paper hover:text-ink"
            }`}
          >
            {TABS[kind].label}
            {count !== undefined && (
              <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${on ? "bg-on-brand/15" : "bg-brand-soft"}`}>
                {count.toLocaleString()}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
