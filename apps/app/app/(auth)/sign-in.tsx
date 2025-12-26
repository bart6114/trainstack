import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { Link } from "expo-router";
import { signIn } from "../../lib/auth";

// Helper to convert auth errors to user-friendly messages
function getAuthErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "Unknown error";

  // Map common BetterAuth error messages to user-friendly ones
  if (message.includes("Invalid credentials") || message.includes("invalid_credentials")) {
    return "Incorrect email or password. Please try again.";
  }
  if (message.includes("User not found") || message.includes("user_not_found")) {
    return "No account found with this email. Please sign up first.";
  }
  if (message.includes("Too many requests") || message.includes("rate_limit")) {
    return "Too many login attempts. Please wait a moment and try again.";
  }
  if (message.includes("network") || message.includes("Network")) {
    return "Network error. Please check your connection and try again.";
  }

  return message;
}

export default function SignInScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const result = await signIn.email({ email, password });
      console.log("Sign-in result:", result);
      // Navigation is handled by RootLayoutNav when isAuthenticated changes
      if (result.error) {
        setError(getAuthErrorMessage(result.error));
      }
    } catch (err) {
      console.error("Sign-in error:", err);
      setError(getAuthErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const handleStravaSignIn = () => {
    Alert.alert(
      "Coming Soon",
      "Strava integration is coming soon! For now, please sign in with email and password.",
      [{ text: "OK" }]
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 bg-white"
    >
      <View className="flex-1 justify-center px-6">
        {/* Logo/Title */}
        <View className="items-center mb-10">
          <Text className="text-4xl font-bold text-primary-600">TrainStack</Text>
          <Text className="text-gray-500 mt-2">Training Analytics Platform</Text>
        </View>

        {/* Error Message */}
        {error && (
          <View className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4">
            <Text className="text-red-600 text-center">{error}</Text>
          </View>
        )}

        {/* Email Input */}
        <View className="mb-4">
          <Text className="text-gray-700 mb-2 font-medium">Email</Text>
          <TextInput
            className="border border-gray-300 rounded-lg px-4 py-3 text-base"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!isLoading}
          />
        </View>

        {/* Password Input */}
        <View className="mb-6">
          <Text className="text-gray-700 mb-2 font-medium">Password</Text>
          <TextInput
            className="border border-gray-300 rounded-lg px-4 py-3 text-base"
            placeholder="Your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            editable={!isLoading}
          />
        </View>

        {/* Sign In Button */}
        <TouchableOpacity
          className={`bg-primary-500 rounded-lg py-4 items-center ${
            isLoading ? "opacity-50" : ""
          }`}
          onPress={handleSignIn}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-semibold text-base">Sign In</Text>
          )}
        </TouchableOpacity>

        {/* Divider */}
        <View className="flex-row items-center my-6">
          <View className="flex-1 h-px bg-gray-300" />
          <Text className="mx-4 text-gray-500">or</Text>
          <View className="flex-1 h-px bg-gray-300" />
        </View>

        {/* Strava Sign In - Coming Soon */}
        <TouchableOpacity
          className="bg-gray-300 rounded-lg py-4 items-center"
          onPress={handleStravaSignIn}
        >
          <View className="flex-row items-center">
            <Text className="text-gray-600 font-semibold text-base">
              Continue with Strava
            </Text>
            <View className="ml-2 bg-orange-500 px-2 py-0.5 rounded">
              <Text className="text-white text-xs font-medium">Coming Soon</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Sign Up Link */}
        <View className="flex-row justify-center mt-6">
          <Text className="text-gray-600">Don't have an account? </Text>
          <Link href="/(auth)/sign-up" asChild>
            <TouchableOpacity>
              <Text className="text-primary-500 font-semibold">Sign Up</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
