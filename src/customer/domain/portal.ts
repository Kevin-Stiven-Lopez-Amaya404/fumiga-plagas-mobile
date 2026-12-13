// Dominio del portal del cliente en la app (R3/R4): tipos de operations, documents y billing, y reglas de presentacion.
import type { FieldOrder, OrderStatus } from '../../operations/domain/field'

/** technicianName: solo en la lista /me/services (operations). */
export type ServiceOrder = FieldOrder & { customerId: string; siteId: string; technicianId: string | null; technicianName?: string | null }

export interface ServiceDetail {
  order: ServiceOrder
  inspections: { stationId: string; stationType: string; data: Record<string, unknown> }[]
  skippedStations: Record<string, string>
  applications: { productName: string; registryNumber: string; lotNumber: string; quantity: number; unit: string; area: string | null }[]
  signatures: { signer: string; signerName: string; signerRole?: string | null }[]
  photos: { id: string; stationId: string | null; takenAt: string }[]
}

/** HU-CLI-007: correos que la empresa quiere recibir (notifications-service). */
export interface NotificationPrefs { enRouteEmail: boolean; certificateExpiringEmail: boolean; monthlySummaryEmail: boolean }

/** Calificación que el cliente da a un servicio finalizado (operations /me/services/{id}/rating). */
export interface Rating { stars: number; comment: string | null; liked?: Aspect[]; improve?: Aspect[]; ratedAt: string }

/** Encuesta de satisfacción (dueño, 2026-12-13): mismos aspectos que cuenta operations-service. */
export const ASPECTS = {
  PUNCTUALITY: 'Puntualidad', TECHNICIAN: 'Atención del técnico', EXPLANATION: 'Explicación y recomendaciones',
  CLEANLINESS: 'Orden y limpieza', RESULT: 'Resultado contra las plagas',
} as const
export type Aspect = keyof typeof ASPECTS
export interface RatingInput { stars: number; comment: string; liked: Aspect[]; improve: Aspect[] }

export type Validity = 'VALID' | 'EXPIRED' | 'REVOKED'
export interface Certificate {
  id: string; number: string; orderCode: string; orderId: string; siteName: string
  serviceDate: string; validUntil: string; validity: Validity; verificationUrl: string
}

export type Severity = 'HIGH' | 'MEDIUM' | 'LOW'
export interface Alert {
  id: string; code: string; siteName: string; stationCode: string | null; title: string; description: string | null
  severity: Severity; status: 'OPEN' | 'SCHEDULED' | 'RESOLVED'; createdAt: string; type: string; resolutionNote: string | null
}

export interface Indicators {
  servicesThisMonth: number
  servicesFinalizedThisMonth: number
  openAlerts: number
  sites: { siteId: string; siteName: string; stations: number; services: number; insects: number; rodents: number }[]
  months: { month: string; insects: number; rodents: number }[]
  /** Capturas por especie este mes vs. el anterior (flies, mosquitoes, …, rodents). */
  species: { key: string; thisMonth: number; lastMonth: number }[]
  baitAvgPct: number | null
  /** Lámparas UV de este mes por rango de capturas (cliente 2026-12-12). Opcional: servidores viejos no lo mandan. */
  uvRanges?: { range: string; lamps: number }[]
}

/** Su empresa (customers-service GET /customers/mine). */
export interface Company {
  customer: { id: string; nit: { value: string }; legalName: string; city: string; sector: string | null; status: 'ACTIVE' | 'INACTIVE' }
  sites: { site: { id: string; name: string; address: string; city: string | null }; stationCount: number }[]
  contacts: { fullName: string; role: string | null; email: string; phone: string | null; primary: boolean }[]
  contract: { monthlyFeeCop: number; startsOn: string; endsOn: string } | null
  plan: { code: string; name: string; frequency: 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY' } | null
}

/** Contacto de Fumiplagas (documents-service GET /public/company). */
export interface FumiplagasContact { name: string; phone: string | null; email: string | null; address: string; city: string }

export const FREQUENCY_LABEL = { WEEKLY: 'Visitas semanales', BIWEEKLY: 'Visitas quincenales', MONTHLY: 'Visitas mensuales' } as const
export const EVIDENCE_LABEL: Record<string, string> = {
  ALIVE: 'roedor capturado vivo', DEAD: 'roedor capturado muerto', TRACES: 'rastros o excremento', GNAWED: 'cebo roído',
}
export const SPECIES_LABEL: Record<string, string> = {
  flies: 'Moscas', mosquitoes: 'Zancudos', midges: 'Mosquitos', moths: 'Polillas', wasps: 'Avispas', cockroaches: 'Cucarachas',
  ants: 'Hormigas', spiders: 'Arañas', others: 'Otros', rodents: 'Roedores',
}

/** Número para WhatsApp (Colombia): solo dígitos y con el 57 adelante. */
export function whatsappNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  return digits.length === 10 ? `57${digits}` : digits
}

