import type { JobSection } from "../types";

// Shows About / Responsibilities / Requirements exactly as saved: every line in full
export default function JobSections({ sections }: { sections: JobSection[] }) {
  return (
    <div className="space-y-8">
      {sections.map((section) => {
        // group consecutive bullet lines into one list
        const blocks: ({ type: "p"; text: string } | { type: "ul"; items: string[] })[] = [];
        for (const item of section.items) {
          const last = blocks[blocks.length - 1];
          if (item.bullet && last?.type === "ul") last.items.push(item.text);
          else if (item.bullet) blocks.push({ type: "ul", items: [item.text] });
          else blocks.push({ type: "p", text: item.text });
        }

        return (
          <section key={section.title}>
            <h2 className="text-lg font-semibold">{section.title}</h2>
            <div className="mt-2.5 space-y-3">
              {blocks.map((b, i) =>
                b.type === "p" ? (
                  <p key={i} className="leading-relaxed">
                    {b.text}
                  </p>
                ) : (
                  <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-muted">
                    {b.items.map((t, j) => (
                      <li key={j} className="pl-1 leading-relaxed">
                        {t}
                      </li>
                    ))}
                  </ul>
                )
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
