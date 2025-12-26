import { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { signOut } from "../../lib/auth";
import { useAuth } from "../../contexts/SessionContext";
import { integrationsApi, usersApi } from "../../lib/api";
import type { IntegrationStatus, AvailableProvider } from "@trainstack/types";

function SettingRow({
  icon,
  label,
  value,
  onPress,
  showChevron = true,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  showChevron?: boolean;
}) {
  return (
    <TouchableOpacity
      className="flex-row items-center py-4 px-4 bg-white border-b border-gray-100"
      onPress={onPress}
      disabled={!onPress}
    >
      <Ionicons name={icon} size={22} color="#6b7280" />
      <Text className="flex-1 ml-3 text-gray-900">{label}</Text>
      {value && <Text className="text-gray-500 mr-2">{value}</Text>}
      {showChevron && onPress && (
        <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
      )}
    </TouchableOpacity>
  );
}

function IntegrationRow({
  provider,
  connected,
  onConnect,
  onDisconnect,
}: {
  provider: { id: string; displayName: string };
  connected: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}) {
  return (
    <View className="flex-row items-center py-4 px-4 bg-white border-b border-gray-100">
      <Ionicons
        name={provider.id === "strava" ? "bicycle" : "fitness"}
        size={22}
        color={connected ? "#f97316" : "#9ca3af"}
      />
      <Text className="flex-1 ml-3 text-gray-900">{provider.displayName}</Text>
      {connected ? (
        <TouchableOpacity
          className="px-4 py-2 rounded-lg bg-gray-100"
          onPress={onDisconnect}
        >
          <Text className="text-gray-700">Disconnect</Text>
        </TouchableOpacity>
      ) : (
        <View className="flex-row items-center">
          <View className="bg-orange-100 px-3 py-1.5 rounded-lg mr-2">
            <Text className="text-orange-600 text-sm font-medium">Coming Soon</Text>
          </View>
          <TouchableOpacity
            className="px-4 py-2 rounded-lg bg-gray-200"
            onPress={onConnect}
          >
            <Text className="text-gray-500">Connect</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

export default function ProfileScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const { data: integrations } = useQuery({
    queryKey: ["integrations"],
    queryFn: () => integrationsApi.list(),
  });

  const { data: providers } = useQuery({
    queryKey: ["providers"],
    queryFn: () => integrationsApi.getProviders(),
  });

  const disconnectMutation = useMutation({
    mutationFn: (provider: string) => integrationsApi.disconnect(provider),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["integrations"] });
      queryClient.invalidateQueries({ queryKey: ["providers"] });
    },
  });

  const handleSignOut = async () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          setIsSigningOut(true);
          try {
            await signOut();
            router.replace("/(auth)/sign-in");
          } catch (err) {
            console.error("Sign out failed:", err);
          } finally {
            setIsSigningOut(false);
          }
        },
      },
    ]);
  };

  const handleConnect = (provider: string) => {
    const providerName = provider.charAt(0).toUpperCase() + provider.slice(1);
    Alert.alert(
      `${providerName} Integration`,
      `${providerName} integration is coming soon! We're working on connecting your ${providerName} account to automatically sync your activities.`,
      [{ text: "OK" }]
    );
  };

  const handleDisconnect = (provider: string) => {
    Alert.alert(
      "Disconnect",
      `Are you sure you want to disconnect ${provider}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Disconnect",
          style: "destructive",
          onPress: () => disconnectMutation.mutate(provider),
        },
      ]
    );
  };

  const connectedProviders = new Set(
    integrations?.data
      ?.filter((i: IntegrationStatus) => i.status === "active")
      .map((i: IntegrationStatus) => i.provider) ?? []
  );

  return (
    <ScrollView className="flex-1 bg-gray-50">
      {/* User Info */}
      <View className="bg-white p-6 items-center border-b border-gray-100">
        <View className="w-20 h-20 bg-primary-100 rounded-full items-center justify-center">
          <Ionicons name="person" size={40} color="#0ea5e9" />
        </View>
        <Text className="text-xl font-semibold text-gray-900 mt-4">
          {user?.name ?? "Athlete"}
        </Text>
        <Text className="text-gray-500">{user?.email}</Text>
      </View>

      {/* Integrations */}
      <View className="mt-6">
        <Text className="px-4 py-2 text-gray-500 text-sm font-medium uppercase">
          Connected Services
        </Text>
        {providers?.data?.map((provider: AvailableProvider) => (
          <IntegrationRow
            key={provider.id}
            provider={provider}
            connected={connectedProviders.has(provider.id)}
            onConnect={() => handleConnect(provider.id)}
            onDisconnect={() => handleDisconnect(provider.id)}
          />
        ))}
      </View>

      {/* Training Settings */}
      <View className="mt-6">
        <Text className="px-4 py-2 text-gray-500 text-sm font-medium uppercase">
          Training Settings
        </Text>
        <SettingRow
          icon="speedometer"
          label="FTP / Threshold Power"
          value="Not set"
          onPress={() => {
            // TODO: Navigate to FTP settings
          }}
        />
        <SettingRow
          icon="heart"
          label="Heart Rate Zones"
          value="Default"
          onPress={() => {
            // TODO: Navigate to HR zone settings
          }}
        />
        <SettingRow
          icon="walk"
          label="Pace Zones"
          value="Default"
          onPress={() => {
            // TODO: Navigate to pace zone settings
          }}
        />
      </View>

      {/* Account */}
      <View className="mt-6">
        <Text className="px-4 py-2 text-gray-500 text-sm font-medium uppercase">
          Account
        </Text>
        <SettingRow
          icon="person-circle"
          label="Edit Profile"
          onPress={() => {
            // TODO: Navigate to edit profile
          }}
        />
        <SettingRow
          icon="notifications"
          label="Notifications"
          onPress={() => {
            // TODO: Navigate to notification settings
          }}
        />
      </View>

      {/* Sign Out */}
      <View className="mt-6 mb-8">
        <TouchableOpacity
          className="flex-row items-center justify-center py-4 mx-4 bg-white rounded-lg border border-red-200"
          onPress={handleSignOut}
          disabled={isSigningOut}
        >
          {isSigningOut ? (
            <ActivityIndicator color="#ef4444" />
          ) : (
            <>
              <Ionicons name="log-out" size={22} color="#ef4444" />
              <Text className="ml-2 text-red-500 font-medium">Sign Out</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* App Info */}
      <View className="items-center pb-8">
        <Text className="text-gray-400 text-sm">TrainStack v1.0.0</Text>
      </View>
    </ScrollView>
  );
}
