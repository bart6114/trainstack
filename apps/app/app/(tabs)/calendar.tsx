import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";

export default function CalendarScreen() {
  return (
    <View className="flex-1 bg-gray-50 items-center justify-center p-4">
      <Ionicons name="calendar-outline" size={64} color="#9ca3af" />
      <Text className="text-gray-900 font-semibold text-lg mt-4">
        Calendar View
      </Text>
      <Text className="text-gray-500 text-center mt-2">
        Coming in Phase 2 (P1)
      </Text>
      <Text className="text-gray-400 text-center mt-4 text-sm">
        This will show your activities in a calendar format with training load
        visualization.
      </Text>
    </View>
  );
}
