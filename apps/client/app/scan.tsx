import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import { AudioLines, Camera, RotateCcw, Upload, X } from "lucide-react-native";
import { LanguagePill } from "../components/LanguagePill";
import { OhoMedLogo } from "../components/OhoMedLogo";
import { SageMeshBackground } from "../components/SageMeshBackground";
import { apiClient } from "../lib/api";
import { useScanSession } from "../lib/scanStore";
import { SAGE_THEME } from "../lib/theme";
import {
  cameraAdapter,
  filePickerAdapter,
  playbackAdapter,
  voiceInputAdapter,
} from "../platform/adapters";

function WaveformOrb({ active }: { active: boolean }) {
  return (
    <View style={[styles.orb, active && styles.orbActive]}>
      <AudioLines
        size={40}
        color={active ? SAGE_THEME.primary : SAGE_THEME.textPrimary}
        strokeWidth={2}
      />
    </View>
  );
}

export default function ScanScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const {
    activeScan,
    setActiveScan,
    cameraMode,
    setCameraMode,
    setPreviewLabel,
    previewImageUri,
    setPreviewImageUri,
    locale,
    clearSession,
  } = useScanSession();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const scanAnim = useRef(new Animated.Value(0)).current;
  const [busy, setBusy] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [listeningVoice, setListeningVoice] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [playbackNotice, setPlaybackNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!cameraMode || activeScan) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scanAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
        Animated.timing(scanAnim, { toValue: 0, duration: 1500, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [cameraMode, activeScan, scanAnim]);

  useEffect(() => {
    if (!cameraMode || activeScan) return;
    let cancelled = false;
    setCameraError(null);

    if (!cameraAdapter.isSupported()) {
      setCameraError("Camera unavailable here. Upload a photo instead.");
      return;
    }

    cameraAdapter.startStream(videoRef.current).catch(() => {
      if (!cancelled) {
        setCameraError("Camera permission declined. Upload a photo instead.");
      }
    });

    return () => {
      cancelled = true;
      cameraAdapter.stopStream();
    };
  }, [cameraMode, activeScan]);

  const startFromCapture = async (
    source: "camera" | "upload",
    label: string,
    previewUrl: string,
    dataUrl?: string
  ) => {
    setBusy(true);
    setPlaybackNotice(null);
    cameraAdapter.stopStream();
    try {
      const scan = await apiClient.createScan({
        source,
        sampleId: "sample_clear_otc",
        imageDataUrl: dataUrl,
        consentAccepted: true,
        locale,
      });
      setCameraMode(false);
      setPreviewLabel(label);
      setPreviewImageUri(previewUrl);
      setActiveScan(scan);
    } finally {
      setBusy(false);
    }
  };

  const handleCaptureFrame = async () => {
    const frame = cameraAdapter.captureFrame(videoRef.current);
    if (!frame) {
      setCameraError("Hold steady or upload a photo instead.");
      return;
    }
    await startFromCapture("camera", `Captured: ${frame.fileName}`, frame.previewUrl, frame.dataUrl);
  };

  const handleUploadFallback = async () => {
    const picked = await filePickerAdapter.pickImage();
    if (!picked) return;
    await startFromCapture("upload", `Uploaded: ${picked.fileName}`, picked.previewUrl, picked.dataUrl);
  };

  const handleRestart = async () => {
    setIsSpeaking(false);
    await clearSession();
    router.replace("/");
  };

  const submitAnswer = async (answerValue: string, cantTell = false) => {
    if (!activeScan?.question) return;
    setBusy(true);
    setPlaybackNotice(null);
    voiceInputAdapter.stopListening();
    setListeningVoice(false);
    try {
      const updated = await apiClient.submitAnswer(activeScan.scanId, {
        questionId: activeScan.question.id,
        revision: activeScan.question.revision,
        answerValue,
        cantTell,
      });
      setActiveScan(updated);
    } finally {
      setBusy(false);
    }
  };

  const handleVoiceAnswer = () => {
    if (listeningVoice) {
      voiceInputAdapter.stopListening();
      setListeningVoice(false);
      return;
    }
    setVoiceTranscript(null);
    setListeningVoice(true);
    voiceInputAdapter.startListening(
      locale,
      (transcript) => {
        setListeningVoice(false);
        setVoiceTranscript(transcript);
      },
      (errMsg) => {
        setListeningVoice(false);
        setPlaybackNotice(errMsg);
      }
    );
  };

  const toggleSpeak = async (speed: "normal" | "slower" = "normal") => {
    if (!activeScan) return;
    if (isSpeaking && speed === "normal") {
      playbackAdapter.stop();
      setIsSpeaking(false);
      return;
    }
    setPlaybackNotice(null);
    const section =
      activeScan.status === "unresolved"
        ? "help"
        : activeScan.personalPrescription?.verificationState === "simulated_verified"
          ? "personal_prescription"
          : activeScan.nonPrescription?.applicable
            ? "non_prescription"
            : "product";
    try {
      const res = await apiClient.requestPlayback(activeScan.scanId, {
        scanId: activeScan.scanId,
        locale,
        speed,
        section,
        confirmedPrivatePlayback: section === "personal_prescription",
      });
      if (!res.allowed || !res.textToSpeak) {
        setPlaybackNotice(res.reasonIfUnavailable ?? "Audio playback unavailable.");
        return;
      }
      setIsSpeaking(true);
      if (res.audioBase64 && playbackAdapter.playBase64Audio) {
        playbackAdapter.playBase64Audio(res.audioBase64, speed);
      } else {
        playbackAdapter.speak(res.textToSpeak, res.locale, speed);
      }
    } catch (err) {
      setIsSpeaking(false);
      setPlaybackNotice(err instanceof Error ? err.message : "Audio playback unavailable.");
    }
  };

  if (cameraMode && !activeScan) {
    const scanLineTranslate = scanAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [16, 340],
    });

    const cutoutShadowStyle =
      Platform.OS === "web"
        ? ({ boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.58)" } as object)
        : null;

    return (
      <View style={styles.fullCameraRoot}>
        {Platform.OS === "web" && !cameraError
          ? React.createElement("video", {
              ref: videoRef,
              playsInline: true,
              muted: true,
              style: {
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
              },
            })
          : null}

        <View style={styles.cameraOverlay}>
          <View style={styles.cameraTopBar}>
            <OhoMedLogo size="sm" tone="light" />
            <LanguagePill />
          </View>

          <View style={styles.focusZoneWrapper}>
            <View style={[styles.focusZone, cutoutShadowStyle]}>
              {!cameraError ? (
                <Animated.View
                  style={[styles.scanBeam, { transform: [{ translateY: scanLineTranslate }] }]}
                />
              ) : null}
            </View>
            <Text style={styles.focusHint}>
              {cameraError ?? "Align the medicine pack inside the frame"}
            </Text>
          </View>

          <View style={styles.cameraBottomBar}>
            <Pressable
              onPress={handleRestart}
              style={styles.circleBtn}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
            >
              <X size={20} color={SAGE_THEME.textPrimary} strokeWidth={2.2} />
            </Pressable>

            {!cameraError ? (
              <Pressable
                disabled={busy}
                onPress={handleCaptureFrame}
                style={styles.speakBtn}
                accessibilityRole="button"
              >
                <View style={styles.btnRow}>
                  <Camera size={19} color="#FFFFFF" strokeWidth={2.2} />
                  <Text style={styles.speakBtnText}>Capture pack</Text>
                </View>
              </Pressable>
            ) : (
              <Pressable
                disabled={busy}
                onPress={handleUploadFallback}
                style={styles.speakBtn}
                accessibilityRole="button"
              >
                <View style={styles.btnRow}>
                  <Upload size={19} color="#FFFFFF" strokeWidth={2.2} />
                  <Text style={styles.speakBtnText}>{t("uploadPhoto")}</Text>
                </View>
              </Pressable>
            )}

            <Pressable
              disabled={busy}
              onPress={handleUploadFallback}
              style={styles.circleBtn}
              accessibilityRole="button"
              accessibilityLabel={t("uploadPhoto")}
            >
              <Upload size={20} color={SAGE_THEME.textPrimary} strokeWidth={2.2} />
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  return (
    <SageMeshBackground>
      <ScrollView contentContainerStyle={styles.screen}>
        <View style={styles.topBar}>
          <OhoMedLogo size="sm" />
          <LanguagePill />
        </View>

        {!activeScan ? (
          <View style={styles.centerBlock}>
            <Text style={styles.heroTitle}>No active scan</Text>
            <Pressable onPress={() => router.replace("/")} style={styles.primaryPill}>
              <Text style={styles.primaryPillText}>{t("backHome")}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.orbSection}>
              <WaveformOrb active={isSpeaking} />
              <Text style={styles.orbStatus}>
                {isSpeaking
                  ? "Oho is speaking"
                  : activeScan.status === "needs_clarification"
                    ? "Confirm one detail"
                    : activeScan.status === "unresolved"
                      ? "Check with a pharmacist"
                      : "Verified result"}
              </Text>
              <Text style={styles.heroTitle}>
                {activeScan.status === "needs_clarification"
                  ? "Look at your pack."
                  : activeScan.status === "unresolved"
                    ? "I cannot confirm this."
                    : "Here is what I found."}
              </Text>
            </View>

            {previewImageUri ? (
              <Image
                source={{ uri: previewImageUri }}
                style={styles.thumb}
                resizeMode="contain"
                accessibilityLabel="Pack preview"
              />
            ) : null}

            {activeScan.status === "needs_clarification" && activeScan.question ? (
              <View style={styles.card}>
                <Text style={styles.cardBody}>{activeScan.question.prompt}</Text>
                <View style={styles.gap8}>
                  {activeScan.question.options.map((opt) => (
                    <Pressable
                      key={opt.id}
                      disabled={busy}
                      onPress={() => submitAnswer(opt.value, false)}
                      style={styles.primaryPill}
                      accessibilityRole="button"
                    >
                      <Text style={styles.primaryPillText}>{opt.label}</Text>
                    </Pressable>
                  ))}
                  {voiceInputAdapter.isSupported() ? (
                    <Pressable onPress={handleVoiceAnswer} style={styles.softPill}>
                      <Text style={styles.softPillText}>
                        {listeningVoice ? "Listening..." : "Speak answer"}
                      </Text>
                    </Pressable>
                  ) : null}
                  {voiceTranscript ? (
                    <Pressable
                      onPress={() => submitAnswer(voiceTranscript, false)}
                      style={styles.softPill}
                    >
                      <Text style={styles.softPillText}>Use “{voiceTranscript}”</Text>
                    </Pressable>
                  ) : null}
                  {activeScan.question.allowCantTell ? (
                    <Pressable
                      disabled={busy}
                      onPress={() => submitAnswer("cant_tell", true)}
                      style={styles.amberLink}
                    >
                      <Text style={styles.amberLinkText}>{t("cantTell")}</Text>
                    </Pressable>
                  ) : null}
                </View>
              </View>
            ) : null}

            {activeScan.status === "unresolved" && activeScan.uncertainty ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>
                  {activeScan.uncertainty.missingOrConflictingField}
                </Text>
                <Text style={styles.cardBody}>{activeScan.uncertainty.explanation}</Text>
                <View style={styles.divider} />
                <Text style={styles.precautionText}>{activeScan.uncertainty.nextUsefulAction}</Text>
                {activeScan.uncertainty.offerPharmacistHelp ? (
                  <Pressable
                    onPress={() =>
                      void Linking.openURL("https://www.google.com/maps/search/pharmacy+near+me")
                    }
                    style={styles.amberLink}
                  >
                    <Text style={styles.amberLinkText}>{t("findPharmacist")}</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {activeScan.status === "identified" && activeScan.product ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>{activeScan.product.brandName}</Text>

                {activeScan.personalPrescription?.verificationState === "simulated_verified" ? (
                  <>
                    <View style={styles.kvRow}>
                      <Text style={styles.kvKey}>Dose</Text>
                      <Text style={styles.kvVal}>
                        {activeScan.personalPrescription.dose ?? "—"}
                      </Text>
                    </View>
                    <View style={styles.kvRow}>
                      <Text style={styles.kvKey}>How often</Text>
                      <Text style={styles.kvVal}>
                        {activeScan.personalPrescription.frequency} ·{" "}
                        {activeScan.personalPrescription.timing}
                      </Text>
                    </View>
                    <View style={styles.kvRow}>
                      <Text style={styles.kvKey}>Duration</Text>
                      <Text style={styles.kvVal}>
                        {activeScan.personalPrescription.duration}
                      </Text>
                    </View>
                    <View style={styles.kvRow}>
                      <Text style={styles.kvKey}>Review</Text>
                      <Text style={styles.kvVal}>Simulated demo review</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <View style={styles.kvRow}>
                      <Text style={styles.kvKey}>Ingredient</Text>
                      <Text style={styles.kvVal}>
                        {activeScan.product.genericIngredients
                          .map((i) => `${i.name} ${i.strength}`)
                          .join(", ")}
                      </Text>
                    </View>
                    {activeScan.nonPrescription?.applicable ? (
                      <>
                        <View style={styles.kvRow}>
                          <Text style={styles.kvKey}>Directions</Text>
                          <Text style={styles.kvVal}>{activeScan.nonPrescription.directions}</Text>
                        </View>
                        <View style={styles.kvRow}>
                          <Text style={styles.kvKey}>Limit</Text>
                          <Text style={styles.kvVal}>
                            {activeScan.nonPrescription.durationLimit}
                          </Text>
                        </View>
                      </>
                    ) : null}
                    <View style={styles.kvRow}>
                      <Text style={styles.kvKey}>Source</Text>
                      <Text style={styles.kvVal}>
                        {activeScan.learn?.sourceReference ?? activeScan.product.sourceRevision}
                      </Text>
                    </View>
                  </>
                )}

                {activeScan.learn?.precautions?.[0] ? (
                  <>
                    <View style={styles.divider} />
                    <Text style={styles.precautionText}>{activeScan.learn.precautions[0]}</Text>
                  </>
                ) : null}

                {activeScan.personalPrescription?.verificationState === "not_supplied" ? (
                  <Pressable
                    disabled={busy}
                    onPress={async () => {
                      const picked = await filePickerAdapter.pickImage();
                      if (!picked) return;
                      setBusy(true);
                      try {
                        const updated = await apiClient.attachPrescription(activeScan.scanId, {
                          revision: activeScan.revision,
                          prescriptionDataUrl: picked.dataUrl,
                          prescriptionSampleId: "rx-unreadable",
                        });
                        setActiveScan(updated);
                      } finally {
                        setBusy(false);
                      }
                    }}
                    style={styles.amberLink}
                  >
                    <Text style={styles.amberLinkText}>Add my prescription</Text>
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {playbackNotice ? <Text style={styles.amberText}>{playbackNotice}</Text> : null}

            {/* Bottom minimal control bar matching Image 3 */}
            <View style={styles.bottomBar}>
              <Pressable
                onPress={handleRestart}
                style={styles.circleBtn}
                accessibilityRole="button"
                accessibilityLabel="Close and start over"
              >
                <X size={20} color={SAGE_THEME.textPrimary} strokeWidth={2.2} />
              </Pressable>

              <Pressable
                onPress={() => toggleSpeak("normal")}
                style={styles.speakBtn}
                accessibilityRole="button"
              >
                <Text style={styles.speakBtnText}>
                  {isSpeaking ? "Stop speaking" : t("listen")}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => toggleSpeak("slower")}
                style={styles.circleBtn}
                accessibilityRole="button"
                accessibilityLabel="Listen slower"
              >
                <RotateCcw size={19} color={SAGE_THEME.textPrimary} strokeWidth={2.2} />
              </Pressable>
            </View>

            <Text style={styles.footerText}>
              {activeScan.personalPrescription?.verificationState === "simulated_verified"
                ? "Simulated prescription review (demo only)."
                : "General information, not a prescription."}
            </Text>
          </>
        )}
      </ScrollView>
    </SageMeshBackground>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 24,
    justifyContent: "space-between",
    gap: 14,
  },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  centerBlock: { flex: 1, justifyContent: "center", alignItems: "center", gap: 16 },
  orbSection: { alignItems: "center", gap: 8, marginTop: 4 },
  orb: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: SAGE_THEME.surface,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#1F6B4C",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  orbActive: { borderWidth: 2, borderColor: SAGE_THEME.primary },
  btnRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  orbStatus: { fontSize: 14, fontWeight: "600", color: SAGE_THEME.textSecondary, marginTop: 4 },
  heroTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: SAGE_THEME.textPrimary,
    textAlign: "center",
    letterSpacing: -0.4,
  },
  thumb: { width: "100%", height: 110, borderRadius: 14, backgroundColor: SAGE_THEME.surfaceMuted },
  fullCameraRoot: {
    flex: 1,
    backgroundColor: "#000000",
    position: "relative",
    overflow: "hidden",
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 30,
  },
  cameraTopBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    maxWidth: 520,
    width: "100%",
    alignSelf: "center",
    zIndex: 2,
  },
  focusZoneWrapper: {
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  focusZone: {
    width: 300,
    height: 360,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "rgba(255, 255, 255, 0.9)",
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    overflow: "hidden",
  },
  scanBeam: {
    height: 3,
    width: "88%",
    alignSelf: "center",
    borderRadius: 2,
    backgroundColor: "#FFFFFF",
    shadowColor: "#FFFFFF",
    shadowOpacity: 0.95,
    shadowRadius: 10,
  },
  focusHint: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
  },
  cameraBottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  uploadIcon: {
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  uploadArrowHead: {
    width: 8,
    height: 8,
    borderTopWidth: 2.2,
    borderLeftWidth: 2.2,
    borderColor: SAGE_THEME.textPrimary,
    transform: [{ rotate: "45deg" }],
    marginBottom: -5,
  },
  uploadArrowStem: {
    width: 2.2,
    height: 9,
    backgroundColor: SAGE_THEME.textPrimary,
    borderRadius: 1,
  },
  uploadTray: {
    width: 16,
    height: 5,
    borderBottomWidth: 2.2,
    borderLeftWidth: 2.2,
    borderRightWidth: 2.2,
    borderColor: SAGE_THEME.textPrimary,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    marginTop: 2,
  },
  cameraFrame: {
    width: "100%",
    height: 260,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: "#1C1A1B",
  },
  card: {
    width: "100%",
    backgroundColor: SAGE_THEME.surface,
    borderRadius: 24,
    padding: 20,
    gap: 12,
    shadowColor: "#1C1A1B",
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  cardTitle: { fontSize: 19, fontWeight: "800", color: SAGE_THEME.textPrimary },
  cardBody: { fontSize: 16, color: SAGE_THEME.textPrimary, lineHeight: 22 },
  kvRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  kvKey: { fontSize: 15, color: SAGE_THEME.textSecondary, flex: 1 },
  kvVal: { fontSize: 15, fontWeight: "700", color: SAGE_THEME.textPrimary, flex: 2, textAlign: "right" },
  divider: { height: 1, backgroundColor: SAGE_THEME.border, marginVertical: 2 },
  precautionText: { fontSize: 14, color: SAGE_THEME.textSecondary, lineHeight: 20 },
  gap8: { gap: 8 },
  primaryPill: {
    minHeight: 52,
    backgroundColor: SAGE_THEME.primary,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    width: "100%",
  },
  primaryPillText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  softPill: {
    minHeight: 48,
    backgroundColor: SAGE_THEME.primarySoft,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
  },
  softPillText: { color: SAGE_THEME.primary, fontSize: 15, fontWeight: "700" },
  amberLink: { minHeight: 42, justifyContent: "center", alignItems: "center" },
  amberLinkText: { color: SAGE_THEME.amberText, fontSize: 15, fontWeight: "700" },
  amberText: { color: SAGE_THEME.amberText, fontSize: 14, fontWeight: "600", textAlign: "center" },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    marginTop: 4,
  },
  circleBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: SAGE_THEME.surface,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  circleBtnText: { fontSize: 18, fontWeight: "700", color: SAGE_THEME.textPrimary },
  speakBtn: {
    minHeight: 54,
    minWidth: 180,
    paddingHorizontal: 28,
    borderRadius: 27,
    backgroundColor: SAGE_THEME.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  speakBtnText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  footerText: { fontSize: 12, color: SAGE_THEME.textSecondary, textAlign: "center" },
});
