CREATE OR REPLACE FUNCTION public.app_on_payout_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE u uuid; cid uuid; msg text; amt text;
BEGIN
  BEGIN
    IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
    SELECT user_id INTO u FROM public.talent_profiles WHERE id = NEW.talent_profile_id;
    IF u IS NULL THEN RETURN NEW; END IF;
    amt := CASE WHEN NEW.currency = 'NGN' THEN '₦' ELSE NEW.currency || ' ' END || to_char(NEW.amount, 'FM999,999,999,990');
    msg := CASE NEW.status
      WHEN 'pending' THEN 'Payment request logged: ' || amt || ' for "' || NEW.task || '". It is waiting for approval.'
      WHEN 'approved' THEN 'Payment approved: ' || amt || ' for "' || NEW.task || '". HQ pays approved work weekly.'
      WHEN 'paid' THEN 'Paid: ' || amt || ' for "' || NEW.task || '". Thank you.'
    END;
    IF msg IS NOT NULL THEN
      cid := public.app_ensure_desk(u, 'accounts');
      PERFORM public.app_post_system(cid, msg, 'payout:' || NEW.id || ':' || NEW.status, 'system', 'Tech Faculty Accounts');
    END IF;
  EXCEPTION WHEN others THEN
    RAISE WARNING 'app_on_payout_change: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_on_payout_change ON public.talent_payouts;
CREATE TRIGGER app_on_payout_change AFTER INSERT OR UPDATE ON public.talent_payouts
  FOR EACH ROW EXECUTE FUNCTION public.app_on_payout_change();