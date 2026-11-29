import { queryOptions } from "@tanstack/react-query";
import { getTaskersBoard } from "@/lib/taskers-board.functions";

export const taskersBoardQuery = queryOptions({
  queryKey: ["public-taskers-board"],
  queryFn: () => getTaskersBoard(),
  staleTime: 30 * 60 * 1000,
  refetchInterval: 30 * 60 * 1000,
});