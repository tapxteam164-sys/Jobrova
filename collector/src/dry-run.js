// DRY RUN: reads posts, shows what the parser understood, saves NOTHING.
//   node src/dry-run.js                    -> posts from your Telegram channels
//   node src/dry-run.js --file samples.txt -> posts from a text file (split by -----)
import "dotenv/config";
import fs from "node:fs";
import { parseMessage } from "../../backend/src/collector/parser/index.js";

const args = process.argv.slice(2);
const fileIdx = args.indexOf("--file");
const limitIdx = args.indexOf("--limit");
const LIMIT = limitIdx > -1 ? Number(args[limitIdx + 1]) : 30;

const stats = { posts: 0, skipped: 0, jobs: 0, title: 0, company: 0, location: 0, salary: 0, deadline: 0, apply: 0, other: 0, detail: 0 };

function show(source, text) {
  stats.posts++;
  const r = parseMessage(text);
  const first = text.split("\n").find((l) => l.trim()) || "";
  console.log(`\n--- ${source} ---`);

  if (!r.isJob) {
    stats.skipped++;
    console.log(`SKIPPED (score ${r.score}): ${first.slice(0, 80)}`);
    return;
  }

  r.jobs.forEach((j, i) => {
    stats.jobs++;
    if (j.title) stats.title++;
    if (j.company) stats.company++;
    if (j.location) stats.location++;
    if (j.salary) stats.salary++;
    if (j.deadline) stats.deadline++;
    if (j.applyEmail || j.applyLink || j.applyPhone) stats.apply++;
    if (j.category === "Other") stats.other++;

    const tag = r.jobs.length > 1 ? ` (job ${i + 1} of ${r.jobs.length})` : "";
    console.log(`JOB${tag} (score ${r.score})`);
    console.log(`  title:    ${j.title ?? "-"}`);
    console.log(`  company:  ${j.company ?? "-"}`);
    console.log(`  location: ${j.location ?? "-"}`);
    console.log(`  salary:   ${j.salary ?? "-"}`);
    console.log(`  deadline: ${j.deadline ? j.deadline.toISOString().slice(0, 10) : "-"}`);
    console.log(`  category: ${j.category}`);
    console.log(`  email:    ${j.applyEmail ?? "-"}`);
    console.log(`  link:     ${j.applyLink ?? "-"}`);
    console.log(`  phone:    ${j.applyPhone ?? "-"}`);
    const f = Object.entries(j.details.facts).map(([k, v]) => `${k}=${v}`).join(" | ");
    console.log(`  facts:    ${f || "-"}`);
    for (const sec of j.details.sections) {
      console.log(`  [${sec.title}] ${sec.items.length} lines, e.g. "${sec.items[0].text.slice(0, 60)}"`);
    }
    if (j.details.sections.length) stats.detail++;
    const cov = Math.round(j.details.coverage * 100);
    console.log(`  coverage: ${cov}%${cov < 60 ? "  <-- low: the site will show the original text" : ""}`);
  });
}

function summary() {
  const pct = (n) => (stats.jobs ? Math.round((n / stats.jobs) * 100) + "%" : "-");
  console.log("\n=========== SUMMARY ===========");
  console.log(`Posts read: ${stats.posts} | jobs found: ${stats.jobs} | skipped: ${stats.skipped}`);
  console.log(`Filled in -> title ${pct(stats.title)} | company ${pct(stats.company)} | location ${pct(stats.location)} | salary ${pct(stats.salary)} | deadline ${pct(stats.deadline)} | apply ${pct(stats.apply)}`);
  console.log(`Read-more sections found: ${pct(stats.detail)} | Category "Other": ${stats.other}`);
  console.log("Nothing was saved to the database.");
}

if (fileIdx > -1) {
  const raw = fs.readFileSync(args[fileIdx + 1], "utf8");
  raw.split(/^-{5,}\s*$/m).map((s) => s.trim()).filter(Boolean).forEach((t, i) => show(`sample ${i + 1}`, t));
  summary();
} else {
  const { TelegramClient } = await import("telegram");
  const { StringSession } = await import("telegram/sessions/index.js");
  const { CHANNELS } = await import("./config.js");

  const client = new TelegramClient(
    new StringSession(process.env.TG_SESSION),
    Number(process.env.TG_API_ID),
    process.env.TG_API_HASH,
    { connectionRetries: 5 }
  );
  await client.connect();

  for (const channel of CHANNELS) {
    try {
      const messages = await client.getMessages(channel, { limit: LIMIT });
      for (const m of messages) {
        if (m.message) show(`${channel} #${m.id}`, m.message);
      }
    } catch (err) {
      console.error(`${channel}: failed -`, err.message);
    }
  }
  await client.disconnect();
  summary();
  process.exit(0);
}
