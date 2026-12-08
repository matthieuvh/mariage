import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  format,
  formatDistanceToNow,
  parseISO,
  isValid,
} from 'date-fns'
import { fr } from 'date-fns/locale'

// ─── Tailwind class merger ────────────────────────────────────────────────────

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

// ─── Currency ─────────────────────────────────────────────────────────────────

/**
 * Formats an integer amount in cents as a localised EUR string.
 * e.g. 145000 → "1.450,00 €"  (fr-BE convention)
 */
export function formatEur(cents: number): string {
  return new Intl.NumberFormat('fr-BE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

/**
 * Parses a decimal string (e.g. "1450.00" or "1450") to integer cents.
 * Handles both "." and "," as decimal separator.
 */
export function parseCentsFromEur(value: string): number {
  const normalised = value.trim().replace(/\s/g, '').replace(',', '.')
  const float = parseFloat(normalised)
  if (Number.isNaN(float)) return 0
  return Math.round(float * 100)
}

// ─── Dates ────────────────────────────────────────────────────────────────────

/**
 * Formats a date string, Date object, or null.
 * @param date  ISO string, Date, or null
 * @param fmt   date-fns format string (default: "d MMMM yyyy")
 */
export function formatDate(
  date: string | Date | null,
  fmt = 'd MMMM yyyy',
): string {
  if (!date) return '—'
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return '—'
  return format(d, fmt, { locale: fr })
}

/**
 * Returns a human-readable relative time string in French.
 * e.g. "il y a 2 heures"
 */
export function formatRelative(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  if (!isValid(d)) return '—'
  return formatDistanceToNow(d, { locale: fr, addSuffix: true })
}

// ─── Strings ──────────────────────────────────────────────────────────────────

/**
 * Truncates a string to n characters, appending "…" if needed.
 */
export function truncate(str: string, n: number): string {
  if (str.length <= n) return str
  return str.slice(0, n - 1) + '…'
}

/**
 * Capitalises the first letter of a string.
 */
export function capitalize(str: string): string {
  if (!str) return ''
  return str.charAt(0).toUpperCase() + str.slice(1)
}

/**
 * Returns the initials for a full name.
 * e.g. "Matthieu Vanheer" → "MV"
 */
export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

/**
 * Converts a string to a URL-safe slug.
 * e.g. "La Dolce Vita !" → "la-dolce-vita"
 */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // strip accents
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
