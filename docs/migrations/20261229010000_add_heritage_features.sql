-- Group 2 & 3 heritage features (multi-family safe):
-- 1. Per-tree self-person link on tree_memberships (for inline kinship labels)
-- 2. Burial location & Google Maps URL on persons (Chạp mã / Thanh minh)
-- 3. Optional person_id & event_id tags on gallery_items (member/event photo timeline)
BEGIN;
SET LOCAL lock_timeout = '30s';

ALTER TABLE public.tree_memberships
  ADD COLUMN IF NOT EXISTS self_person_id uuid REFERENCES public.persons(id) ON DELETE SET NULL;

ALTER TABLE public.persons
  ADD COLUMN IF NOT EXISTS burial_place text,
  ADD COLUMN IF NOT EXISTS burial_map_url text;

ALTER TABLE public.gallery_items
  ADD COLUMN IF NOT EXISTS person_id uuid REFERENCES public.persons(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES public.custom_events(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_gallery_items_person_id ON public.gallery_items(person_id);
CREATE INDEX IF NOT EXISTS idx_gallery_items_event_id ON public.gallery_items(event_id);

COMMIT;
