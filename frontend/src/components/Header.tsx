import { useCallback } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { SITE_NAME } from "../lib/config";
import SearchBar from "./SearchBar";

export default function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const onHome = pathname === "/";
  const q = onHome ? params.get("q") ?? "" : "";

  // Home page: change the search in the address. Other pages: go to the home page with it.
  const onSearch = useCallback(
    (value: string) => {
      if (onHome) {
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
        navigate(`/?q=${encodeURIComponent(value)}`);
      }
    },
    [onHome, setParams, navigate]
  );

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2.5 px-4 py-3 sm:px-6">
        <Link to="/" className="order-1 text-lg font-bold tracking-tight">
          {SITE_NAME}
        </Link>

        <div className="order-3 w-full md:order-2 md:w-auto md:flex-1 md:max-w-xl">
          <SearchBar value={q} live={onHome} resetKey={pathname} onSearch={onSearch} />
        </div>

        <nav className="order-2 ml-auto text-sm md:order-3 md:ml-0">
          <Link
            to="/about"
            className={`underline-offset-4 hover:underline ${pathname === "/about" ? "font-semibold underline" : "text-muted hover:text-ink"}`}
          >
            About
          </Link>
        </nav>
      </div>
    </header>
  );
}
