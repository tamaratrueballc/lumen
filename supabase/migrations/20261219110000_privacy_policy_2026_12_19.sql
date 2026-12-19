-- Privacy policy 2026-12-19 (D-31): journal, LUMEN Plus access, invitations, Cloudflare as
-- processor, Supabase region. The explicit religious-data consent follows the privacy policy
-- version; the terms are unchanged. Additive migration.
update ops.app_configuration
set value = '{"terms": "2026-12-11", "privacy_policy": "2026-12-19", "religious_data": "2026-12-19"}'
where key = 'legal.document_versions';
