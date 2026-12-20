/** Where a file stands on the review desk (D-39), given its latest decision. */
export type ReviewState = 'pending' | 'edited' | 'changes' | 'approved';

export function reviewState(
  hash: string,
  decision: { content_hash: string; decision: string } | undefined,
): ReviewState {
  if (!decision) return 'pending';
  if (decision.content_hash !== hash) return 'edited';
  return decision.decision === 'approved' ? 'approved' : 'changes';
}

/** The filter a file shows under: a text changed since the decision needs reading again. */
export function reviewFilter(state: ReviewState): 'pending' | 'changes' | 'approved' {
  return state === 'edited' ? 'pending' : state;
}

/** Text to paste to Claude with the changes asked for. */
export function changesForClaude(
  header: string,
  items: readonly { path: string; title: string; comment: string }[],
): string {
  return [header, '', ...items.map((i) => `- content/${i.path} (${i.title}): ${i.comment}`)].join(
    '\n',
  );
}

/** **bold** spans of a Markdown line. */
export function inlineSpans(line: string): { text: string; bold: boolean }[] {
  return line
    .split(/(\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part) =>
      part.startsWith('**') && part.endsWith('**')
        ? { text: part.slice(2, -2), bold: true }
        : { text: part, bold: false },
    );
}
