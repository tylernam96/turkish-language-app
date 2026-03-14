import { Stack } from "expo-router";
import React from "react";
import Colors from "@/constants/colors";

export default function ProgressLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: Colors.dark.bg },
        headerTintColor: Colors.dark.text,
        headerTitleStyle: { fontWeight: "700" as const },
        contentStyle: { backgroundColor: Colors.dark.bg },
      }}
    >
      <Stack.Screen name="index" options={{ title: "Progress" }} />
    </Stack>
  );
}
