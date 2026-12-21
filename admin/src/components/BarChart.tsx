type Bar = { label: string; value: number };

// A plain bar chart. Hover a bar to see its number.
export default function BarChart({ data, height = 150 }: { data: Bar[]; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const first = data[0]?.label;
  const last = data[data.length - 1]?.label;

  return (
    <div>
      <div className="flex items-end gap-[3px]" style={{ height }}>
        {data.map((d) => (
          <div
            key={d.label}
            title={`${d.label}: ${d.value}`}
            className="flex-1 rounded-t bg-brand/80 transition-colors hover:bg-brand"
            style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value > 0 ? 3 : 1, opacity: d.value > 0 ? 1 : 0.25 }}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted">
        <span>{first}</span>
        <span>highest: {max}</span>
        <span>{last}</span>
      </div>
    </div>
  );
}
