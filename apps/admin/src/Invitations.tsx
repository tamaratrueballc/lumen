import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { radii, spacing } from '@lumen/ui-tokens';
import { addInvitation, listInvitations, removeInvitation, type Invitation } from './api';
import { invitationProblem, normaliseEmail } from './rules';
import { Button, Card, Field, Text, colors } from './ui';

/**
 * Free access to LUMEN Plus for named people (D-30). It works once the person signs in to the
 * app with this email and has confirmed it. Only admins see this list.
 */
export function Invitations() {
  const { t } = useTranslation();
  const [items, setItems] = useState<Invitation[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [endsOn, setEndsOn] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  const fetchItems = useCallback(() => {
    listInvitations()
      .then(setItems)
      .catch(() => setFailed(true));
  }, []);
  useEffect(fetchItems, [fetchItems]);
  const reload = () => {
    setFailed(false);
    fetchItems();
  };

  const add = async () => {
    const problem = invitationProblem(email, endsOn);
    if (problem) {
      setError(t(`admin.invitationProblem.${problem}`));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await addInvitation({
        email: normaliseEmail(email),
        note: note.trim() || null,
        ends_on: endsOn.trim() || null,
      });
      setEmail('');
      setNote('');
      setEndsOn('');
      reload();
    } catch (e) {
      const code = (e as { code?: string }).code;
      setError(t(code === '23505' ? 'admin.invitationExists' : 'admin.saveFailed'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    if (confirming !== id) {
      setConfirming(id);
      return;
    }
    setBusy(true);
    try {
      await removeInvitation(id);
      setConfirming(null);
      reload();
    } catch {
      setError(t('admin.saveFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card title={t('admin.invitationsTitle')}>
        <Text tone="secondary">{t('admin.invitationsIntro')}</Text>
        <Field label={t('admin.email')} value={email} onChange={setEmail} type="email" />
        <Field
          label={t('admin.invitationNote')}
          value={note}
          onChange={setNote}
          hint={t('admin.invitationNoteHint')}
        />
        <Field
          label={t('admin.invitationEnds')}
          value={endsOn}
          onChange={setEndsOn}
          hint={t('admin.invitationEndsHint')}
        />
        {error ? <Text tone="error">{error}</Text> : null}
        <Button
          label={t('admin.invite')}
          onPress={() => void add()}
          disabled={busy || !email.trim()}
        />
      </Card>

      <Card>
        {failed ? (
          <View style={{ gap: spacing.xs }}>
            <Text tone="error">{t('admin.invitationsLoadFailed')}</Text>
            <Button label={t('admin.retry')} variant="secondary" onPress={reload} />
          </View>
        ) : items === null ? (
          <Text tone="secondary">{t('admin.loading')}</Text>
        ) : items.length === 0 ? (
          <Text tone="secondary">{t('admin.noInvitations')}</Text>
        ) : (
          items.map((item) => (
            <View
              key={item.id}
              style={{
                padding: spacing.sm,
                borderRadius: radii.control,
                borderWidth: 1,
                borderColor: colors.border,
                gap: spacing.xs,
              }}
            >
              <Text bold>{item.email}</Text>
              <Text tone="secondary" size={15}>
                {[
                  item.note,
                  item.ends_on
                    ? t('admin.invitationUntil', { date: item.ends_on })
                    : t('admin.invitationNoEnd'),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
              <Button
                label={
                  confirming === item.id ? t('admin.confirmRemoveInvitation') : t('admin.remove')
                }
                variant={confirming === item.id ? 'danger' : 'secondary'}
                disabled={busy}
                onPress={() => void remove(item.id)}
              />
            </View>
          ))
        )}
      </Card>
    </>
  );
}
