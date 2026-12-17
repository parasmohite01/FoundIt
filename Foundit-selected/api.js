-- FoundIt: Lost-report information leads -> mutual contact -> confirmed return -> reviews.
-- Run once in Supabase SQL Editor AFTER the existing FoundIt handover/reviews migrations.
-- Does not alter or delete existing item_leads, claims, handovers, or item_reviews.

BEGIN;

CREATE TABLE IF NOT EXISTS public.lead_handovers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL UNIQUE REFERENCES public.item_leads(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  informant_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  decision text NOT NULL CHECK (decision IN ('accepted', 'declined')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled', 'declined')),
  owner_contact_consent_at timestamptz,
  informant_contact_consent_at timestamptz,
  contact_exchange_notified_at timestamptz,
  owner_progress text NOT NULL DEFAULT 'not_started'
    CHECK (owner_progress IN ('not_started', 'arranging', 'meeting_scheduled', 'unable_to_connect')),
  informant_progress text NOT NULL DEFAULT 'not_started'
    CHECK (informant_progress IN ('not_started', 'arranging', 'meeting_scheduled', 'unable_to_connect')),
  owner_progress_updated_at timestamptz,
  informant_progress_updated_at timestamptz,
  owner_confirmed_at timestamptz,
  informant_confirmed_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lead_handovers_participants_distinct CHECK (owner_id <> informant_id)
);

CREATE INDEX IF NOT EXISTS lead_handovers_owner_status_idx
  ON public.lead_handovers(owner_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS lead_handovers_informant_status_idx
  ON public.lead_handovers(informant_id, status, created_at DESC);

ALTER TABLE public.lead_handovers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.lead_handovers FROM anon, authenticated;
GRANT SELECT ON TABLE public.lead_handovers TO authenticated;
DROP POLICY IF EXISTS "FoundIt participants read own lead handovers" ON public.lead_handovers;
CREATE POLICY "FoundIt participants read own lead handovers"
ON public.lead_handovers FOR SELECT TO authenticated
USING (owner_id = (SELECT auth.uid()) OR informant_id = (SELECT auth.uid()));

CREATE TABLE IF NOT EXISTS public.lead_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_handover_id uuid NOT NULL REFERENCES public.lead_handovers(id) ON DELETE CASCADE,
  lead_id uuid NOT NULL REFERENCES public.item_leads(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reviewee_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT lead_reviews_one_per_user_per_handover UNIQUE (lead_handover_id, reviewer_id),
  CONSTRAINT lead_reviews_not_self CHECK (reviewer_id <> reviewee_id),
  CONSTRAINT lead_reviews_text_length CHECK (char_length(review_text) <= 500)
);
CREATE INDEX IF NOT EXISTS lead_reviews_created_idx ON public.lead_reviews(created_at DESC);
CREATE INDEX IF NOT EXISTS lead_reviews_reviewee_idx ON public.lead_reviews(reviewee_id, created_at DESC);
ALTER TABLE public.lead_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.lead_reviews FROM PUBLIC, anon, authenticated;

-- Private lifecycle audit. Stores events and consent timestamps, never phone numbers.
CREATE TABLE IF NOT EXISTS public.lead_handover_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_handover_id uuid NOT NULL REFERENCES public.lead_handovers(id) ON DELETE CASCADE,
  lead_id uuid NOT NULL REFERENCES public.item_leads(id) ON DELETE CASCADE,
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  event_type text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS lead_handover_events_lead_idx
  ON public.lead_handover_events(lead_id, created_at DESC);
ALTER TABLE public.lead_handover_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.lead_handover_events FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.foundit_audit_lost_lead_handover()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_actor uuid := auth.uid();
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.lead_handover_events
      (lead_handover_id, lead_id, item_id, actor_id, event_type, details)
    VALUES
      (NEW.id, NEW.lead_id, NEW.item_id, COALESCE(v_actor, NEW.owner_id),
       CASE WHEN NEW.decision = 'accepted' THEN 'lead_connection_accepted' ELSE 'lead_connection_declined' END,
       pg_catalog.jsonb_build_object('decision', NEW.decision));
    RETURN NEW;
  END IF;
  IF OLD.owner_contact_consent_at IS DISTINCT FROM NEW.owner_contact_consent_at THEN
    INSERT INTO public.lead_handover_events
      (lead_handover_id, lead_id, item_id, actor_id, event_type, details)
    VALUES (NEW.id, NEW.lead_id, NEW.item_id, v_actor,
      CASE WHEN NEW.owner_contact_consent_at IS NULL THEN 'owner_contact_consent_withdrawn' ELSE 'owner_contact_consented' END,
      pg_catalog.jsonb_build_object('consented', NEW.owner_contact_consent_at IS NOT NULL));
  END IF;
  IF OLD.informant_contact_consent_at IS DISTINCT FROM NEW.informant_contact_consent_at THEN
    INSERT INTO public.lead_handover_events
      (lead_handover_id, lead_id, item_id, actor_id, event_type, details)
    VALUES (NEW.id, NEW.lead_id, NEW.item_id, v_actor,
      CASE WHEN NEW.informant_contact_consent_at IS NULL THEN 'informant_contact_consent_withdrawn' ELSE 'informant_contact_consented' END,
      pg_catalog.jsonb_build_object('consented', NEW.informant_contact_consent_at IS NOT NULL));
  END IF;
  IF OLD.owner_progress IS DISTINCT FROM NEW.owner_progress THEN
    INSERT INTO public.lead_handover_events
      (lead_handover_id, lead_id, item_id, actor_id, event_type, details)
    VALUES (NEW.id, NEW.lead_id, NEW.item_id, v_actor, 'owner_progress_updated',
      pg_catalog.jsonb_build_object('progress', NEW.owner_progress));
  END IF;
  IF OLD.informant_progress IS DISTINCT FROM NEW.informant_progress THEN
    INSERT INTO public.lead_handover_events
      (lead_handover_id, lead_id, item_id, actor_id, event_type, details)
    VALUES (NEW.id, NEW.lead_id, NEW.item_id, v_actor, 'informant_progress_updated',
      pg_catalog.jsonb_build_object('progress', NEW.informant_progress));
  END IF;
  IF OLD.owner_confirmed_at IS DISTINCT FROM NEW.owner_confirmed_at THEN
    INSERT INTO public.lead_handover_events
      (lead_handover_id, lead_id, item_id, actor_id, event_type, details)
    VALUES (NEW.id, NEW.lead_id, NEW.item_id, v_actor, 'owner_confirmed_return',
      pg_catalog.jsonb_build_object('confirmed', NEW.owner_confirmed_at IS NOT NULL));
  END IF;
  IF OLD.informant_confirmed_at IS DISTINCT FROM NEW.informant_confirmed_at THEN
    INSERT INTO public.lead_handover_events
      (lead_handover_id, lead_id, item_id, actor_id, event_type, details)
    VALUES (NEW.id, NEW.lead_id, NEW.item_id, v_actor, 'informant_confirmed_return',
      pg_catalog.jsonb_build_object('confirmed', NEW.informant_confirmed_at IS NOT NULL));
  END IF;
  IF OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'completed' THEN
    INSERT INTO public.lead_handover_events
      (lead_handover_id, lead_id, item_id, actor_id, event_type, details)
    VALUES (NEW.id, NEW.lead_id, NEW.item_id, COALESCE(v_actor, NEW.owner_id), 'lead_handover_completed',
      pg_catalog.jsonb_build_object('completedAt', NEW.completed_at));
  END IF;
  RETURN NEW;
END;
$function$;
REVOKE ALL ON FUNCTION public.foundit_audit_lost_lead_handover() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS foundit_audit_lost_lead_handover_trigger ON public.lead_handovers;
CREATE TRIGGER foundit_audit_lost_lead_handover_trigger
AFTER INSERT OR UPDATE ON public.lead_handovers
FOR EACH ROW EXECUTE FUNCTION public.foundit_audit_lost_lead_handover();

DO $publication$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'lead_handovers'
     ) THEN
    EXECUTE 'ALTER PUBLICATION supabase_realtime ADD TABLE public.lead_handovers';
  END IF;
END;
$publication$;

-- Owner-only list of information messages for one of their lost reports.
CREATE OR REPLACE FUNCTION public.get_foundit_leads_for_item(p_item_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_owner_id uuid;
  v_item_type text;
  v_result jsonb;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please sign in first.'; END IF;
  SELECT user_id, item_type INTO v_owner_id, v_item_type
  FROM public.items WHERE id = p_item_id;
  IF NOT FOUND OR v_owner_id <> v_user_id OR v_item_type <> 'lost' THEN
    RAISE EXCEPTION 'You can view information messages only for your own lost report.';
  END IF;

  SELECT COALESCE(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', l.id,
        'message', l.message,
        'createdAt', l.created_at,
        'decision', h.decision,
        'status', h.status,
        'ownerContactConsented', h.owner_contact_consent_at IS NOT NULL,
        'informantContactConsented', h.informant_contact_consent_at IS NOT NULL,
        'bothContactConsented', h.owner_contact_consent_at IS NOT NULL AND h.informant_contact_consent_at IS NOT NULL
      ) ORDER BY l.created_at DESC
    ), '[]'::jsonb
  ) INTO v_result
  FROM public.item_leads l
  LEFT JOIN public.lead_handovers h ON h.lead_id = l.id
  WHERE l.item_id = p_item_id;
  RETURN v_result;
