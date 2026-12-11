import { useRef, useState } from 'react';
import { View, type TextInputInstance } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MailCheck } from 'lucide-react-native';
import { spacing } from '@lumen/ui-tokens';
import { Banner, Button, EmptyState, Screen, StackHeader, TextField, Toggle } from '@/components';
import { isBackendConfigured } from '@/lib/env';
import { AuthFailure, useSignIn, useSignUp } from './auth';

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const signIn = useSignIn();
  const signUp = useSignUp();
  const mutation = mode === 'sign-in' ? signIn : signUp;
  const title = mode === 'sign-in' ? t('auth.signInTitle') : t('auth.signUpTitle');

  const errorKey =
    mutation.error instanceof AuthFailure ? mutation.error.key : mutation.error ? 'generic' : null;
  const emailError = errorKey === 'invalidEmail' ? t('auth.errors.invalidEmail') : null;
  const passwordError =
    errorKey === 'passwordTooShort' || errorKey === 'passwordRequired'
      ? t(`auth.errors.${errorKey}`)
      : null;
  const formError = errorKey && !emailError && !passwordError ? t(`auth.errors.${errorKey}`) : null;

  const submit = () => {
    if (mode === 'sign-up' && !consent) {
      setConsentError(true);
      return;
    }
    const input = { email: email.trim(), password };
    if (mode === 'sign-in') {
      signIn.mutate(input, { onSuccess: () => router.back() });
    } else {
      signUp.mutate(input, {
        onSuccess: ({ needsConfirmation }) =>
          needsConfirmation ? setSentTo(input.email) : router.back(),
      });
    }
  };

  if (!isBackendConfigured) {
    return (
      <Screen edges={[]}>
        <StackHeader title={title} />
        <Banner title={t('auth.notConfiguredTitle')} body={t('auth.notConfiguredBody')} />
      </Screen>
    );
  }

  if (sentTo) {
    return (
      <Screen edges={[]}>
        <StackHeader title={title} />
        <EmptyState
          icon={MailCheck}
          title={t('auth.checkEmailTitle')}
          body={t('auth.checkEmailBody', { email: sentTo })}
          action={{ label: t('common.done'), onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  return (
    <Screen edges={[]}>
      <StackHeader title={title} />
      {formError ? <Banner tone="error" title={formError} /> : null}
      <View style={{ gap: spacing.md }}>
        <TextField
          label={t('auth.emailLabel')}
          value={email}
          onChangeText={setEmail}
          error={emailError}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          returnKeyType="next"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />
        <TextField
          ref={passwordRef}
          label={t('auth.passwordLabel')}
          value={password}
          onChangeText={setPassword}
          error={passwordError}
          hint={mode === 'sign-up' ? t('auth.passwordHint') : undefined}
          secureTextEntry
          autoComplete={mode === 'sign-up' ? 'new-password' : 'current-password'}
          textContentType={mode === 'sign-up' ? 'newPassword' : 'password'}
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        {mode === 'sign-up' ? (
          <Toggle
            label={t('auth.consentTerms')}
            description={consentError && !consent ? t('auth.consentRequired') : undefined}
            value={consent}
            onValueChange={(value) => {
              setConsent(value);
              setConsentError(false);
            }}
          />
        ) : null}
      </View>
      <View style={{ gap: spacing.sm }}>
        <Button
          label={mode === 'sign-in' ? t('auth.submitSignIn') : t('auth.submitSignUp')}
          onPress={submit}
          loading={mutation.isPending}
        />
        <Button
          variant="ghost"
          label={mode === 'sign-in' ? t('auth.switchToSignUp') : t('auth.switchToSignIn')}
          onPress={() => router.replace(mode === 'sign-in' ? '/auth/sign-up' : '/auth/sign-in')}
        />
      </View>
    </Screen>
  );
}
