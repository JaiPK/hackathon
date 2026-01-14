import { Stack } from "expo-router";
import { Pressable, Text, Alert } from "react-native";
import { useRouter } from "expo-router";
import { authAPI } from "../utils/apiClient";

export default function RootLayout() {
  const router = useRouter();

  const handleLogout = async () => {
    Alert.alert(
      "Logout",
      "Are you sure you want to logout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Logout",
          style: "destructive",
          onPress: async () => {
            await authAPI.logout();
            router.replace("/login");
          },
        },
      ]
    );
  };

  const headerRight = () => (
    <Pressable
      onPress={handleLogout}
      style={{
        paddingHorizontal: 16,
        paddingVertical: 8,
        marginRight: 8,
      }}
    >
      <Text style={{ color: "#d32f2f", fontSize: 14, fontWeight: "600" }}>
        Logout
      </Text>
    </Pressable>
  );

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: "#fff",
        },
        headerTintColor: "#1a1a1a",
        headerTitleStyle: {
          fontWeight: "600",
        },
      }}
    >
      <Stack.Screen
        name="onboarding"
        options={{
          title: "Welcome",
          headerShown: false
        }}
      />
      <Stack.Screen
        name="login"
        options={{
          title: "Login",
          headerShown: false
        }}
      />
      <Stack.Screen
        name="(tabs)"
        options={{
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="leaks"
        options={{
          title: "All Leaks",
          headerRight,
        }}
      />
    </Stack>
  );
}
