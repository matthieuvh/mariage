import type { Database } from './database'

// ─── Row type aliases ─────────────────────────────────────────────────────────

export type Wedding = Database['public']['Tables']['weddings']['Row']
export type WeddingMember = Database['public']['Tables']['wedding_members']['Row']
export type BudgetItem = Database['public']['Tables']['budget_items']['Row']
export type Payment = Database['public']['Tables']['payments']['Row']
export type Vendor = Database['public']['Tables']['vendors']['Row']
export type Quote = Database['public']['Tables']['quotes']['Row']
export type ShoppingItem = Database['public']['Tables']['shopping_items']['Row']
export type Task = Database['public']['Tables']['tasks']['Row']
export type Guest = Database['public']['Tables']['guests']['Row']
export type SeatingTable = Database['public']['Tables']['seating_tables']['Row']
export type SeatingAssignment = Database['public']['Tables']['seating_assignments']['Row']
export type Document = Database['public']['Tables']['documents']['Row']
export type Inspiration = Database['public']['Tables']['inspirations']['Row']
export type Comment = Database['public']['Tables']['comments']['Row']
export type EventSchedule = Database['public']['Tables']['event_schedule']['Row']
export type ChatThread = Database['public']['Tables']['chat_threads']['Row']
export type ChatMessage = Database['public']['Tables']['chat_messages']['Row']
export type AIProposal = Database['public']['Tables']['ai_proposals']['Row']
export type ActivityLog = Database['public']['Tables']['activity_log']['Row']

// ─── Insert / Update aliases ──────────────────────────────────────────────────

export type WeddingInsert = Database['public']['Tables']['weddings']['Insert']
export type WeddingUpdate = Database['public']['Tables']['weddings']['Update']
export type BudgetItemInsert = Database['public']['Tables']['budget_items']['Insert']
export type BudgetItemUpdate = Database['public']['Tables']['budget_items']['Update']
export type VendorInsert = Database['public']['Tables']['vendors']['Insert']
export type VendorUpdate = Database['public']['Tables']['vendors']['Update']
export type TaskInsert = Database['public']['Tables']['tasks']['Insert']
export type TaskUpdate = Database['public']['Tables']['tasks']['Update']
export type GuestInsert = Database['public']['Tables']['guests']['Insert']
export type GuestUpdate = Database['public']['Tables']['guests']['Update']
export type ShoppingItemInsert = Database['public']['Tables']['shopping_items']['Insert']
export type ShoppingItemUpdate = Database['public']['Tables']['shopping_items']['Update']
export type PaymentInsert = Database['public']['Tables']['payments']['Insert']
export type CommentInsert = Database['public']['Tables']['comments']['Insert']
export type ChatMessageInsert = Database['public']['Tables']['chat_messages']['Insert']

// ─── Domain-level status/category enum strings ────────────────────────────────

export type Assignee = 'matthieu' | 'stephanie' | 'both'
export type MemberRole = 'admin' | 'member'

export type BudgetStatus = 'draft' | 'quoted' | 'booked' | 'paid'
export type VendorStatus = 'to_contact' | 'contacted' | 'quote_received' | 'shortlist' | 'booked' | 'declined'
export type QuoteStatus = 'received' | 'accepted' | 'declined'
export type ShoppingStatus = 'planned' | 'ordered' | 'received' | 'cancelled'
export type ShoppingKind = 'buy' | 'rent'
export type TaskStatus = 'todo' | 'in_progress' | 'done' | 'cancelled'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'
export type GuestRsvp = 'pending' | 'confirmed' | 'declined' | 'maybe'
export type AgeGroup = 'adult' | 'child'
export type ChatRole = 'user' | 'assistant' | 'system'
export type AIProposalStatus = 'pending' | 'applied' | 'rejected'
export type PaymentStatus = 'pending' | 'paid' | 'overdue'

// ─── Label maps ───────────────────────────────────────────────────────────────

