import type { OrderStatus } from '../../domain/field'
import { initials, type IconName } from '../../../shared/ui'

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

export const STATUS_ICON: Record<OrderStatus, IconName> = {
  SCHEDULED: 'clock-outline', EN_ROUTE: 'truck-fast-outline', IN_PROGRESS: 'play-circle-outline', FINALIZED: 'check-circle-outline', CANCELLED: 'close-circle-outline',
}

/** Encabezado del técnico como en Stitch: "TEC-402 • Sección" y sus iniciales (lleva a Perfil). */
export function techBrand(code: string | undefined, fullName: string, section: string, toProfile: () => void) {
  return { who: `${code ?? 'Técnico'} • ${section}`, initials: initials(fullName), onAvatar: toProfile }
}
