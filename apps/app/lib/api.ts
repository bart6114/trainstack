import Constants from "expo-constants";
import { Platform } from "react-native";
import { getSession, signOut } from "./auth";
import type {
  PaginatedResponse,
  ActivityListItem,
  ActivityDetail,
  ActivityStreamsResponse,
  IntegrationStatus,
  AvailableProvider,
  AthleteProfileUpdate,
  ApiResponse,
} from "@trainstack/types";

const API_URL =
  Constants.expoConfig?.extra?.apiUrl ||
  process.env.EXPO_PUBLIC_API_URL ||
  "http://localhost:3000";

async function fetchWithAuth<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");

  // For native platforms, add Authorization header with session token
  // For web, cookies are sent automatically with credentials: 'include'
  if (Platform.OS !== "web") {
    const session = await getSession();
    const sessionData = session && "data" in session ? session.data : null;
    if (sessionData?.session?.token) {
      headers.set("Authorization", `Bearer ${sessionData.session.token}`);
    }
  }

  const response = await fetch(`${API_URL}/api/v1${endpoint}`, {
    ...options,
    headers,
    // Include cookies for web (cross-origin)
    credentials: "include",
  });

  if (!response.ok) {
    // Handle 401 Unauthorized - session expired or invalid
    if (response.status === 401) {
      // Sign out to clear invalid session and let navigation guard redirect to login
      await signOut().catch(() => {
        // Ignore signOut errors - we just want to clear local state
      });
      throw new Error("Session expired. Please sign in again.");
    }

    const error = await response.json().catch(() => ({ error: "Unknown error" }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// Activities API
export const activitiesApi = {
  list: (params?: {
    page?: number;
    limit?: number;
    type?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.limit) searchParams.set("limit", String(params.limit));
    if (params?.type) searchParams.set("type", params.type);
    if (params?.startDate) searchParams.set("startDate", params.startDate);
    if (params?.endDate) searchParams.set("endDate", params.endDate);

    const query = searchParams.toString();
    return fetchWithAuth<PaginatedResponse<ActivityListItem>>(
      `/activities${query ? `?${query}` : ""}`
    );
  },

  get: (id: number) =>
    fetchWithAuth<ApiResponse<ActivityDetail>>(`/activities/${id}`),

  getStreams: (id: number, types?: string[]) => {
    const query = types ? `?types=${types.join(",")}` : "";
    return fetchWithAuth<ApiResponse<ActivityStreamsResponse>>(
      `/activities/${id}/streams${query}`
    );
  },

  delete: (id: number) =>
    fetchWithAuth<{ message: string }>(`/activities/${id}`, {
      method: "DELETE",
    }),

  sync: () =>
    fetchWithAuth<{ message: string; data: { integrationsQueued: number } }>(
      "/activities/sync",
      { method: "POST" }
    ),
};

// Integrations API
export const integrationsApi = {
  list: () =>
    fetchWithAuth<ApiResponse<IntegrationStatus[]>>("/integrations"),

  getProviders: () =>
    fetchWithAuth<ApiResponse<AvailableProvider[]>>("/integrations/providers"),

  connect: (provider: string) =>
    fetchWithAuth<{ message: string; authUrl: string }>(
      `/integrations/${provider}/connect`,
      { method: "POST" }
    ),

  sync: (provider: string) =>
    fetchWithAuth<{ message: string }>(`/integrations/${provider}/sync`, {
      method: "POST",
    }),

  disconnect: (provider: string) =>
    fetchWithAuth<{ message: string }>(`/integrations/${provider}`, {
      method: "DELETE",
    }),

  getStatus: (provider: string) =>
    fetchWithAuth<ApiResponse<{ connected: boolean; status?: string }>>(
      `/integrations/${provider}/status`
    ),
};

// Users API
export const usersApi = {
  getProfile: () =>
    fetchWithAuth<
      ApiResponse<{ id: string; name: string; email: string; image?: string }>
    >("/users/me"),

  updateProfile: (data: { name?: string }) =>
    fetchWithAuth<{ message: string }>("/users/me", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  getAthleteProfile: () =>
    fetchWithAuth<ApiResponse<AthleteProfileUpdate | null>>(
      "/users/me/athlete-profile"
    ),

  updateAthleteProfile: (data: AthleteProfileUpdate) =>
    fetchWithAuth<{ message: string }>("/users/me/athlete-profile", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};
