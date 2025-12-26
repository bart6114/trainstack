import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { integrationsApi } from "../lib/api";

export function useIntegrations() {
  return useQuery({
    queryKey: ["integrations"],
    queryFn: () => integrationsApi.list(),
  });
}

export function useProviders() {
  return useQuery({
    queryKey: ["providers"],
    queryFn: () => integrationsApi.getProviders(),
  });
}

export function useIntegrationStatus(provider: string) {
  return useQuery({
    queryKey: ["integration", provider, "status"],
    queryFn: () => integrationsApi.getStatus(provider),
    enabled: !!provider,
  });
}

export function useConnectIntegration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (provider: string) => integrationsApi.connect(provider),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      queryClient.invalidateQueries({ queryKey: ["providers"] });
    },
  });
}

export function useDisconnectIntegration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (provider: string) => integrationsApi.disconnect(provider),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      queryClient.invalidateQueries({ queryKey: ["providers"] });
    },
  });
}

export function useSyncIntegration() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (provider: string) => integrationsApi.sync(provider),
    onSuccess: () => {
      // Invalidate after a delay to allow sync to process
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["activities"] });
      }, 2000);
    },
  });
}
