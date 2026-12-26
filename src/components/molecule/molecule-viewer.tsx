import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { ActivityIndicator, PixelRatio, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';

import { Icon } from '@/components/ui/icon';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useTheme } from '@/hooks/use-theme';
import { countNeighbours, type Ligand } from '@/lib/chem/molecule';
import type { ImageFormat } from '@/lib/share-image';

import { AtomTooltip } from './atom-tooltip';
import { MoleculeRenderer, type RenderMode } from './molecule-renderer';

export interface MoleculeViewerHandle {
  /** Saves the current view as an image file and returns its URI. */
  capture: (format: ImageFormat) => Promise<string>;
  /** Animates back to the initial camera position. */
  resetView: () => void;
}

interface MoleculeViewerProps {
  ligand: Ligand;
  mode: RenderMode;
  showHydrogens: boolean;
  selectedAtom: number | null;
  /** Called with the tapped atom, or `null` when the tap hit empty space. */
  onSelectAtom: (index: number | null) => void;
  /** Called if the device cannot render 3D (so the screen can hide 3D controls). */
  onUnavailable?: () => void;
  ref?: Ref<MoleculeViewerHandle>;
}

type Status = 'initializing' | 'ready' | 'unsupported';

/** Points a finger may move before a touch counts as a drag instead of a tap. */
const TAP_SLOP = 6;

