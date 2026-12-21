import { Link } from "react-router-dom";
import { SITE_NAME } from "../lib/config";

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-6 text-sm text-muted sm:px-6">
        <p>
          © {new Date().getFullYear()} {SITE_NAME}. Never pay money to get a job.
        </p>
        <Link to="/about" className="underline-offset-4 hover:text-ink hover:underline">
          About
        </Link>
      </div>
    </footer>
  );
}
