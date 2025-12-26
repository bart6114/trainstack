import type { IntegrationProvider, IntegrationProviderId } from "@trainstack/types";
import { stravaProvider } from "./strava.provider";

// Registry of all providers
const providers: Record<IntegrationProviderId, IntegrationProvider> = {
  strava: stravaProvider,
  // Future providers will be added here
  garmin: undefined as unknown as IntegrationProvider,
  wahoo: undefined as unknown as IntegrationProvider,
  polar: undefined as unknown as IntegrationProvider,
  zwift: undefined as unknown as IntegrationProvider,
};

export function getProvider(id: IntegrationProviderId): IntegrationProvider | undefined {
  return providers[id];
}

export function getAvailableProviders(): IntegrationProviderId[] {
  return Object.entries(providers)
    .filter(([, provider]) => provider !== undefined)
    .map(([id]) => id as IntegrationProviderId);
}

export { stravaProvider };
