import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { SAGE_THEME } from "../lib/theme";

/**
 * Animated OhoMed capsule + solid waveform symbol for onboarding.
 */
export function AnimatedSymbol() {
  const pulse = useRef(new Animated.Value(0)).current;
  const wave1 = useRef(new Animated.Value(0.75)).current;
  const wave2 = useRef(new Animated.Value(1)).current;
  const wave3 = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    const breath = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1800, useNativeDriver: true }),
      ])
    );

    const barLoop = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1.25, duration: 480, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.65, duration: 480, useNativeDriver: true }),
        ])
      );

    const b1 = barLoop(wave1, 0);
    const b2 = barLoop(wave2, 160);
    const b3 = barLoop(wave3, 320);

    breath.start();
    b1.start();
    b2.start();
    b3.start();

    return () => {
      breath.stop();
      b1.stop();
      b2.stop();
      b3.stop();
    };
  }, [pulse, wave1, wave2, wave3]);

  const orbScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });

  return (
    <Animated.View
      style={[styles.halo, { transform: [{ scale: orbScale }] }]}
      accessibilityLabel="OhoMed animated symbol"
    >
      <View style={styles.orb}>
        <View style={styles.capsule}>
          <View style={styles.capsuleFill} />
          <View style={styles.waveGroup}>
            <Animated.View style={[styles.bar, { height: 7, transform: [{ scaleY: wave1 }] }]} />
            <Animated.View style={[styles.bar, { height: 13, transform: [{ scaleY: wave2 }] }]} />
            <Animated.View style={[styles.bar, { height: 9, transform: [{ scaleY: wave3 }] }]} />
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  halo: {
    width: 134,
    height: 134,
    borderRadius: 67,
    backgroundColor: "rgba(255, 255, 255, 0.45)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.78)",
    justifyContent: "center",
    alignItems: "center",
  },
  orb: {
    width: 98,
    height: 98,
    borderRadius: 49,
    backgroundColor: SAGE_THEME.surface,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: SAGE_THEME.primary,
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
  },
  capsule: {
    width: 52,
    height: 26,
    borderRadius: 13,
    borderWidth: 2.8,
    borderColor: SAGE_THEME.primary,
    flexDirection: "row",
    overflow: "hidden",
    transform: [{ rotate: "-45deg" }],
    backgroundColor: SAGE_THEME.surface,
  },
  capsuleFill: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: "50%",
    backgroundColor: SAGE_THEME.primary,
  },
  waveGroup: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2.6,
    transform: [{ rotate: "45deg" }],
  },
  bar: {
    width: 2.8,
    borderRadius: 99,
    backgroundColor: SAGE_THEME.primary,
  },
});
