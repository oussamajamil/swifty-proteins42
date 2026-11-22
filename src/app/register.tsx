import { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View, type TextInputInstance } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useTheme } from '@/hooks/use-theme';
import { PASSWORD_RULES, validatePassword, validateUsername } from '@/lib/auth/password';
import { useAuth } from '@/providers/auth-provider';

export default function RegisterScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { signUp, offerBiometricSignIn } = useAuth();
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [touched, setTouched] = useState({ username: false, confirmation: false });
  const [usernameTakenError, setUsernameTakenError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const usernameErrorCode = touched.username ? validateUsername(username.trim()) : null;
  const usernameError = usernameTakenError ?? (usernameErrorCode && t.usernameErrors[usernameErrorCode]);
  const confirmationError =
    touched.confirmation && confirmation.length > 0 && confirmation !== password ? t.register.passwordsDoNotMatch : null;
  const canSubmit =
    !validateUsername(username.trim()) && !validatePassword(password) && confirmation === password && !busy;

  const submit = async () => {
    setTouched({ username: true, confirmation: true });
    if (!canSubmit) return;
    setBusy(true);
    const result = await signUp(username, password);
    setBusy(false);
    if (result.ok) {
      offerBiometricSignIn(username.trim());
    } else if (result.code === 'username-taken') {
      setUsernameTakenError(result.message);
    } else {
      Alert.alert(result.title, result.message);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentInsetAdjustmentBehavior="automatic">
        <View style={styles.content}>
          <View style={styles.intro}>
            <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
              {t.register.title}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t.register.subtitle}
            </Text>
          </View>

          <TextField
            label={t.fields.username}
            value={username}
            onChangeText={(text) => {
              setUsername(text);
              setUsernameTakenError(null);
            }}
            onBlur={() => setTouched((value) => ({ ...value, username: true }))}
            error={usernameError}
            placeholder={t.register.usernamePlaceholder}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username-new"
            textContentType="username"
            returnKeyType="next"
            maxLength={24}
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />

          <View style={styles.passwordGroup}>
            <TextField
              ref={passwordRef}
              label={t.fields.password}
              value={password}
              onChangeText={setPassword}
              placeholder={t.register.passwordPlaceholder}
              secure
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
              passwordRules="minlength: 8; maxlength: 128; required: lower; required: upper; required: digit;"
              returnKeyType="next"
              maxLength={128}
              submitBehavior="submit"
              onSubmitEditing={() => confirmRef.current?.focus()}
            />
            <View
              style={[styles.rules, { backgroundColor: colors.surfaceMuted }]}
              accessible
              accessibilityLabel={t.register.requirements(
                PASSWORD_RULES.map((rule) => {
                  const label = t.passwordRules[rule.id];
                  return rule.test(password) ? t.register.ruleMet(label) : t.register.ruleNotMet(label);
                }).join('; '),
              )}>
              {PASSWORD_RULES.map((rule) => {
                const met = rule.test(password);
                return (
                  <View key={rule.id} style={styles.rule}>
                    <Icon
                      name={met ? 'check' : 'unchecked'}
                      size={16}
                      color={met ? colors.success : colors.textTertiary}
                    />
                    <Text style={[styles.ruleText, { color: met ? colors.text : colors.textSecondary }]}>
                      {t.passwordRules[rule.id]}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <TextField
            ref={confirmRef}
            label={t.register.confirmPassword}
            value={confirmation}
            onChangeText={setConfirmation}
            onBlur={() => setTouched((value) => ({ ...value, confirmation: true }))}
            error={confirmationError}
            placeholder={t.register.confirmPlaceholder}
            secure
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="go"
            maxLength={128}
            onSubmitEditing={submit}
          />

          <Button
            title={t.register.submit}
            icon="user"
            onPress={submit}
            loading={busy}
            disabled={!canSubmit}
            accessibilityHint={t.register.submitHint}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    padding: Spacing.xl,
    paddingBottom: Spacing.xxxl,
  },
  content: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  intro: {
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 21,
  },
  passwordGroup: {
    gap: Spacing.sm,
  },
  rules: {
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.xs + 2,
  },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  ruleText: {
    fontSize: 14,
  },
});
