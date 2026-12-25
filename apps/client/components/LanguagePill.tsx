import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { ChevronDown } from "lucide-react-native";
import { LANGUAGE_CAPABILITIES, type LocaleCode } from "@ohomed/contracts";
import { useScanSession } from "../lib/scanStore";
import { SAGE_THEME } from "../lib/theme";

export function LanguagePill() {
  const { locale, setLocale } = useScanSession();
  const [open, setOpen] = useState(false);
  const current = LANGUAGE_CAPABILITIES[locale];

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={styles.pill}
        accessibilityRole="button"
        accessibilityLabel={`Language: ${current.englishName}`}
      >
        <View style={styles.pillRow}>
          <Text style={styles.pillText}>{current.nativeName}</Text>
          <ChevronDown size={15} color={SAGE_THEME.textPrimary} strokeWidth={2.2} />
        </View>
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>Choose language</Text>
            {(Object.keys(LANGUAGE_CAPABILITIES) as LocaleCode[]).map((code) => {
              const cap = LANGUAGE_CAPABILITIES[code];
              const selected = code === locale;
              return (
                <Pressable
                  key={code}
                  onPress={() => {
                    setLocale(code);
                    setOpen(false);
                  }}
                  style={[styles.option, selected && styles.optionSelected]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                    {cap.nativeName}
                  </Text>
                  <Text style={styles.optionMeta}>
                    {cap.services.playback ? "Voice + Text" : "Text only"}
                  </Text>
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: 21,
    backgroundColor: SAGE_THEME.surface,
    borderWidth: 1,
    borderColor: "rgba(28, 26, 27, 0.08)",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  pillRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  pillText: { fontSize: 14, fontWeight: "700", color: SAGE_THEME.textPrimary },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(28, 26, 27, 0.4)",
    justifyContent: "flex-end",
  },
  sheet: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    backgroundColor: SAGE_THEME.surface,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 8,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: SAGE_THEME.borderStrong,
    alignSelf: "center",
    marginBottom: 8,
  },
  sheetTitle: { fontSize: 18, fontWeight: "700", color: SAGE_THEME.textPrimary, marginBottom: 4 },
  option: {
    minHeight: 50,
    paddingHorizontal: 14,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: SAGE_THEME.bg,
  },
  optionSelected: { backgroundColor: SAGE_THEME.primarySoft },
  optionText: { fontSize: 16, fontWeight: "600", color: SAGE_THEME.textPrimary },
  optionTextSelected: { color: SAGE_THEME.primary, fontWeight: "700" },
  optionMeta: { fontSize: 12, color: SAGE_THEME.textSecondary },
});

