import type { JobDetail } from "../types";
import { SOURCES } from "./config";

export type ApplyMethod = {
  kind: "email" | "link" | "whatsapp" | "phone";
  label: string;
  href: string;
  detail: string; // text shown under the button
};

// 0702 549 5897 -> 2347025495897 (the format WhatsApp links need)
export function waNumber(phone: string): string {
  const d = phone.replace(/\D/g, "");
  if (d.startsWith("234")) return d;
  if (d.startsWith("0")) return "234" + d.slice(1);
  return d;
}

function linkLabel(url: string): string {
  if (/wa\.me|whatsapp/i.test(url)) return "Apply on WhatsApp";
  if (/forms\.gle|docs\.google\.com\/forms|typeform|jotform/i.test(url)) return "Open application form";
  return "Apply online";
}

function host(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function applyMethods(job: JobDetail): ApplyMethod[] {
  const title = job.title ?? "this position";
  const out: ApplyMethod[] = [];

  // Remote jobs: you apply on the page of the site the job came from
  if (job.kind === "remote") {
    const source = SOURCES[job.sourceChannel]?.name ?? "the original site";
    if (job.applyLink) out.push({ kind: "link", label: `Apply on ${source}`, href: job.applyLink, detail: host(job.applyLink) });
    return out;
  }

  if (job.applyLink) {
    out.push({ kind: "link", label: linkLabel(job.applyLink), href: job.applyLink, detail: host(job.applyLink) });
  }
  if (job.applyEmail) {
    const subject = encodeURIComponent(`Application for the Position of ${title}`);
    out.push({ kind: "email", label: "Apply by email", href: `mailto:${job.applyEmail}?subject=${subject}`, detail: job.applyEmail });
  }
  if (job.applyPhone) {
    const text = encodeURIComponent(`Hello, I am interested in the ${title} position.`);
    out.push({ kind: "whatsapp", label: "Message on WhatsApp", href: `https://wa.me/${waNumber(job.applyPhone)}?text=${text}`, detail: job.applyPhone });
    out.push({ kind: "phone", label: "Call", href: `tel:${job.applyPhone.replace(/\s/g, "")}`, detail: job.applyPhone });
  }
  return out;
}
