import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type ViewProps,
} from 'react-native';

import { AppText } from './AppText';

export type OrganicOrbButtonHandle = {
  /** Stops morph + ray loops (e.g. before starting a transition overlay). */
  stopAmbientAnimations: () => void;
};

export type OrganicOrbButtonProps = {
  label: string;
  onPress: () => void;
  /** Orb fill color; rays use the same unless `rayColor` is set. */
  accentColor: string;
  labelColor: string;
  rayColor?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  /** Attached to the outer 230×230 measure target (e.g. for `measureInWindow`). */
  wrapRef?: Ref<View>;
  /** Wrapper style (margins, horizontal bleed, etc.). */
  containerStyle?: ViewProps['style'];
  /** Scales how far ray pulses extend (1 = default). Use slightly above 1 when bleeding to screen edges. */
  rayReachMultiplier?: number;
  /** When set, cross-fades between the label and this image on a timer (e.g. home hero brand mark). */
  alternateLogo?: ImageSourcePropType;
  /** Time each phase stays on screen before cross-fading (default 15s). */
  alternateSwapIntervalMs?: number;
  /** Cross-fade duration in ms (default ~0.5s). */
  alternateTransitionMs?: number;
  /** Overrides tint for the logo; defaults to `labelColor` (theme “on primary”). */
  alternateLogoTintColor?: string;
  /** When true, shows the PNG as-is (no tint). */
  alternateLogoKeepOriginalColors?: boolean;
};

/**
 * Organic morphing orb with three pulsing rays — matches the builder “Pray” control.
 */
