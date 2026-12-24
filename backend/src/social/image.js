import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { Resvg } from "@resvg/resvg-js";
import satori from "satori";

// Draws the "We are hiring" picture for Facebook and X.
// Only the words change. Nigeria jobs are green and yellow, remote jobs are navy and teal.

const require = createRequire(import.meta.url);
const WIDTH = 1200;
const HEIGHT = 675;

const THEMES = {
  local: { bg: "#0B3D2E", accent: "#F4C430", onAccent: "#0B3D2E", text: "#F7F5EE", muted: "#9FC4B4", shape: "#FFFFFF" },
  remote: { bg: "#14213D", accent: "#35D0BA", onAccent: "#0C1730", text: "#F4F6FB", muted: "#9DB0D1", shape: "#FFFFFF" },
};

let fonts;
function loadFonts() {
  if (fonts) return fonts;
  const read = (pkg, file) => fs.readFileSync(path.join(path.dirname(require.resolve(`${pkg}/package.json`)), "files", file));
  fonts = [
    { name: "Display", data: read("@fontsource/bricolage-grotesque", "bricolage-grotesque-latin-800-normal.woff"), weight: 800, style: "normal" },
    { name: "Body", data: read("@fontsource/public-sans", "public-sans-latin-500-normal.woff"), weight: 500, style: "normal" },
    { name: "Body", data: read("@fontsource/public-sans", "public-sans-latin-700-normal.woff"), weight: 700, style: "normal" },
  ];
  return fonts;
}

const h = (type, style, children) => ({ type, props: { style, children } });

function cut(text, max) {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return t.slice(0, max - 1).replace(/\s+\S*$/, "").replace(/[,;:\-\s]+$/, "") + "…";
}

// Long titles get smaller letters so they always fit
function titleSize(len) {
  if (len <= 16) return 124;
  if (len <= 26) return 104;
  if (len <= 38) return 88;
  if (len <= 52) return 74;
  return 62;
}

export async function renderJobImage({ title, company, tag, kind = "local", brand = "Jobrova" }) {
  const t = THEMES[kind] ?? THEMES.local;
  const heading = cut(title || "New job opening", 78);
  const companyLine = company && company.length <= 36 ? company : cut(company, 36);

  const tree = h(
    "div",
    { width: WIDTH, height: HEIGHT, display: "flex", position: "relative", background: t.bg, color: t.text, fontFamily: "Body", overflow: "hidden" },
    [
      // soft shapes in the background
      h("div", { position: "absolute", top: -190, right: -150, width: 520, height: 520, borderRadius: 9999, background: t.shape, opacity: 0.06, display: "flex" }),
      h("div", { position: "absolute", top: 58, right: 96, width: 120, height: 120, borderRadius: 9999, border: `9px solid ${t.accent}`, opacity: 0.9, display: "flex" }),
      h("div", { position: "absolute", bottom: -120, left: -90, width: 330, height: 330, borderRadius: 9999, background: t.accent, opacity: 0.1, display: "flex" }),

      // content
      h("div", { display: "flex", flexDirection: "column", justifyContent: "space-between", width: WIDTH - 160, height: HEIGHT - 140, marginTop: 70, marginLeft: 80 }, [
        // top: the label
        h("div", { display: "flex" }, [
          h(
            "div",
            { display: "flex", background: t.accent, color: t.onAccent, fontWeight: 700, fontSize: 30, letterSpacing: 4, padding: "12px 26px", borderRadius: 10 },
            "WE ARE HIRING"
          ),
        ]),

        // middle: the job
        h("div", { display: "flex", flexDirection: "column", maxWidth: 1040 }, [
          h("div", { display: "flex", fontFamily: "Display", fontWeight: 800, fontSize: titleSize(heading.length), lineHeight: 1.04, letterSpacing: -2 }, heading),
          companyLine
            ? h("div", { display: "flex", marginTop: 26, fontSize: 36, fontWeight: 500, color: t.muted }, companyLine)
            : h("div", { display: "flex" }, ""),
        ]),

        // bottom: where, and the brand
        h("div", { display: "flex", justifyContent: "space-between", alignItems: "center" }, [
          h("div", { display: "flex", alignItems: "center", fontSize: 32, fontWeight: 700 }, [
            h("div", { display: "flex", width: 16, height: 16, borderRadius: 8, background: t.accent, marginRight: 16 }),
            cut(tag, 40) || "Nigeria",
          ]),
          h("div", { display: "flex", fontFamily: "Display", fontWeight: 800, fontSize: 44, letterSpacing: -1 }, brand),
        ]),
      ]),
    ]
  );

  const svg = await satori(tree, { width: WIDTH, height: HEIGHT, fonts: loadFonts() });
  return new Resvg(svg, { fitTo: { mode: "width", value: WIDTH } }).render().asPng();
}
