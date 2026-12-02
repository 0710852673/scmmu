-- Disposable PostgreSQL schema used only by GitHub Actions migration integration tests.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
DO $$ BEGIN
  CREATE ROLE anon NOLOGIN;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE ROLE authenticated NOLOGIN;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  CREATE ROLE service_role NOLOGIN;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE public.release_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_no text NOT NULL UNIQUE,
  letter_date date NOT NULL,
  event_name text NOT NULL,
  body text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft',
  template_id uuid,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.release_letter_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  letter_id uuid NOT NULL REFERENCES public.release_letters(id) ON DELETE CASCADE,
  member_user_id uuid,
  full_name text NOT NULL,
  class_name text NOT NULL,
  position integer NOT NULL
);
CREATE SEQUENCE public.release_letter_ref_seq START 1;
CREATE OR REPLACE FUNCTION public.next_release_letter_ref()
RETURNS text LANGUAGE sql AS $function$
  SELECT 'SCCMU-TEST-' || nextval('public.release_letter_ref_seq')::text
$function$;

CREATE TABLE public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  submitted_by uuid NOT NULL,
  review_status text NOT NULL,
  deleted_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.gallery_items (LIKE public.projects INCLUDING ALL);
CREATE TABLE public.announcements (LIKE public.projects INCLUDING ALL);

CREATE TABLE public.profiles (id uuid PRIMARY KEY, full_name text);
INSERT INTO public.profiles(id,full_name) VALUES ('10000000-0000-4000-8000-000000000001','CI Admin');
