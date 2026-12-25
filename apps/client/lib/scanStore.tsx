import React, { createContext, useContext, useEffect, useState } from "react";
import type { LocaleCode, ScanStateResponse } from "@ohomed/contracts";
import { apiClient } from "./api";
import i18n from "./i18n";
import {
  cameraAdapter,
  lifecycleAdapter,
  playbackAdapter,
  voiceInputAdapter,
} from "../platform/adapters";

interface ScanContextValue {
  locale: LocaleCode;
  setLocale: (locale: LocaleCode) => void;
  hasOnboarded: boolean;
  completeOnboarding: () => void;
  activeScan: ScanStateResponse | null;
  setActiveScan: (scan: ScanStateResponse | null) => void;
  cameraMode: boolean;
  setCameraMode: (enabled: boolean) => void;
  previewLabel: string | null;
  setPreviewLabel: (label: string | null) => void;
  previewImageUri: string | null;
  setPreviewImageUri: (uri: string | null) => void;
  clearSession: () => Promise<void>;
}

const ScanContext = createContext<ScanContextValue | null>(null);

export function ScanProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>("en");
  const [hasOnboarded, setHasOnboarded] = useState(false);
  const [activeScan, setActiveScan] = useState<ScanStateResponse | null>(null);
  const [cameraMode, setCameraMode] = useState(false);
  const [previewLabel, setPreviewLabel] = useState<string | null>(null);
  const [previewImageUri, setPreviewImageUri] = useState<string | null>(null);

  const setLocale = (next: LocaleCode) => {
    playbackAdapter.stop();
    voiceInputAdapter.stopListening();
    setLocaleState(next);
    void i18n.changeLanguage(next);
  };

  const clearSession = async () => {
    playbackAdapter.stop();
    cameraAdapter.stopStream();
    voiceInputAdapter.stopListening();
    if (activeScan?.scanId) {
      try {
        await apiClient.revokeSession(activeScan.scanId);
      } catch {
        // Ignore network errors when clearing transient local state
      }
    }
    setActiveScan(null);
    setCameraMode(false);
    setPreviewLabel(null);
    setPreviewImageUri(null);
  };

  useEffect(() => {
    return lifecycleAdapter.onBackground(() => {
      playbackAdapter.stop();
      cameraAdapter.stopStream();
      voiceInputAdapter.stopListening();
    });
  }, []);

  return (
    <ScanContext.Provider
      value={{
        locale,
        setLocale,
        hasOnboarded,
        completeOnboarding: () => setHasOnboarded(true),
        activeScan,
        setActiveScan,
        cameraMode,
        setCameraMode,
        previewLabel,
        setPreviewLabel,
        previewImageUri,
        setPreviewImageUri,
        clearSession,
      }}
    >
      {children}
    </ScanContext.Provider>
  );
}

export function useScanSession(): ScanContextValue {
  const ctx = useContext(ScanContext);
  if (!ctx) throw new Error("useScanSession must be used within ScanProvider");
  return ctx;
}
