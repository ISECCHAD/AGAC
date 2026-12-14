-- Non-destructive: internal notes only. The Climate Cardinals logo keeps the same path
-- (/partners/climate-cardinals.png); only the file served at that path changes.
update public.partner_internal set admin_note = 'Identified by ISEC CHAD on 13 December 2026 (logo “YL”). No official website, confirmed by ISEC CHAD on 13 December 2026.'
where partner_id = (select id from public.partners where slug = 'yali-chad');
update public.partner_internal set admin_note = 'Identified by ISEC CHAD on 13 December 2026, with its website. Full logo with name (white on black, as supplied), confirmed by ISEC CHAD on 13 December 2026.'
where partner_id = (select id from public.partners where slug = 'climate-cardinals');
