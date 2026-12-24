import { Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { useNewJobs } from "../hooks/useNewJobs";
import { useTracking } from "../hooks/useTracking";
import Footer from "./Footer";
import Header from "./Header";
import NewJobsBanner from "./NewJobsBanner";
import ScrollTopButton from "./ScrollTopButton";

export default function Layout() {
  const { pathname } = useLocation();
  const { fresh, show } = useNewJobs(pathname === "/" || pathname === "/remote");
  useTracking();

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <div className="flex-1">
        <Outlet />
      </div>
      <Footer />
      {fresh && <NewJobsBanner onClick={show} />}
      <ScrollTopButton />
      {/* Remembers where you were when you press Back from a job */}
      <ScrollRestoration />
    </div>
  );
}
