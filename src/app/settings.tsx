import { useState } from 'react';
import { Alert, ScrollView, StyleSheet } from 'react-native';

import { BIOMETRIC_ICONS } from '@/components/auth/biometric-icons';
import { ChoiceList, type Choice } from '@/components/ui/choice-list';
import { SettingsSection } from '@/components/ui/settings-section';
import { SwitchRow } from '@/components/ui/switch-row';
import { MAX_CONTENT_WIDTH, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useSettings } from '@/hooks/use-settings';
import { useTheme } from '@/hooks/use-theme';
import { LANGUAGE_CODES, LANGUAGES, type LanguagePreference } from '@/i18n/languages';
import { updateSettings, type ThemePreference } from '@/lib/settings/settings-store';
import { useAuth } from '@/providers/auth-provider';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const { t, deviceLanguage } = useI18n();
  const { theme, language, privacyOverlay } = useSettings();

  const themeOptions: Choice<ThemePreference>[] = [
    { value: 'system', label: t.settings.system, icon: 'device' },
    { value: 'light', label: t.settings.light, icon: 'light' },
    { value: 'dark', label: t.settings.dark, icon: 'dark' },
  ];

  // Each language is listed under its own name ("Français"), with its name in the
  // current language underneath when that differs ("French").
  const languageOptions: Choice<LanguagePreference>[] = [
    {
      value: 'system',
      label: t.settings.system,
      description: t.settings.deviceLanguage(LANGUAGES[deviceLanguage].nativeName),
    },
    ...LANGUAGE_CODES.map((code) => {
      const { nativeName } = LANGUAGES[code];
      const localName = t.languageNames[code];
      return { value: code, label: nativeName, description: localName !== nativeName ? localName : undefined };
    }),
  ];

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic">
      <ChoiceList
        title={t.settings.appearance}
        footer={t.settings.appearanceFooter}
        options={themeOptions}
        value={theme}
        onChange={(value) => updateSettings({ theme: value })}
      />
      <ChoiceList
        title={t.settings.language}
        footer={t.settings.languageFooter}
        options={languageOptions}
        value={language}
        onChange={(value) => updateSettings({ language: value })}
      />
      <BiometricSetting />
      <SettingsSection title={t.settings.privacy} footer={t.settings.privacyFooter}>
        <SwitchRow
          icon="hide"
          label={t.settings.privacyOverlay}
          description={t.settings.privacyOverlayDescription}
          value={privacyOverlay}
          onValueChange={(value) => updateSettings({ privacyOverlay: value })}
        />
      </SettingsSection>
    </ScrollView>
  );
}

/** Turns biometric sign-in (Face ID, Touch ID, fingerprint…) on or off for the signed-in account. */
function BiometricSetting() {
  const { t } = useI18n();
  const { session, biometrics, biometricUsername, enableBiometricSignIn, disableBiometricSignIn } = useAuth();
  const [busy, setBusy] = useState(false);

  const method = t.biometricMethods[biometrics.method];
  const username = session?.username ?? '';
  const isOn = biometricUsername !== null && biometricUsername.toLowerCase() === username.toLowerCase();

  // Why it cannot be turned on, if it cannot.
  const unavailableReason = !biometrics.hasHardware
    ? t.login.biometricsNoHardware
    : !biometrics.isEnrolled
      ? t.login.biometricsNotEnrolled(method)
      : !biometrics.isAvailable
        ? t.login.biometricsUnsupported(method)
        : null;

  let description: string;
  if (isOn) description = t.settings.biometricOn(username);
  else if (unavailableReason) description = unavailableReason;
  else if (biometricUsername !== null) description = t.settings.biometricUsedBy(biometricUsername);
  else description = t.settings.biometricOff;

  const toggle = async (turnOn: boolean) => {
    if (busy || !session) return;
    setBusy(true);
    const result = turnOn ? await enableBiometricSignIn(session.username) : await disableBiometricSignIn();
    setBusy(false);
    // Cancelling the system prompt is a choice, not an error.
    if (!result.ok && result.code !== 'cancelled') Alert.alert(result.title, result.message);
  };

  return (
    <SettingsSection title={t.settings.security} footer={t.settings.securityFooter}>
      <SwitchRow
        icon={BIOMETRIC_ICONS[biometrics.kind]}
        label={method}
        description={description}
        value={isOn}
        onValueChange={toggle}
        // Turning it off needs no biometrics, so that stays possible even when they became unavailable.
        disabled={busy || (!isOn && unavailableReason !== null)}
      />
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    padding: Spacing.lg,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.xl,
  },
});
