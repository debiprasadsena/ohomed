import React from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import "../lib/i18n";
import { ScanProvider } from "../lib/scanStore";
import { SAGE_THEME } from "../lib/theme";

export default function RootLayout() {
  return (
    <ScanProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: SAGE_THEME.bg },
          headerTintColor: SAGE_THEME.textPrimary,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: SAGE_THEME.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: "OhoMed", headerShown: false }} />
        <Stack.Screen name="scan" options={{ title: "Scan & Clarify", headerShown: false }} />
        <Stack.Screen name="help" options={{ title: "Language & Help" }} />
      </Stack>
    </ScanProvider>
  );
}
