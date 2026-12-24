import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchJobs } from "../lib/api";
import type { JobsQuery } from "../lib/api";

// Loads 20 jobs at a time. fetchNextPage() asks the API for the next 20.
export function useJobs(query: JobsQuery) {
  return useInfiniteQuery({
    queryKey: ["jobs", query.kind, query.q, query.category, query.region, query.jobType],
    queryFn: ({ pageParam }) => fetchJobs({ ...query, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  });
}
