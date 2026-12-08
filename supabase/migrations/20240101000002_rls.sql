-- =============================================================================
-- La Dolce Vita — Wedding Management App
-- Migration 002: Row Level Security (RLS)
-- =============================================================================
-- Design principles:
--   • One wedding per couple, access gated by wedding_members.
--   • Admins have elevated rights (delete wedding, manage members).
--   • Members can read + write all business data, but cannot tamper wedding_id.
--   • activity_log is append-only for members (no UPDATE/DELETE).
--   • wedding_members self-signup is NOT allowed — only admins invite.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helper: check whether the calling user belongs to a given wedding
-- SECURITY DEFINER so it can query wedding_members without RLS looping.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION is_wedding_member(wid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM   wedding_members wm
    WHERE  wm.wedding_id = wid
    AND    wm.user_id    = auth.uid()
  );
$$;

-- Helper: check whether the calling user is an admin of a given wedding
CREATE OR REPLACE FUNCTION is_wedding_admin(wid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM   wedding_members wm
    WHERE  wm.wedding_id = wid
    AND    wm.user_id    = auth.uid()
    AND    wm.role       = 'admin'
  );
$$;

-- =============================================================================
-- Enable RLS on every table
-- =============================================================================
ALTER TABLE weddings             ENABLE ROW LEVEL SECURITY;
ALTER TABLE wedding_members      ENABLE ROW LEVEL SECURITY;
ALTER TABLE budget_items         ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments             ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendors              ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotes               ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_items       ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks                ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests               ENABLE ROW LEVEL SECURITY;
ALTER TABLE seating_tables       ENABLE ROW LEVEL SECURITY;
ALTER TABLE seating_assignments  ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents            ENABLE ROW LEVEL SECURITY;
ALTER TABLE inspirations         ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments             ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_schedule       ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_threads         ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages        ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_proposals         ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_log         ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- WEDDINGS
-- =============================================================================

-- Any member can read their wedding(s)
CREATE POLICY "weddings: members can select"
  ON weddings FOR SELECT
  TO authenticated
  USING (is_wedding_member(id));

-- Any authenticated user can create a new wedding (they become admin via trigger / server call)
CREATE POLICY "weddings: authenticated can insert"
  ON weddings FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Any member can update settings/details
CREATE POLICY "weddings: members can update"
  ON weddings FOR UPDATE
  TO authenticated
  USING  (is_wedding_member(id))
  WITH CHECK (is_wedding_member(id));

-- Only admins can delete a wedding
CREATE POLICY "weddings: admins can delete"
  ON weddings FOR DELETE
  TO authenticated
  USING (is_wedding_admin(id));

-- =============================================================================
-- WEDDING_MEMBERS
-- =============================================================================

-- Members can see who else is in their wedding
CREATE POLICY "wedding_members: members can select"
  ON wedding_members FOR SELECT
  TO authenticated
  USING (is_wedding_member(wedding_id));

-- Only admins can add new members (no self-signup)
-- Exception: allow inserting the very first member (the creator) where no members
-- exist yet — this is handled server-side (service role) right after wedding INSERT.
-- For safety we lock INSERT to admins only via service_role or the trigger below.
CREATE POLICY "wedding_members: admins can insert"
  ON wedding_members FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Allow inserting your own membership only if you are creating the wedding
    -- (no existing members) — first-member bootstrapping.
    -- After that, only an existing admin can add members.
    is_wedding_admin(wedding_id)
    OR NOT EXISTS (
      SELECT 1 FROM wedding_members wm2 WHERE wm2.wedding_id = wedding_members.wedding_id
    )
  );

-- Admins can update members (e.g. change role), but cannot demote themselves
-- (preventing lock-out is enforced server-side; RLS prevents non-admins from touching this)
CREATE POLICY "wedding_members: admins can update"
  ON wedding_members FOR UPDATE
  TO authenticated
  USING  (is_wedding_admin(wedding_id))
  WITH CHECK (is_wedding_admin(wedding_id));

-- Admins can remove members, but not themselves (must transfer admin first — server-side)
CREATE POLICY "wedding_members: admins can delete"
  ON wedding_members FOR DELETE
  TO authenticated
  USING (
    is_wedding_admin(wedding_id)
    AND user_id <> auth.uid()   -- cannot kick yourself out
  );

-- =============================================================================
-- Macro for all standard "member can CRUD" tables
-- Tables: budget_items, payments, vendors, quotes, shopping_items, tasks,
--         guests, seating_tables, seating_assignments, documents,
--         inspirations, comments, event_schedule, chat_threads, chat_messages,
--         ai_proposals
-- =============================================================================

-- ---------------------------------------------------------------------------
-- BUDGET_ITEMS
-- ---------------------------------------------------------------------------
CREATE POLICY "budget_items: members can select"
  ON budget_items FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "budget_items: members can insert"
  ON budget_items FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "budget_items: members can update"
  ON budget_items FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "budget_items: members can delete"
  ON budget_items FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- PAYMENTS
-- ---------------------------------------------------------------------------
CREATE POLICY "payments: members can select"
  ON payments FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "payments: members can insert"
  ON payments FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "payments: members can update"
  ON payments FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "payments: members can delete"
  ON payments FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- VENDORS
-- ---------------------------------------------------------------------------
CREATE POLICY "vendors: members can select"
  ON vendors FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "vendors: members can insert"
  ON vendors FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "vendors: members can update"
  ON vendors FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "vendors: members can delete"
  ON vendors FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- QUOTES
