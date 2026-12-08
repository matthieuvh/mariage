-- =============================================================================
-- La Dolce Vita — Wedding Management App
-- Migration 001: Full Schema
-- PostgreSQL 15+, Supabase
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helper: auto-update updated_at columns
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- TABLE: weddings
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS weddings (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  title               TEXT        NOT NULL,
  event_date          TIMESTAMPTZ NULL,
  location            TEXT        NULL,
  target_budget_cents BIGINT      NULL,
  guest_target        INT         NOT NULL DEFAULT 100,
  timezone            TEXT        NOT NULL DEFAULT 'Europe/Brussels',
  settings            JSONB       NOT NULL DEFAULT '{}',
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE weddings IS 'Root entity — one row per wedding event.';

CREATE TRIGGER trg_weddings_updated_at
  BEFORE UPDATE ON weddings
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_weddings_event_date ON weddings (event_date);

-- ---------------------------------------------------------------------------
-- TABLE: wedding_members
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS wedding_members (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id   UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  user_id      UUID        NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  role         TEXT        NOT NULL DEFAULT 'member'
                           CHECK (role IN ('admin', 'member')),
  display_name TEXT        NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (wedding_id, user_id)
);

COMMENT ON TABLE wedding_members IS 'Maps Supabase auth users to a wedding with a role (admin or member).';

CREATE INDEX IF NOT EXISTS idx_wedding_members_wedding_id ON wedding_members (wedding_id);
CREATE INDEX IF NOT EXISTS idx_wedding_members_user_id    ON wedding_members (user_id);

-- ---------------------------------------------------------------------------
-- TABLE: vendors
-- (declared before budget_items / shopping_items / quotes because FK refs)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS vendors (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id   UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  category     TEXT        NOT NULL,
  name         TEXT        NOT NULL,
  contact      TEXT        NULL,
  website      TEXT        NULL,
  status       TEXT        NOT NULL DEFAULT 'to_contact'
                           CHECK (status IN ('to_contact','contacted','quote_received','shortlist','booked','declined')),
  notes        TEXT        NULL,
  source_url   TEXT        NULL,
  verified_at  TIMESTAMPTZ NULL,
  created_by   UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE vendors IS 'Potential or confirmed vendors/suppliers for the wedding.';

CREATE TRIGGER trg_vendors_updated_at
  BEFORE UPDATE ON vendors
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_vendors_wedding_id ON vendors (wedding_id);
CREATE INDEX IF NOT EXISTS idx_vendors_status     ON vendors (status);
CREATE INDEX IF NOT EXISTS idx_vendors_category   ON vendors (category);

-- ---------------------------------------------------------------------------
-- TABLE: budget_items
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS budget_items (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id       UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  category         TEXT        NOT NULL,
  label            TEXT        NOT NULL,
  estimate_cents   BIGINT      NOT NULL DEFAULT 0,
  committed_cents  BIGINT      NULL,
  status           TEXT        NOT NULL DEFAULT 'draft'
                               CHECK (status IN ('draft','quoted','booked','paid')),
  vendor_id        UUID        NULL REFERENCES vendors (id) ON DELETE SET NULL,
  notes            TEXT        NULL,
  is_subtotal      BOOLEAN     NOT NULL DEFAULT false,
  created_by       UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE budget_items IS 'Line items in the wedding budget, grouped by category.';

CREATE TRIGGER trg_budget_items_updated_at
  BEFORE UPDATE ON budget_items
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_budget_items_wedding_id ON budget_items (wedding_id);
CREATE INDEX IF NOT EXISTS idx_budget_items_status     ON budget_items (status);
CREATE INDEX IF NOT EXISTS idx_budget_items_category   ON budget_items (category);

-- ---------------------------------------------------------------------------
-- TABLE: payments
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS payments (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id       UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  budget_item_id   UUID        NOT NULL REFERENCES budget_items (id) ON DELETE CASCADE,
  amount_cents     BIGINT      NOT NULL CHECK (amount_cents > 0),
  paid_at          TIMESTAMPTZ NULL,
  due_at           TIMESTAMPTZ NULL,
  status           TEXT        NOT NULL DEFAULT 'pending'
                               CHECK (status IN ('pending','paid','overdue')),
  reference        TEXT        NULL,
  created_by       UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE payments IS 'Individual payment transactions linked to a budget line item.';

CREATE INDEX IF NOT EXISTS idx_payments_wedding_id      ON payments (wedding_id);
CREATE INDEX IF NOT EXISTS idx_payments_budget_item_id  ON payments (budget_item_id);
CREATE INDEX IF NOT EXISTS idx_payments_status          ON payments (status);
CREATE INDEX IF NOT EXISTS idx_payments_due_at          ON payments (due_at);

-- ---------------------------------------------------------------------------
-- TABLE: quotes
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS quotes (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id       UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  vendor_id        UUID        NOT NULL REFERENCES vendors (id) ON DELETE RESTRICT,
  amount_cents     BIGINT      NULL,
  currency         TEXT        NOT NULL DEFAULT 'EUR',
  scope            TEXT        NULL,
  status           TEXT        NOT NULL DEFAULT 'received'
                               CHECK (status IN ('received','accepted','declined')),
  valid_until      DATE        NULL,
  document_id      UUID        NULL,  -- FK to documents added later (avoid circular dep)
  extracted_data   JSONB       NULL,
  created_by       UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE quotes IS 'Vendor quotes/proposals, optionally linked to an uploaded document.';

CREATE TRIGGER trg_quotes_updated_at
  BEFORE UPDATE ON quotes
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_quotes_wedding_id ON quotes (wedding_id);
CREATE INDEX IF NOT EXISTS idx_quotes_vendor_id  ON quotes (vendor_id);
CREATE INDEX IF NOT EXISTS idx_quotes_status     ON quotes (status);

-- ---------------------------------------------------------------------------
-- TABLE: shopping_items
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS shopping_items (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id       UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  category         TEXT        NOT NULL,
  label            TEXT        NOT NULL,
  kind             TEXT        NOT NULL DEFAULT 'buy'
                               CHECK (kind IN ('buy','rent')),
  quantity         INT         NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price_cents BIGINT      NOT NULL DEFAULT 0,
  url              TEXT        NULL,
  vendor_id        UUID        NULL REFERENCES vendors (id) ON DELETE SET NULL,
  budget_item_id   UUID        NULL REFERENCES budget_items (id) ON DELETE SET NULL,
  assignee         TEXT        NULL
                               CHECK (assignee IN ('matthieu','stephanie','both')),
  status           TEXT        NOT NULL DEFAULT 'planned'
                               CHECK (status IN ('planned','ordered','received','cancelled')),
  notes            TEXT        NULL,
  created_by       UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE shopping_items IS 'Items to buy or rent for the wedding (décoration, vaisselle, mobilier, etc.).';

CREATE TRIGGER trg_shopping_items_updated_at
  BEFORE UPDATE ON shopping_items
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_shopping_items_wedding_id ON shopping_items (wedding_id);
CREATE INDEX IF NOT EXISTS idx_shopping_items_status     ON shopping_items (status);
CREATE INDEX IF NOT EXISTS idx_shopping_items_assignee   ON shopping_items (assignee);
CREATE INDEX IF NOT EXISTS idx_shopping_items_category   ON shopping_items (category);

-- ---------------------------------------------------------------------------
-- TABLE: tasks
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tasks (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id  UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  title       TEXT        NOT NULL,
  description TEXT        NULL,
  priority    TEXT        NOT NULL DEFAULT 'medium'
                          CHECK (priority IN ('low','medium','high','urgent')),
  status      TEXT        NOT NULL DEFAULT 'todo'
                          CHECK (status IN ('todo','in_progress','done','cancelled')),
  due_at      TIMESTAMPTZ NULL,
  assignee    TEXT        NULL
                          CHECK (assignee IN ('matthieu','stephanie','both')),
  parent_id   UUID        NULL REFERENCES tasks (id) ON DELETE SET NULL,
  created_by  UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE tasks IS 'Wedding planning tasks with priority, assignee, and optional sub-tasks.';

CREATE TRIGGER trg_tasks_updated_at
  BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_tasks_wedding_id ON tasks (wedding_id);
CREATE INDEX IF NOT EXISTS idx_tasks_status     ON tasks (status);
CREATE INDEX IF NOT EXISTS idx_tasks_assignee   ON tasks (assignee);
CREATE INDEX IF NOT EXISTS idx_tasks_due_at     ON tasks (due_at);
CREATE INDEX IF NOT EXISTS idx_tasks_parent_id  ON tasks (parent_id);

-- ---------------------------------------------------------------------------
-- TABLE: guests
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS guests (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id      UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  household       TEXT        NULL,
  name            TEXT        NOT NULL,
  age_group       TEXT        NOT NULL DEFAULT 'adult'
                              CHECK (age_group IN ('adult','child')),
  rsvp            TEXT        NOT NULL DEFAULT 'pending'
                              CHECK (rsvp IN ('pending','confirmed','declined','maybe')),
  dietary_notes   TEXT        NULL,
  notes           TEXT        NULL,
  created_by      UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE guests IS 'Wedding guest list with RSVP tracking.';

CREATE TRIGGER trg_guests_updated_at
  BEFORE UPDATE ON guests
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_guests_wedding_id ON guests (wedding_id);
CREATE INDEX IF NOT EXISTS idx_guests_rsvp       ON guests (rsvp);
CREATE INDEX IF NOT EXISTS idx_guests_household  ON guests (household);

-- ---------------------------------------------------------------------------
-- TABLE: seating_tables
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS seating_tables (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id   UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  name         TEXT        NOT NULL,
  capacity     INT         NOT NULL CHECK (capacity > 0),
  position_x   FLOAT       NOT NULL DEFAULT 0,
  position_y   FLOAT       NOT NULL DEFAULT 0,
  orientation  TEXT        NOT NULL DEFAULT 'horizontal'
                           CHECK (orientation IN ('horizontal','vertical')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE seating_tables IS 'Tables in the seating plan, with canvas coordinates for the visual editor.';

CREATE TRIGGER trg_seating_tables_updated_at
  BEFORE UPDATE ON seating_tables
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_seating_tables_wedding_id ON seating_tables (wedding_id);

-- ---------------------------------------------------------------------------
-- TABLE: seating_assignments
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS seating_assignments (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id  UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  guest_id    UUID        NOT NULL REFERENCES guests (id) ON DELETE CASCADE,
  table_id    UUID        NOT NULL REFERENCES seating_tables (id) ON DELETE CASCADE,
  seat_number INT         NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- One guest per wedding, one seat per table
  UNIQUE (guest_id, wedding_id),
  UNIQUE NULLS NOT DISTINCT (table_id, seat_number)
    -- partial uniqueness: only enforce when seat_number is not null
    -- (the CHECK below is enforced via the conditional unique index)
);

-- Conditional unique index: (table_id, seat_number) only when seat_number IS NOT NULL
CREATE UNIQUE INDEX IF NOT EXISTS idx_seating_assignments_table_seat
  ON seating_assignments (table_id, seat_number)
  WHERE seat_number IS NOT NULL;

COMMENT ON TABLE seating_assignments IS 'Assigns each guest to a table (and optionally a seat number).';

-- Drop the NULLS NOT DISTINCT unique that duplicates the partial index above
-- (kept above for documentation; the partial index is what actually enforces it)
ALTER TABLE seating_assignments DROP CONSTRAINT IF EXISTS seating_assignments_table_id_seat_number_key;

CREATE INDEX IF NOT EXISTS idx_seating_assignments_wedding_id ON seating_assignments (wedding_id);
CREATE INDEX IF NOT EXISTS idx_seating_assignments_table_id   ON seating_assignments (table_id);

-- ---------------------------------------------------------------------------
-- TABLE: documents
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS documents (
  id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id      UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  storage_path    TEXT        NOT NULL,
  mime_type       TEXT        NOT NULL,
  size            BIGINT      NOT NULL DEFAULT 0,
  category        TEXT        NOT NULL DEFAULT 'other',
  title           TEXT        NOT NULL,
  extracted_text  TEXT        NULL,
  uploaded_by     UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE documents IS 'Uploaded files (PDFs, images) stored in Supabase Storage; metadata lives here.';

CREATE INDEX IF NOT EXISTS idx_documents_wedding_id ON documents (wedding_id);
CREATE INDEX IF NOT EXISTS idx_documents_category   ON documents (category);

-- Now add the FK from quotes.document_id → documents (deferred to avoid circular)
ALTER TABLE quotes
  ADD CONSTRAINT fk_quotes_document_id
  FOREIGN KEY (document_id) REFERENCES documents (id) ON DELETE SET NULL;

-- ---------------------------------------------------------------------------
-- TABLE: inspirations
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inspirations (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id   UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  title        TEXT        NOT NULL,
  document_id  UUID        NULL REFERENCES documents (id) ON DELETE SET NULL,
  url          TEXT        NULL,
  category     TEXT        NOT NULL DEFAULT 'general',
  notes        TEXT        NULL,
  is_favorite  BOOLEAN     NOT NULL DEFAULT false,
  created_by   UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE inspirations IS 'Mood board / inspiration items (images, links, documents).';

CREATE TRIGGER trg_inspirations_updated_at
  BEFORE UPDATE ON inspirations
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_inspirations_wedding_id ON inspirations (wedding_id);
CREATE INDEX IF NOT EXISTS idx_inspirations_category   ON inspirations (category);
CREATE INDEX IF NOT EXISTS idx_inspirations_is_favorite ON inspirations (is_favorite);

-- ---------------------------------------------------------------------------
-- TABLE: comments
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS comments (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id   UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  entity_type  TEXT        NOT NULL,  -- e.g. 'task', 'vendor', 'budget_item'
  entity_id    UUID        NOT NULL,
  body         TEXT        NOT NULL,
  author_id    UUID        NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE comments IS 'Threaded comments on any entity (task, vendor, budget item, etc.) identified by (entity_type, entity_id).';

CREATE INDEX IF NOT EXISTS idx_comments_wedding_id  ON comments (wedding_id);
CREATE INDEX IF NOT EXISTS idx_comments_entity      ON comments (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_comments_created_at  ON comments (created_at);

-- ---------------------------------------------------------------------------
-- TABLE: event_schedule
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS event_schedule (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id  UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  start_at    TIMESTAMPTZ NOT NULL,
  end_at      TIMESTAMPTZ NULL,
  title       TEXT        NOT NULL,
  owner       TEXT        NULL,
  notes       TEXT        NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE event_schedule IS 'Day-of timeline / run-of-show for the wedding.';

CREATE TRIGGER trg_event_schedule_updated_at
  BEFORE UPDATE ON event_schedule
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_event_schedule_wedding_id ON event_schedule (wedding_id);
CREATE INDEX IF NOT EXISTS idx_event_schedule_start_at   ON event_schedule (start_at);

-- ---------------------------------------------------------------------------
-- TABLE: chat_threads
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chat_threads (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id  UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  title       TEXT        NULL,
  is_shared   BOOLEAN     NOT NULL DEFAULT true,
  created_by  UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE chat_threads IS 'AI chat threads (conversations) scoped to a wedding.';

CREATE INDEX IF NOT EXISTS idx_chat_threads_wedding_id ON chat_threads (wedding_id);
CREATE INDEX IF NOT EXISTS idx_chat_threads_created_at ON chat_threads (created_at);

-- ---------------------------------------------------------------------------
-- TABLE: chat_messages
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chat_messages (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id   UUID        NOT NULL REFERENCES chat_threads (id) ON DELETE CASCADE,
  wedding_id  UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  role        TEXT        NOT NULL CHECK (role IN ('user','assistant','system')),
  content     TEXT        NOT NULL,
  author_id   UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  metadata    JSONB       NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE chat_messages IS 'Individual messages in a chat thread (user, assistant, or system).';

CREATE INDEX IF NOT EXISTS idx_chat_messages_thread_id  ON chat_messages (thread_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_wedding_id ON chat_messages (wedding_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages (created_at);

-- ---------------------------------------------------------------------------
-- TABLE: ai_proposals
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_proposals (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id  UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  payload     JSONB       NOT NULL,
  status      TEXT        NOT NULL DEFAULT 'pending'
                          CHECK (status IN ('pending','applied','rejected')),
  created_by  UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  applied_by  UUID        NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  applied_at  TIMESTAMPTZ NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE ai_proposals IS 'AI-generated bulk action proposals (e.g. auto-fill budget, task suggestions) awaiting human approval.';

CREATE INDEX IF NOT EXISTS idx_ai_proposals_wedding_id ON ai_proposals (wedding_id);
CREATE INDEX IF NOT EXISTS idx_ai_proposals_status     ON ai_proposals (status);

-- ---------------------------------------------------------------------------
-- TABLE: activity_log
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_log (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  wedding_id   UUID        NOT NULL REFERENCES weddings (id) ON DELETE CASCADE,
  actor_id     UUID        NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  action       TEXT        NOT NULL,  -- e.g. 'created','updated','deleted'
  entity_type  TEXT        NULL,
  entity_id    UUID        NULL,
  safe_summary TEXT        NULL,       -- human-readable, PII-safe
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE activity_log IS 'Append-only audit trail of all significant actions in the wedding workspace.';

CREATE INDEX IF NOT EXISTS idx_activity_log_wedding_id   ON activity_log (wedding_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_actor_id     ON activity_log (actor_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_entity       ON activity_log (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_created_at   ON activity_log (created_at);
