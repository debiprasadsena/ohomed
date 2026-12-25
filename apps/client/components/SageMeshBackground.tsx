import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import { SAGE_THEME } from "../lib/theme";

/**
 * Half-screen Sage Mesh background matching the OhoMed brand kit:
 * soft sage-mint-amber diffusion in the upper half fading into #FAF8F6.
 */
export function SageMeshBackground({ children }: { children: React.ReactNode }) {
  const webMeshStyle =
    Platform.OS === "web"
      ? ({
          backgroundImage: [
            "radial-gradient(ellipse 80% 50% at 15% 10%, rgba(123, 200, 164, 0.55) 0%, rgba(123, 200, 164, 0) 70%)",
            "radial-gradient(ellipse 70% 45% at 88% 8%, rgba(168, 201, 74, 0.35) 0%, rgba(168, 201, 74, 0) 68%)",
            "radial-gradient(ellipse 65% 40% at 78% 35%, rgba(43, 168, 160, 0.32) 0%, rgba(43, 168, 160, 0) 70%)",
            "linear-gradient(180deg, rgba(250, 248, 246, 0) 35%, #FAF8F6 62%)",
          ].join(", "),
        } as object)
      : null;

  return <View style={[styles.root, webMeshStyle]}>{children}</View>;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: SAGE_THEME.bg,
  },
});
