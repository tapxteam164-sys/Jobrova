import { useQuery } from "@tanstack/react-query";
import { fetchCategories } from "../lib/api";
import type { JobKind } from "../types";

type Props = {
  kind: JobKind;
  active: string;
  onSelect: (category: string) => void;
};

export default function CategoryChips({ kind, active, onSelect }: Props) {
  const { data } = useQuery({
    queryKey: ["categories", kind],
    queryFn: () => fetchCategories(kind),
    staleTime: 10 * 60 * 1000,
  });

  if (!data || data.length === 0) return null;

  const base = "shrink-0 rounded-md border px-3 py-1.5 text-sm transition active:scale-95";
  const on = "border-brand bg-brand text-on-brand";
  const off = "border-line bg-card text-muted hover:border-brand hover:text-ink";

  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
      <button className={`${base} ${active === "" ? on : off}`} onClick={() => onSelect("")}>
        All
      </button>
      {data.map((c) => (
        <button
          key={c.name}
          className={`${base} ${active === c.name ? on : off}`}
          onClick={() => onSelect(active === c.name ? "" : c.name)}
        >
          {c.name}
        </button>
      ))}
    </div>
  );
}
