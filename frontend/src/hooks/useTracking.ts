import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { track } from "../lib/track";

// Counts each page visit, and what people search for
export function useTracking() {
  const { pathname, search } = useLocation();
  const q = new URLSearchParams(search).get("q") ?? "";

  useEffect(() => {
    const job = pathname.match(/^\/job\/(\d+)$/);
    track({ type: "view", path: job ? "/job/:id" : pathname, jobId: job ? Number(job[1]) : undefined });
  }, [pathname]);

  // Wait 1.5s so a search being typed is counted once, not for every letter
  useEffect(() => {
    if ((pathname !== "/" && pathname !== "/remote") || !q) return;
    const t = setTimeout(() => track({ type: "search", path: pathname, term: q }), 1500);
    return () => clearTimeout(t);
  }, [pathname, q]);
}
