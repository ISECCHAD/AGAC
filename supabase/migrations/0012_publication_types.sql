-- 0012 — Climate Knowledge Repository: more document types.
-- Additive only: new values on the publication_type enum. No table, row or existing value is changed.
-- (Postgres accepts ADD VALUE inside a transaction from version 12; the new values are not used here.)
alter type public.publication_type add value if not exists 'technical_paper';
alter type public.publication_type add value if not exists 'climate_assessment';
alter type public.publication_type add value if not exists 'environmental_study';
alter type public.publication_type add value if not exists 'institutional_report';
alter type public.publication_type add value if not exists 'youth_consultation';
alter type public.publication_type add value if not exists 'open_educational_resource';
