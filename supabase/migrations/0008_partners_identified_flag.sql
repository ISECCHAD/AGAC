-- 13 December 2026, on ISEC CHAD's instruction. Non-destructive: updates and one insert.
-- 1. République du Tchad: shown first, with the national flag (the coat of arms is no longer used).
-- 2. "YL" logo identified as YALI Chad; cardinal logo identified as Climate Cardinals.

insert into public.media_assets (storage_path, mime_type, alt_fr, alt_en, usage_permission)
values ('/partners/drapeau-tchad.png', 'image/png', 'Drapeau de la République du Tchad', 'Flag of the Republic of Chad', 'authorised');

update public.partners
set logo_id = (select id from public.media_assets where storage_path = '/partners/drapeau-tchad.png'),
    status = 'published'
where slug = 'republique-du-tchad';
update public.partner_editions set display_order = 0
where edition_id = '2025' and partner_id = (select id from public.partners where slug = 'republique-du-tchad');
update public.partner_internal
set admin_note = 'Shown first with the national flag, on ISEC CHAD''s instruction (13 December 2026). The nature of the relationship is still to be documented; ministry representatives'' participation must NOT be recorded as a partnership.'
where partner_id = (select id from public.partners where slug = 'republique-du-tchad');

update public.media_assets
set storage_path = '/partners/yali-chad.png', alt_fr = 'YALI Chad', alt_en = 'YALI Chad', usage_permission = 'authorised'
where storage_path = '/partners/unidentified-yl-tchad.png';
update public.partners
set slug = 'yali-chad', name_fr = 'YALI Chad', name_en = 'YALI Chad', short_name = 'YALI Chad', status = 'published'
where slug = 'a-identifier-yl';
update public.partner_internal set admin_note = 'Identified by ISEC CHAD on 13 December 2026 (logo “YL”). Official website to add.'
where partner_id = (select id from public.partners where slug = 'yali-chad');

update public.media_assets
set storage_path = '/partners/climate-cardinals.png', alt_fr = 'Climate Cardinals', alt_en = 'Climate Cardinals', usage_permission = 'authorised'
where storage_path = '/partners/unidentified-cardinal.png';
update public.partners
set slug = 'climate-cardinals', name_fr = 'Climate Cardinals', name_en = 'Climate Cardinals', short_name = 'Climate Cardinals',
    website = 'https://www.climatecardinals.org/', website_verified = true, status = 'published'
where slug = 'a-identifier-cardinal';
update public.partner_internal set admin_note = 'Identified by ISEC CHAD on 13 December 2026, with its website.'
where partner_id = (select id from public.partners where slug = 'climate-cardinals');