export interface Invoice {
  invoice: { id: string; number: string; period: string; totalCop: number; dueOn: string }
  balanceCop: number
  display: 'PENDING' | 'PAID' | 'OVERDUE' | 'VOID'
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  SCHEDULED: 'Programado', EN_ROUTE: 'Técnico en camino', IN_PROGRESS: 'En ejecución', FINALIZED: 'Realizado', CANCELLED: 'Cancelado',
}
export const VALIDITY_LABEL: Record<Validity, string> = { VALID: 'Vigente', EXPIRED: 'Vencido', REVOKED: 'Anulado' }
export const SEVERITY_LABEL: Record<Severity, string> = { HIGH: 'Alta', MEDIUM: 'Media', LOW: 'Baja' }
export const ALERT_STATUS_LABEL = { OPEN: 'Abierta', SCHEDULED: 'Visita programada', RESOLVED: 'Resuelta' } as const
export const INVOICE_LABEL = { PENDING: 'Pendiente', PAID: 'Pagada', OVERDUE: 'Vencida', VOID: 'Anulada' } as const

/** La proxima visita programada (hoy o despues); null si no hay. */
export function nextVisit(services: ServiceOrder[], today: string): ServiceOrder | null {
  return services.filter((s) => s.date >= today && s.status !== 'FINALIZED' && s.status !== 'CANCELLED')
    .sort((a, b) => (a.date + a.slotStart).localeCompare(b.date + b.slotStart))[0] ?? null
}

/** Las sedes del cliente que aparecen en sus servicios (para pedir una revision). */
export function sitesOf(services: ServiceOrder[]): { id: string; name: string }[] {
  const seen = new Map<string, string>()
  for (const s of services) if (!seen.has(s.siteId)) seen.set(s.siteId, s.site.siteName)
  return [...seen].map(([id, name]) => ({ id, name }))
}

/**
 * Stitch "Mis servicios" → "Modificar fecha": el cliente no cambia la agenda, pide el cambio.
 * Llega al administrador como solicitud (alerta de cliente) con la fecha actual y la que propone.
 */
export function rescheduleRequest(o: ServiceOrder, wanted: string, reason: string) {
  const why = reason.trim() ? ` Motivo: ${reason.trim()}.` : ""
  return {
    siteId: o.siteId,
    title: `Cambio de fecha ${o.code}`,
    description: `Fecha programada: ${o.date} ${o.slotStart.slice(0, 5)}. Fecha que propone el cliente: ${wanted.trim()}.${why}`,
    urgent: false,
  }
}

export const cop = (n: number) => new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n)

/** RN-DOC-07: aviso cuando faltan 30 dias o menos para que venza un certificado vigente. */
export function daysToExpire(c: Certificate, today: string): number {
  return Math.round((Date.parse(c.validUntil + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86_400_000)
}

/** Seguimiento en vivo del técnico (operations GET /me/services/{id}/tracking). */
export interface Tracking {
  orderId: string; orderCode: string; status: 'EN_ROUTE' | 'IN_PROGRESS'; technicianName: string
  siteName: string; siteAddress: string; lat: number; lng: number; accuracyM: number | null; recordedAt: string
}

/** "hace 2 min" desde la última posición. */
export function ago(iso: string, now = Date.now()): string {
  const min = Math.max(0, Math.round((now - Date.parse(iso)) / 60_000))
  return min < 1 ? 'hace un momento' : min < 60 ? `hace ${min} min` : `hace ${Math.round(min / 60)} h`
}
