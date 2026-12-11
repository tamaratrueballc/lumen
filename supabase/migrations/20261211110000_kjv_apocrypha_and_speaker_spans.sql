-- KJV now includes the Apocrypha of the 1611 edition (approved 11/12/2026, docs/DECISIONS.md D-13),
-- so its canon is the broader one ("ecumenical" = includes deuterocanonical / apocryphal books).
update content.bible_translations set canon = 'ecumenical' where code = 'KJV';

comment on column content.bible_translations.canon is
  'protestant = 66 books; ecumenical = also deuterocanonical / apocryphal books (WEB, KJV with Apocrypha). '
  'Which books a translation really has is content.bible_books.';

comment on column content.bible_verses.spans is
  'Character ranges in text with presentation semantics, e.g. [{"start":0,"end":5,"style":"wj"}]. '
  'Styles: wj (words of Jesus), add (translator additions, KJV italics), nd (divine name), '
  'speaker (speaker label printed inside the verse, e.g. WEB Song of Songs; show as a label, '
  'leave out when copying or reading aloud the verse).';
