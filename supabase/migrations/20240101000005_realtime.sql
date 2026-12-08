-- Enable Realtime for collaborative tables
-- Both users will see each other's changes live without refreshing

ALTER PUBLICATION supabase_realtime ADD TABLE
  tasks,
  budget_items,
  payments,
  vendors,
  guests,
  shopping_items,
  seating_tables,
  seating_assignments,
  inspirations,
  documents,
  event_schedule,
  comments,
  activity_log,
  weddings;
