-- Legal documents 2026-12-11 and a separate, explicit consent for data that may reveal religious
-- beliefs (GDPR art. 9(2)(a)), recorded at sign-up next to the Terms and Privacy Policy.

alter table private.user_consents drop constraint user_consents_consent_type_check;
alter table private.user_consents add constraint user_consents_consent_type_check
  check (consent_type in ('terms', 'privacy_policy', 'religious_data', 'marketing_email'));

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_consents jsonb := new.raw_user_meta_data -> 'consents';
  v_type text;
begin
  insert into private.profiles (id) values (new.id);
  insert into private.user_settings (user_id) values (new.id);
  if jsonb_typeof(v_consents) = 'object' then
    foreach v_type in array array['terms', 'privacy_policy', 'religious_data', 'marketing_email'] loop
      if jsonb_typeof(v_consents -> v_type) = 'string' and length(v_consents ->> v_type) between 1 and 40 then
        insert into private.user_consents (user_id, consent_type, document_version, granted)
        values (new.id, v_type, v_consents ->> v_type, true);
      end if;
    end loop;
  end if;
  return new;
end;
$$;
revoke execute on function private.handle_new_user() from public, anon, authenticated;

update ops.app_configuration
set value = '{"terms": "2026-12-11", "privacy_policy": "2026-12-11", "religious_data": "2026-12-11"}'
where key = 'legal.document_versions';
