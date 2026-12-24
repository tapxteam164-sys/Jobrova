import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { SITE_URL } from "../lib/format";

const link = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1.5 text-sm transition ${isActive ? "bg-brand text-on-brand" : "text-muted hover:text-ink"}`;

export default function Layout() {
  const { logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <span className="text-lg font-bold tracking-tight">Naija Job Admin</span>
          <nav className="order-3 flex w-full gap-1 sm:order-2 sm:w-auto">
            <NavLink to="/" end className={link}>
              Visitors
            </NavLink>
            <NavLink to="/collect" className={link}>
              Collect jobs
            </NavLink>
            <NavLink to="/jobs" className={link}>
              Manage jobs
            </NavLink>
            <NavLink to="/social" className={link}>
              Social posts
            </NavLink>
          </nav>
          <div className="order-2 ml-auto flex items-center gap-4 text-sm sm:order-3">
            <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className="text-muted underline-offset-4 hover:text-ink hover:underline">
              Open site
            </a>
            <button onClick={logout} className="rounded-md border border-line px-3 py-1.5 hover:border-brand">
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl animate-fade px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}