export function MoleculeViewer({
  ligand,
  mode,
  showHydrogens,
  selectedAtom,
  onSelectAtom,
  onUnavailable,
  ref,
}: MoleculeViewerProps) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const [status, setStatus] = useState<Status>('initializing');
  const rendererRef = useRef<MoleculeRenderer | null>(null);
  const sizeRef = useRef<{ width: number; height: number } | null>(null);
  const selectedRef = useRef<number | null>(selectedAtom);
  const pointersRef = useRef(0);
  const latestRef = useRef({
    ligand,
    mode,
    showHydrogens,
    selectedAtom,
    viewer: colors.viewer,
    highlight: colors.highlight,
  });

  const anchor = {
    x: useSharedValue(0),
    y: useSharedValue(0),
    radius: useSharedValue(0),
    visible: useSharedValue(false),
    viewWidth: useSharedValue(0),
    viewHeight: useSharedValue(0),
  };

  /** Keeps the tooltip glued to the selected atom; runs after every rendered frame. */
  const updateAnchor = () => {
    const renderer = rendererRef.current;
    const index = selectedRef.current;
    if (!renderer || index === null) {
      anchor.visible.set(false);
      return;
    }
    const point = renderer.projectAtom(index);
    anchor.x.set(point.x);
    anchor.y.set(point.y);
    anchor.radius.set(point.radius);
    anchor.visible.set(point.visible);
  };

  useEffect(() => {
    latestRef.current = {
      ligand,
      mode,
      showHydrogens,
      selectedAtom,
      viewer: colors.viewer,
      highlight: colors.highlight,
    };
  });

  useEffect(() => {
    rendererRef.current?.setMolecule(ligand);
  }, [ligand]);

  useEffect(() => {
    rendererRef.current?.setDisplay(mode, showHydrogens);
  }, [mode, showHydrogens]);

  useEffect(() => {
    selectedRef.current = selectedAtom;
    rendererRef.current?.setSelectedAtom(selectedAtom);
    if (selectedAtom === null) anchor.visible.set(false);
  }, [selectedAtom, anchor.visible]);

  useEffect(() => {
    rendererRef.current?.setBackground(colors.viewer);
    rendererRef.current?.setHighlightColor(colors.highlight);
  }, [colors.viewer, colors.highlight]);

  // Free GPU memory when the screen goes away.
  useEffect(
    () => () => {
      rendererRef.current?.dispose();
      rendererRef.current = null;
    },
    [],
  );

  useImperativeHandle(ref, () => ({
    capture: async (format) => {
      const renderer = rendererRef.current;
      if (!renderer) throw new Error('The 3D view is not ready yet');
      return renderer.capture(format);
    },
    resetView: () => rendererRef.current?.resetView(),
  }));

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    // Android can recreate the GL surface (and context); start over cleanly when it does.
    rendererRef.current?.dispose();
    rendererRef.current = null;

    const pixelRatio = PixelRatio.get();
    const size = sizeRef.current ?? {
      width: gl.drawingBufferWidth / pixelRatio,
      height: gl.drawingBufferHeight / pixelRatio,
    };
    const latest = latestRef.current;

    try {
      const renderer = new MoleculeRenderer(gl, {
        ...size,
        pixelRatio,
        background: latest.viewer,
        highlight: latest.highlight,
      });
      renderer.setDisplay(latest.mode, latest.showHydrogens);
      renderer.setMolecule(latest.ligand);
      renderer.setSelectedAtom(latest.selectedAtom);
      renderer.onFrame = updateAnchor;
      rendererRef.current = renderer;
      setStatus('ready');
    } catch (error) {
      if (__DEV__) console.warn('[viewer] WebGL initialisation failed', error);
      setStatus('unsupported');
      onUnavailable?.();
    }
  };

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    sizeRef.current = { width, height };
    anchor.viewWidth.set(width);
    anchor.viewHeight.set(height);
    rendererRef.current?.setSize(width, height);
  };

  // One finger rotates, two fingers pan. A single pan gesture handles both so that adding
  // or lifting a finger switches mode smoothly instead of fighting between two recognisers.
  const pan = usePanGesture({
    runOnJS: true,
    disableReanimated: true,
    maxPointers: 2,
    // Same threshold as the tap's maxDistance: a touch is either a tap or a drag, never both.
    minDistance: TAP_SLOP,
    onBegin: () => rendererRef.current?.stopInertia(),
    onActivate: (event) => {
      pointersRef.current = event.numberOfPointers;
    },
    onUpdate: (event) => {
      const renderer = rendererRef.current;
      if (!renderer) return;
      if (event.numberOfPointers !== pointersRef.current) {
        // The centroid jumps when a finger is added or lifted: skip that one event.
        pointersRef.current = event.numberOfPointers;
        return;
      }
      if (event.numberOfPointers >= 2) renderer.panBy(event.changeX, event.changeY);
      else renderer.rotateBy(event.changeX, event.changeY);
    },
    onDeactivate: (event) => {
      if (pointersRef.current === 1 && !event.canceled) {
        rendererRef.current?.startInertia(event.velocityX, event.velocityY);
      }
    },
  });

  const pinch = usePinchGesture({
    runOnJS: true,
    disableReanimated: true,
    onUpdate: (event) => rendererRef.current?.zoomBy(event.scaleChange),
  });

  const tap = useTapGesture({
    runOnJS: true,
    disableReanimated: true,
    maxDistance: TAP_SLOP,
    onActivate: (event) => {
      const renderer = rendererRef.current;
      if (renderer) onSelectAtom(renderer.pick(event.x, event.y));
    },
  });

  const gesture = useSimultaneousGestures(pan, pinch, tap);

  const selected = selectedAtom !== null ? ligand.atoms[selectedAtom] : undefined;
  const bondCounts = countNeighbours(ligand);

  return (
    <View
      style={[styles.container, { backgroundColor: colors.viewer }]}
      onLayout={onLayout}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t.viewer.modelLabel(
        ligand.name,
        t.viewer.atoms(ligand.atoms.length),
        t.viewer.bonds(ligand.bonds.length),
      )}
      accessibilityHint={t.viewer.modelHint}>
      <GestureDetector gesture={gesture}>
        <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} msaaSamples={4} />
      </GestureDetector>

      {selected && selectedAtom !== null && (
        <AtomTooltip atom={selected} bondCount={bondCounts[selectedAtom]} anchor={anchor} />
      )}

      {status === 'initializing' && (
        <View style={styles.overlay} pointerEvents="none">
          <ActivityIndicator size="large" color={colors.textSecondary} />
        </View>
      )}

      {status === 'unsupported' && (
        <View style={[styles.overlay, { backgroundColor: colors.background }]}>
          <Icon name="warning" size={32} color={colors.danger} />
          <Text style={[styles.unsupportedTitle, { color: colors.text }]}>{t.viewer.unavailableTitle}</Text>
          <Text style={[styles.unsupportedText, { color: colors.textSecondary }]}>
            {t.viewer.unavailable}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    overflow: 'hidden',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  unsupportedTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  unsupportedText: {
    fontSize: 15,
    textAlign: 'center',
  },
});
