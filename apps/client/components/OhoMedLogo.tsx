import React from "react";
import { StyleSheet, Text } from "react-native";
import { SAGE_THEME } from "../lib/theme";

interface OhoMedLogoProps {
  size?: "sm" | "md";
  tone?: "dark" | "light";
}

/**
 * Single-color OhoMed wordmark for headers.
 */
export function OhoMedLogo({ size = "md", tone = "dark" }: OhoMedLogoProps) {
  return (
    <Text
      accessibilityLabel="OhoMed"
      style={[
        styles.wordmark,
        size === "sm" && styles.wordmarkSm,
        tone === "light" && styles.wordmarkLight,
      ]}
    >
      OhoMed
    </Text>
  );
}

const styles = StyleSheet.create({
  wordmark: {
    fontSize: 26,
    fontWeight: "800",
    color: SAGE_THEME.textPrimary,
    letterSpacing: -0.6,
  },
  wordmarkSm: { fontSize: 22 },
  wordmarkLight: { color: "#FFFFFF" },
});

