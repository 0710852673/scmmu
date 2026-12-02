-- Historical leadership terms and assignments, independent of the current public board presentation.
CREATE TABLE IF NOT EXISTS public.leadership_terms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year text NOT NULL CHECK (length(academic_year) = 4 AND academic_year ~ '^[0-9][0-9][0-9][0-9]'),
  starts_on date NOT NULL,
  ends_on date,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','active','closed')),
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on IS NULL OR ends_on >= starts_on)
);
CREATE INDEX IF NOT EXISTS leadership_terms_dates_idx ON public.leadership_terms(starts_on DESC, ends_on);
CREATE TABLE IF NOT EXISTS public.leadership_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id uuid NOT NULL REFERENCES public.leadership_terms(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  position text NOT NULL CHECK (length(btrim(position)) BETWEEN 1 AND 120),
  starts_on date NOT NULL,
  ends_on date,
  handover_from_assignment_id uuid REFERENCES public.leadership_assignments(id) ON DELETE SET NULL,
  handover_note text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on IS NULL OR ends_on >= starts_on),
  CHECK (handover_from_assignment_id IS NULL OR handover_from_assignment_id <> id)
);
CREATE INDEX IF NOT EXISTS leadership_assignments_term_idx ON public.leadership_assignments(term_id, starts_on);
ALTER TABLE public.leadership_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leadership_assignments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.leadership_terms, public.leadership_assignments FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.leadership_terms, public.leadership_assignments TO service_role;
),
  starts_on date NOT NULL,
  ends_on date,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned','active','closed')),
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on IS NULL OR ends_on >= starts_on)
);
CREATE INDEX IF NOT EXISTS leadership_terms_dates_idx ON public.leadership_terms(starts_on DESC, ends_on);
CREATE TABLE IF NOT EXISTS public.leadership_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  term_id uuid NOT NULL REFERENCES public.leadership_terms(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  position text NOT NULL CHECK (length(btrim(position)) BETWEEN 1 AND 120),
  starts_on date NOT NULL,
  ends_on date,
  handover_from_assignment_id uuid REFERENCES public.leadership_assignments(id) ON DELETE SET NULL,
  handover_note text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_on IS NULL OR ends_on >= starts_on),
  CHECK (handover_from_assignment_id IS NULL OR handover_from_assignment_id <> id)
);
CREATE INDEX IF NOT EXISTS leadership_assignments_term_idx ON public.leadership_assignments(term_id, starts_on);
ALTER TABLE public.leadership_terms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leadership_assignments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.leadership_terms, public.leadership_assignments FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.leadership_terms, public.leadership_assignments TO service_role;
