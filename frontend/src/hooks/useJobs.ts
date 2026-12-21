import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchJobs } from "../lib/api";

// Loads 20 jobs at a time. fetchNextPage() asks the API for the next 20.
export function useJobs(q: string, category: string) {
  return useInfiniteQuery({
    queryKey: ["jobs", q, category],
    queryFn: ({ pageParam }) => fetchJobs({ q, category, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
}
