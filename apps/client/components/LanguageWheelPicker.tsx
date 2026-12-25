import React, { useRef } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { LANGUAGE_CAPABILITIES, type LocaleCode } from "@ohomed/contracts";
import { SAGE_THEME } from "../lib/theme";

const ITEM_HEIGHT = 60;
const VISIBLE_HEIGHT = ITEM_HEIGHT * 3; // 180px: 1 focused item in center + blended top/bottom

interface LanguageWheelPickerProps {
  value: LocaleCode;
  onChange: (locale: LocaleCode) => void;
}

export function LanguageWheelPicker({ value, onChange }: LanguageWheelPickerProps) {
  const scrollRef = useRef<ScrollView | null>(null);
  const locales = Object.keys(LANGUAGE_CAPABILITIES) as LocaleCode[];
  const activeIndex = Math.max(0, locales.indexOf(value));

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    const idx = Math.round(y / ITEM_HEIGHT);
    const clamped = Math.max(0, Math.min(locales.length - 1, idx));
    const next = locales[clamped];
    if (next && next !== value) {
      onChange(next);
    }
  };

  const selectByIndex = (idx: number) => {
    const next = locales[idx];
    if (next) {
      onChange(next);
      scrollRef.current?.scrollTo({ y: idx * ITEM_HEIGHT, animated: true });
    }
  };

  const topBlurStyle =
    Platform.OS === "web"
      ? ({
          background:
            "linear-gradient(180deg, rgba(250,248,246,0.92) 10%, rgba(250,248,246,0.45) 65%, rgba(250,248,246,0) 100%)",
          backdropFilter: "blur(3px)",
          WebkitBackdropFilter: "blur(3px)",
        } as object)
      : null;

  const bottomBlurStyle =
    Platform.OS === "web"
      ? ({
          background:
            "linear-gradient(0deg, rgba(250,248,246,0.95) 10%, rgba(250,248,246,0.5) 65%, rgba(250,248,246,0) 100%)",
          backdropFilter: "blur(3px)",
          WebkitBackdropFilter: "blur(3px)",
        } as object)
      : null;

  return (
    <View style={styles.wrapper}>
      {/* Focused center band */}
      <View style={styles.focusBand} pointerEvents="none" />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        contentOffset={{ x: 0, y: activeIndex * ITEM_HEIGHT }}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
        contentContainerStyle={styles.scrollContent}
      >
        {locales.map((code, idx) => {
          const cap = LANGUAGE_CAPABILITIES[code];
          const focused = code === value;
          return (
            <Pressable
              key={code}
              onPress={() => selectByIndex(idx)}
              style={styles.item}
              accessibilityRole="button"
              accessibilityState={{ selected: focused }}
            >
              <Text style={[styles.itemText, focused && styles.itemTextFocused]}>
                {cap.nativeName}
              </Text>
              {focused ? <Text style={styles.itemSub}>{cap.englishName}</Text> : null}
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Top & bottom blended blur fade */}
      <View style={[styles.fadeTop, topBlurStyle]} pointerEvents="none" />
      <View style={[styles.fadeBottom, bottomBlurStyle]} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    maxWidth: 320,
    height: VISIBLE_HEIGHT,
    position: "relative",
    overflow: "hidden",
    alignSelf: "center",
  },
  scrollContent: {
    paddingVertical: ITEM_HEIGHT,
  },
  focusBand: {
    position: "absolute",
    top: ITEM_HEIGHT,
    left: 12,
    right: 12,
    height: ITEM_HEIGHT,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(31, 107, 76, 0.16)",
  },
  item: {
    height: ITEM_HEIGHT,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  itemText: {
    fontSize: 19,
    fontWeight: "600",
    color: SAGE_THEME.textSecondary,
    opacity: 0.55,
  },
  itemTextFocused: {
    fontSize: 23,
    fontWeight: "800",
    color: SAGE_THEME.textPrimary,
    opacity: 1,
  },
  itemSub: {
    fontSize: 13,
    fontWeight: "600",
    color: SAGE_THEME.primary,
  },
  fadeTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: ITEM_HEIGHT - 4,
  },
  fadeBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: ITEM_HEIGHT - 4,
  },
});
