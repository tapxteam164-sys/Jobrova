import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { fetchVersion } from "../lib/api";

// Asks the server every 30 seconds "did new jobs arrive?".
// If yes: at the top of the home page the list refreshes by itself,
// further down a small "New jobs" button appears so the page does not jump.
export function useNewJobs(onHome: boolean) {
  // onHome = the visitor is on one of the two job lists
  const qc = useQueryClient();
  const [fresh, setFresh] = useState(false);
  const seen = useRef<number | null>(null);

  const { data } = useQuery({
    queryKey: ["version"],
    queryFn: fetchVersion,
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
    staleTime: 0,
    retry: false,
  });

  const reload = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["jobs"] });
    qc.invalidateQueries({ queryKey: ["categories"] });
    qc.invalidateQueries({ queryKey: ["job"] });
    qc.invalidateQueries({ queryKey: ["counts"] });
    qc.invalidateQueries({ queryKey: ["facets"] });
    qc.invalidateQueries({ queryKey: ["saved"] });
  }, [qc]);

  useEffect(() => {
    if (data === undefined) return;
    if (seen.current === null) {
      seen.current = data;
      return;
    }
    if (data === seen.current) return;
    seen.current = data;

    if (!onHome || window.scrollY < 150) reload();
    else setFresh(true);
  }, [data, onHome, reload]);

  const show = useCallback(() => {
    reload();
    setFresh(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [reload]);

  return { fresh: fresh && onHome, show };
}