-- ---------------------------------------------------------------------------
CREATE POLICY "quotes: members can select"
  ON quotes FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "quotes: members can insert"
  ON quotes FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "quotes: members can update"
  ON quotes FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "quotes: members can delete"
  ON quotes FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- SHOPPING_ITEMS
-- ---------------------------------------------------------------------------
CREATE POLICY "shopping_items: members can select"
  ON shopping_items FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "shopping_items: members can insert"
  ON shopping_items FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "shopping_items: members can update"
  ON shopping_items FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "shopping_items: members can delete"
  ON shopping_items FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- TASKS
-- ---------------------------------------------------------------------------
CREATE POLICY "tasks: members can select"
  ON tasks FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "tasks: members can insert"
  ON tasks FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "tasks: members can update"
  ON tasks FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "tasks: members can delete"
  ON tasks FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- GUESTS
-- ---------------------------------------------------------------------------
CREATE POLICY "guests: members can select"
  ON guests FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "guests: members can insert"
  ON guests FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "guests: members can update"
  ON guests FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "guests: members can delete"
  ON guests FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- SEATING_TABLES
-- ---------------------------------------------------------------------------
CREATE POLICY "seating_tables: members can select"
  ON seating_tables FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "seating_tables: members can insert"
  ON seating_tables FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "seating_tables: members can update"
  ON seating_tables FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "seating_tables: members can delete"
  ON seating_tables FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- SEATING_ASSIGNMENTS
-- (The partial unique index in schema.sql handles the seat_number constraint)
-- ---------------------------------------------------------------------------
CREATE POLICY "seating_assignments: members can select"
  ON seating_assignments FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "seating_assignments: members can insert"
  ON seating_assignments FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "seating_assignments: members can update"
  ON seating_assignments FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "seating_assignments: members can delete"
  ON seating_assignments FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- DOCUMENTS
-- ---------------------------------------------------------------------------
CREATE POLICY "documents: members can select"
  ON documents FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "documents: members can insert"
  ON documents FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "documents: members can update"
  ON documents FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "documents: members can delete"
  ON documents FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- INSPIRATIONS
-- ---------------------------------------------------------------------------
CREATE POLICY "inspirations: members can select"
  ON inspirations FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "inspirations: members can insert"
  ON inspirations FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "inspirations: members can update"
  ON inspirations FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "inspirations: members can delete"
  ON inspirations FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- COMMENTS
-- ---------------------------------------------------------------------------
CREATE POLICY "comments: members can select"
  ON comments FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "comments: members can insert"
  ON comments FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

-- Authors can update/delete their own comments; admins can delete any
CREATE POLICY "comments: author can update"
  ON comments FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id) AND author_id = auth.uid())
  WITH CHECK (is_wedding_member(wedding_id) AND author_id = auth.uid());

CREATE POLICY "comments: author or admin can delete"
  ON comments FOR DELETE TO authenticated
  USING (
    is_wedding_member(wedding_id)
    AND (author_id = auth.uid() OR is_wedding_admin(wedding_id))
  );

-- ---------------------------------------------------------------------------
-- EVENT_SCHEDULE
-- ---------------------------------------------------------------------------
CREATE POLICY "event_schedule: members can select"
  ON event_schedule FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "event_schedule: members can insert"
  ON event_schedule FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "event_schedule: members can update"
  ON event_schedule FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "event_schedule: members can delete"
  ON event_schedule FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- CHAT_THREADS
-- ---------------------------------------------------------------------------
CREATE POLICY "chat_threads: members can select"
  ON chat_threads FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "chat_threads: members can insert"
  ON chat_threads FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "chat_threads: members can update"
  ON chat_threads FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

CREATE POLICY "chat_threads: members can delete"
  ON chat_threads FOR DELETE TO authenticated
  USING (is_wedding_member(wedding_id));

-- ---------------------------------------------------------------------------
-- CHAT_MESSAGES
-- ---------------------------------------------------------------------------
CREATE POLICY "chat_messages: members can select"
  ON chat_messages FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "chat_messages: members can insert"
  ON chat_messages FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

-- Messages are immutable once sent — no UPDATE policy
-- Only admins (or service role) can delete messages
CREATE POLICY "chat_messages: admins can delete"
  ON chat_messages FOR DELETE TO authenticated
  USING (is_wedding_admin(wedding_id));

-- ---------------------------------------------------------------------------
-- AI_PROPOSALS
-- ---------------------------------------------------------------------------
CREATE POLICY "ai_proposals: members can select"
  ON ai_proposals FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

-- Insertion is typically done by service role (AI backend); members can also insert
CREATE POLICY "ai_proposals: members can insert"
  ON ai_proposals FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

-- Any member can apply/reject a proposal (status update)
CREATE POLICY "ai_proposals: members can update"
  ON ai_proposals FOR UPDATE TO authenticated
  USING  (is_wedding_member(wedding_id))
  WITH CHECK (is_wedding_member(wedding_id));

-- Only admins can remove proposals
CREATE POLICY "ai_proposals: admins can delete"
  ON ai_proposals FOR DELETE TO authenticated
  USING (is_wedding_admin(wedding_id));

-- ---------------------------------------------------------------------------
-- ACTIVITY_LOG  — append-only for members
-- ---------------------------------------------------------------------------
CREATE POLICY "activity_log: members can select"
  ON activity_log FOR SELECT TO authenticated
  USING (is_wedding_member(wedding_id));

CREATE POLICY "activity_log: members can insert"
  ON activity_log FOR INSERT TO authenticated
  WITH CHECK (is_wedding_member(wedding_id));

-- No UPDATE or DELETE policies → log entries are immutable for authenticated users.
-- The service_role (backend) bypasses RLS and can purge if needed.
