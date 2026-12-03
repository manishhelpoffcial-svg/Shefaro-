-- ============================================================================
-- Migration 06: Support Tickets & User Feedback
-- SheFaro Shipping PostgreSQL Architecture
-- ============================================================================

-- 1. Create Support Tickets Table
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number VARCHAR(20) NOT NULL UNIQUE, -- e.g. TKT-2026-1042
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  subject TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('shipment', 'billing', 'pickup', 'kyc', 'technical', 'other')),
  description TEXT NOT NULL,
  order_reference TEXT,                      -- Reference ID or AWB if applicable
  status TEXT NOT NULL DEFAULT 'open' 
    CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  replies JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of { sender: 'user'|'admin', senderName: text, message: text, timestamp: text }
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_user ON public.support_tickets(user_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON public.support_tickets(status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_number ON public.support_tickets(ticket_number);

-- 2. Create User Feedback Table
CREATE TABLE IF NOT EXISTS public.feedbacks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  feedback_type TEXT NOT NULL 
    CHECK (feedback_type IN ('general', 'issue', 'feature_request', 'problem')),
  message TEXT NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'archived')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_feedbacks_user ON public.feedbacks(user_id);
CREATE INDEX IF NOT EXISTS idx_feedbacks_created ON public.feedbacks(created_at);

-- 3. Row Level Security
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own support tickets"
  ON public.support_tickets FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create support tickets"
  ON public.support_tickets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own open tickets"
  ON public.support_tickets FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins full access to support tickets"
  ON public.support_tickets FOR ALL
  USING (public.is_admin());

CREATE POLICY "Service role full access to support tickets"
  ON public.support_tickets FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Users can submit feedback"
  ON public.feedbacks FOR INSERT
  WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY "Users can view own feedback"
  ON public.feedbacks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins full access to feedback"
  ON public.feedbacks FOR ALL
  USING (public.is_admin());

CREATE POLICY "Service role full access to feedback"
  ON public.feedbacks FOR ALL
  USING (auth.role() = 'service_role');
