import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { signInSchema } from '@lumen/core';
import { supabase } from './supabase';
import { Button, Card, Field, Text } from './ui';

export function SignIn() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const parsed = signInSchema.safeParse({ email, password });
    if (!parsed.success || !supabase) {
      setFailed(true);
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setBusy(false);
    setFailed(!!error);
  };

  return (
    <Card title={t('admin.signInTitle')}>
      <Field label={t('admin.email')} value={email} onChange={setEmail} type="email" />
      <Field label={t('admin.password')} value={password} onChange={setPassword} secure />
      {failed ? <Text tone="error">{t('admin.signInFailed')}</Text> : null}
      <Button label={t('admin.signIn')} onPress={() => void submit()} disabled={busy} />
    </Card>
  );
}
