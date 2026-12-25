import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { LANGUAGE_CAPABILITIES } from "@ohomed/contracts";
import { LanguagePill } from "../components/LanguagePill";
import { OhoMedLogo } from "../components/OhoMedLogo";
import { OnboardingView } from "../components/OnboardingView";
import { SageMeshBackground } from "../components/SageMeshBackground";
import { apiClient } from "../lib/api";
import { useScanSession } from "../lib/scanStore";
import { SAGE_THEME } from "../lib/theme";
import { filePickerAdapter } from "../platform/adapters";

const SAMPLE_OPTIONS = [
  { id: "sample_clear_otc", title: "Clear strip (FictiRelief 500)" },
  { id: "sample_lookalike_conflict", title: "Look-alike conflict (500 vs 850)" },
  { id: "sample_handwritten_rx", title: "Handwritten prescription" },
  { id: "sample_retired_label", title: "Retired label (Blocked)" },
];

function ScanOrbIcon() {
  return (
    <View style={styles.scanFrame}>
      <View style={[styles.corner, styles.tl]} />
      <View style={[styles.corner, styles.tr]} />
      <View style={[styles.corner, styles.bl]} />
      <View style={[styles.corner, styles.br]} />
      <View style={styles.scanLine} />
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    locale,
    setLocale,
    hasOnboarded,
    completeOnboarding,
    setActiveScan,
    setCameraMode,
    setPreviewLabel,
    setPreviewImageUri,
  } = useScanSession();

  const [busy, setBusy] = useState(false);
  const [samplesOpen, setSamplesOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isRtl = LANGUAGE_CAPABILITIES[locale].rtl;

  if (!hasOnboarded) {
    return (
      <OnboardingView
        locale={locale}
        onSelectLocale={setLocale}
        onComplete={completeOnboarding}
      />
    );
  }

  const openLiveCamera = () => {
    setError(null);
    setActiveScan(null);
    setPreviewLabel(null);
    setPreviewImageUri(null);
    setCameraMode(true);
    router.push("/scan");
  };

  const startSample = async (
    sampleId: string,
    source: "camera" | "upload" | "sample",
    label: string,
    imageUri?: string,
    imageDataUrl?: string
  ) => {
    setBusy(true);
    setError(null);
    setSamplesOpen(false);
    setCameraMode(false);
    try {
      const scan = await apiClient.createScan({
        source,
        sampleId,
        imageDataUrl,
        consentAccepted: true,
        locale,
      });
      setPreviewLabel(label);
      setPreviewImageUri(imageUri ?? null);
      setActiveScan(scan);
      router.push("/scan");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start scan.");
    } finally {
      setBusy(false);
    }
  };

  const handleUpload = async () => {
    const picked = await filePickerAdapter.pickImage();
    if (!picked) return;
    await startSample(
      "sample_clear_otc",
      "upload",
      `Uploaded: ${picked.fileName}`,
      picked.previewUrl,
      picked.dataUrl
    );
  };

  return (
    <SageMeshBackground>
      <View style={[styles.screen, isRtl && styles.rtl]}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <OhoMedLogo size="sm" />
          <LanguagePill />
        </View>

        {/* Centerpiece: Scan-first hero */}
        <View style={styles.center}>
          <Text style={styles.headline}>Understand{"\n"}your medicine.</Text>

          <Pressable
            onPress={openLiveCamera}
            style={styles.orbOuter}
            accessibilityRole="button"
            accessibilityLabel={t("scanMedicine")}
          >
            <View style={styles.orbInner}>
              <ScanOrbIcon />
            </View>
          </Pressable>

          <Text style={styles.orbTitle}>Point at any pack</Text>
          <Text style={styles.orbHint}>Hear verified facts in your language</Text>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
        </View>

        {/* Bottom action card */}
        <View style={styles.bottomArea}>
          <View style={styles.actionCard}>
            <Pressable
              disabled={busy}
              onPress={openLiveCamera}
              style={styles.primaryButton}
              accessibilityRole="button"
            >
              <Text style={styles.primaryButtonText}>{t("scanMedicine")}</Text>
            </Pressable>

            <Pressable
              disabled={busy}
              onPress={handleUpload}
              style={styles.uploadLink}
              accessibilityRole="button"
            >
              <Text style={styles.uploadLinkText}>{t("uploadPhoto")}</Text>
            </Pressable>
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>
              Always confirm doses with a doctor or pharmacist.
            </Text>
            <Pressable onPress={() => setSamplesOpen(true)} accessibilityRole="button">
              <Text style={styles.sampleTrigger}>{t("trySample")}</Text>
            </Pressable>
          </View>
        </View>
      </View>

      {/* Clean Sample Picker Modal */}
      <Modal
        visible={samplesOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setSamplesOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setSamplesOpen(false)}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{t("trySample")}</Text>
            {SAMPLE_OPTIONS.map((s) => (
              <Pressable
                key={s.id}
                disabled={busy}
                onPress={() => startSample(s.id, "sample", s.title)}
                style={styles.sampleRow}
              >
                <Text style={styles.sampleRowText}>{s.title}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Modal>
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
    paddingBottom: 20,
    justifyContent: "space-between",
  },
  rtl: { direction: "rtl" },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  headline: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    color: SAGE_THEME.textPrimary,
    textAlign: "center",
    letterSpacing: -0.6,
    marginBottom: 14,
  },
  orbOuter: {
    width: 146,
    height: 146,
    borderRadius: 73,
    backgroundColor: "rgba(255, 255, 255, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.75)",
  },
  orbInner: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: SAGE_THEME.surface,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#1F6B4C",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  scanFrame: {
    width: 34,
    height: 34,
    justifyContent: "center",
    alignItems: "center",
  },
  corner: {
    position: "absolute",
    width: 10,
    height: 10,
    borderColor: SAGE_THEME.primary,
  },
  tl: { top: 0, left: 0, borderTopWidth: 2.6, borderLeftWidth: 2.6, borderTopLeftRadius: 4 },
  tr: { top: 0, right: 0, borderTopWidth: 2.6, borderRightWidth: 2.6, borderTopRightRadius: 4 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 2.6, borderLeftWidth: 2.6, borderBottomLeftRadius: 4 },
  br: { bottom: 0, right: 0, borderBottomWidth: 2.6, borderRightWidth: 2.6, borderBottomRightRadius: 4 },
  scanLine: {
    width: 22,
    height: 2.4,
    borderRadius: 2,
    backgroundColor: SAGE_THEME.primary,
  },
  orbTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: SAGE_THEME.textPrimary,
    marginTop: 6,
  },
  orbHint: {
    fontSize: 15,
    color: SAGE_THEME.textSecondary,
  },
  errorText: {
    fontSize: 13,
    color: SAGE_THEME.danger,
    fontWeight: "600",
    textAlign: "center",
  },
  bottomArea: { gap: 12 },
  actionCard: {
    backgroundColor: SAGE_THEME.surface,
    borderRadius: 28,
    padding: 16,
    gap: 10,
    shadowColor: "#1C1A1B",
    shadowOpacity: 0.06,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  primaryButton: {
    minHeight: 56,
    backgroundColor: SAGE_THEME.primary,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryButtonText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" },
  uploadLink: {
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  uploadLinkText: { color: SAGE_THEME.amberText, fontSize: 16, fontWeight: "700" },
  footerRow: { alignItems: "center", gap: 6 },
  footerText: { fontSize: 12, color: SAGE_THEME.textSecondary, textAlign: "center" },
  sampleTrigger: { fontSize: 13, fontWeight: "700", color: SAGE_THEME.primary },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(28, 26, 27, 0.35)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  sheet: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: SAGE_THEME.surface,
    borderRadius: 22,
    padding: 18,
    gap: 8,
  },
  sheetTitle: { fontSize: 17, fontWeight: "700", color: SAGE_THEME.textPrimary, marginBottom: 4 },
  sampleRow: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: SAGE_THEME.bg,
    justifyContent: "center",
  },
  sampleRowText: { fontSize: 15, fontWeight: "600", color: SAGE_THEME.textPrimary },
});
