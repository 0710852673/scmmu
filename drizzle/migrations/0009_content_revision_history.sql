-- Persist content snapshots for reviewable content. Values are explicitly allowlisted.
CREATE TABLE IF NOT EXISTS public.content_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type text NOT NULL CHECK (entity_type IN ('projects','gallery_items','announcements')),
  entity_id uuid NOT NULL,
  version integer NOT NULL CHECK (version > 0),
  operation text NOT NULL CHECK (operation IN ('insert','update','delete')),
  snapshot jsonb NOT NULL,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(entity_type, entity_id, version)
);
CREATE INDEX IF NOT EXISTS content_revisions_entity_idx
  ON public.content_revisions(entity_type, entity_id, version DESC);
ALTER TABLE public.content_revisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.content_revisions FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.content_revisions TO service_role;

CREATE OR REPLACE FUNCTION public.capture_content_revision()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_row jsonb;
  v_id uuid;
  v_version integer;
  v_actor uuid;
BEGIN
  v_row := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
  v_id := (v_row->>'id')::uuid;
  PERFORM pg_advisory_xact_lock(hashtext(TG_TABLE_NAME), hashtext(v_id::text));
  SELECT COALESCE(MAX(version), 0) + 1 INTO v_version
  FROM public.content_revisions
  WHERE entity_type = TG_TABLE_NAME AND entity_id = v_id;
  v_actor := NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;

  INSERT INTO public.content_revisions(entity_type, entity_id, version, operation, snapshot, created_by)
  VALUES (
    TG_TABLE_NAME,
    v_id,
    v_version,
    lower(TG_OP),
    jsonb_strip_nulls(jsonb_build_object(
      'id', v_row->'id',
      'title', v_row->'title',
      'description', v_row->'description',
      'body', v_row->'body',
      'caption', v_row->'caption',
      'image_url', v_row->'image_url',
      'media_url', v_row->'media_url',
      'category', v_row->'category',
      'published', v_row->'published',
      'review_status', v_row->'review_status',
      'review_note', v_row->'review_note',
      'deleted_at', v_row->'deleted_at'
    )),
    v_actor
  );
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS projects_capture_revision ON public.projects;
CREATE TRIGGER projects_capture_revision AFTER INSERT OR UPDATE OR DELETE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.capture_content_revision();
DROP TRIGGER IF EXISTS gallery_items_capture_revision ON public.gallery_items;
CREATE TRIGGER gallery_items_capture_revision AFTER INSERT OR UPDATE OR DELETE ON public.gallery_items
FOR EACH ROW EXECUTE FUNCTION public.capture_content_revision();
DROP TRIGGER IF EXISTS announcements_capture_revision ON public.announcements;
CREATE TRIGGER announcements_capture_revision AFTER INSERT OR UPDATE OR DELETE ON public.announcements
FOR EACH ROW EXECUTE FUNCTION public.capture_content_revision();
