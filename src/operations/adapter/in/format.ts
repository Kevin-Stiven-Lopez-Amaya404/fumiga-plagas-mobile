import type { OrderStatus } from '../../domain/field'

export function todayIso(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`
}

export function dayLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  try {
    return new Date(y, m - 1, d).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
  } catch {
    return iso
  }
}

export const hhmm = (t: string) => t.slice(0, 5)

export const STATUS_LABEL: Record<OrderStatus, string> = {
  SCHEDULED: 'Programada', EN_ROUTE: 'En camino', IN_PROGRESS: 'En ejecución', FINALIZED: 'Finalizada', CANCELLED: 'Cancelada',
}

export const STATUS_TONE: Record<OrderStatus, 'neutral' | 'ok' | 'warn' | 'error'> = {
  SCHEDULED: 'neutral', EN_ROUTE: 'warn', IN_PROGRESS: 'warn', FINALIZED: 'ok', CANCELLED: 'error',
}
