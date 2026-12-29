-- Add Vietnamese lunar calendar, recurrence, and clan category fields to custom_events
BEGIN;
SET LOCAL lock_timeout = '30s';

ALTER TABLE public.custom_events
  ADD COLUMN IF NOT EXISTS calendar_type text NOT NULL DEFAULT 'solar',
  ADD COLUMN IF NOT EXISTS is_recurring boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS lunar_month smallint,
  ADD COLUMN IF NOT EXISTS lunar_day smallint,
  ADD COLUMN IF NOT EXISTS event_category text NOT NULL DEFAULT 'other';

DO $$ BEGIN
  ALTER TABLE public.custom_events
    ADD CONSTRAINT custom_events_calendar_type_check
    CHECK (calendar_type IN ('solar', 'lunar'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE public.custom_events
    ADD CONSTRAINT custom_events_event_category_check
    CHECK (event_category IN ('gio_chap', 'ky_niem', 'hop_ho', 'le_tet', 'other'));
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

COMMIT;
