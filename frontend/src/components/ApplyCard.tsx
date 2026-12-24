import { Check, Copy, ExternalLink, Mail, MessageCircle, Phone } from "lucide-react";
import { useState } from "react";
import { applyMethods } from "../lib/apply";
import type { ApplyMethod } from "../lib/apply";
import { SOURCES } from "../lib/config";
import type { JobDetail } from "../types";

const ICONS = {
  link: ExternalLink,
  email: Mail,
  whatsapp: MessageCircle,
  phone: Phone,
};

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      /* clipboard blocked: do nothing */
    }
  }
  return (
    <button
      onClick={copy}
      aria-label={`Copy ${text}`}
      className="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-line text-muted transition hover:border-brand hover:text-ink active:scale-95"
    >
      {done ? <Check size={16} /> : <Copy size={16} />}
    </button>
  );
}

function MethodRow({ m, primary, follow }: { m: ApplyMethod; primary: boolean; follow: boolean }) {
  const Icon = ICONS[m.kind];
  const external = m.kind === "link" || m.kind === "whatsapp";
  return (
    <div>
      <div className="flex items-center gap-2">
        <a
          href={m.href}
          {...(external ? { target: "_blank", rel: follow ? "noopener noreferrer" : "noopener noreferrer nofollow" } : {})}
          className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-md text-sm font-semibold transition active:scale-[0.98] ${
            primary
              ? "bg-brand text-on-brand hover:bg-brand-strong"
              : "border border-line hover:border-brand"
          }`}
        >
          <Icon size={16} />
          {m.label}
        </a>
        {(m.kind === "email" || m.kind === "phone") && <CopyButton text={m.detail} />}
      </div>
      <p className="mt-1 truncate text-center text-xs text-muted">{m.detail}</p>
    </div>
  );
}

export default function ApplyCard({ job }: { job: JobDetail }) {
  const methods = applyMethods(job);
  const remote = job.kind === "remote";
  const source = SOURCES[job.sourceChannel]?.name ?? "the original site";

  return (
    <aside id="apply" className="rounded-lg border border-line bg-card p-5">
      <h2 className="font-semibold">How to apply</h2>

      {methods.length > 0 ? (
        <div className="mt-4 space-y-3">
          {methods.map((m, i) => (
            <MethodRow key={m.kind + m.href} m={m} primary={i === 0} follow={remote} />
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">
          No apply contact was found. Please read the full post for how to apply.
        </p>
      )}

      {remote && methods.length > 0 && (
        <p className="mt-4 text-xs leading-relaxed text-muted">You will apply on the website of {source}.</p>
      )}

      <p className="mt-5 border-t border-line pt-4 text-xs leading-relaxed text-muted">
        Never pay money to apply for a job. Real employers do not ask job seekers for money.
      </p>
    </aside>
  );
}
