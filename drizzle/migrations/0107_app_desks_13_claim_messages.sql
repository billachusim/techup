CREATE OR REPLACE FUNCTION public.app_on_claim_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid; msg text; ref text;
BEGIN
  BEGIN
    IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status
       AND NEW.ai_status IS NOT DISTINCT FROM OLD.ai_status AND NEW.submit_count IS NOT DISTINCT FROM OLD.submit_count THEN
      RETURN NEW;
    END IF;
    IF NEW.status = 'submitted' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'submitted' OR NEW.submit_count IS DISTINCT FROM OLD.submit_count) THEN
      msg := 'We got your work for "' || NEW.task_title || '". We check it and reply in this chat.'
             || CASE WHEN NEW.proof_url IS NOT NULL THEN E'\nLink: ' || NEW.proof_url ELSE '' END;
      ref := 'claim:' || NEW.id || ':submitted:' || coalesce(NEW.submit_count, 0);
    ELSIF NEW.status = 'claimed' AND TG_OP = 'UPDATE' AND OLD.status = 'submitted' THEN
      msg := 'Your work for "' || NEW.task_title || '" needs a few changes before we can approve it.'
             || CASE WHEN coalesce(NEW.ai_feedback, '') <> '' THEN E'\n\n' || NEW.ai_feedback ELSE '' END
             || E'\n\nMake the changes and send it again from the task. Ask here if anything is unclear.';
      ref := 'claim:' || NEW.id || ':changes:' || coalesce(NEW.submit_count, 0);
    ELSIF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'approved') THEN
      msg := 'Approved: "' || NEW.task_title || '". Well done.'
             || CASE WHEN NEW.is_entry THEN ' Paid tasks are now open for you.' ELSE ' Your pay shows under Earnings.' END;
      ref := 'claim:' || NEW.id || ':approved';
    ELSIF NEW.status = 'paid' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'paid') THEN
      msg := 'Paid: "' || NEW.task_title || '". Thank you for the good work.';
      ref := 'claim:' || NEW.id || ':paid';
    ELSIF TG_OP = 'UPDATE' AND NEW.status = 'submitted' AND NEW.ai_status = 'done' AND OLD.ai_status IS DISTINCT FROM 'done'
          AND coalesce(NEW.ai_feedback, '') <> '' THEN
      msg := 'First check done. A reviewer will confirm it soon.' || E'\n\n' || NEW.ai_feedback;
      ref := 'claim:' || NEW.id || ':check:' || coalesce(NEW.submit_count, 0);
    END IF;
    IF msg IS NOT NULL THEN
      cid := public.app_ensure_claim_chat(NEW.id);
      PERFORM public.app_post_system(cid, msg, ref, 'system', 'Tech Faculty HR');
    END IF;
  EXCEPTION WHEN others THEN
    RAISE WARNING 'app_on_claim_change: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_on_claim_change ON public.task_claims;
CREATE TRIGGER app_on_claim_change AFTER INSERT OR UPDATE ON public.task_claims
  FOR EACH ROW EXECUTE FUNCTION public.app_on_claim_change();