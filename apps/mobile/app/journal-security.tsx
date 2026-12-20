import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react-native';
import {
  createJournalKey,
  PASSPHRASE_MIN,
  rewrapWithPassphrase,
  unlockWithPassphrase,
  unlockWithRecoveryCode,
  type WrappedJournalKey,
} from '@lumen/core';
import { spacing } from '@lumen/ui-tokens';
import {
  Banner,
  Button,
  Card,
  EmptyState,
  Screen,
  StackHeader,
  Text,
  TextField,
  Toggle,
} from '@/components';
import { useSession } from '@/features/account/auth';
import {
  lockJournal,
  refreshJournalLock,
  saveNewJournalKey,
  saveRewrapped,
  secureRandom,
  unlockJournal,
  useJournalLock,
} from '@/features/journal/journal-lock';
import { useIsOffline } from '@/lib/network';
import { useTheme } from '@/theme/ThemeProvider';

/** Two passphrase fields with their checks. */
function NewPassphrase({
  value,
  onChange,
}: {
  value: { first: string; second: string };
  onChange: (v: { first: string; second: string }) => void;
}) {
  const { t } = useTranslation();
  const short = value.first.length > 0 && value.first.length < PASSPHRASE_MIN;
  const differs = value.second.length > 0 && value.second !== value.first;
  return (
    <>
      <TextField
        label={t('journalLock.newPassphrase')}
        value={value.first}
        onChangeText={(first) => onChange({ ...value, first })}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        hint={t('journalLock.passphraseHint', { count: PASSPHRASE_MIN })}
        error={short ? t('journalLock.tooShort', { count: PASSPHRASE_MIN }) : null}
      />
      <TextField
        label={t('journalLock.repeatPassphrase')}
        value={value.second}
        onChangeText={(second) => onChange({ ...value, second })}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        error={differs ? t('journalLock.differs') : null}
      />
    </>
  );
}

const validNew = (p: { first: string; second: string }) =>
  p.first.length >= PASSPHRASE_MIN && p.first === p.second;