export const BUDGET_STATUS_LABELS: Record<BudgetStatus, string> = {
  draft: 'Brouillon',
  quoted: 'Devis reçu',
  booked: 'Réservé',
  paid: 'Payé',
}

export const VENDOR_STATUS_LABELS: Record<VendorStatus, string> = {
  to_contact: 'À contacter',
  contacted: 'Contacté',
  quote_received: 'Devis reçu',
  shortlist: 'Shortlist',
  booked: 'Réservé',
  declined: 'Refusé',
}

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'À faire',
  in_progress: 'En cours',
  done: 'Terminé',
  cancelled: 'Annulé',
}

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Basse',
  medium: 'Normale',
  high: 'Haute',
  urgent: 'Urgente',
}

export const GUEST_RSVP_LABELS: Record<GuestRsvp, string> = {
  pending: 'En attente',
  confirmed: 'Confirmé',
  declined: 'Décliné',
  maybe: 'Peut-être',
}

export const SHOPPING_STATUS_LABELS: Record<ShoppingStatus, string> = {
  planned: 'Planifié',
  ordered: 'Commandé',
  received: 'Reçu',
  cancelled: 'Annulé',
}

export const ASSIGNEE_LABELS: Record<Assignee, string> = {
  matthieu: 'Matthieu',
  stephanie: 'Stéphanie',
  both: 'Tous les deux',
}

export const BUDGET_CATEGORIES: { value: string; label: string }[] = [
  { value: 'tente', label: 'Tente' },
  { value: 'mobilier', label: 'Mobilier' },
  { value: 'vaisselle', label: 'Vaisselle' },
  { value: 'décoration', label: 'Décoration' },
  { value: 'éclairage', label: 'Éclairage' },
  { value: 'bar', label: 'Bar' },
  { value: 'traiteur', label: 'Traiteur' },
  { value: 'boissons', label: 'Boissons' },
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'animation', label: 'Animation' },
  { value: 'tenues', label: 'Tenues & alliances' },
  { value: 'photo', label: 'Photographe' },
  { value: 'transport', label: 'Transport & montage' },
  { value: 'imprévus', label: 'Imprévus' },
  { value: 'autre', label: 'Autre' },
]

export const VENDOR_CATEGORIES: { value: string; label: string }[] = [
  { value: 'traiteur', label: 'Traiteur' },
  { value: 'tente', label: 'Tente & structure' },
  { value: 'mobilier', label: 'Mobilier' },
  { value: 'vaisselle', label: 'Vaisselle' },
  { value: 'décoration', label: 'Décoration & fleurs' },
  { value: 'éclairage', label: 'Éclairage' },
  { value: 'musique', label: 'Musique & DJ' },
  { value: 'photo', label: 'Photographe & vidéo' },
  { value: 'bar', label: 'Bar & boissons' },
  { value: 'sanitaires', label: 'Sanitaires' },
  { value: 'transport', label: 'Transport' },
  { value: 'tenues', label: 'Tenues' },
  { value: 'autre', label: 'Autre' },
]

export const SHOPPING_CATEGORIES: { value: string; label: string }[] = [
  { value: 'mobilier', label: 'Mobilier' },
  { value: 'vaisselle', label: 'Vaisselle' },
  { value: 'décoration', label: 'Décoration' },
  { value: 'éclairage', label: 'Éclairage' },
  { value: 'bar', label: 'Bar' },
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'autre', label: 'Autre' },
]

export const INSPIRATION_CATEGORIES: { value: string; label: string }[] = [
  { value: 'general', label: 'Général' },
  { value: 'tente', label: 'Tente & structure' },
  { value: 'décoration', label: 'Décoration' },
  { value: 'tables', label: 'Tables' },
  { value: 'éclairage', label: 'Éclairage' },
  { value: 'tenue', label: 'Tenues' },
  { value: 'traiteur', label: 'Traiteur' },
  { value: 'autre', label: 'Autre' },
]