export const OrganicOrbButton = forwardRef<OrganicOrbButtonHandle, OrganicOrbButtonProps>(
  function OrganicOrbButton(
    {
      label,
      onPress,
      accentColor,
      labelColor,
      rayColor,
      disabled = false,
      accessibilityLabel,
      wrapRef,
      containerStyle,
      rayReachMultiplier = 1,
      alternateLogo,
      alternateSwapIntervalMs = 15_000,
      alternateTransitionMs: _alternateTransitionMs = 520,
      alternateLogoTintColor,
      alternateLogoKeepOriginalColors = false,
    },
    ref
  ) {
    const raysTint = rayColor ?? accentColor;
    const resolvedAlternateLogoTint =
      alternateLogo && !alternateLogoKeepOriginalColors
        ? alternateLogoTintColor ?? labelColor
        : undefined;
    const reach = rayReachMultiplier;
    const buttonMorph = useRef(new Animated.Value(0)).current;
    const rayOne = useRef(new Animated.Value(0)).current;
    const rayTwo = useRef(new Animated.Value(0)).current;
    const rayThree = useRef(new Animated.Value(0)).current;
    const morphLoopRef = useRef<ReturnType<typeof Animated.loop> | null>(null);
    const raySeqRef = useRef(0);
    /** Exclusive phases — overlapping animated opacity + layers caused garbled label rendering on device. */
    const [alternateLogoPhase, setAlternateLogoPhase] = useState(false);

    const rayPeaks = useMemo(
      () => [0.12 + Math.random() * 0.08, 0.1 + Math.random() * 0.08, 0.08 + Math.random() * 0.07],
      []
    );

    useImperativeHandle(
      ref,
      () => ({
        stopAmbientAnimations: () => {
          morphLoopRef.current?.stop();
          morphLoopRef.current = null;
          raySeqRef.current += 1;
        },
      }),
      []
    );

    useEffect(() => {
      if (!alternateLogo) {
        return;
      }
      const id = setInterval(() => {
        setAlternateLogoPhase((v) => !v);
      }, alternateSwapIntervalMs);
      return () => clearInterval(id);
    }, [alternateLogo, alternateSwapIntervalMs]);

    useEffect(() => {
      let cancelled = false;
      const timers: ReturnType<typeof setTimeout>[] = [];

      const startRay = (value: Animated.Value, delayMs: number, durationMs: number, seq: number) => {
        const timer = setTimeout(() => {
          if (cancelled || seq !== raySeqRef.current) {
            return;
          }
          value.setValue(0);
          Animated.timing(value, {
            toValue: 1,
            duration: durationMs,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }).start();
        }, delayMs);
        timers.push(timer);
      };

      const runCycle = () => {
        if (cancelled) {
          return;
        }
        const seq = raySeqRef.current;
        startRay(rayOne, 0, 8200, seq);
        startRay(rayTwo, 2200, 8200, seq);
        startRay(rayThree, 4400, 8200, seq);
        const next = setTimeout(() => {
          if (cancelled || seq !== raySeqRef.current) {
            return;
          }
          runCycle();
        }, 12100);
        timers.push(next);
      };

      runCycle();

      const morphLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(buttonMorph, {
            toValue: 1,
            duration: 6800,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
          Animated.timing(buttonMorph, {
            toValue: 0,
            duration: 6800,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
        ])
      );
      morphLoopRef.current = morphLoop;
      morphLoop.start();

      return () => {
        cancelled = true;
        timers.forEach((timer) => clearTimeout(timer));
        morphLoop.stop();
        morphLoopRef.current = null;
      };
    }, [buttonMorph, rayOne, rayThree, rayTwo]);

    const rayOneAnimated = {
      transform: [
        {
          scale: rayOne.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 6.2 * reach],
          }),
        },
        { rotate: '5deg' },
      ],
      opacity: rayOne.interpolate({
        inputRange: [0, 0.12, 1],
        outputRange: [0, rayPeaks[0], 0],
      }),
    } as const;

    const rayTwoAnimated = {
      transform: [
        {
          scale: rayTwo.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 7.1 * reach],
          }),
        },
        { rotate: '-7deg' },
      ],
      opacity: rayTwo.interpolate({
        inputRange: [0, 0.16, 1],
        outputRange: [0, rayPeaks[1], 0],
      }),
    } as const;

    const rayThreeAnimated = {
      transform: [
        {
          scale: rayThree.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 8.4 * reach],
          }),
        },
        { rotate: '10deg' },
      ],
      opacity: rayThree.interpolate({
        inputRange: [0, 0.2, 1],
        outputRange: [0, rayPeaks[2], 0],
      }),
    } as const;

    const organicButtonShape = {
      borderTopLeftRadius: buttonMorph.interpolate({
        inputRange: [0, 1],
        outputRange: [55, 48],
      }),
      borderTopRightRadius: buttonMorph.interpolate({
        inputRange: [0, 1],
        outputRange: [55, 63],
      }),
      borderBottomLeftRadius: buttonMorph.interpolate({
        inputRange: [0, 1],
        outputRange: [55, 64],
      }),
      borderBottomRightRadius: buttonMorph.interpolate({
        inputRange: [0, 1],
        outputRange: [55, 50],
      }),
      transform: [
        {
          scaleX: buttonMorph.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 1.08],
          }),
        },
        {
          scaleY: buttonMorph.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 0.93],
          }),
        },
        {
          rotate: buttonMorph.interpolate({
            inputRange: [0, 1],
            outputRange: ['-1deg', '2deg'],
          }),
        },
      ],
    } as const;

    return (
      <View style={[styles.generateContainer, containerStyle]}>
        <View ref={wrapRef} style={styles.orbWrap} collapsable={false}>
          <Animated.View
            pointerEvents="none"
            style={[styles.rayOne, { backgroundColor: raysTint }, rayOneAnimated]}
          />
          <Animated.View
            pointerEvents="none"
            style={[styles.rayTwo, { backgroundColor: raysTint }, rayTwoAnimated]}
          />
          <Animated.View
            pointerEvents="none"
            style={[styles.rayThree, { backgroundColor: raysTint }, rayThreeAnimated]}
          />
          <Animated.View
            style={[styles.generateAction, organicButtonShape, { backgroundColor: accentColor }]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={accessibilityLabel ?? label}
              disabled={disabled}
              onPress={onPress}
              style={({ pressed }) => [
                styles.generatePressable,
                {
                  opacity: pressed || disabled ? 0.65 : 1,
                },
              ]}
            >
              {alternateLogo ? (
                <View style={styles.swapShell}>
                  {alternateLogoPhase ? (
                    <Image
                      source={alternateLogo}
                      style={[
                        styles.alternateLogoImg,
                        resolvedAlternateLogoTint
                          ? { tintColor: resolvedAlternateLogoTint }
                          : null,
                      ]}
                      resizeMode="contain"
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                    />
                  ) : (
                    <AppText
                      baseSize={17}
                      numberOfLines={2}
                      style={[styles.generateText, { color: labelColor }]}
                    >
                      {label}
                    </AppText>
                  )}
                </View>
              ) : (
                <AppText
                  baseSize={17}
                  numberOfLines={2}
                  style={[styles.generateText, { color: labelColor }]}
                >
                  {label}
                </AppText>
              )}
            </Pressable>
          </Animated.View>
        </View>
      </View>
    );
  }
);

const styles = StyleSheet.create({
  generateContainer: {
    paddingTop: 8,
    paddingBottom: 4,
    alignItems: 'center',
  },
  orbWrap: {
    width: 230,
    height: 230,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  rayOne: {
    position: 'absolute',
    width: 116,
    height: 104,
    borderTopLeftRadius: 64,
    borderTopRightRadius: 44,
    borderBottomLeftRadius: 54,
    borderBottomRightRadius: 66,
  },
  rayTwo: {
    position: 'absolute',
    width: 110,
    height: 98,
    borderTopLeftRadius: 46,
    borderTopRightRadius: 62,
    borderBottomLeftRadius: 72,
    borderBottomRightRadius: 50,
  },
  rayThree: {
    position: 'absolute',
    width: 122,
    height: 106,
    borderTopLeftRadius: 68,
    borderTopRightRadius: 48,
    borderBottomLeftRadius: 42,
    borderBottomRightRadius: 74,
  },
  generateAction: {
    width: 110,
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  generatePressable: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  swapShell: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  alternateLogoImg: {
    width: 72,
    height: 72,
  },
  generateText: {
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 6,
  },
});
