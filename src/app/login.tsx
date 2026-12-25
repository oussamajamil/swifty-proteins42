import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BIOMETRIC_ICONS } from '@/components/auth/biometric-icons';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useTheme } from '@/hooks/use-theme';
import { EMAIL_MAX, PASSWORD_MAX } from '@/lib/auth/password';
import { useAuth } from '@/providers/auth-provider';

export default function LoginScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { biometrics, biometricEmail, signIn, signInWithBiometrics, offerBiometricSignIn } = useAuth();
  const passwordRef = useRef<TextInputInstance>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'password' | 'biometric' | null>(null);

  const canUseBiometrics = biometrics.isAvailable && biometricEmail !== null;
  const method = t.biometricMethods[biometrics.method];

  const submit = async () => {
    if (busy) return;
    setError(null);
    setBusy('password');
    const result = await signIn(email, password);
    setBusy(null);
    if (result.ok) {
      offerBiometricSignIn(email.trim());
    } else {
      setError(result.message);
      setPassword('');
    }
  };

  const submitBiometric = async () => {
    if (busy) return;
    setError(null);
    setBusy('biometric');
    const result = await signInWithBiometrics();
    setBusy(null);
    if (!result.ok) Alert.alert(result.title, result.message);
  };

  const biometricNote = !biometrics.hasHardware
    ? t.login.biometricsNoHardware
    : !biometrics.isEnrolled
      ? t.login.biometricsNotEnrolled(method)
      : !biometrics.isAvailable
        ? t.login.biometricsUnsupported(method)
        : !biometricEmail
          ? t.login.biometricsNotLinked(method)
          : null;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView behavior="padding" style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive">
          <View style={styles.content}>
            <View style={styles.hero}>
              <Image
                source={require('@/assets/images/icon.png')}
                style={styles.logo}
                accessibilityIgnoresInvertColors
                accessible={false}
              />
              <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
                Swifty Protein
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t.login.subtitle}</Text>
            </View>

            {canUseBiometrics && (
              <View style={styles.biometricBlock}>
                <Button
                  title={t.login.signInWith(method)}
                  icon={BIOMETRIC_ICONS[biometrics.kind]}
                  variant="secondary"
                  loading={busy === 'biometric'}
                  disabled={busy !== null}
                  onPress={submitBiometric}
                  accessibilityHint={t.login.signsYouInAs(biometricEmail)}
                />
                <Text style={[styles.caption, { color: colors.textSecondary }]}>{t.login.asUser(biometricEmail)}</Text>
                <View style={styles.divider}>
                  <View style={[styles.rule, { backgroundColor: colors.border }]} />
                  <Text style={[styles.caption, { color: colors.textSecondary }]}>{t.login.orUsePassword}</Text>
                  <View style={[styles.rule, { backgroundColor: colors.border }]} />
                </View>
              </View>
            )}

            <View style={styles.form}>
              <TextField
                label={t.fields.email}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setError(null);
                }}
                placeholder={t.fields.emailPlaceholder}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                textContentType="username"
                returnKeyType="next"
                maxLength={EMAIL_MAX}
                submitBehavior="submit"
                onSubmitEditing={() => passwordRef.current?.focus()}
              />
              <TextField
                ref={passwordRef}
                label={t.fields.password}
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  setError(null);
                }}
                placeholder={t.login.passwordPlaceholder}
                secure
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="go"
                maxLength={PASSWORD_MAX}
                onSubmitEditing={submit}
              />
              <Link
                href={{ pathname: '/forgot-password', params: { email: email.trim() } }}
                style={[styles.forgot, { color: colors.link }]}
                accessibilityRole="link">
                {t.login.forgotPassword}
              </Link>

              {error && (
                <View
                  style={[styles.errorBox, { borderColor: colors.danger }]}
                  accessibilityRole="alert"
                  accessibilityLiveRegion="assertive">
                  <Icon name="warning" size={18} color={colors.danger} />
                  <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text>
                </View>
              )}

              <Button
                title={t.login.signIn}
                icon="lock"
                loading={busy === 'password'}
                disabled={busy !== null}
                onPress={submit}
              />
            </View>

            {biometricNote && (
              <View style={[styles.note, { backgroundColor: colors.surfaceMuted }]}>
                <Icon name={BIOMETRIC_ICONS[biometrics.kind]} size={18} color={colors.textSecondary} />
                <Text style={[styles.noteText, { color: colors.textSecondary }]}>{biometricNote}</Text>
              </View>
            )}

            <View style={styles.footer}>
              <Text style={[styles.caption, { color: colors.textSecondary }]}>{t.login.newHere}</Text>
              <Link href="/register" style={[styles.link, { color: colors.link }]} accessibilityRole="link">
                {t.login.createAccount}
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  content: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    gap: Spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: 22,
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  biometricBlock: {
    gap: Spacing.sm,
  },
  caption: {
    fontSize: 14,
    textAlign: 'center',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginTop: Spacing.sm,
  },
  rule: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  form: {
    gap: Spacing.lg,
  },
  forgot: {
    alignSelf: 'flex-end',
    fontSize: 15,
    fontWeight: '600',
    paddingVertical: Spacing.xs,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radius.sm,
    padding: Spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  noteText: {
    flex: 1,
    fontSize: 14,
  },
  footer: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  link: {
    fontSize: 16,
    fontWeight: '600',
    padding: Spacing.xs,
  },
});
