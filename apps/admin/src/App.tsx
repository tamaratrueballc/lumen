import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { I18nextProvider, useTranslation } from 'react-i18next';
import type { Session } from '@supabase/supabase-js';
import { spacing } from '@lumen/ui-tokens';
import { isAdmin } from './api';
import { i18n } from './i18n';
import { Invitations } from './Invitations';
import { Review } from './Review';
import { SignIn } from './SignIn';
import { SongEditor } from './SongEditor';
import { SongList } from './SongList';
import { supabase } from './supabase';
import { Button, Card, Page, Text } from './ui';

export function App() {
  return (
    <I18nextProvider i18n={i18n}>
      <ScrollView style={{ flex: 1 }}>
        <Shell />
      </ScrollView>
    </I18nextProvider>
  );
}

type Access = 'checking' | 'signedOut' | 'notAdmin' | 'admin';

function Shell() {
  const { t } = useTranslation();
  // undefined = still reading the stored session.
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [checked, setChecked] = useState<{ userId: string; admin: boolean } | null>(null);
  const [open, setOpen] = useState<string | 'new' | null>(null);
  const [section, setSection] = useState<'review' | 'songs' | 'invitations'>('review');

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  useEffect(() => {
    if (!userId) return;
    let live = true;
    isAdmin()
      .catch(() => false)
      .then((admin) => live && setChecked({ userId, admin }));
    return () => {
      live = false;
    };
  }, [userId]);

  const access: Access =
    session === undefined
      ? 'checking'
      : !session
        ? 'signedOut'
        : checked?.userId !== session.user.id
          ? 'checking'
          : checked.admin
            ? 'admin'
            : 'notAdmin';

  if (!supabase)
    return (
      <Page>
        <Text size={28} bold>
          {t('admin.title')}
        </Text>
        <Card>
          <Text>{t('admin.notConfigured')}</Text>
        </Card>
      </Page>
    );

  return (
    <Page>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: spacing.md,
        }}
      >
        <Text size={28} bold>
          {t('admin.title')}
        </Text>
        {session ? (
          <Button
            label={t('admin.signOut')}
            variant="secondary"
            onPress={() => void supabase?.auth.signOut()}
          />
        ) : null}
      </View>
      {access === 'checking' ? (
        <Text tone="secondary">{t('admin.loading')}</Text>
      ) : access === 'signedOut' ? (
        <SignIn />
      ) : access === 'notAdmin' ? (
        <Card>
          <Text tone="error">{t('admin.notAdmin')}</Text>
        </Card>
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
            <Button
              label={t('admin.sectionReview')}
              variant={section === 'review' ? 'primary' : 'secondary'}
              onPress={() => {
                setOpen(null);
                setSection('review');
              }}
            />
            <Button
              label={t('admin.sectionSongs')}
              variant={section === 'songs' ? 'primary' : 'secondary'}
              onPress={() => setSection('songs')}
            />
            <Button
              label={t('admin.sectionInvitations')}
              variant={section === 'invitations' ? 'primary' : 'secondary'}
              onPress={() => {
                setOpen(null);
                setSection('invitations');
              }}
            />
          </View>
          {section === 'review' ? (
            <Review />
          ) : section === 'invitations' ? (
            <Invitations />
          ) : open ? (
            <SongEditor
              songId={open === 'new' ? null : open}
              onClose={() => setOpen(null)}
              onCreated={setOpen}
            />
          ) : (
            <SongList onOpen={setOpen} />
          )}
        </>
      )}
    </Page>
  );
}
