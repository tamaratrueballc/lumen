-- LUMEN · Phase 1 · Approved translations (reference metadata, not demo data).
-- Licences start as 'pending' and translations as inactive: a person must verify each
-- licence (tools/import-bible verify-license) before the text can be published.

insert into content.content_licenses (source_key, title, license_name, license_url, source_url, attribution, conditions) values
  ('bible.bsb', 'Berean Standard Bible (BSB)', 'Public domain (dedicated 30 April 2023)',
   'https://berean.bible/terms.htm', 'https://ebible.org/Scriptures/engbsb_usfm.zip',
   'The Holy Bible, Berean Standard Bible, BSB is produced in cooperation with Bible Hub, Discovery Bible, OpenBible.com, and the Berean Bible Translation Committee. This text of God''s Word has been dedicated to the public domain.',
   'The Berean name may only be used for the verbatim official text. Attribution appreciated, not required.'),
  ('bible.web', 'World English Bible (WEB)', 'Public domain; "World English Bible" is a trademark of eBible.org',
   'https://ebible.org/eng-web/copyright.htm', 'https://ebible.org/Scriptures/eng-web_usfm.zip',
   'World English Bible (WEB), public domain, from eBible.org.',
   'If the text is changed in any way, it must not be called the World English Bible.'),
  ('bible.kjv', 'King James Version (KJV)', 'Public domain outside the United Kingdom (Crown rights in the UK)',
   'https://ebible.org/kjv/copr.htm', 'https://ebible.org/Scriptures/eng-kjv_usfm.zip',
   'King James Version (1769 standardised text), courtesy of the CrossWire Bible Society and eBible.org.',
   'Must not be offered to United Kingdom accounts (Letters Patent / Crown copyright).');

insert into content.bible_translations (code, name, language, license_id, source_url, excluded_countries, canon, is_active, sort_order)
select v.code, v.name, 'en', l.id, l.source_url, v.excluded, v.canon, false, v.sort_order
from (values
  ('BSB', 'Berean Standard Bible', 'bible.bsb', '{}'::text[], 'protestant', 1),
  ('WEB', 'World English Bible', 'bible.web', '{}'::text[], 'ecumenical', 2),
  ('KJV', 'King James Version', 'bible.kjv', '{GB}'::text[], 'protestant', 3)
) as v(code, name, source_key, excluded, canon, sort_order)
join content.content_licenses l on l.source_key = v.source_key;
