import { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { useActivities } from "../../hooks/useActivities";
import { activitiesApi } from "../../lib/api";
import { formatDuration, formatDistance, getActivityIcon } from "../../lib/format";
import { format } from "date-fns";
import type { ActivityListItem } from "@trainstack/types";

function ActivityCard({ activity }: { activity: ActivityListItem }) {
  const router = useRouter();

  return (
    <TouchableOpacity
      className="bg-white rounded-xl p-4 mb-3 shadow-sm border border-gray-100"
      onPress={() => router.push(`/(tabs)/activity/${activity.id}`)}
    >
      <View className="flex-row items-center mb-2">
        <View className="bg-primary-100 rounded-full p-2 mr-3">
          <Ionicons
            name={getActivityIcon(activity.type)}
            size={20}
            color="#0ea5e9"
          />
        </View>
        <View className="flex-1">
          <Text className="font-semibold text-gray-900" numberOfLines={1}>
            {activity.name}
          </Text>
          <Text className="text-gray-500 text-sm">
            {format(new Date(activity.startTime), "MMM d, yyyy 'at' h:mm a")}
          </Text>
        </View>
      </View>

      <View className="flex-row justify-between pt-2 border-t border-gray-100">
        <View className="items-center">
          <Text className="text-gray-500 text-xs">Distance</Text>
          <Text className="font-semibold text-gray-900">
            {formatDistance(activity.distance)}
          </Text>
        </View>
        <View className="items-center">
          <Text className="text-gray-500 text-xs">Time</Text>
          <Text className="font-semibold text-gray-900">
            {formatDuration(activity.movingTime ?? activity.elapsedTime)}
          </Text>
        </View>
        {activity.averageHeartrate && (
          <View className="items-center">
            <Text className="text-gray-500 text-xs">Avg HR</Text>
            <Text className="font-semibold text-gray-900">
              {Math.round(activity.averageHeartrate)} bpm
            </Text>
          </View>
        )}
        {activity.averagePower && (
          <View className="items-center">
            <Text className="text-gray-500 text-xs">Avg Power</Text>
            <Text className="font-semibold text-gray-900">
              {Math.round(activity.averagePower)} W
            </Text>
          </View>
        )}
      </View>

      {activity.trainingStressScore && (
        <View className="mt-2 pt-2 border-t border-gray-100">
          <Text className="text-gray-500 text-xs">
            TSS: {Math.round(activity.trainingStressScore)}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function ActivitiesScreen() {
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useActivities();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleSync = async () => {
    try {
      await activitiesApi.sync();
      await queryClient.invalidateQueries({ queryKey: ["activities"] });
    } catch (err) {
      console.error("Sync failed:", err);
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  if (error) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 p-4">
        <Ionicons name="alert-circle" size={48} color="#ef4444" />
        <Text className="text-gray-900 font-semibold mt-4">
          Failed to load activities
        </Text>
        <Text className="text-gray-500 text-center mt-2">
          {error instanceof Error ? error.message : "Unknown error"}
        </Text>
        <TouchableOpacity
          className="mt-4 bg-primary-500 px-6 py-3 rounded-lg"
          onPress={onRefresh}
        >
          <Text className="text-white font-semibold">Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const activities = data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <View className="flex-1 bg-gray-50">
      {activities.length === 0 ? (
        <View className="flex-1 items-center justify-center p-4">
          <Ionicons name="fitness-outline" size={64} color="#9ca3af" />
          <Text className="text-gray-900 font-semibold text-lg mt-4">
            No activities yet
          </Text>
          <Text className="text-gray-500 text-center mt-2">
            Connect Strava to sync your activities
          </Text>
          <TouchableOpacity
            className="mt-6 bg-primary-500 px-6 py-3 rounded-lg flex-row items-center"
            onPress={handleSync}
          >
            <Ionicons name="sync" size={20} color="white" />
            <Text className="text-white font-semibold ml-2">Sync Now</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={activities}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => <ActivityCard activity={item} />}
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#0ea5e9"
            />
          }
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator size="small" color="#0ea5e9" className="py-4" />
            ) : null
          }
        />
      )}
    </View>
  );
}
