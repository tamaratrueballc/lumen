import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { radii, spacing } from '@lumen/ui-tokens';
import { listReviews, removeReview, saveReview, type ContentReview } from './api';
import reviewBundle from './generated/review-items.json';
import {
  changesForClaude,
  inlineSpans,
  reviewFilter,
  reviewState,
  type ReviewState,
} from './review-state';
import { Button, Card, Field, Text, colors } from './ui';

/** Built from content/ by `pnpm content:build` (tools/editorial/src/review.ts). */
interface ReviewItem {
  path: string;
  kind: 'explanation' | 'introduction' | 'devotional' | 'journey' | 'verses';
  title: string;
  subtitle: string;
  body: string;
  author: string;
  aiDrafted: boolean;
  hash: string;
}
const ITEMS = (reviewBundle as { items: ReviewItem[] }).items;

type Filter = 'pending' | 'changes' | 'approved';

/**
 * Review desk (D-39): every text waiting for Paul, to read and approve (or ask for changes)
 * right here. Approvals are published into the app by an hourly task.
 */
export function Review() {
  const { t } = useTranslation();
  const [decisions, setDecisions] = useState<Map<string, ContentReview> | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>('pending');
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(() => {
    listReviews()
      .then((rows) => setDecisions(new Map(rows.map((r) => [r.item_path, r]))))
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const states = useMemo(
    () => new Map(ITEMS.map((i) => [i.path, reviewState(i.hash, decisions?.get(i.path))])),
    [decisions],
  );
  const counts = { pending: 0, changes: 0, approved: 0 };
  for (const s of states.values()) counts[reviewFilter(s)]++;

  if (failed)
    return (
      <Card>
        <Text tone="error">{t('admin.loadFailed')}</Text>
        <Button
          label={t('admin.retry')}
          variant="secondary"
          onPress={() => {
            setFailed(false);
            load();
          }}
        />
      </Card>
    );
  if (!decisions) return <Text tone="secondary">{t('admin.loading')}</Text>;

  const changed = (row: ContentReview | null, path: string) => {
    setDecisions((d) => {
      const next = new Map(d);
      if (row) next.set(path, row);
      else next.delete(path);
      return next;
    });
  };

  const item = open ? ITEMS.find((i) => i.path === open) : undefined;
  if (item) {
    const nextPending = () =>
      ITEMS.find((i) => i.path !== item.path && reviewFilter(states.get(i.path)!) === 'pending')
        ?.path ?? null;
    return (
      <ReviewDetail
        item={item}
        decision={decisions.get(item.path)}
        state={states.get(item.path)!}
        onChanged={(row) => changed(row, item.path)}
        onBack={() => setOpen(null)}
        onNext={() => setOpen(nextPending())}
      />
    );
  }

  const shown = ITEMS.filter((i) => reviewFilter(states.get(i.path)!) === filter);
  const asked = ITEMS.filter((i) => states.get(i.path) === 'changes').map((i) => ({
    path: i.path,
    title: i.title,
    comment: decisions.get(i.path)?.comment ?? '',
  }));

  return (
    <View style={{ gap: spacing.md }}>
      <Card title={t('admin.reviewTitle')}>
        <Text tone="secondary">{t('admin.reviewIntro')}</Text>
        {ITEMS.length === 0 ? <Text>{t('admin.reviewNothing')}</Text> : null}
        <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
          {(['pending', 'changes', 'approved'] as const).map((f) => (
            <Button
              key={f}
              label={t(
                f === 'pending'
                  ? 'admin.reviewFilterPending'
                  : f === 'changes'
                    ? 'admin.reviewFilterChanges'
                    : 'admin.reviewFilterApproved',
                { count: counts[f] },
              )}
              variant={filter === f ? 'primary' : 'secondary'}
              onPress={() => setFilter(f)}
            />
          ))}
        </View>
        {filter === 'changes' && asked.length > 0 ? (
          <>
            <Button
              label={t('admin.reviewCopyForClaude')}
              variant="secondary"
              onPress={() => {
                void navigator.clipboard
                  ?.writeText(changesForClaude(t('admin.reviewCopyHeader'), asked))
                  .then(() => setCopied(true));
              }}
            />
            {copied ? <Text tone="success">{t('admin.reviewCopied')}</Text> : null}
          </>
        ) : null}
      </Card>

      {shown.length === 0 ? (
        <Text tone="secondary">{t('admin.reviewEmptyFilter')}</Text>
      ) : (
        <View style={{ gap: spacing.xs }}>
          {shown.map((i) => (
            <Row
              key={i.path}
              item={i}
              state={states.get(i.path)!}
              comment={decisions.get(i.path)?.comment ?? ''}
              onOpen={() => setOpen(i.path)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

function StatusLine({ state, comment }: { state: ReviewState; comment: string }) {
  const { t } = useTranslation();
  if (state === 'pending') return null;
  return (
    <Text
      size={14}
      tone={state === 'approved' ? 'success' : state === 'changes' ? 'error' : 'secondary'}
    >
      {state === 'approved'
        ? t('admin.reviewStatusApproved')
        : state === 'changes'
          ? t('admin.reviewStatusChanges', { comment })
          : t('admin.reviewStatusEdited')}
    </Text>
  );
}

function Row({
  item,
  state,
  comment,
  onOpen,
}: {
  item: ReviewItem;
  state: ReviewState;
  comment: string;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onOpen}
      style={({ pressed }) => ({
        padding: spacing.md,
        borderRadius: radii.control,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: pressed ? colors.surfaceSecondary : colors.surface,
        gap: 2,
      })}
    >
      <Text size={14} tone="secondary">
        {t(`admin.reviewKind.${item.kind}`)}
      </Text>
      <Text bold>{item.title}</Text>
      {item.subtitle ? (
        <Text size={15} tone="secondary">
          {item.subtitle}
        </Text>
      ) : null}
      <StatusLine state={state} comment={comment} />
    </Pressable>
  );
}

/** Very small Markdown: headings, quotes, list items and **bold**. */
function Body({ source }: { source: string }) {
  return (
    <View style={{ gap: spacing.sm }}>
      {source.split('\n').map((raw, n) => {
        const line = raw.trimEnd();
        if (!line) return null;
        const heading = /^#{1,3}\s+/.exec(line);
        const quote = line.startsWith('> ');
        const text = heading ? line.slice(heading[0].length) : quote ? line.slice(2) : line;
        return (
          <Text
            key={n}
            size={heading ? 21 : 17}
            bold={!!heading}
            tone={quote ? 'secondary' : 'primary'}
            style={quote ? { fontStyle: 'italic', paddingLeft: spacing.md } : undefined}
          >
            {inlineSpans(text).map((s, i) =>
              s.bold ? (
                <Text key={i} bold>
                  {s.text}
                </Text>
              ) : (
                s.text
              ),
            )}
          </Text>
        );
      })}
    </View>
  );
}

function ReviewDetail({
  item,
  decision,
  state,
  onChanged,
  onBack,
  onNext,
}: {
  item: ReviewItem;
  decision: ContentReview | undefined;
  state: ReviewState;
  onChanged: (row: ContentReview | null) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const { t } = useTranslation();
  const [comment, setComment] = useState(
    state === 'changes' || state === 'edited' ? (decision?.comment ?? '') : '',
  );
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const decide = async (choice: 'approved' | 'changes_requested') => {
    if (choice === 'changes_requested' && !comment.trim()) {
      setMessage({ text: t('admin.reviewCommentNeeded'), error: true });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const row = await saveReview({
        item_path: item.path,
        content_hash: item.hash,
        decision: choice,
        comment: choice === 'approved' ? null : comment.trim(),
      });
      onChanged(row);
      setMessage({
        text: t(choice === 'approved' ? 'admin.reviewApproved' : 'admin.reviewChangesSaved'),
      });
    } catch {
      setMessage({ text: t('admin.saveFailed'), error: true });
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    setBusy(true);
    try {
      await removeReview(item.path);
      onChanged(null);
      setMessage(null);
    } catch {
      setMessage({ text: t('admin.saveFailed'), error: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
        <Button label={t('admin.back')} variant="secondary" onPress={onBack} />
        <Button label={t('admin.reviewNext')} variant="secondary" onPress={onNext} />
      </View>
      <Card>
        <Text size={14} tone="secondary">
          {t(`admin.reviewKind.${item.kind}`)}
        </Text>
        <Text size={28} bold>
          {item.title}
        </Text>
        {item.subtitle ? <Text tone="secondary">{item.subtitle}</Text> : null}
        <Text size={14} tone="secondary">
          {item.aiDrafted
            ? t('admin.reviewAiDrafted', { author: item.author })
            : t('admin.reviewWrittenBy', { author: item.author })}
        </Text>
        <StatusLine state={state} comment={decision?.comment ?? ''} />
      </Card>
      <Card>
        <Body source={item.body} />
      </Card>
      <Card>
        <Field
          label={t('admin.reviewComment')}
          hint={t('admin.reviewCommentHint')}
          value={comment}
          onChange={setComment}
          multiline
        />
        <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
          <Button
            label={t('admin.reviewApprove')}
            disabled={busy}
            onPress={() => void decide('approved')}
          />
          <Button
            label={t('admin.reviewAskChanges')}
            variant="secondary"
            disabled={busy}
            onPress={() => void decide('changes_requested')}
          />
          {decision ? (
            <Button
              label={t('admin.reviewUndo')}
              variant="secondary"
              disabled={busy}
              onPress={() => void undo()}
            />
          ) : null}
        </View>
        {message ? <Text tone={message.error ? 'error' : 'success'}>{message.text}</Text> : null}
      </Card>
    </View>
  );
}
