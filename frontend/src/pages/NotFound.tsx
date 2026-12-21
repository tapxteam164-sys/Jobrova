import { Link } from "react-router-dom";
import { usePageTitle } from "../hooks/usePageTitle";

export default function NotFound({ message = "This page does not exist." }: { message?: string }) {
  usePageTitle("Not found");
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-muted">{message}</p>
      <Link to="/" className="mt-6 inline-block rounded-md bg-brand px-5 py-2.5 text-sm font-semibold text-on-brand hover:bg-brand-strong">
        See all jobs
      </Link>
    </main>
  );
}
