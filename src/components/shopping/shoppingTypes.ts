import type { Assignee } from '../../types/index'

export type ShoppingKind = 'buy' | 'rent'

export type ShoppingStatus = 'planned' | 'ordered' | 'received' | 'cancelled'

export type ShoppingCategory =
  | 'mobilier'
  | 'vaisselle'
  | 'decoration'
  | 'eclairage'
  | 'bar'
  | 'infrastructure'
  | 'autre'

export const SHOPPING_STATUS_LABELS: Record<ShoppingStatus, string> = {
  planned: 'Planifié',
  ordered: 'Commandé',
  received: 'Reçu',
  cancelled: 'Annulé',
}

export const SHOPPING_STATUS_COLORS: Record<ShoppingStatus, string> = {
  planned: 'bg-gray-100 text-gray-600',
  ordered: 'bg-blue-100 text-blue-700',
  received: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-600',
}

export const SHOPPING_CATEGORY_LABELS: Record<ShoppingCategory, string> = {
  mobilier: 'Mobilier',
  vaisselle: 'Vaisselle',
  decoration: 'Décoration',
  eclairage: 'Éclairage',
  bar: 'Bar',
  infrastructure: 'Infrastructure',
  autre: 'Autre',
}

export const ALL_CATEGORIES: ShoppingCategory[] = [
  'mobilier',
  'vaisselle',
  'decoration',
  'eclairage',
  'bar',
  'infrastructure',
  'autre',
]

export const ALL_STATUSES: ShoppingStatus[] = ['planned', 'ordered', 'received', 'cancelled']

export interface ShoppingItem {
  id: string
  wedding_id: string
  label: string
  kind: ShoppingKind
  category: ShoppingCategory
  quantity: number
  unit_price_cents: number
  url: string | null
  vendor_id: string | null
  vendor_name?: string | null
  budget_item_id: string | null
  assignee: Assignee | null
  status: ShoppingStatus
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Vendor {
  id: string
  name: string
  website: string | null
}

export interface BudgetItem {
  id: string
  label: string
  category: string
}

export type SortKey = 'label' | 'category' | 'quantity' | 'unit_price_cents' | 'status'
export type SortDir = 'asc' | 'desc'
