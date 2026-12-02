-- Restricted operational incident register. Sensitive values must be sanitized by server code.
CREATE TABLE IF NOT EXISTS public.operational_incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 160),
  description text NOT NULL DEFAULT '' CHECK (length(description) <= 1000),
  severity text NOT NULL CHECK (severity IN ('low','medium','high','critical')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','acknowledged','resolved')),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid NOT NULL,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS operational_incidents_status_idx ON public.operational_incidents(status, severity, created_at DESC);
ALTER TABLE public.operational_incidents ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.operational_incidents FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.operational_incidents TO service_role;
