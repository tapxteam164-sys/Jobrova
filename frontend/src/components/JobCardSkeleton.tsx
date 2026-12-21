export default function JobCardSkeleton() {
  return (
    <li className="animate-pulse px-4 py-4 sm:px-5">
      <div className="h-4 w-2/3 rounded bg-line" />
      <div className="mt-2 h-3.5 w-1/3 rounded bg-line/70" />
      <div className="mt-3 h-3.5 w-1/4 rounded bg-line/70" />
    </li>
  );
}
