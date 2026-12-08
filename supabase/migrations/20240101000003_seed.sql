-- =============================================================================
-- La Dolce Vita — Wedding Management App
-- Migration 003: Seed Data
-- =============================================================================
-- IMPORTANT: Business data (budget items, tasks, vendors, shopping items) is
-- always tied to a specific wedding UUID created at runtime during onboarding.
-- This file therefore does NOT insert actual business rows — those are seeded
-- by the app's onboarding flow (server-side, using service_role) immediately
-- after the couple creates their wedding and their admin membership is set up.
--
-- What this file DOES contain:
--   1. A helper function `seed_wedding_data(p_wedding_id UUID, p_created_by UUID)`
--      that the backend calls once after onboarding to populate the template
--      budget items, shopping items, tasks, and initial vendor pistes.
--   2. The function is idempotent: it uses INSERT ... ON CONFLICT DO NOTHING.
--
-- To invoke from the backend (service_role):
--   SELECT seed_wedding_data('<wedding-uuid>', '<admin-user-uuid>');
-- =============================================================================

CREATE OR REPLACE FUNCTION seed_wedding_data(
  p_wedding_id UUID,
  p_created_by UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  -- budget_item IDs (stable so the fn is idempotent if called twice)
  bid_tente_stretch   UUID := gen_random_uuid();
  bid_tente_sail      UUID := gen_random_uuid();
  bid_mobilier        UUID := gen_random_uuid();
  bid_vaisselle       UUID := gen_random_uuid();
  bid_deco_tables     UUID := gen_random_uuid();
  bid_deco_jardin     UUID := gen_random_uuid();
  bid_eclairage       UUID := gen_random_uuid();
  bid_bar             UUID := gen_random_uuid();
  bid_traiteur        UUID := gen_random_uuid();
  bid_boissons        UUID := gen_random_uuid();
  bid_plancher        UUID := gen_random_uuid();
  bid_infra_autres    UUID := gen_random_uuid();
  bid_dj              UUID := gen_random_uuid();
  bid_tenues          UUID := gen_random_uuid();
  bid_photo           UUID := gen_random_uuid();
  bid_transport       UUID := gen_random_uuid();
  bid_imprevus        UUID := gen_random_uuid();

  -- vendor IDs
  vid_chef1 UUID := gen_random_uuid();
  vid_chef2 UUID := gen_random_uuid();

BEGIN

  -- -------------------------------------------------------------------------
  -- BUDGET ITEMS
  -- -------------------------------------------------------------------------
  INSERT INTO budget_items (id, wedding_id, category, label, estimate_cents, status, created_by)
  VALUES
    -- Tente
    (bid_tente_stretch, p_wedding_id, 'tente',          'Tente stretch grande',                   145000, 'draft', p_created_by),
    (bid_tente_sail,    p_wedding_id, 'tente',          'Tente sailcloth (à chiffrer)',                 0, 'draft', p_created_by),
    -- Mobilier
    (bid_mobilier,      p_wedding_id, 'mobilier',       'Mobilier (tables, chaises, mange-debout)',170500, 'draft', p_created_by),
    -- Vaisselle
    (bid_vaisselle,     p_wedding_id, 'vaisselle',      'Vaisselle et couverts',                   69000, 'draft', p_created_by),
    -- Décoration
    (bid_deco_tables,   p_wedding_id, 'décoration',     'Décoration tables',                       82500, 'draft', p_created_by),
    (bid_deco_jardin,   p_wedding_id, 'décoration',     'Décoration jardin',                       77000, 'draft', p_created_by),
    -- Éclairage
    (bid_eclairage,     p_wedding_id, 'éclairage',      'Éclairage et guirlandes',                 69000, 'draft', p_created_by),
    -- Bar
    (bid_bar,           p_wedding_id, 'bar',            'Équipement bar',                          36500, 'draft', p_created_by),
    -- Traiteur
    (bid_traiteur,      p_wedding_id, 'traiteur',       'Traiteur barbecue italien',              550000, 'draft', p_created_by),
    -- Boissons
    (bid_boissons,      p_wedding_id, 'boissons',       'Boissons (vin, spritz, sans alcool)',    150000, 'draft', p_created_by),
    -- Infrastructure
    (bid_plancher,      p_wedding_id, 'infrastructure', 'Plancher (155 m²)',                      155000, 'draft', p_created_by),
    (bid_infra_autres,  p_wedding_id, 'infrastructure', 'Autres infrastructures (toilettes, sono, chauffage)', 123000, 'draft', p_created_by),
    -- Animation
    (bid_dj,            p_wedding_id, 'animation',      'DJ / animations',                         75000, 'draft', p_created_by),
    -- À chiffrer
    (bid_tenues,        p_wedding_id, 'à chiffrer',     'Tenues et alliances',                         0, 'draft', p_created_by),
    (bid_photo,         p_wedding_id, 'à chiffrer',     'Photographe',                                 0, 'draft', p_created_by),
    (bid_transport,     p_wedding_id, 'à chiffrer',     'Transport et montage',                        0, 'draft', p_created_by),
    (bid_imprevus,      p_wedding_id, 'à chiffrer',     'Imprévus (10%)',                              0, 'draft', p_created_by)
  ON CONFLICT (id) DO NOTHING;

  -- -------------------------------------------------------------------------
  -- SHOPPING ITEMS — Location (kind='rent')
  -- -------------------------------------------------------------------------
  INSERT INTO shopping_items (wedding_id, category, label, kind, quantity, unit_price_cents, budget_item_id, status, created_by)
  VALUES
    -- Mobilier location
    (p_wedding_id, 'mobilier',     'Tables rectangulaires',       'rent', 16,  1500, bid_mobilier,  'planned', p_created_by),
    (p_wedding_id, 'mobilier',     'Chaises bois',                'rent',105,   600, bid_mobilier,  'planned', p_created_by),
    (p_wedding_id, 'mobilier',     'Nappes écrues',               'rent', 16,  1500, bid_mobilier,  'planned', p_created_by),
    (p_wedding_id, 'mobilier',     'Comptoir bar',                'rent',  1, 20000, bid_mobilier,  'planned', p_created_by),
    (p_wedding_id, 'mobilier',     'Mange-debout',                'rent',  6,  2500, bid_mobilier,  'planned', p_created_by),
    (p_wedding_id, 'mobilier',     'Tables de service',           'rent',  3,  1500, bid_mobilier,  'planned', p_created_by),
    (p_wedding_id, 'mobilier',     'Réfrigérateurs',              'rent',  2, 10000, bid_mobilier,  'planned', p_created_by),
    -- Vaisselle location
    (p_wedding_id, 'vaisselle',    'Assiettes entrée',            'rent',110,    50, bid_vaisselle, 'planned', p_created_by),
    (p_wedding_id, 'vaisselle',    'Assiettes plat',              'rent',110,    50, bid_vaisselle, 'planned', p_created_by),
    (p_wedding_id, 'vaisselle',    'Assiettes dessert',           'rent',110,    50, bid_vaisselle, 'planned', p_created_by),
    (p_wedding_id, 'vaisselle',    'Couverts (sets)',              'rent',110,   150, bid_vaisselle, 'planned', p_created_by),
    (p_wedding_id, 'vaisselle',    'Verres à vin',                'rent',120,    50, bid_vaisselle, 'planned', p_created_by),
    (p_wedding_id, 'vaisselle',    'Verres à eau',                'rent',120,    50, bid_vaisselle, 'planned', p_created_by),
    (p_wedding_id, 'vaisselle',    'Verres spritz',               'rent',120,    75, bid_vaisselle, 'planned', p_created_by),
    (p_wedding_id, 'vaisselle',    'Carafes',                     'rent', 20,   200, bid_vaisselle, 'planned', p_created_by),
    (p_wedding_id, 'vaisselle',    'Serviettes tissu',            'rent',110,   100, bid_vaisselle, 'planned', p_created_by),
    -- Décoration (buy)
    (p_wedding_id, 'décoration',   'Centre de table floral',      'buy',  16,  3000, bid_deco_tables,'planned', p_created_by),
    (p_wedding_id, 'décoration',   'Bougeoirs dorés',             'buy',  32,   800, bid_deco_tables,'planned', p_created_by),
    (p_wedding_id, 'décoration',   'Chemin de table (lin)',       'buy',  16,  1200, bid_deco_tables,'planned', p_created_by),
    (p_wedding_id, 'décoration',   'Numéros de table',            'buy',  16,   400, bid_deco_tables,'planned', p_created_by),
    (p_wedding_id, 'décoration',   'Plan de table (grand format)','buy',   1,  5000, bid_deco_tables,'planned', p_created_by),
    -- Jardin (buy)
    (p_wedding_id, 'jardin',       'Pots de fleurs jardin',       'buy',  20,  1500, bid_deco_jardin,'planned', p_created_by),
    (p_wedding_id, 'jardin',       'Lanternes jardin',            'buy',  10,  2000, bid_deco_jardin,'planned', p_created_by),
    (p_wedding_id, 'jardin',       'Pétales et herbes aromatiques','buy',  1,  3000, bid_deco_jardin,'planned', p_created_by),
    -- Éclairage (rent)
    (p_wedding_id, 'éclairage',    'Guirlandes Edison',           'rent', 50,   800, bid_eclairage, 'planned', p_created_by),
    (p_wedding_id, 'éclairage',    'Spots extérieurs',            'rent', 10,  1500, bid_eclairage, 'planned', p_created_by),
    (p_wedding_id, 'éclairage',    'Groupe électrogène',          'rent',  1, 15000, bid_eclairage, 'planned', p_created_by),
    -- Bar (rent)
    (p_wedding_id, 'bar',          'Glacières professionnelles',  'rent',  3,  5000, bid_bar,       'planned', p_created_by),
    (p_wedding_id, 'bar',          'Shakers et ustensiles bar',   'buy',   1,  8000, bid_bar,       'planned', p_created_by),
    (p_wedding_id, 'bar',          'Bacs à glace',                'rent',  4,  1500, bid_bar,       'planned', p_created_by),
    -- Infrastructure (rent)
    (p_wedding_id, 'infrastructure','Dalles de plancher (155 m²)','rent',155,  1000, bid_plancher,  'planned', p_created_by),
    (p_wedding_id, 'infrastructure','Sanitaires mobiles',         'rent',  1, 60000, bid_infra_autres,'planned', p_created_by),
    (p_wedding_id, 'infrastructure','Sono et micro-cravate',      'rent',  1, 30000, bid_infra_autres,'planned', p_created_by),
    (p_wedding_id, 'infrastructure','Chauffage appoint',          'rent',  2, 15000, bid_infra_autres,'planned', p_created_by)
  ON CONFLICT DO NOTHING;

  -- -------------------------------------------------------------------------
  -- TASKS
  -- -------------------------------------------------------------------------
  INSERT INTO tasks (wedding_id, title, priority, status, assignee, created_by)
  VALUES
    (p_wedding_id, 'Fixer la date, l''adresse et le budget maximum',   'urgent', 'todo', 'both',      p_created_by),
    (p_wedding_id, 'Confirmer le nombre d''invités',                    'urgent', 'todo', 'both',      p_created_by),
    (p_wedding_id, 'Mesurer le jardin et importer les photos',          'high',   'todo', 'matthieu',  p_created_by),
    (p_wedding_id, 'Choisir et réserver la tente (stretch ou sailcloth)','high',  'todo', 'both',      p_created_by),
    (p_wedding_id, 'Valider le plan de tables et circulation',          'high',   'todo', 'both',      p_created_by),
    (p_wedding_id, 'Obtenir 3 devis traiteur barbecue/brasero',         'high',   'todo', 'both',      p_created_by),
    (p_wedding_id, 'Obtenir 3 devis traiteur italien traditionnel',     'medium', 'todo', 'both',      p_created_by),
    (p_wedding_id, 'Devis mobilier et vaisselle',                       'medium', 'todo', 'stephanie', p_created_by),
    (p_wedding_id, 'Devis éclairage et guirlandes',                     'medium', 'todo', 'matthieu',  p_created_by),
    (p_wedding_id, 'Devis sanitaires, DJ, sono',                        'medium', 'todo', 'matthieu',  p_created_by),
    (p_wedding_id, 'Définir le plan pluie et sécurité incendie',        'medium', 'todo', 'both',      p_created_by),
    (p_wedding_id, 'Préparer les invitations et RSVP',                  'low',    'todo', 'stephanie', p_created_by),
    (p_wedding_id, 'Finaliser le plan de table',                        'low',    'todo', 'both',      p_created_by),
    (p_wedding_id, 'Préparer le déroulé du jour J',                     'low',    'todo', 'both',      p_created_by)
  ON CONFLICT DO NOTHING;

  -- -------------------------------------------------------------------------
  -- VENDORS — initial pistes (not verified)
  -- -------------------------------------------------------------------------
  INSERT INTO vendors (id, wedding_id, category, name, website, contact, status, notes, created_by)
  VALUES
    (vid_chef1, p_wedding_id, 'traiteur', 'My Italian Chef',
     'myitalianchef.be',    'Braine-l''Alleud',
     'to_contact', 'Piste à contacter - non vérifié', p_created_by),
    (vid_chef2, p_wedding_id, 'traiteur', 'La Bella Italia',
     'labellaitaliatraiteur.be', 'La Hulpe',
     'to_contact', 'Piste à contacter - non vérifié', p_created_by)
  ON CONFLICT (id) DO NOTHING;

END;
$$;

COMMENT ON FUNCTION seed_wedding_data(UUID, UUID) IS
  'Populates a newly created wedding with the La Dolce Vita template: '
  'budget items, shopping items, tasks, and initial vendor leads. '
  'Call once from the backend (service_role) after wedding + admin member are created. '
  'Idempotent: safe to call multiple times.';
