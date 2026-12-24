import { useCallback } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { SITE_NAME } from "../lib/config";
import { useSaved } from "../lib/saved";
import SearchBar from "./SearchBar";

export default function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { count } = useSaved();

  const onList = pathname === "/" || pathname === "/remote";
  const q = onList ? params.get("q") ?? "" : "";

  // On a job list: change the search in the address. Elsewhere: go to the list the visitor was last on.
  const onSearch = useCallback(
    (value: string) => {
      if (onList) {
        setParams(
          (prev) => {
            const p = new URLSearchParams(prev);
            if (value) p.set("q", value);
            else p.delete("q");
            return p;
          },
          { replace: true }
        );
      } else if (value) {
        let tab = "/";
        try {
          if (sessionStorage.getItem("nj_tab") === "remote") tab = "/remote";
        } catch {
          /* ignore */
        }
        navigate(`${tab}?q=${encodeURIComponent(value)}`);
      }
    },
    [onList, setParams, navigate]
  );

  const link = (path: string) =>
    `underline-offset-4 hover:underline ${pathname === path ? "font-semibold underline" : "text-muted hover:text-ink"}`;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2.5 px-4 py-3 sm:px-6">
        <Link to="/" className="order-1 text-lg font-bold tracking-tight">
          {SITE_NAME}
        </Link>

        <div className="order-3 w-full md:order-2 md:w-auto md:max-w-xl md:flex-1">
          <SearchBar
            value={q}
            live={onList}
            resetKey={pathname}
            onSearch={onSearch}
            placeholder={pathname === "/remote" ? "Search remote jobs, e.g. designer" : "Search jobs, e.g. accountant Lagos"}
          />
        </div>

        <nav className="order-2 ml-auto flex items-center gap-5 text-sm md:order-3 md:ml-0">
          <Link to="/saved" className={`flex items-center gap-1.5 ${link("/saved")}`}>
            Saved
            {count > 0 && (
              <span className="rounded bg-brand px-1.5 py-0.5 text-xs font-semibold text-on-brand no-underline">{count}</span>
            )}
          </Link>
          <Link to="/about" className={link("/about")}>
            About
          </Link>
        </nav>
      </div>
    </header>
  );
}
