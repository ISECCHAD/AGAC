-- Logo display for the 12 published AGAC 2025 partners, requested by ISEC CHAD on 13 December 2026.
-- République du Tchad and the two unidentified organisations stay 'to_confirm' (pending validation).
-- Non-destructive: only updates the permission flag and one display name.
update public.media_assets set usage_permission = 'authorised'
where storage_path in (
  '/partners/undp.png', '/partners/oim.png', '/partners/oxford-smith-school.png', '/partners/sei.png',
  '/partners/youngo.png', '/partners/data-pop-alliance.png', '/partners/global-call.png',
  '/partners/africa-circular.png', '/partners/initiative-developpement.png', '/partners/jma.png',
  '/partners/cefod.png', '/partners/commune-ndjamena.png'
);

-- House style: no dash between two phrases.
update public.partners
set name_fr = 'YOUNGO, circonscription officielle de la jeunesse de la CCNUCC',
    name_en = 'YOUNGO, Official Youth Constituency of the UNFCCC'
where slug = 'youngo';
update public.media_assets
set alt_fr = 'YOUNGO, circonscription officielle de la jeunesse de la CCNUCC',
    alt_en = 'YOUNGO, Official Youth Constituency of the UNFCCC'
where storage_path = '/partners/youngo.png';
