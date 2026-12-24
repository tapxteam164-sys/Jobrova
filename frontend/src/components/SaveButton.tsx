import { Bookmark } from "lucide-react";
import { useSaved } from "../lib/saved";

type Props = { id: number; className?: string; withLabel?: boolean };

// Saves a job in the visitor's own browser. No account needed.
export default function SaveButton({ id, className = "", withLabel = false }: Props) {
  const { isSaved, toggle } = useSaved();
  const saved = isSaved(id);

  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved jobs" : "Save this job"}
      title={saved ? "Saved. Tap to remove" : "Save this job"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggle(id);
      }}
      className={`inline-flex items-center gap-1.5 rounded-md transition active:scale-90 ${
        withLabel
          ? `border px-3.5 py-2 text-sm font-medium ${saved ? "border-brand bg-brand text-on-brand" : "border-line bg-card hover:border-brand"}`
          : `h-9 w-9 justify-center ${saved ? "text-brand" : "text-muted hover:bg-brand-soft hover:text-ink"}`
      } ${className}`}
    >
      <Bookmark size={withLabel ? 16 : 20} fill={saved ? "currentColor" : "none"} />
      {withLabel && (saved ? "Saved" : "Save job")}
    </button>
  );
}
