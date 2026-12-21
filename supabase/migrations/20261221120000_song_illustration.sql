-- D-43: the cover of each song, chosen in the admin panel from LUMEN's own watercolour
-- illustrations (content/illustrations). Empty means the app chooses one from the psalm the
-- song sings. Additive migration.

alter table content.songs
  add column illustration text
  constraint songs_illustration_known check (
    illustration is null
    or illustration in ('shepherd', 'lamp', 'tree', 'hills', 'waters', 'stars', 'harp', 'rock')
  );
