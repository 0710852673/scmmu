-- Human-approved Telegram message outbox. No client can read or mutate this table directly.
CREATE TABLE IF NOT EXISTS public.telegram_message_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message text NOT NULL CHECK (length(btrim(message)) BETWEEN 1 AND 4096),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sending','sent','rejected','failed')),
  created_by uuid NOT NULL,
  reviewed_by uuid,
  review_note text CHECK (review_note IS NULL OR length(review_note) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  delivery_started_at timestamptz,
  sent_at timestamptz,
  telegram_message_id bigint,
  delivery_error text CHECK (delivery_error IS NULL OR length(delivery_error) <= 160)
);

CREATE INDEX IF NOT EXISTS telegram_message_drafts_status_created_idx
  ON public.telegram_message_drafts(status, created_at DESC);

ALTER TABLE public.telegram_message_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.telegram_message_drafts FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.telegram_message_drafts TO service_role;
