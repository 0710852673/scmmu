-- Behavioral assertions for migrations 0007 and 0008. Runs only on disposable CI PostgreSQL.
DO $$
DECLARE
  v_creator uuid := '10000000-0000-4000-8000-000000000001';
  v_other uuid := '10000000-0000-4000-8000-000000000002';
  v_letter jsonb;
  v_letter_id uuid;
  v_claim jsonb;
  v_token uuid;
BEGIN
  IF NOT has_function_privilege('service_role', 'public.save_release_letter_with_members(uuid,date,text,text,jsonb,uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'service_role cannot execute atomic letter save';
  END IF;
  IF has_function_privilege('authenticated', 'public.save_release_letter_with_members(uuid,date,text,text,jsonb,uuid,uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'authenticated unexpectedly can execute atomic letter save';
  END IF;

  v_letter := public.save_release_letter_with_members(
    NULL, current_date, 'CI Test Event', 'Test body',
    '[{"full_name":"Test Member","class_name":"12-A","member_user_id":"10000000-0000-4000-8000-000000000003"}]'::jsonb,
    NULL, v_creator
  );
  v_letter_id := (v_letter->>'id')::uuid;
  IF (SELECT count(*) FROM public.release_letter_members WHERE letter_id = v_letter_id) <> 1 THEN
    RAISE EXCEPTION 'atomic letter save did not insert member';
  END IF;

  BEGIN
    PERFORM public.save_release_letter_with_members(
      v_letter_id, current_date, 'Changed Event', 'Changed body',
      '[{"full_name":"Bad Member","class_name":"12-A","member_user_id":"not-a-uuid"}]'::jsonb,
      NULL, v_creator
    );
    RAISE EXCEPTION 'invalid member UUID should fail';
  EXCEPTION WHEN invalid_text_representation THEN
    NULL;
  END;
  IF (SELECT event_name FROM public.release_letters WHERE id = v_letter_id) <> 'CI Test Event'
     OR (SELECT count(*) FROM public.release_letter_members WHERE letter_id = v_letter_id) <> 1 THEN
    RAISE EXCEPTION 'failed save was not rolled back atomically';
  END IF;

  INSERT INTO public.projects (id,title,submitted_by,review_status,updated_at)
  VALUES ('20000000-0000-4000-8000-000000000001','Verified Project',v_creator,'pending',now());
  v_claim := public.claim_content_submission_notification('projects','20000000-0000-4000-8000-000000000001',v_other);
  IF v_claim IS NOT NULL THEN RAISE EXCEPTION 'wrong submitter claimed notification'; END IF;

  v_claim := public.claim_content_submission_notification('projects','20000000-0000-4000-8000-000000000001',v_creator);
  IF v_claim IS NULL OR v_claim->>'title' <> 'Verified Project' THEN
    RAISE EXCEPTION 'valid pending content could not be claimed';
  END IF;
  v_token := (v_claim->>'claim_token')::uuid;
  IF public.claim_content_submission_notification('projects','20000000-0000-4000-8000-000000000001',v_creator) IS NOT NULL THEN
    RAISE EXCEPTION 'duplicate notification claim was accepted';
  END IF;
  IF NOT public.finish_content_submission_notification('projects','20000000-0000-4000-8000-000000000001',v_token,false) THEN
    RAISE EXCEPTION 'failed claim could not be marked retryable';
  END IF;
  v_claim := public.claim_content_submission_notification('projects','20000000-0000-4000-8000-000000000001',v_creator);
  IF v_claim IS NULL THEN RAISE EXCEPTION 'failed notification was not retryable'; END IF;
  v_token := (v_claim->>'claim_token')::uuid;
  IF NOT public.finish_content_submission_notification('projects','20000000-0000-4000-8000-000000000001',v_token,true) THEN
    RAISE EXCEPTION 'successful claim could not be completed';
  END IF;
  IF public.claim_content_submission_notification('projects','20000000-0000-4000-8000-000000000001',v_creator) IS NOT NULL THEN
    RAISE EXCEPTION 'delivered notification was claimed again';
  END IF;
  IF has_table_privilege('authenticated','public.content_submission_notification_events','SELECT') THEN
    RAISE EXCEPTION 'authenticated unexpectedly has access to notification event table';
  END IF;
END $$;
