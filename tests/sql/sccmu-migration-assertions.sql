-- Behavioral assertions for SCCMU migrations 0007–0012. Runs only on disposable CI PostgreSQL.
DO $sccmu_test$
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
  INSERT INTO public.projects (id,title,submitted_by,review_status,updated_at)
  VALUES ('20000000-0000-4000-8000-000000000002','Revision Seed',v_creator,'pending',now());
  UPDATE public.projects SET title = 'Revision Updated'
  WHERE id = '20000000-0000-4000-8000-000000000002';
  IF (SELECT count(*) FROM public.content_revisions WHERE entity_type='projects' AND entity_id='20000000-0000-4000-8000-000000000002') <> 2 THEN
    RAISE EXCEPTION 'content revision trigger did not capture insert and update';
  END IF;
  IF (SELECT snapshot->>'title' FROM public.content_revisions WHERE entity_id='20000000-0000-4000-8000-000000000002' ORDER BY version DESC LIMIT 1) <> 'Revision Updated' THEN
    RAISE EXCEPTION 'revision snapshot did not capture allowlisted title';
  END IF;

  INSERT INTO public.leadership_terms(academic_year,starts_on,ends_on,status,created_by)
  VALUES ('2027','2027-01-01','2027-12-31','active',v_creator);
  IF (SELECT count(*) FROM public.leadership_terms WHERE academic_year='2027') <> 1 THEN
    RAISE EXCEPTION 'leadership term migration validation failed';
  END IF;
  INSERT INTO public.leadership_assignments(term_id,member_id,position,starts_on,created_by)
  SELECT id,'10000000-0000-4000-8000-000000000001','Director','2027-01-01',v_creator
  FROM public.leadership_terms WHERE academic_year='2027';
  IF (SELECT count(*) FROM public.leadership_assignments) <> 1 THEN
    RAISE EXCEPTION 'leadership assignment migration validation failed';
  END IF;

  INSERT INTO public.operational_incidents(title,description,severity,created_by)
  VALUES ('CI incident','Isolated test incident','low',v_creator);
  IF (SELECT count(*) FROM public.operational_incidents WHERE title='CI incident') <> 1 THEN
    RAISE EXCEPTION 'incident migration validation failed';
  END IF;
  IF NOT has_table_privilege('service_role','public.telegram_message_drafts','INSERT') THEN
    RAISE EXCEPTION 'service_role cannot create Telegram drafts';
  END IF;
  IF has_table_privilege('authenticated','public.telegram_message_drafts','SELECT')
     OR has_table_privilege('authenticated','public.telegram_message_drafts','INSERT')
     OR has_table_privilege('authenticated','public.telegram_message_drafts','UPDATE') THEN
    RAISE EXCEPTION 'authenticated unexpectedly has direct Telegram draft access';
  END IF;
  INSERT INTO public.telegram_message_drafts(message,created_by)
  VALUES ('Approved message fixture',v_creator);
  IF (SELECT count(*) FROM public.telegram_message_drafts WHERE status='pending') <> 1 THEN
    RAISE EXCEPTION 'Telegram draft did not default to pending approval';
  END IF;
  UPDATE public.telegram_message_drafts SET status='sending',reviewed_by=v_creator,reviewed_at=now()
  WHERE message='Approved message fixture' AND status='pending';
  IF (SELECT count(*) FROM public.telegram_message_drafts WHERE status='sending') <> 1 THEN
    RAISE EXCEPTION 'Telegram approval claim transition failed';
  END IF;
  BEGIN
    INSERT INTO public.telegram_message_drafts(message,created_by)
    VALUES ('   ',v_creator);
    RAISE EXCEPTION 'empty Telegram message should fail';
  EXCEPTION WHEN check_violation THEN
    NULL;
  END;
END $sccmu_test$;
