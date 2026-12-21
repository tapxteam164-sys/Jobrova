import { useState } from "react";

export default function ShareBar({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = window.location.href;
  const text = `${title} - apply here: ${url}`;
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked */
    }
  }

  const btn =
    "rounded-md border border-line bg-card px-3.5 py-2 text-sm transition hover:border-brand active:scale-95";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm text-muted">Share:</span>
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className={btn}>
        WhatsApp
      </a>
      <button onClick={copyLink} className={btn}>
        {copied ? "Copied" : "Copy link"}
      </button>
      {canShare && (
        <button onClick={() => navigator.share({ title, url }).catch(() => {})} className={btn}>
          More
        </button>
      )}
    </div>
  );
}
