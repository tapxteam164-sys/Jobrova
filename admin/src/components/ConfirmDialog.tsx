import { useState } from "react";

type Props = {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
  tone?: "danger" | "normal";
  busyLabel?: string;
};

export default function ConfirmDialog({ title, body, confirmLabel, onConfirm, onCancel, tone = "danger", busyLabel = "Deleting..." }: Props) {
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid animate-fade place-items-center bg-ink/40 p-4" onClick={onCancel}>
      <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-lg border border-line bg-card p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button onClick={onCancel} disabled={busy} className="rounded-md border border-line px-4 py-2 text-sm hover:border-brand">
            Cancel
          </button>
          <button onClick={go} disabled={busy} className={`rounded-md px-4 py-2 text-sm font-semibold hover:opacity-90 disabled:opacity-60 ${tone === "danger" ? "bg-bad text-white" : "bg-brand text-on-brand"}`}>
            {busy ? busyLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
