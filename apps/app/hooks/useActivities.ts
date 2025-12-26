import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { activitiesApi } from "../lib/api";

export function useActivities(filters?: {
  type?: string;
  startDate?: string;
  endDate?: string;
}) {
  return useInfiniteQuery({
    queryKey: ["activities", filters],
    queryFn: ({ pageParam = 1 }) =>
      activitiesApi.list({ ...filters, page: pageParam, limit: 20 }),
    getNextPageParam: (lastPage, pages) =>
      lastPage.pagination.hasMore ? pages.length + 1 : undefined,
    initialPageParam: 1,
  });
}

export function useActivity(id: number) {
  return useQuery({
    queryKey: ["activity", id],
    queryFn: () => activitiesApi.get(id),
    enabled: !!id,
  });
}

export function useActivityStreams(id: number, types?: string[]) {
  return useQuery({
    queryKey: ["activity", id, "streams", types],
    queryFn: () => activitiesApi.getStreams(id, types),
    enabled: !!id,
  });
}

export function useDeleteActivity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => activitiesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
  });
}

export function useSyncActivities() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => activitiesApi.sync(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
    },
  });
}
