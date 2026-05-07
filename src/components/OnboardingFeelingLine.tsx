import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, PanResponder, StyleSheet, View } from 'react-native';
import { Canvas, Circle, Path, Skia } from '@shopify/react-native-skia';

import { AppText } from './AppText';
import { MOOD_LABELS } from '../constants/moodPaths';

type OnboardingFeelingLineProps = {
  moodIndex: number;
  onMoodIndexChange: (index: number) => void;
  lineColor: string;
  mutedColor: string;
};

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

export function OnboardingFeelingLine({
  moodIndex,
  onMoodIndexChange,
  lineColor,
  mutedColor,
}: OnboardingFeelingLineProps) {
  const padX = 28;
  const padY = 36;
  const [dims, setDims] = useState({ w: 0, h: 220 });
  const [ctrl, setCtrl] = useState({ x: 160, y: 110 });
  const didLayoutRef = useRef(false);
  const moodIndexRef = useRef(moodIndex);
  useEffect(() => {
    moodIndexRef.current = moodIndex;
  }, [moodIndex]);

  const syncMoodFromY = useCallback(
    (y: number, h: number) => {
      const inner = Math.max(1, h - padY * 2);
      const t = clamp((y - padY) / inner, 0, 1);
      const inverted = 1 - t;
      const maxIdx = MOOD_LABELS.length - 1;
      const idx = Math.round(inverted * maxIdx);
      onMoodIndexChange(idx);
    },
    [onMoodIndexChange]
  );

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (w <= 0 || h <= 0) {
      return;
    }
    setDims({ w, h });
    if (!didLayoutRef.current) {
      didLayoutRef.current = true;
      const maxIdx = MOOD_LABELS.length - 1;
      const mi = moodIndexRef.current;
      const cy = padY + (1 - mi / maxIdx) * (h - padY * 2);
      setCtrl({
        x: w / 2,
        y: clamp(Number.isFinite(cy) ? cy : h / 2, padY, h - padY),
      });
      return;
    }
    setCtrl((c) => ({
      x: clamp(c.x, padX, w - padX),
      y: clamp(c.y, padY, h - padY),
    }));
  }, []);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (ev) => {
          const { w: lw, h: lh } = dims;
          if (lw <= 0) {
            return;
          }
          const x = clamp(ev.nativeEvent.locationX, padX, lw - padX);
          const y = clamp(ev.nativeEvent.locationY, padY, lh - padY);
          setCtrl({ x, y });
          syncMoodFromY(y, lh);
        },
        onPanResponderMove: (ev) => {
          const { w: lw, h: lh } = dims;
          if (lw <= 0) {
            return;
          }
          const x = clamp(ev.nativeEvent.locationX, padX, lw - padX);
          const y = clamp(ev.nativeEvent.locationY, padY, lh - padY);
          setCtrl({ x, y });
          syncMoodFromY(y, lh);
        },
      }),
    [dims, syncMoodFromY]
  );

  const w = Math.max(dims.w, 1);
  const h = dims.h;
  const midY = h / 2;
  const path = useMemo(() => {
    const p = Skia.Path.Make();
    p.moveTo(padX, midY);
    p.quadTo(ctrl.x, ctrl.y, w - padX, midY);
    return p;
  }, [ctrl.x, ctrl.y, midY, w]);

  return (
    <View style={styles.wrap}>
      <View style={styles.canvasWrap} onLayout={onLayout}>
        {dims.w > 0 ? (
          <>
            <Canvas style={StyleSheet.absoluteFill}>
              <Path
                path={path}
                color={lineColor}
                style="stroke"
                strokeWidth={2.5}
                strokeCap="round"
              />
              <Circle cx={ctrl.x} cy={ctrl.y} r={11} color={lineColor} opacity={0.18} />
              <Circle cx={ctrl.x} cy={ctrl.y} r={5} color={lineColor} />
            </Canvas>
            <View style={[StyleSheet.absoluteFill, styles.touchLayer]} {...pan.panHandlers} />
          </>
        ) : null}
      </View>
      <View style={styles.trackRow}>
        <AppText baseSize={11} style={{ color: mutedColor, letterSpacing: 0.8 }}>
          LIGHTER
        </AppText>
        <AppText baseSize={11} style={{ color: mutedColor, letterSpacing: 0.8 }}>
          HEAVIER
        </AppText>
      </View>
      <AppText baseSize={22} style={[styles.moodReadout, { color: lineColor }]}>
        {MOOD_LABELS[moodIndex]}
      </AppText>
      <AppText baseSize={13} style={{ color: mutedColor, opacity: 0.8, textAlign: 'center' }}>
        Move the curve with your finger—let it match your inner weather.
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    marginTop: 8,
    gap: 6,
  },
  canvasWrap: {
    width: '100%',
    height: 220,
    borderRadius: 16,
    overflow: 'hidden',
  },
  touchLayer: {
    backgroundColor: 'transparent',
  },
  trackRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginTop: 4,
  },
  moodReadout: {
    textAlign: 'center',
    fontWeight: '600',
    letterSpacing: 0.2,
    marginTop: 10,
  },
});
