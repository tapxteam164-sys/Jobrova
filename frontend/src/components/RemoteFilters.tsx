import { useQuery } from "@tanstack/react-query";
import { fetchCategories, fetchFacets } from "../lib/api";

type Props = {
  region: string;
  jobType: string;
  category: string;
  onChange: (next: { region?: string; type?: string; category?: string }) => void;
};

const REGION_HELP: Record<string, string> = {
  Worldwide: "Open to applicants anywhere",
  Africa: "Open to applicants in Africa",
  EMEA: "Europe, Middle East and Africa",
};

// Filters for the Remote Jobs tab: region as buttons, type and field as drop-downs
export default function RemoteFilters({ region, jobType, category, onChange }: Props) {
  const facets = useQuery({ queryKey: ["facets", "remote"], queryFn: () => fetchFacets("remote"), staleTime: 10 * 60 * 1000 });
  const categories = useQuery({ queryKey: ["categories", "remote"], queryFn: () => fetchCategories("remote"), staleTime: 10 * 60 * 1000 });

  const regions = facets.data?.regions ?? [];
  const types = facets.data?.jobTypes ?? [];
  const cats = categories.data ?? [];

  const chip = "shrink-0 rounded-md border px-3 py-1.5 text-sm transition active:scale-95";
  const select =
    "h-10 min-w-0 flex-1 rounded-md border border-line bg-card px-3 text-sm outline-none focus:border-brand sm:flex-none sm:min-w-44";

  return (
    <div className="space-y-3">
      {regions.length > 0 && (
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          <span className="shrink-0 text-sm text-muted">Region:</span>
          <button
            className={`${chip} ${region === "" ? "border-brand bg-brand text-on-brand" : "border-line bg-card text-muted hover:border-brand hover:text-ink"}`}
            onClick={() => onChange({ region: "" })}
          >
            All
          </button>
          {regions.map((r) => (
            <button
              key={r.name}
              title={REGION_HELP[r.name]}
              className={`${chip} ${region === r.name ? "border-brand bg-brand text-on-brand" : "border-line bg-card text-muted hover:border-brand hover:text-ink"}`}
              onClick={() => onChange({ region: region === r.name ? "" : r.name })}
            >
              {r.name} <span className="opacity-60">{r.count}</span>
            </button>
          ))}
        </div>
      )}

      {(types.length > 0 || cats.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {cats.length > 0 && (
            <select aria-label="Field" value={category} onChange={(e) => onChange({ category: e.target.value })} className={select}>
              <option value="">All fields</option>
              {cats.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.count})
                </option>
              ))}
            </select>
          )}
          {types.length > 0 && (
            <select aria-label="Job type" value={jobType} onChange={(e) => onChange({ type: e.target.value })} className={select}>
              <option value="">All job types</option>
              {types.map((t) => (
                <option key={t.name} value={t.name}>
                  {t.name} ({t.count})
                </option>
              ))}
            </select>
          )}
        </div>
      )}
    </div>
  );
}
