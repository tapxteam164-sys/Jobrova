// Decides if a remote job is open to someone living in Nigeria.
// Remote job boards write the allowed place as text: "Anywhere", "USA", "EMEA"...
// Only jobs that clearly include Nigeria are kept. When unsure, the job is left out.

const WORLDWIDE =
  /^(anywhere|worldwide|world wide|global|globally|world|international|anywhere in the world|work from anywhere|all countries|any country|remote worldwide|worldwide remote|no location restriction)$/;
const AFRICA = /^(africa|all of africa|sub saharan africa|sub-saharan africa|west africa|nigeria|federal republic of nigeria)$/;
const EMEA = /^(emea|europe middle east (and |& )?africa)$/;

// Returns { ok: true, region: "Worldwide" | "Africa" | "EMEA" } or { ok: false, region: null }
export function openToNigeria(text, { emptyMeansWorldwide = false } = {}) {
  const raw = Array.isArray(text) ? text.join(", ") : String(text ?? "");
  const cleaned = raw
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ") // "(US timezone preferred)" is only a note
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, " ")
    .replace(/\s[-–—]\s/g, ", ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return emptyMeansWorldwide ? { ok: true, region: "Worldwide" } : { ok: false, region: null };
  if (cleaned === "remote") return { ok: true, region: "Worldwide" };

  const tokens = cleaned
    .split(/\s*(?:,|;|\/|\||&| and | or )\s*/)
    .map((t) => t.replace(/^[^a-z]+|[^a-z]+$/g, "").trim())
    .filter(Boolean);

  if (tokens.some((t) => WORLDWIDE.test(t))) return { ok: true, region: "Worldwide" };
  if (tokens.some((t) => AFRICA.test(t))) return { ok: true, region: "Africa" };
  if (tokens.some((t) => EMEA.test(t)) || /europe,? middle east,? (and |& )?africa/.test(cleaned)) {
    return { ok: true, region: "EMEA" };
  }
  return { ok: false, region: null };
}
