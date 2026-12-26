import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { DisplayControls } from '@/components/molecule/display-controls';
import type { RenderMode } from '@/components/molecule/molecule-renderer';
import { MoleculeViewer, type MoleculeViewerHandle } from '@/components/molecule/molecule-viewer';
import { ViewerTopBar } from '@/components/molecule/viewer-top-bar';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { MessageView } from '@/components/ui/message-view';
import { RoundButton } from '@/components/ui/round-button';
import { Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useTheme } from '@/hooks/use-theme';
import { describeLigandError } from '@/i18n/messages';
import { formatFormula, type Ligand } from '@/lib/chem/molecule';
import { LigandLoadError, toLigandLoadError } from '@/lib/ligands/ligand-error';
import { normalizeLigandId } from '@/lib/ligands/ligand-id';
import { loadLigand, peekLigand } from '@/lib/ligands/ligand-repository';
import { shareImage, type ImageFormat } from '@/lib/share-image';

type ScreenState =
  { status: 'loading' } | { status: 'ready'; ligand: Ligand } | { status: 'error'; error: LigandLoadError };

function initialState(id: string | null): ScreenState {
  if (!id) return { status: 'error', error: new LigandLoadError('invalid-id') };
  const ligand = peekLigand(id);
  return ligand ? { status: 'ready', ligand } : { status: 'loading' };
}

function isHydrogen(symbol: string): boolean {
  return symbol === 'H' || symbol === 'D';
}

export default function LigandScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const params = useLocalSearchParams<{ id: string }>();
  const id = normalizeLigandId(params.id);
  const [state, setState] = useState<ScreenState>(() => initialState(id));
  const [attempt, setAttempt] = useState(0);

  // Normally the list already loaded the ligand; this covers deep links and retries.
  useEffect(() => {
    if (state.status !== 'loading' || !id) return;
    const controller = new AbortController();
    loadLigand(id, { signal: controller.signal })
      .then(({ ligand }) => setState({ status: 'ready', ligand }))
      .catch((error) => {
        const loadError = toLigandLoadError(error);
        if (loadError.kind !== 'cancelled') setState({ status: 'error', error: loadError });
      });
    return () => controller.abort();
  }, [id, state.status, attempt]);

  const retry = () => {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  };

  if (state.status === 'ready') return <LigandView ligand={state.ligand} />;

  const error = state.status === 'error' ? describeLigandError(t, state.error) : null;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      {state.status === 'loading' ? (
        <View style={styles.centered} accessibilityLabel={t.ligands.loading(id ?? '')}>
          <ActivityIndicator size="large" color={colors.textSecondary} />
        </View>
      ) : (
        <MessageView icon="warning" tone="danger" title={error?.title ?? ''} message={error?.message ?? ''}>
          {state.status === 'error' && state.error.isRetryable && (
            <Button title={t.common.tryAgain} icon="refresh" onPress={retry} />
          )}
        </MessageView>
      )}
      <ViewerTopBar title={id ?? t.viewer.fallbackTitle} />
    </View>
  );
}

function LigandView({ ligand }: { ligand: Ligand }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const viewerRef = useRef<MoleculeViewerHandle>(null);

  const [mode, setMode] = useState<RenderMode>('ball-and-stick');
  const [showHydrogens, setShowHydrogens] = useState(true);
  const [selectedAtom, setSelectedAtom] = useState<number | null>(null);
  const [sharing, setSharing] = useState(false);
  const [showHint, setShowHint] = useState(true);
  const [available, setAvailable] = useState(true);

  const hasHydrogens = ligand.atoms.some((atom) => isHydrogen(atom.element.symbol));
  const formula = ligand.formula ? formatFormula(ligand.formula) : null;

  useEffect(() => {
    const timer = setTimeout(() => setShowHint(false), 4000);
    return () => clearTimeout(timer);
  }, []);

  const selectAtom = (index: number | null) => {
    setShowHint(false);
    if (index !== null && index !== selectedAtom) Haptics.selectionAsync().catch(() => {});
    setSelectedAtom(index);
  };

  const toggleHydrogens = () => {
    const next = !showHydrogens;
    setShowHydrogens(next);
    // A hidden atom cannot stay selected.
    if (!next && selectedAtom !== null && isHydrogen(ligand.atoms[selectedAtom].element.symbol)) {
      setSelectedAtom(null);
    }
  };

  const share = async (format: ImageFormat) => {
    setSharing(true);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(t.viewer.sharingUnavailableTitle, t.viewer.sharingUnavailable);
        return;
      }
      const uri = await viewerRef.current?.capture(format);
      if (!uri) throw new Error('No image');
      await shareImage(uri, {
        name: ligand.id,
        format,
        dialogTitle: t.viewer.shareDialogTitle(ligand.id, ligand.name),
      });
    } catch (error) {
      if (__DEV__) {
        // On iOS expo-gl rejects with a code but an empty message.
        const code = (error as { code?: string } | null)?.code ?? 'no code';
        console.warn(`[share] ${format}: ${String(error)} (${code})`);
      }
      Alert.alert(t.viewer.sharingFailedTitle, t.viewer.sharingFailed);
    } finally {
      setSharing(false);
    }
  };

  const chooseFormat = () => {
    Alert.alert(t.viewer.shareFormatTitle, t.viewer.shareFormatMessage, [
      { text: 'PNG', onPress: () => share('png') },
      { text: 'JPEG', onPress: () => share('jpeg') },
      { text: t.common.cancel, style: 'cancel' },
    ]);
  };

  return (
    <View style={[styles.flex, { backgroundColor: colors.viewer }]}>
      <MoleculeViewer
        ref={viewerRef}
        ligand={ligand}
        mode={mode}
        showHydrogens={showHydrogens}
        selectedAtom={selectedAtom}
        onSelectAtom={selectAtom}
        onUnavailable={() => setAvailable(false)}
      />

      <ViewerTopBar
        title={ligand.id}
        subtitle={ligand.name}
        detail={[formula, t.viewer.atoms(ligand.atoms.length), t.viewer.bonds(ligand.bonds.length)]
          .filter(Boolean)
          .join(' · ')}
        action={
          available && (
            <RoundButton
              icon="share"
              accessibilityLabel={t.viewer.share}
              onPress={chooseFormat}
              loading={sharing}
            />
          )
        }
      />

      {available && showHint && (
        <Animated.View
          entering={FadeIn.delay(300)}
          exiting={FadeOut}
          pointerEvents="none"
          style={[styles.hint, { backgroundColor: colors.scrim }]}>
          <Icon name="rotate" size={16} color="#FFFFFF" />
          <Text style={styles.hintText}>{t.viewer.gestureHint}</Text>
        </Animated.View>
      )}

      {available && (
        <DisplayControls
          mode={mode}
          onModeChange={setMode}
          showHydrogens={hasHydrogens ? showHydrogens : null}
          onToggleHydrogens={toggleHydrogens}
          onResetView={() => viewerRef.current?.resetView()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    position: 'absolute',
    alignSelf: 'center',
    top: '45%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
  },
  hintText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
