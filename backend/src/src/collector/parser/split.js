// Some posts hold several jobs: "1. GRADUATE TRAINEES ... 2. CUSTOMER SERVICE ..."
// This cuts them into one block per job.
function headingOf(line) {
  const m = line.match(/^\s*\d{1,2}[.)]\s+(.{3,70}?)\s*:?\s*$/);
  if (!m) return null;
  const h = m[1];
  const letters = h.replace(/[^A-Za-z]/g, "");
  if (letters.length < 4 || h !== h.toUpperCase()) return null; // must be ALL CAPS
  return h;
}

export function splitJobs(text) {
  const lines = text.split("\n");
  const marks = [];
  lines.forEach((line, i) => {
    const h = headingOf(line);
    if (h) marks.push({ i, heading: h });
  });

  if (marks.length < 2) return [{ text, heading: null }];

  return marks.map((mark, idx) => {
    const end = idx + 1 < marks.length ? marks[idx + 1].i : lines.length;
    return { text: lines.slice(mark.i, end).join("\n").trim(), heading: mark.heading };
  });
}
