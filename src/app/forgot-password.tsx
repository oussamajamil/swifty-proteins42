import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { MessageView } from '@/components/ui/message-view';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/hooks/use-i18n';
import { useTheme } from '@/hooks/use-theme';
import { EMAIL_MAX, isValidEmail } from '@/lib/auth/password';
import { useAuth } from '@/providers/auth-provider';

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const { sendPasswordReset } = useAuth();
  const params = useLocalSearchParams<{ email?: string }>();

  const [email, setEmail] = useState(params.email ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const emailIsValid = isValidEmail(email.trim());

  const submit = async () => {
    setSubmitted(true);
    if (!emailIsValid || busy) return;
    setBusy(true);
    const result = await sendPasswordReset(email);
    setBusy(false);
    if (result.ok) setSentTo(email.trim());
    else Alert.alert(result.title, result.message);
  };

  if (sentTo) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background }]}>
        <MessageView icon="mail" title={t.forgotPassword.sentTitle} message={t.forgotPassword.sent(sentTo)}>
          <Button title={t.forgotPassword.backToSignIn} onPress={() => router.dismissTo('/login')} />
          <Button title={t.common.tryAgain} variant="ghost" onPress={() => setSentTo(null)} />
        </MessageView>
      </View>
    );
  }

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
              {t.forgotPassword.title}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t.forgotPassword.subtitle}</Text>
          </View>

          <TextField
            label={t.fields.email}
            value={email}
            onChangeText={setEmail}
            error={submitted && !emailIsValid ? t.fields.invalidEmail : null}
            placeholder={t.fields.emailPlaceholder}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            maxLength={EMAIL_MAX}
            autoFocus={!params.email}
            onSubmitEditing={submit}
          />

          <Button title={t.forgotPassword.submit} icon="mail" onPress={submit} loading={busy} />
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
});
