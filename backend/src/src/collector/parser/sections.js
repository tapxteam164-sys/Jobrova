// Turns the body of a job post into tidy sections for the "Read more" page:
//   facts    -> small chips (job type, qualification, experience...)
//   sections -> About the Role / Responsibilities / Requirements / What We Offer
//   coverage -> 0..1, how much of the post ended up in facts + sections.
//               If it is low, the website should show the original text instead.
// Nothing is shortened: every requirement line is kept in full.

const EMOJI = /[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;

const HEADINGS = [
  ["About the Role", /^(?:about(?:\s+the)?(?:\s+(?:role|job|position|us|company))?|job\s+(?:description|summary)|description|overview|summary|role\s+overview|the\s+role|the\s+job)$/i],
  ["Responsibilities", /^(?:(?:key|main|job|core)\s+)?(?:responsibilities|duties|tasks)(?:\s+(?:and|&)\s+responsibilities)?$|^(?:key\s+duties|your\s+role|what\s+you(?:'ll|\s+will)\s+do|roles?\s+(?:and|&)\s+responsibilities)$/i],
  ["Requirements", /^(?:(?:job\s+|minimum\s+|other\s+|additional\s+|preferred\s+|basic\s+|key\s+)?(?:requirements?|qualifications?)|requirements?\s+(?:and|&)\s+qualifications?|qualifications?\s+(?:and|&)\s+requirements?|(?:required\s+|key\s+|technical\s+)?skills(?:\s+(?:and|&)\s+(?:experience|qualifications?))?|who\s+(?:we\s+are\s+looking\s+for|you\s+are)|what\s+you\s+(?:need|bring)|ideal\s+candidate|candidate\s+profile|what\s+we(?:'re|\s+are)\s+looking\s+for|education\s+(?:and|&)\s+experience|nice\s+to\s+have)$/i],
  ["What We Offer", /^(?:what\s+we\s+offer|(?:benefits|perks)(?:\s+(?:and|&)\s+(?:perks|benefits))?|compensation\s+(?:and|&)\s+benefits|why\s+join\s+us|what\s+you(?:'ll|\s+will)\s+get)$/i],
  ["__apply__", /^(?:how\s+to\s+apply|application\s+process|to\s+apply|method\s+of\s+application|application\s+(?:instructions|details)|apply\s+now|apply)$/i],
];

const FACTS = [
  ["jobType", /^(?:job\s+type|employment\s+type|employment|work\s+type)$/i],
  ["qualification", /^(?:qualification|education)$/i],
  ["experience", /^experience$/i],
  ["age", /^(?:age|age\s+limit)$/i],
  ["accommodation", /^accommodation$/i],
];

const clean = (s) => s.replace(EMOJI, "").replace(/\s+/g, " ").trim();

const EMAIL_OR_LINK = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.[A-Za-z]{2,}|https?:\/\/|\bwa\.me\/|\bforms\.gle\//i;

// Lines about HOW to apply become buttons, so they are left out of the text.
// This only matches clear apply instructions, never normal requirement lines.
function isApplyLine(raw) {
  const t = clean(raw).replace(/^[-*•\s]+/, "");
  if (EMAIL_OR_LINK.test(t)) return true;
  if (/^(?:apply\s*(?:via|at|to|here|now|online|through|by|with)\b|apply\s*:)/i.test(t)) return true;
  if (/^(?:subject|email\s+subject|e-?mail)\s*:/i.test(t)) return true;
  if (/^(?:call|whatsapp|call\s*\/\s*whatsapp|phone|tel)\s*[:/]/i.test(t)) return true;
  if (/^send\s+(?:your\s+|a\s+)?(?:cv|resume|application)\b/i.test(t)) return true;
  if (/^interested\s+and\s+qualified\b/i.test(t)) return true;
  if (/^\s*[📧📞]/u.test(raw)) return true;
  return false;
}

function knownHeading(line) {
  const t = clean(line).replace(/[:\-–—]+$/, "").trim();
  if (!t || t.length > 45) return null;
  for (const [name, re] of HEADINGS) if (re.test(t)) return name;
  return null;
}

// Any short line ending with ":" and nothing after it is also a heading
// ("Preferred Qualifications:", "Perks:") even if we don't know the words.
function genericHeading(line) {
  const t = clean(line);
  if (!/:$/.test(t) || t.length > 45 || t.split(" ").length > 6) return null;
  const name = t.replace(/:$/, "").trim();
  if (!name || name.includes(":")) return null;
  if (FACTS.some(([, re]) => re.test(name))) return null;
  if (/apply|application|contact/i.test(name)) return "__apply__";
  return name
    .toLowerCase()
    .split(" ")
    .map((w) => (w.length > 2 || w === "&" ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

function toItem(line) {
  const marker = /^\s*(?:[-*–—]|\d{1,2}[.)])\s*(?=\S)/;
  const bullet = marker.test(line) && !/^\s*\d{4}/.test(line);
  const text = clean(bullet ? line.replace(marker, "") : line);
  return text ? { text, bullet } : null;
}

export function extractSections(blockText) {
  const lines = blockText.split("\n").filter((l) => l.trim());
  const facts = {};
  const sections = [];
  const intro = [];
  let current = null; // null = the opening part, before the first heading
  let keptChars = 0;
  let lostChars = 0; // text that was dropped but is NOT shown anywhere else

  for (const raw of lines) {
    const h = knownHeading(raw) || genericHeading(raw);
    if (h) {
      if (h === "__apply__") {
        current = { skip: true };
      } else {
        // same heading twice? keep adding to the first one
        current = sections.find((s) => s.title === h) || { title: h, items: [] };
        if (!sections.includes(current)) sections.push(current);
      }
      continue;
    }
    if (current?.skip) {
      if (!isApplyLine(raw)) lostChars += clean(raw).length;
      continue;
    }
    if (isApplyLine(raw)) continue;

    if (!current) {
      // "Label: value" lines in the opening part become small facts
      const lab = raw.match(/^\s*(?:[-*•]\s*)?([A-Za-z ]{3,25}?)\s*:\s*(.+)$/);
      if (lab) {
        const key = FACTS.find(([, re]) => re.test(lab[1].trim()));
        if (key) {
          facts[key[0]] = clean(lab[2]).replace(/[.]+$/, "");
          keptChars += clean(raw).length;
        }
        continue; // salary, location, deadline... are already separate fields
      }
      const t = clean(raw);
      // real sentences become the intro; title / "HIRING" lines are dropped
      if (t.length > 60 && !/\|/.test(t)) {
        intro.push({ text: t, bullet: false });
        keptChars += t.length;
      } else if (t.length > 60) {
        lostChars += t.length;
      }
      continue;
    }

    const item = toItem(raw);
    if (item) {
      current.items.push(item);
      keptChars += item.text.length;
    }
  }

  if (intro.length) {
    const about = sections.find((s) => s.title === "About the Role");
    if (about) about.items.unshift(...intro);
    else sections.unshift({ title: "About the Role", items: intro });
  }

  return {
    facts,
    sections: sections.filter((s) => s.items.length),
    coverage: keptChars + lostChars ? +(keptChars / (keptChars + lostChars)).toFixed(2) : 0,
  };
}
