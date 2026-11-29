import { queryOptions } from "@tanstack/react-query";
import { getTalentBoard } from "@/lib/talent-board.functions";

export const talentBoardQuery = queryOptions({
  queryKey: ["public-talent-board", 3],
  queryFn: () => getTalentBoard(),
  staleTime: 30 * 60 * 1000,
  refetchInterval: 30 * 60 * 1000,
});