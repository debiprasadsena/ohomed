import React from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { LANGUAGE_CAPABILITIES, type LocaleCode } from "@ohomed/contracts";
import { useScanSession } from "../lib/scanStore";
import { SAGE_THEME } from "../lib/theme";

export default function HelpScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const { locale, setLocale, clearSession } = useScanSession();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.heading}>{t("helpAndLanguage")}</Text>
      <Text style={styles.body}>
        Choose your interface and playback language. Changing language never changes medicine
        identity.
      </Text>

      <View style={styles.card}>
        {(Object.keys(LANGUAGE_CAPABILITIES) as LocaleCode[]).map((code) => {
          const cap = LANGUAGE_CAPABILITIES[code];
          const selected = locale === code;
          return (
            <Pressable
              key={code}
              onPress={() => setLocale(code)}
              style={[styles.langRow, selected && styles.langRowSelected]}
            >
              <Text style={styles.langName}>
                {cap.nativeName} ({cap.englishName})
              </Text>
              <Text style={styles.langMeta}>
                {cap.services.playback ? "Voice + Text" : "Text only"} · {cap.reviewStatus}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable
        onPress={() => void Linking.openURL("https://www.google.com/maps/search/pharmacy+near+me")}
        style={styles.primaryButton}
      >
        <Text style={styles.primaryButtonText}>{t("findPharmacist")}</Text>
      </Pressable>

      <Pressable
        onPress={async () => {
          await clearSession();
          router.replace("/");
        }}
        style={styles.ghostButton}
      >
        <Text style={styles.ghostButtonText}>Clear session & return home</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    maxWidth: 720,
    width: "100%",
    alignSelf: "center",
    gap: 14,
    backgroundColor: SAGE_THEME.bg,
  },
  heading: { fontSize: 24, fontWeight: "800", color: SAGE_THEME.textPrimary },
  body: { fontSize: 16, color: SAGE_THEME.textSecondary },
  card: { gap: 8 },
  langRow: {
    minHeight: 52,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SAGE_THEME.borderStrong,
    backgroundColor: SAGE_THEME.surface,
    justifyContent: "space-between",
    flexDirection: "row",
    alignItems: "center",
  },
  langRowSelected: { borderColor: SAGE_THEME.primary, backgroundColor: SAGE_THEME.primarySoft },
  langName: { fontSize: 16, fontWeight: "700", color: SAGE_THEME.textPrimary },
  langMeta: { fontSize: 13, color: SAGE_THEME.textSecondary },
  primaryButton: {
    minHeight: 52,
    backgroundColor: SAGE_THEME.primary,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  ghostButton: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SAGE_THEME.borderStrong,
    backgroundColor: SAGE_THEME.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  ghostButtonText: { color: SAGE_THEME.textSecondary, fontSize: 15, fontWeight: "600" },
});
