import { View, Text, ScrollView, ActivityIndicator } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { format } from "date-fns";
import { activitiesApi } from "../../../lib/api";
import { formatDuration, formatDistance, formatPace } from "../../../lib/format";

function StatBox({
  label,
  value,
  unit,
}: {
  label: string;
  value: string | number;
  unit?: string;
}) {
  return (
    <View className="bg-white rounded-lg p-4 flex-1 mx-1 items-center">
      <Text className="text-gray-500 text-xs uppercase">{label}</Text>
      <Text className="text-xl font-bold text-gray-900 mt-1">
        {value}
        {unit && <Text className="text-sm font-normal"> {unit}</Text>}
      </Text>
    </View>
  );
}

export default function ActivityDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const { data, isLoading, error } = useQuery({
    queryKey: ["activity", id],
    queryFn: () => activitiesApi.get(Number(id)),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50">
        <ActivityIndicator size="large" color="#0ea5e9" />
      </View>
    );
  }

  if (error || !data?.data) {
    return (
      <View className="flex-1 items-center justify-center bg-gray-50 p-4">
        <Ionicons name="alert-circle" size={48} color="#ef4444" />
        <Text className="text-gray-900 font-semibold mt-4">
          Failed to load activity
        </Text>
      </View>
    );
  }

  const activity = data.data;

  return (
    <ScrollView className="flex-1 bg-gray-50">
      {/* Header */}
      <View className="bg-white p-4 border-b border-gray-100">
        <Text className="text-2xl font-bold text-gray-900">{activity.name}</Text>
        <Text className="text-gray-500 mt-1">
          {format(new Date(activity.startTime), "EEEE, MMMM d, yyyy 'at' h:mm a")}
        </Text>
        {activity.description && (
          <Text className="text-gray-600 mt-2">{activity.description}</Text>
        )}
      </View>

      {/* Map Placeholder */}
      {activity.startLatlng && (
        <View className="h-48 bg-gray-200 items-center justify-center">
          <Ionicons name="map" size={48} color="#9ca3af" />
          <Text className="text-gray-500 mt-2">Map coming soon</Text>
        </View>
      )}

      {/* Main Stats */}
      <View className="p-4">
        <View className="flex-row mb-2">
          <StatBox label="Distance" value={formatDistance(activity.distance, 2)} />
          <StatBox
            label="Duration"
            value={formatDuration(activity.movingTime ?? activity.elapsedTime, true)}
          />
        </View>

        <View className="flex-row mb-2">
          <StatBox label="Pace" value={formatPace(activity.averageSpeed)} />
          <StatBox
            label="Elevation"
            value={activity.totalElevationGain?.toFixed(0) ?? "-"}
            unit="m"
          />
        </View>

        {/* Heart Rate */}
        {activity.averageHeartrate && (
          <View className="flex-row mb-2">
            <StatBox
              label="Avg HR"
              value={Math.round(activity.averageHeartrate)}
              unit="bpm"
            />
            <StatBox
              label="Max HR"
              value={activity.maxHeartrate ?? "-"}
              unit="bpm"
            />
          </View>
        )}

        {/* Power */}
        {activity.averagePower && (
          <View className="flex-row mb-2">
            <StatBox
              label="Avg Power"
              value={Math.round(activity.averagePower)}
              unit="W"
            />
            {activity.normalizedPower && (
              <StatBox
                label="NP"
                value={Math.round(activity.normalizedPower)}
                unit="W"
              />
            )}
          </View>
        )}

        {/* Training Metrics */}
        {(activity.trainingStressScore || activity.intensityFactor) && (
          <View className="flex-row mb-2">
            {activity.trainingStressScore && (
              <StatBox
                label="TSS"
                value={Math.round(activity.trainingStressScore)}
              />
            )}
            {activity.intensityFactor && (
              <StatBox
                label="IF"
                value={activity.intensityFactor.toFixed(2)}
              />
            )}
          </View>
        )}
      </View>

      {/* Zone Distribution Placeholder */}
      <View className="bg-white mx-4 mb-4 p-4 rounded-lg">
        <Text className="font-semibold text-gray-900 mb-4">
          Heart Rate Zones
        </Text>
        <View className="items-center justify-center py-8">
          <Ionicons name="bar-chart" size={48} color="#9ca3af" />
          <Text className="text-gray-500 mt-2">Charts coming soon</Text>
        </View>
      </View>

      {/* Splits Placeholder */}
      {activity.splits && activity.splits.length > 0 && (
        <View className="bg-white mx-4 mb-4 p-4 rounded-lg">
          <Text className="font-semibold text-gray-900 mb-4">Splits</Text>
          {activity.splits.map((split: { splitNumber: number; averageSpeed: number }, index: number) => (
            <View
              key={index}
              className="flex-row justify-between py-2 border-b border-gray-100"
            >
              <Text className="text-gray-600">Split {split.splitNumber}</Text>
              <Text className="text-gray-900 font-medium">
                {formatPace(split.averageSpeed)}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Device Info */}
      {activity.deviceName && (
        <View className="bg-white mx-4 mb-4 p-4 rounded-lg">
          <Text className="text-gray-500 text-sm">
            Recorded with {activity.deviceName}
          </Text>
        </View>
      )}

      <View className="h-8" />
    </ScrollView>
  );
}
