import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowRight } from "lucide-react-native";
import type { LocaleCode } from "@ohomed/contracts";
import { AnimatedSymbol } from "./AnimatedSymbol";
import { LanguageWheelPicker } from "./LanguageWheelPicker";
import { OhoMedLogo } from "./OhoMedLogo";
import { SageMeshBackground } from "./SageMeshBackground";
import { SAGE_THEME } from "../lib/theme";

const CONTINUE_LABELS: Record<LocaleCode, string> = {
  en: "Continue",
  hi: "आगे बढ़ें",
  or: "ଆଗକୁ ବଢ଼ନ୍ତୁ",
  ml: "തുടരുക",
  kn: "ಮುಂದುವರಿಸಿ",
  te: "కొనసాగించండి",
  ta: "தொடரவும்",
  mr: "पुढे जा",
};

interface OnboardingViewProps {
  locale: LocaleCode;
  onSelectLocale: (locale: LocaleCode) => void;
  onComplete: () => void;
}

export function OnboardingView({ locale, onSelectLocale, onComplete }: OnboardingViewProps) {
  return (
    <SageMeshBackground>
      <View style={styles.screen}>
        <View style={styles.topBar}>
          <OhoMedLogo size="sm" />
        </View>

        <View style={styles.center}>
          <AnimatedSymbol />
          <Text style={styles.title}>Choose your{"\n"}native language</Text>
          <LanguageWheelPicker value={locale} onChange={onSelectLocale} />
        </View>

        <View style={styles.bottom}>
          <Pressable
            onPress={onComplete}
            style={styles.continueBtn}
            accessibilityRole="button"
          >
            <View style={styles.btnRow}>
              <Text style={styles.continueText}>{CONTINUE_LABELS[locale]}</Text>
              <ArrowRight size={19} color="#FFFFFF" strokeWidth={2.2} />
            </View>
          </Pressable>
          <Text style={styles.hint}>Scroll or tap to focus a language</Text>
        </View>
      </View>
    </SageMeshBackground>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 26,
    justifyContent: "space-between",
  },
  topBar: { alignItems: "flex-start" },
  center: { alignItems: "center", gap: 20 },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: "800",
    color: SAGE_THEME.textPrimary,
    textAlign: "center",
    letterSpacing: -0.5,
  },
  bottom: { gap: 10, alignItems: "center" },
  continueBtn: {
    width: "100%",
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: SAGE_THEME.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  btnRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  continueText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
  hint: { fontSize: 13, color: SAGE_THEME.textSecondary },
});
