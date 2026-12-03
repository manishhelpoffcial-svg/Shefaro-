-- ============================================================================
-- Migration 05: Notifications System, Announcements & User Per-Device State
-- SheFaro Shipping PostgreSQL Architecture
-- ============================================================================

-- 1. Create Announcements Table (Admin Managed)
CREATE TABLE IF NOT EXISTS public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  notification_type TEXT NOT NULL DEFAULT 'info' 
    CHECK (notification_type IN ('info', 'warning', 'success', 'alert')),
  target_type TEXT NOT NULL DEFAULT 'all' 
    CHECK (target_type IN ('all', 'specific_user')),
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  action_label TEXT,
  action_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  published_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_announcements_published ON public.announcements(published_at);
CREATE INDEX IF NOT EXISTS idx_announcements_target ON public.announcements(target_type, target_user_id);
CREATE INDEX IF NOT EXISTS idx_announcements_active ON public.announcements(is_active);

-- 2. Create User Notification State Table (Tracks read and popup dismissal per user across all devices)
CREATE TABLE IF NOT EXISTS public.user_notifications_state (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  announcement_id UUID NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  is_read BOOLEAN NOT NULL DEFAULT false,
  read_at TIMESTAMPTZ,
  is_popup_dismissed BOOLEAN NOT NULL DEFAULT false,
  dismissed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  PRIMARY KEY (user_id, announcement_id)
);

CREATE INDEX IF NOT EXISTS idx_user_notif_state_user ON public.user_notifications_state(user_id);

-- 3. Row Level Security
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notifications_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view relevant announcements"
  ON public.announcements FOR SELECT
  USING (
    is_active = true 
    AND (expires_at IS NULL OR expires_at > now())
    AND (target_type = 'all' OR target_user_id = auth.uid())
  );

CREATE POLICY "Admins full access to announcements"
  ON public.announcements FOR ALL
  USING (public.is_admin());

CREATE POLICY "Service role full access to announcements"
  ON public.announcements FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Users can view and manage own notification state"
  ON public.user_notifications_state FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Admins full access to notification states"
  ON public.user_notifications_state FOR ALL
  USING (public.is_admin());

CREATE POLICY "Service role full access to notification states"
  ON public.user_notifications_state FOR ALL
  USING (auth.role() = 'service_role');
