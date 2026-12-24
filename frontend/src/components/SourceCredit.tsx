import { SOURCES } from "../lib/config";

// The providers require a visible, followed link back to them
export default function SourceCredit({ className = "" }: { className?: string }) {
  return (
    <p className={`text-xs text-muted ${className}`}>
      Remote jobs from{" "}
      <a href={SOURCES.jobicy.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
        {SOURCES.jobicy.name}
      </a>{" "}
      and{" "}
      <a href={SOURCES.remoteok.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
        {SOURCES.remoteok.name}
      </a>
      . You apply on their websites.
    </p>
  );
}