/** Turning the end-to-end encrypted journal on, unlocking it, recovering it (D-35). */
export default function JournalSecurityScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { session, loading } = useSession();
  const offline = useIsOffline();
  const userId = session?.user.id ?? null;
  const status = useJournalLock((s) => (s.userId === userId ? s.status : 'unknown'));
  const wrapped = useJournalLock((s) => s.wrapped);
  const key = useJournalLock((s) => s.key);

  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [mode, setMode] = useState<'main' | 'recover' | 'change'>('main');
  const [passphrase, setPassphrase] = useState('');
  const [code, setCode] = useState('');
  const [next, setNext] = useState({ first: '', second: '' });
  const [pending, setPending] = useState<{
    key: Uint8Array;
    recoveryCode: string;
    wrapped: WrappedJournalKey;
  } | null>(null);
  const [noted, setNoted] = useState(false);

  const check = async () => {
    if (!userId) return;
    setChecking(true);
    await refreshJournalLock(userId);
    setChecking(false);
  };
  useEffect(() => {
    if (userId) void refreshJournalLock(userId);
  }, [userId]);

  const reset = (message: string | null = null) => {
    setMode('main');
    setPassphrase('');
    setCode('');
    setNext({ first: '', second: '' });
    setError(null);
    setDone(message);
  };

  // Each step is slow on purpose (scrypt): show it as busy.
  const step = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      await work();
    } catch {
      setError(t('journalLock.failed'));
    } finally {
      setBusy(false);
    }
  };

  const header = <StackHeader title={t('journalLock.title')} />;

  if (!userId) {
    return (
      <Screen edges={[]}>
        {header}
        <EmptyState
          icon={ShieldCheck}
          title={t('journalLock.title')}
          body={loading ? t('journalLock.checking') : t('journalLock.needsAccount')}
          {...(loading
            ? {}
            : {
                action: {
                  label: t('journalLock.createAccount'),
                  onPress: () => router.push('/auth/sign-up'),
                },
              })}
        />
      </Screen>
    );
  }

  const intro = (
    <Text variant="body" tone="secondary">
      {t('journalLock.intro')}
    </Text>
  );
  const feedback = (
    <>
      {error ? <Banner tone="error" title={error} /> : null}
      {done ? <Banner tone="info" title={done} /> : null}
    </>
  );

  if (status === 'unknown') {
    return (
      <Screen edges={[]}>
        {header}
        {intro}
        {offline ? (
          <Banner tone="offline" title={t('journalLock.offline')} />
        ) : (
          <Text variant="body">{t('journalLock.checking')}</Text>
        )}
        <Button
          label={t('journalLock.tryAgain')}
          variant="secondary"
          loading={checking}
          onPress={() => void check()}
        />
      </Screen>
    );
  }

  if (pending) {
    return (
      <Screen edges={[]}>
        {header}
        <Text variant="heading" accessibilityRole="header">
          {t('journalLock.codeTitle')}
        </Text>
        <Text variant="body">{t('journalLock.codeBody')}</Text>
        <Card tone="secondary" style={{ alignItems: 'center' }}>
          <Text
            variant="title"
            selectable
            accessibilityLabel={pending.recoveryCode.split('').join(' ')}
          >
            {pending.recoveryCode}
          </Text>
        </Card>
        <Text variant="caption" tone="secondary">
          {t('journalLock.codeWarning')}
        </Text>
        <Toggle label={t('journalLock.codeNoted')} value={noted} onValueChange={setNoted} />
        {feedback}
        <Button
          label={t('journalLock.turnOn')}
          icon={ShieldCheck}
          disabled={!noted || offline}
          loading={busy}
          onPress={() =>
            void step(async () => {
              const result = await saveNewJournalKey(userId, pending.key, pending.wrapped);
              if (result === 'ok') {
                setPending(null);
                setNoted(false);
                reset(t('journalLock.turnedOn'));
              } else if (result === 'exists') {
                setPending(null);
                await refreshJournalLock(userId);
                setError(t('journalLock.alreadyOn'));
              } else setError(t('journalLock.failed'));
            })
          }
        />
        <Button
          label={t('common.cancel')}
          variant="ghost"
          onPress={() => {
            setPending(null);
            setNoted(false);
          }}
        />
      </Screen>
    );
  }

  if (status === 'off') {
    return (
      <Screen edges={[]}>
        {header}
        {intro}
        <Card style={{ gap: spacing.sm }}>
          <Text variant="bodyStrong">{t('journalLock.howTitle')}</Text>
          <Text variant="body">{t('journalLock.how1')}</Text>
          <Text variant="body">{t('journalLock.how2')}</Text>
          <Text variant="body">{t('journalLock.how3')}</Text>
        </Card>
        <NewPassphrase value={next} onChange={setNext} />
        {offline ? <Banner tone="offline" title={t('journalLock.offline')} /> : null}
        {feedback}
        <Button
          label={t('journalLock.continue')}
          disabled={!validNew(next) || offline}
          loading={busy}
          onPress={() =>
            void step(async () => {
              setPending(await createJournalKey(next.first, secureRandom));
              setNext({ first: '', second: '' });
            })
          }
        />
      </Screen>
    );
  }

  if (status === 'locked' || !key || !wrapped) {
    if (mode === 'recover' && wrapped)
      return (
        <Screen edges={[]}>
          {header}
          <Text variant="body">{t('journalLock.recoverIntro')}</Text>
          <TextField
            label={t('journalLock.recoveryCode')}
            value={code}
            onChangeText={setCode}
            autoCapitalize="characters"
            autoCorrect={false}
          />
          <NewPassphrase value={next} onChange={setNext} />
          {feedback}
          <Button
            label={t('journalLock.recover')}
            disabled={!code.trim() || !validNew(next) || offline}
            loading={busy}
            onPress={() =>
              void step(async () => {
                const found = await unlockWithRecoveryCode(wrapped, code);
                if (!found) {
                  setError(t('journalLock.wrongCode'));
                  return;
                }
                const rewrapped = await rewrapWithPassphrase(
                  wrapped,
                  found,
                  next.first,
                  secureRandom,
                );
                if (await saveRewrapped(userId, found, rewrapped))
                  reset(t('journalLock.recovered'));
                else setError(t('journalLock.failed'));
              })
            }
          />
          <Button label={t('common.back')} variant="ghost" onPress={() => reset()} />
        </Screen>
      );
    return (
      <Screen edges={[]}>
        {header}
        <View
          accessible
          style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}
        >
          <LockKeyhole color={colors.primary} size={22} strokeWidth={1.75} />
          <Text variant="body" style={{ flex: 1 }}>
            {t('journalLock.lockedBody')}
          </Text>
        </View>
        <TextField
          label={t('journalLock.passphrase')}
          value={passphrase}
          onChangeText={setPassphrase}
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
        />
        {feedback}
        <Button
          label={t('journalLock.unlock')}
          icon={KeyRound}
          disabled={!passphrase || !wrapped}
          loading={busy}
          onPress={() =>
            void step(async () => {
              const found = wrapped ? await unlockWithPassphrase(wrapped, passphrase) : null;
              if (!found) {
                setError(t('journalLock.wrongPassphrase'));
                return;
              }
              await unlockJournal(userId, found);
              reset(t('journalLock.unlocked'));
            })
          }
        />
        <Button
          label={t('journalLock.forgot')}
          variant="ghost"
          onPress={() => {
            reset();
            setMode('recover');
          }}
        />
      </Screen>
    );
  }

  // Unlocked.
  if (mode === 'change')
    return (
      <Screen edges={[]}>
        {header}
        <NewPassphrase value={next} onChange={setNext} />
        {feedback}
        <Button
          label={t('journalLock.change')}
          disabled={!validNew(next) || offline}
          loading={busy}
          onPress={() =>
            void step(async () => {
              const rewrapped = await rewrapWithPassphrase(wrapped, key, next.first, secureRandom);
              if (await saveRewrapped(userId, key, rewrapped)) reset(t('journalLock.changed'));
              else setError(t('journalLock.failed'));
            })
          }
        />
        <Button label={t('common.back')} variant="ghost" onPress={() => reset()} />
      </Screen>
    );

  return (
    <Screen edges={[]}>
      {header}
      <View accessible style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
        <ShieldCheck color={colors.primary} size={22} strokeWidth={1.75} />
        <Text variant="bodyStrong" style={{ flex: 1 }}>
          {t('journalLock.onBody')}
        </Text>
      </View>
      <Text variant="body" tone="secondary">
        {Platform.OS === 'web' ? t('journalLock.onWeb') : t('journalLock.onDevice')}
      </Text>
      {feedback}
      <Button
        label={t('journalLock.changeTitle')}
        variant="secondary"
        icon={KeyRound}
        onPress={() => {
          reset();
          setMode('change');
        }}
      />
      <Button
        label={t('journalLock.lockHere')}
        variant="ghost"
        icon={LockKeyhole}
        onPress={() =>
          void step(async () => {
            await lockJournal(userId);
            reset(t('journalLock.lockedHere'));
          })
        }
      />
    </Screen>
  );
}
