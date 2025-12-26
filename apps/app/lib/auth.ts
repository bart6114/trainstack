import { createAuthClient } from "better-auth/react";
import { expoClient } from "@better-auth/expo/client";
import Constants from "expo-constants";
import { Platform } from "react-native";

const API_URL =
  Constants.expoConfig?.extra?.apiUrl ||
  process.env.EXPO_PUBLIC_API_URL ||
  "http://localhost:3000";

// Platform-aware auth client configuration
const getAuthClient = () => {
  const baseConfig = {
    baseURL: API_URL,
  };

  if (Platform.OS === "web") {
    // Web: Use standard cookie-based auth with credentials
    return createAuthClient({
      ...baseConfig,
      fetchOptions: {
        credentials: "include" as RequestCredentials,
      },
    });
  }

  // Native: Use Expo-specific client with SecureStore
  const SecureStore = require("expo-secure-store");
  return createAuthClient({
    ...baseConfig,
    plugins: [
      expoClient({
        scheme: "trainstack",
        storagePrefix: "trainstack_auth",
        storage: SecureStore,
      }),
    ],
  });
};

export const authClient = getAuthClient();

export const { signIn, signUp, signOut, useSession, getSession } = authClient;

// Helper for Strava OAuth
export async function signInWithStrava() {
  return authClient.signIn.social({
    provider: "strava",
    callbackURL:
      Platform.OS === "web"
        ? `${API_URL}/api/auth/callback/strava`
        : "trainstack://auth/callback",
  });
}
