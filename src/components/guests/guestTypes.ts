export type RsvpStatus = 'pending' | 'confirmed' | 'declined' | 'maybe'

export type AgeGroup = 'adult' | 'child'

export const RSVP_LABELS: Record<RsvpStatus, string> = {
  pending: 'En attente',
  confirmed: 'Confirmé',
  declined: 'Décliné',
  maybe: 'Peut-être',
}

export const RSVP_COLORS: Record<RsvpStatus, string> = {
  pending: 'bg-gray-100 text-gray-600',
  confirmed: 'bg-green-100 text-green-700',
  declined: 'bg-red-100 text-red-600',
  maybe: 'bg-citron-100 text-citron-700',
}

export const AGE_GROUP_LABELS: Record<AgeGroup, string> = {
  adult: 'Adulte',
  child: 'Enfant',
}

export interface Guest {
  id: string
  wedding_id: string
  name: string
  household: string | null
  age_group: AgeGroup
  rsvp: RsvpStatus
  dietary_notes: string | null
  notes: string | null
  created_by: string | null
  created_at: string
  updated_at: string
}

export const ALL_RSVP_STATUSES: RsvpStatus[] = ['pending', 'confirmed', 'declined', 'maybe']