END;
$function$;
REVOKE ALL ON FUNCTION public.get_foundit_leads_for_item(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_foundit_leads_for_item(uuid) TO authenticated;

-- Lost-item owner accepts or declines the information lead.
CREATE OR REPLACE FUNCTION public.respond_foundit_lead(p_lead_id uuid, p_decision text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_item_id uuid;
  v_sender_id uuid;
  v_owner_id uuid;
  v_item_type text;
  v_item_title text;
  v_existing public.lead_handovers%ROWTYPE;
  v_decision text;
  v_status text;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please sign in first.'; END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('accept', 'decline') THEN RAISE EXCEPTION 'Choose accept or decline.'; END IF;

  SELECT l.item_id, l.sender_id, i.user_id, i.item_type, i.title
  INTO v_item_id, v_sender_id, v_owner_id, v_item_type, v_item_title
  FROM public.item_leads l
  JOIN public.items i ON i.id = l.item_id
  WHERE l.id = p_lead_id
  FOR UPDATE OF l;

  IF NOT FOUND OR v_item_type <> 'lost' THEN RAISE EXCEPTION 'Information message not found.'; END IF;
  IF v_owner_id <> v_user_id THEN RAISE EXCEPTION 'Only the lost-item owner can respond to this message.'; END IF;
  IF v_sender_id IS NULL OR v_sender_id = v_owner_id THEN RAISE EXCEPTION 'This information message has no valid sender.'; END IF;

  v_decision := CASE WHEN p_decision = 'accept' THEN 'accepted' ELSE 'declined' END;
  v_status := CASE WHEN p_decision = 'accept' THEN 'pending' ELSE 'declined' END;

  SELECT * INTO v_existing FROM public.lead_handovers WHERE lead_id = p_lead_id FOR UPDATE;
  IF FOUND THEN
    IF v_existing.decision <> v_decision THEN
      RAISE EXCEPTION 'A decision has already been recorded for this message.';
    END IF;
    RETURN pg_catalog.jsonb_build_object(
      'success', true, 'decision', v_existing.decision,
      'status', v_existing.status, 'leadId', p_lead_id
    );
  END IF;

  INSERT INTO public.lead_handovers (
    lead_id, item_id, owner_id, informant_id, decision, status
  ) VALUES (
    p_lead_id, v_item_id, v_owner_id, v_sender_id, v_decision, v_status
  );

  IF v_decision = 'accepted' THEN
    INSERT INTO public.notifications
      (user_id, message, is_read, notification_type, title, body, item_id, lead_id)
    VALUES
      (v_sender_id,
       'The owner of your lost-item information report accepted your message. You can now open FoundIt to exchange contact details by mutual consent.',
       false, 'lead_connection_accepted', 'Your information was accepted',
       'The lost-item owner wants to connect. Both people must consent before either phone number is shown.',
       v_item_id, p_lead_id);
  ELSE
    INSERT INTO public.notifications
      (user_id, message, is_read, notification_type, title, body, item_id, lead_id)
    VALUES
      (v_sender_id,
       'The lost-item owner could not proceed with this information message.',
       false, 'lead_connection_declined', 'Update on your information message',
       'The owner declined this connection. Your phone number was not shared.',
       v_item_id, p_lead_id);
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'success', true, 'decision', v_decision,
    'status', v_status, 'leadId', p_lead_id,
    'safeMessage', CASE WHEN v_decision = 'accepted'
      THEN 'Connection accepted. Both people can now give contact-sharing consent.'
      ELSE 'Your decision was saved. The sender has been notified.' END
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.respond_foundit_lead(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.respond_foundit_lead(uuid, text) TO authenticated;

-- Per-lead consent. Neither number is returned until both participants agree.
CREATE OR REPLACE FUNCTION public.set_foundit_lead_contact_consent(p_lead_id uuid, p_consent boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_h public.lead_handovers%ROWTYPE;
  v_phone text;
  v_share boolean;
  v_other_id uuid;
  v_changed boolean := false;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please sign in first.'; END IF;
  SELECT * INTO v_h FROM public.lead_handovers WHERE lead_id = p_lead_id FOR UPDATE;
  IF NOT FOUND OR (v_user_id <> v_h.owner_id AND v_user_id <> v_h.informant_id) THEN
    RAISE EXCEPTION 'Lead connection not found or access denied.';
  END IF;
  IF v_h.decision <> 'accepted' OR v_h.status <> 'pending' THEN
    RAISE EXCEPTION 'Contact sharing is available only for an accepted, active connection.';
  END IF;

  IF p_consent THEN
    SELECT phone, phone_share_enabled INTO v_phone, v_share
    FROM public.profiles WHERE id = v_user_id;
    IF NULLIF(pg_catalog.btrim(v_phone), '') IS NULL OR COALESCE(v_share, false) = false THEN
      RAISE EXCEPTION 'Save your phone number and enable contact sharing in Contact Settings first.';
    END IF;
    IF v_user_id = v_h.owner_id THEN
      v_changed := v_h.owner_contact_consent_at IS NULL;
      UPDATE public.lead_handovers
      SET owner_contact_consent_at = COALESCE(owner_contact_consent_at, pg_catalog.now())
      WHERE id = v_h.id;
      v_other_id := v_h.informant_id;
    ELSE
      v_changed := v_h.informant_contact_consent_at IS NULL;
      UPDATE public.lead_handovers
      SET informant_contact_consent_at = COALESCE(informant_contact_consent_at, pg_catalog.now())
      WHERE id = v_h.id;
      v_other_id := v_h.owner_id;
    END IF;
  ELSE
    v_changed := v_h.owner_contact_consent_at IS NOT NULL OR v_h.informant_contact_consent_at IS NOT NULL;
    v_other_id := CASE WHEN v_user_id = v_h.owner_id THEN v_h.informant_id ELSE v_h.owner_id END;
    UPDATE public.lead_handovers
    SET owner_contact_consent_at = NULL,
        informant_contact_consent_at = NULL,
        contact_exchange_notified_at = NULL
    WHERE id = v_h.id;
  END IF;

  SELECT * INTO v_h FROM public.lead_handovers WHERE id = v_h.id FOR UPDATE;
  IF v_h.owner_contact_consent_at IS NOT NULL
     AND v_h.informant_contact_consent_at IS NOT NULL
     AND v_h.contact_exchange_notified_at IS NULL THEN
    UPDATE public.lead_handovers SET contact_exchange_notified_at = pg_catalog.now() WHERE id = v_h.id;
    INSERT INTO public.notifications
      (user_id, message, is_read, notification_type, title, body, item_id, lead_id)
    VALUES
      (v_h.owner_id, 'Both people agreed to exchange contact details for this lost-item lead.', false,
       'lead_contact_exchange_ready', 'Contact exchange ready',
       'Both participants consented. You can now view each other’s saved phone numbers.', v_h.item_id, v_h.lead_id),
      (v_h.informant_id, 'Both people agreed to exchange contact details for this lost-item lead.', false,
       'lead_contact_exchange_ready', 'Contact exchange ready',
       'Both participants consented. You can now view each other’s saved phone numbers.', v_h.item_id, v_h.lead_id);
  ELSIF v_changed AND p_consent THEN
    INSERT INTO public.notifications
      (user_id, message, is_read, notification_type, title, body, item_id, lead_id)
    VALUES
      (v_other_id, 'The other participant agreed to share a phone number for this lost-item lead. Please respond.', false,
       'lead_contact_consent_requested', 'Contact-sharing request',
       'Your number remains private until you also agree.', v_h.item_id, v_h.lead_id);
  ELSIF v_changed AND NOT p_consent THEN
    INSERT INTO public.notifications
      (user_id, message, is_read, notification_type, title, body, item_id, lead_id)
    VALUES
      (v_h.owner_id, 'A participant withdrew contact-sharing consent. Both must consent again.', false,
       'lead_contact_consent_withdrawn', 'Contact sharing paused',
       'Phone numbers are hidden until both participants agree again.', v_h.item_id, v_h.lead_id),
      (v_h.informant_id, 'A participant withdrew contact-sharing consent. Both must consent again.', false,
       'lead_contact_consent_withdrawn', 'Contact sharing paused',
       'Phone numbers are hidden until both participants agree again.', v_h.item_id, v_h.lead_id);
  END IF;

  SELECT * INTO v_h FROM public.lead_handovers WHERE id = v_h.id;
  RETURN pg_catalog.jsonb_build_object(
    'success', true,
    'ownerContactConsented', v_h.owner_contact_consent_at IS NOT NULL,
    'informantContactConsented', v_h.informant_contact_consent_at IS NOT NULL,
    'bothContactConsented', v_h.owner_contact_consent_at IS NOT NULL AND v_h.informant_contact_consent_at IS NOT NULL,
    'myConsent', CASE WHEN v_user_id = v_h.owner_id THEN v_h.owner_contact_consent_at IS NOT NULL ELSE v_h.informant_contact_consent_at IS NOT NULL END
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.set_foundit_lead_contact_consent(uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_foundit_lead_contact_consent(uuid, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_foundit_lead_handover_contact(p_lead_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_h public.lead_handovers%ROWTYPE;
  v_other_id uuid;
  v_name text;
  v_phone text;
  v_other_share boolean;
  v_my_phone text;
  v_my_share boolean;
  v_both boolean;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please sign in first.'; END IF;
  SELECT * INTO v_h FROM public.lead_handovers WHERE lead_id = p_lead_id;
  IF NOT FOUND OR (v_user_id <> v_h.owner_id AND v_user_id <> v_h.informant_id) THEN
    RAISE EXCEPTION 'Lead connection not found or access denied.';
  END IF;
  IF v_h.decision <> 'accepted' THEN RAISE EXCEPTION 'This information message was not accepted.'; END IF;

  v_both := v_h.owner_contact_consent_at IS NOT NULL AND v_h.informant_contact_consent_at IS NOT NULL;
  v_other_id := CASE WHEN v_user_id = v_h.owner_id THEN v_h.informant_id ELSE v_h.owner_id END;
  SELECT phone, phone_share_enabled INTO v_my_phone, v_my_share FROM public.profiles WHERE id = v_user_id;
  SELECT full_name, phone, phone_share_enabled INTO v_name, v_phone, v_other_share FROM public.profiles WHERE id = v_other_id;

  IF NOT v_both THEN
    RETURN pg_catalog.jsonb_build_object(
      'accepted', true, 'available', false, 'bothContactConsented', false,
      'ownerContactConsented', v_h.owner_contact_consent_at IS NOT NULL,
      'informantContactConsented', v_h.informant_contact_consent_at IS NOT NULL,
      'isOwner', v_user_id = v_h.owner_id,
      'message', 'Both people must consent before either phone number is shown.'
    );
  END IF;
  IF NULLIF(pg_catalog.btrim(v_phone), '') IS NULL OR COALESCE(v_other_share, false) = false
     OR NULLIF(pg_catalog.btrim(v_my_phone), '') IS NULL OR COALESCE(v_my_share, false) = false THEN
    RETURN pg_catalog.jsonb_build_object(
      'accepted', true, 'available', false, 'bothContactConsented', true,
      'ownerContactConsented', true, 'informantContactConsented', true,
      'isOwner', v_user_id = v_h.owner_id,
      'message', 'Both consented, but a saved phone number or profile sharing setting is missing. Check Contact Settings.'
    );
  END IF;
  RETURN pg_catalog.jsonb_build_object(
    'accepted', true, 'available', true, 'bothContactConsented', true,
    'ownerContactConsented', true, 'informantContactConsented', true,
    'isOwner', v_user_id = v_h.owner_id,
    'name', COALESCE(NULLIF(v_name, ''), 'FoundIt member'),
    'phone', v_phone
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.get_foundit_lead_handover_contact(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_foundit_lead_handover_contact(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_foundit_lead_handover_status(p_lead_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_h public.lead_handovers%ROWTYPE;
  v_title text;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please sign in first.'; END IF;
  SELECT * INTO v_h FROM public.lead_handovers WHERE lead_id = p_lead_id;
  IF NOT FOUND OR (v_user_id <> v_h.owner_id AND v_user_id <> v_h.informant_id) THEN
    RAISE EXCEPTION 'Lead connection not found or access denied.';
  END IF;
  SELECT title INTO v_title FROM public.items WHERE id = v_h.item_id;
  RETURN pg_catalog.jsonb_build_object(
    'decision', v_h.decision, 'status', v_h.status,
    'isOwner', v_user_id = v_h.owner_id,
    'ownerContactConsented', v_h.owner_contact_consent_at IS NOT NULL,
    'informantContactConsented', v_h.informant_contact_consent_at IS NOT NULL,
    'bothContactConsented', v_h.owner_contact_consent_at IS NOT NULL AND v_h.informant_contact_consent_at IS NOT NULL,
    'myConsent', CASE WHEN v_user_id = v_h.owner_id THEN v_h.owner_contact_consent_at IS NOT NULL ELSE v_h.informant_contact_consent_at IS NOT NULL END,
    'myProgress', CASE WHEN v_user_id = v_h.owner_id THEN v_h.owner_progress ELSE v_h.informant_progress END,
    'otherProgress', CASE WHEN v_user_id = v_h.owner_id THEN v_h.informant_progress ELSE v_h.owner_progress END,
    'ownerConfirmed', v_h.owner_confirmed_at IS NOT NULL,
    'informantConfirmed', v_h.informant_confirmed_at IS NOT NULL,
    'myConfirmed', CASE WHEN v_user_id = v_h.owner_id THEN v_h.owner_confirmed_at IS NOT NULL ELSE v_h.informant_confirmed_at IS NOT NULL END,
    'otherConfirmed', CASE WHEN v_user_id = v_h.owner_id THEN v_h.informant_confirmed_at IS NOT NULL ELSE v_h.owner_confirmed_at IS NOT NULL END,
    'completedAt', v_h.completed_at,
    'myReviewSubmitted', EXISTS (SELECT 1 FROM public.lead_reviews r WHERE r.lead_handover_id = v_h.id AND r.reviewer_id = v_user_id),
    'itemTitle', v_title
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.get_foundit_lead_handover_status(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_foundit_lead_handover_status(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_foundit_lead_handover_progress(p_lead_id uuid, p_progress text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_h public.lead_handovers%ROWTYPE;
  v_other_id uuid;
  v_title text;
  v_body text;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please sign in first.'; END IF;
  IF p_progress NOT IN ('arranging', 'meeting_scheduled', 'unable_to_connect') THEN
    RAISE EXCEPTION 'Choose a valid progress update.';
  END IF;
  SELECT * INTO v_h FROM public.lead_handovers WHERE lead_id = p_lead_id FOR UPDATE;
  IF NOT FOUND OR (v_user_id <> v_h.owner_id AND v_user_id <> v_h.informant_id) THEN
    RAISE EXCEPTION 'Lead connection not found or access denied.';
  END IF;
  IF v_h.decision <> 'accepted' OR v_h.status <> 'pending' THEN RAISE EXCEPTION 'This handover is not active.'; END IF;
  IF v_h.owner_contact_consent_at IS NULL OR v_h.informant_contact_consent_at IS NULL THEN
    RAISE EXCEPTION 'Both people must consent to contact exchange first.';
  END IF;
  IF v_user_id = v_h.owner_id THEN
    UPDATE public.lead_handovers SET owner_progress = p_progress, owner_progress_updated_at = pg_catalog.now() WHERE id = v_h.id;
    v_other_id := v_h.informant_id;
  ELSE
    UPDATE public.lead_handovers SET informant_progress = p_progress, informant_progress_updated_at = pg_catalog.now() WHERE id = v_h.id;
    v_other_id := v_h.owner_id;
  END IF;
  SELECT title INTO v_title FROM public.items WHERE id = v_h.item_id;
  v_body := CASE p_progress
    WHEN 'arranging' THEN 'The other participant is arranging collection for ' || COALESCE(v_title, 'your lost item') || '.'
    WHEN 'meeting_scheduled' THEN 'The other participant says a collection meeting is arranged for ' || COALESCE(v_title, 'your lost item') || '.'
    ELSE 'The other participant says they could not connect. Please contact them or use FoundIt support.'
  END;
  INSERT INTO public.notifications
    (user_id, message, is_read, notification_type, title, body, item_id, lead_id)
  VALUES (v_other_id, v_body, false, 'lead_handover_progress', 'Lost-item handover update', v_body, v_h.item_id, v_h.lead_id);
  RETURN pg_catalog.jsonb_build_object('success', true, 'progress', p_progress);
END;
$function$;
REVOKE ALL ON FUNCTION public.update_foundit_lead_handover_progress(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_foundit_lead_handover_progress(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.confirm_foundit_lead_handover(p_lead_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_h public.lead_handovers%ROWTYPE;
  v_newly_completed boolean := false;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please sign in first.'; END IF;
  SELECT * INTO v_h FROM public.lead_handovers WHERE lead_id = p_lead_id FOR UPDATE;
  IF NOT FOUND OR (v_user_id <> v_h.owner_id AND v_user_id <> v_h.informant_id) THEN
    RAISE EXCEPTION 'Lead connection not found or access denied.';
  END IF;
  IF v_h.decision <> 'accepted' OR v_h.status <> 'pending' THEN RAISE EXCEPTION 'This handover is not pending.'; END IF;
  IF v_h.owner_contact_consent_at IS NULL OR v_h.informant_contact_consent_at IS NULL THEN
    RAISE EXCEPTION 'Both people must agree to contact exchange before confirming the return.';
  END IF;
  IF v_user_id = v_h.owner_id THEN
    UPDATE public.lead_handovers SET owner_confirmed_at = COALESCE(owner_confirmed_at, pg_catalog.now()) WHERE id = v_h.id;
  ELSE
    UPDATE public.lead_handovers SET informant_confirmed_at = COALESCE(informant_confirmed_at, pg_catalog.now()) WHERE id = v_h.id;
  END IF;
  SELECT * INTO v_h FROM public.lead_handovers WHERE id = v_h.id FOR UPDATE;
  IF v_h.owner_confirmed_at IS NOT NULL AND v_h.informant_confirmed_at IS NOT NULL THEN
    UPDATE public.lead_handovers SET status = 'completed', completed_at = COALESCE(completed_at, pg_catalog.now()) WHERE id = v_h.id;
    UPDATE public.items SET status = 'returned' WHERE id = v_h.item_id AND status = 'active';
    INSERT INTO public.notifications
      (user_id, message, is_read, notification_type, title, body, item_id, lead_id)
    VALUES
      (v_h.owner_id, 'Both people confirmed that the lost item was returned.', false, 'lead_handover_completed', 'Item return confirmed', 'Your lost-item report is now marked returned. Please leave a review.', v_h.item_id, v_h.lead_id),
      (v_h.informant_id, 'Both people confirmed that the lost item was returned.', false, 'lead_handover_completed', 'Return confirmed', 'The lost item is now marked returned. Please leave a review.', v_h.item_id, v_h.lead_id);
    v_newly_completed := true;
  ELSE
    INSERT INTO public.notifications
      (user_id, message, is_read, notification_type, title, body, item_id, lead_id)
    VALUES
      (CASE WHEN v_user_id = v_h.owner_id THEN v_h.informant_id ELSE v_h.owner_id END,
       'The other participant confirmed the physical return. Please confirm only if it happened.', false,
       'lead_handover_confirmation_needed', 'Please confirm item return',
       'The other participant marked the item as returned. Confirm only after the physical handover.', v_h.item_id, v_h.lead_id);
  END IF;
  RETURN pg_catalog.jsonb_build_object(
    'status', v_h.status,
    'ownerConfirmed', v_h.owner_confirmed_at IS NOT NULL,
    'informantConfirmed', v_h.informant_confirmed_at IS NOT NULL,
    'newlyCompleted', v_newly_completed
  );
END;
$function$;
REVOKE ALL ON FUNCTION public.confirm_foundit_lead_handover(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.confirm_foundit_lead_handover(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.submit_foundit_lead_review(p_lead_id uuid, p_rating integer, p_review_text text DEFAULT '')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_h public.lead_handovers%ROWTYPE;
  v_reviewee uuid;
  v_review_id uuid;
  v_text text := COALESCE(pg_catalog.btrim(p_review_text), '');
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please sign in first.'; END IF;
  IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN RAISE EXCEPTION 'Choose a rating from 1 to 5.'; END IF;
  IF pg_catalog.char_length(v_text) > 500 THEN RAISE EXCEPTION 'Review must be 500 characters or less.'; END IF;
  SELECT * INTO v_h FROM public.lead_handovers WHERE lead_id = p_lead_id;
  IF NOT FOUND OR v_h.status <> 'completed' THEN RAISE EXCEPTION 'Reviews are available only after both people confirm the return.'; END IF;
  IF v_user_id = v_h.owner_id THEN v_reviewee := v_h.informant_id;
  ELSIF v_user_id = v_h.informant_id THEN v_reviewee := v_h.owner_id;
  ELSE RAISE EXCEPTION 'You are not a participant in this return.'; END IF;
  INSERT INTO public.lead_reviews (lead_handover_id, lead_id, item_id, reviewer_id, reviewee_id, rating, review_text)
  VALUES (v_h.id, v_h.lead_id, v_h.item_id, v_user_id, v_reviewee, p_rating, v_text)
  RETURNING id INTO v_review_id;
  INSERT INTO public.notifications
    (user_id, message, is_read, notification_type, title, body, item_id, lead_id)
  VALUES (v_reviewee, 'You received a review after a completed lost-item return.', false,
    'lead_review_received', 'You received a verified review', 'A participant left feedback about your completed FoundIt return.', v_h.item_id, v_h.lead_id);
  RETURN pg_catalog.jsonb_build_object('success', true, 'reviewId', v_review_id);
END;
$function$;
REVOKE ALL ON FUNCTION public.submit_foundit_lead_review(uuid, integer, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_foundit_lead_review(uuid, integer, text) TO authenticated;

-- Combine found-item claims and lost-item information handovers in public impact totals.
CREATE OR REPLACE FUNCTION public.get_foundit_impact()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT pg_catalog.jsonb_build_object(
    'itemsReturned',
      (SELECT pg_catalog.count(*) FROM public.handovers WHERE status = 'completed')
      + (SELECT pg_catalog.count(*) FROM public.lead_handovers WHERE status = 'completed'),
    'verifiedReviews',
      (SELECT pg_catalog.count(*) FROM public.item_reviews)
      + (SELECT pg_catalog.count(*) FROM public.lead_reviews),
    'averageRating', COALESCE((
      SELECT pg_catalog.round(pg_catalog.avg(x.rating)::numeric, 1)
      FROM (
        SELECT rating FROM public.item_reviews
        UNION ALL
        SELECT rating FROM public.lead_reviews
      ) x
    ), 0)
  );
$function$;
REVOKE ALL ON FUNCTION public.get_foundit_impact() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_foundit_impact() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.get_foundit_public_reviews(p_limit integer DEFAULT 20)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
  SELECT COALESCE(
    pg_catalog.jsonb_agg(x.review ORDER BY x.created_at DESC),
    '[]'::jsonb
  )
  FROM (
    SELECT combined.created_at, combined.review
    FROM (
      SELECT r.created_at,
        pg_catalog.jsonb_build_object(
          'rating', r.rating, 'review', r.review_text,
          'reviewer', COALESCE(NULLIF(p.full_name, ''), 'FoundIt member'),
          'itemTitle', i.title, 'createdAt', r.created_at, 'verified', true
        ) AS review
      FROM public.item_reviews r
      JOIN public.items i ON i.id = r.item_id
      LEFT JOIN public.profiles p ON p.id = r.reviewer_id
      JOIN public.handovers h ON h.id = r.handover_id AND h.status = 'completed'
      WHERE r.review_text <> ''

      UNION ALL

      SELECT r.created_at,
        pg_catalog.jsonb_build_object(
          'rating', r.rating, 'review', r.review_text,
          'reviewer', COALESCE(NULLIF(p.full_name, ''), 'FoundIt member'),
          'itemTitle', i.title, 'createdAt', r.created_at, 'verified', true
        ) AS review
      FROM public.lead_reviews r
      JOIN public.items i ON i.id = r.item_id
      LEFT JOIN public.profiles p ON p.id = r.reviewer_id
      JOIN public.lead_handovers h ON h.id = r.lead_handover_id AND h.status = 'completed'
      WHERE r.review_text <> ''
    ) combined
    ORDER BY combined.created_at DESC
    LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 20), 50))
  ) x;
$function$;
REVOKE ALL ON FUNCTION public.get_foundit_public_reviews(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_foundit_public_reviews(integer) TO anon, authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
