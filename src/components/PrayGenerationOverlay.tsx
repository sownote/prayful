import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Modal, StyleSheet, View, type ViewStyle } from 'react-native';

const RAY_VARIANTS: Pick<
  ViewStyle,
  'width' | 'height' | 'borderTopLeftRadius' | 'borderTopRightRadius' | 'borderBottomLeftRadius' | 'borderBottomRightRadius'
>[] = [
  {
    width: 116,
    height: 104,
    borderTopLeftRadius: 64,
    borderTopRightRadius: 44,
    borderBottomLeftRadius: 54,
    borderBottomRightRadius: 66,
  },
  {
    width: 110,
    height: 98,
    borderTopLeftRadius: 46,
    borderTopRightRadius: 62,
    borderBottomLeftRadius: 72,
    borderBottomRightRadius: 50,
  },
  {
    width: 122,
    height: 106,
    borderTopLeftRadius: 68,
    borderTopRightRadius: 48,
    borderBottomLeftRadius: 42,
    borderBottomRightRadius: 74,
  },
];

const RAY_ROTATE: readonly string[] = ['5deg', '-7deg', '10deg'];

const OUT_MS = 380;
const IN_MS = 480;

type PrayGenerationOverlayProps = {
  visible: boolean;
  phase: 'expanding' | 'loading' | null;
  /** Which organic ray shape to expand (cycles 0 → 1 → 2). */
  rayVariant: number;
  primaryColor: string;
  textColor: string;
  /** Window coordinates of orb center from `measureInWindow`. */
  center: { x: number; y: number } | null;
  loadingMessages: string[];
  expandDurationMs?: number;
  /** Time each loading line stays readable after its fade-in completes. */
  stepHoldMs?: number;
  onExpandComplete: () => void;
  onLoadingComplete: () => void;
};

export function PrayGenerationOverlay({
  visible,
  phase,
  rayVariant,
  primaryColor,
  textColor,
  center,
  loadingMessages,
  expandDurationMs = 880,
  stepHoldMs = 1680,
  onExpandComplete,
  onLoadingComplete,
}: PrayGenerationOverlayProps) {
  const scale = useRef(new Animated.Value(0)).current;
  const expandDoneRef = useRef(false);
  const expandRunIdRef = useRef(0);
  const labelOpacity = useRef(new Animated.Value(1)).current;
  const labelScale = useRef(new Animated.Value(1)).current;
  const [displayText, setDisplayText] = useState('');
  const variant = rayVariant % RAY_VARIANTS.length;
  const rayStyle = RAY_VARIANTS[variant];
  const rotate = RAY_ROTATE[variant];

  const maxScale = useMemo(() => {
    const { width: w, height: h } = Dimensions.get('window');
    const base = Math.max(Number(rayStyle.width), Number(rayStyle.height));
    const cx = center?.x ?? w / 2;
    const cy = center?.y ?? h * 0.72;
    const farthest = Math.max(cx, w - cx, cy, h - cy);
    const diagonal = Math.sqrt(w * w + h * h);
    const fromCenter = (farthest * 2) / base;
    const fromDiagonal = diagonal / base;
    return Math.max(fromCenter, fromDiagonal) * 1.65;
  }, [rayStyle.height, rayStyle.width, center?.x, center?.y]);

  const loadingStepsSignature = useMemo(() => loadingMessages.join('\u0001'), [loadingMessages]);

  useEffect(() => {
    if (!visible || phase !== 'expanding' || !center) {
      return;
    }

    expandRunIdRef.current += 1;
    const runId = expandRunIdRef.current;
    expandDoneRef.current = false;
    scale.setValue(0);

    const anim = Animated.timing(scale, {
      toValue: 1,
      duration: expandDurationMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    const finishExpand = () => {
      if (runId !== expandRunIdRef.current || expandDoneRef.current) {
        return;
      }
      expandDoneRef.current = true;
      onExpandComplete();
    };

    const fallbackTimer = setTimeout(finishExpand, expandDurationMs + 120);

    anim.start(({ finished }) => {
      clearTimeout(fallbackTimer);
      if (finished) {
        finishExpand();
      } else if (runId === expandRunIdRef.current && !expandDoneRef.current) {
        finishExpand();
      }
    });

    return () => {
      clearTimeout(fallbackTimer);
      anim.stop();
      expandRunIdRef.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- center?.x / center?.y only (stable point)
  }, [
    visible,
    phase,
    center?.x,
    center?.y,
    expandDurationMs,
    onExpandComplete,
    scale,
  ]);

  useEffect(() => {
    if (!visible || phase !== 'loading') {
      return;
    }

    const steps = loadingMessages.length > 0 ? loadingMessages : ['…'];

    const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

    const runOut = () =>
      new Promise<void>((resolve) => {
        Animated.parallel([
          Animated.timing(labelOpacity, {
            toValue: 0,
            duration: OUT_MS,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(labelScale, {
            toValue: 0.86,
            duration: OUT_MS,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start(() => resolve());
      });

    const runIn = () =>
      new Promise<void>((resolve) => {
        labelOpacity.setValue(0);
        labelScale.setValue(0.94);
        Animated.parallel([
          Animated.timing(labelOpacity, {
            toValue: 1,
            duration: IN_MS,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(labelScale, {
            toValue: 1,
            duration: IN_MS,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start(() => resolve());
      });

    let cancelled = false;

    const run = async () => {
      labelOpacity.setValue(1);
      labelScale.setValue(1);
      setDisplayText(steps[0]);

      for (let i = 0; i < steps.length; i++) {
        if (cancelled) {
          return;
        }
        if (i > 0) {
          await runOut();
          if (cancelled) {
            return;
          }
          setDisplayText(steps[i]);
          await sleep(16);
          if (cancelled) {
            return;
          }
          await runIn();
        }
        if (cancelled) {
          return;
        }
        await sleep(stepHoldMs);
      }

      if (!cancelled) {
        await sleep(520);
      }
      if (!cancelled) {
        onLoadingComplete();
      }
    };

    void run();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadingStepsSignature captures loadingMessages text
  }, [visible, phase, loadingStepsSignature, onLoadingComplete, stepHoldMs, labelOpacity, labelScale]);

  const animatedScale = scale.interpolate({
    inputRange: [0, 1],
    outputRange: [1, maxScale],
  });

  const left = center ? center.x - Number(rayStyle.width) / 2 : 0;
  const top = center ? center.y - Number(rayStyle.height) / 2 : 0;

  if (!visible) {
    return null;
  }

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent>
      <View
        style={[
          styles.root,
          { backgroundColor: phase === 'loading' ? primaryColor : 'transparent' },
        ]}
      >
        {phase === 'expanding' && center ? (
          <Animated.View
            style={[
              styles.ray,
              rayStyle,
              {
                left,
                top,
                backgroundColor: primaryColor,
                transform: [{ scale: animatedScale }, { rotate }],
              },
            ]}
          />
        ) : null}

        {phase === 'loading' ? (
          <View style={styles.loadingWrap} pointerEvents="none">
            <Animated.Text
              style={[
                styles.loadingText,
                {
                  color: textColor,
                  opacity: labelOpacity,
                  transform: [{ scale: labelScale }],
                },
              ]}
            >
              {displayText}
            </Animated.Text>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  ray: {
    position: 'absolute',
  },
  loadingWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  loadingText: {
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 30,
  },
});
