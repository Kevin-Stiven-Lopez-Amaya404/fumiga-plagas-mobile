// Dominio operations en la app del técnico: puro, sin React Native ni fetch.
// Tipos según la API de operations-service (GET /api/v1/me/orders, POST /api/v1/sync).

export type StationType = 'EC' | 'UV' | 'TP'
export type OrderStatus = 'SCHEDULED' | 'EN_ROUTE' | 'IN_PROGRESS' | 'FINALIZED' | 'CANCELLED'

export interface ScopeStation { stationId: string; type: StationType; code: string; zone: string | null; qrCode: string }

export interface FieldOrder {
  id: string
  code: string
  date: string // YYYY-MM-DD
  slotStart: string
  slotEnd: string
  status: OrderStatus
  serviceType: string
  site: { customerName: string; siteName: string; siteAddress: string; contactName: string | null; contactPhone: string | null }
  scope: ScopeStation[]
  plannedProducts: { productId: string; name: string; dose: string | null }[]
}

export interface Lot {
  lotId: string; productId: string; productName: string; registryNumber: string; lotNumber: string
  unit: string; expiresOn: string; stock: number
}

/** me: carné del técnico (HU-TEC-010). ppe: EPP por orden, RN-OPS-12 (HU-TEC-003). */
export interface FieldDay { orders: FieldOrder[]; lots: Lot[]; me?: TechnicianCard | null; ppe?: Record<string, string[]> }

export type LicenseStatus = 'VALID' | 'EXPIRING' | 'EXPIRED'

export interface TechnicianCard {
  code: string; fullName: string; licenseNumber: string | null; licenseIssuer: string | null
  licenseExpiresOn: string | null; licenseStatus: LicenseStatus | null
}

export type SyncType = 'EN_ROUTE' | 'START' | 'INSPECTION' | 'SKIP_STATION' | 'APPLICATION' | 'NO_APPLICATION' | 'SIGNATURE' | 'FINDINGS' | 'FINALIZE'

/** Un elemento de la cola del teléfono (ADR-003). clientId hace idempotente el reenvío. */
export interface SyncItem { clientId: string; type: SyncType; orderId: string; payload: Record<string, unknown>; deviceTime: string }

export interface SyncResult { clientId: string; result: 'ACCEPTED' | 'DUPLICATE' | 'REJECTED'; reason: string | null }

export interface PendingPhoto { photoId: string; orderId: string; stationId: string | null; uri: string; mimeType: string; takenAt: string }

export type Signer = 'TECHNICIAN' | 'CUSTOMER'

/** Lo que el técnico ya hizo en una orden, según lo registrado en el teléfono. */
export interface OrderWork {
  /** Tocó "Voy en camino": comparte su ubicación con el cliente. */
  enRoute: boolean
  started: boolean
  finalized: boolean
  inspected: Set<string>
  skipped: Map<string, string>
  applications: { lotId: string; quantity: number; area: string | null }[]
  noApplication: boolean
  signers: Map<Signer, string>
  photos: number
  /** FMP-SST-F-037: percepción de infestación marcada (HIGH|MEDIUM|LOW|NONE). */
  infestation: string | null
}

// FMP-SST-F-037: percepción de infestación y tipo de control de cada aplicación
export const INFESTATION = { HIGH: 'Alta', MEDIUM: 'Media', LOW: 'Baja', NONE: 'Sin evidencia' } as const
export const CONTROL_TYPE = { CHEMICAL: 'Químico', PHYSICAL: 'Físico' } as const

export function workOf(orderId: string, journal: SyncItem[], photos: PendingPhoto[] = []): OrderWork {
  const w: OrderWork = {
    enRoute: false, started: false, finalized: false, inspected: new Set(), skipped: new Map(), applications: [],
    noApplication: false, signers: new Map(), photos: photos.filter((p) => p.orderId === orderId).length, infestation: null,
  }
  for (const item of journal) {
    if (item.orderId !== orderId) continue
    const p = item.payload
    switch (item.type) {
      case 'EN_ROUTE': w.enRoute = true; break
      case 'START': w.started = true; break
      case 'INSPECTION': w.inspected.add(String(p.stationId)); w.skipped.delete(String(p.stationId)); break
      case 'SKIP_STATION': w.skipped.set(String(p.stationId), String(p.reason)); w.inspected.delete(String(p.stationId)); break
      case 'APPLICATION': w.applications.push({ lotId: String(p.lotId), quantity: Number(p.quantity), area: (p.area as string) ?? null }); break
      case 'NO_APPLICATION': w.noApplication = true; break
      case 'SIGNATURE': w.signers.set(p.signer as Signer, String(p.signerName)); break
      case 'FINDINGS': w.infestation = String(p.infestationLevel); break
      case 'FINALIZE': w.finalized = true; break
    }
  }
  return w
}

/** Estado efectivo: lo que dice el servidor, adelantado con lo que el técnico ya hizo sin conexión. */
export function effectiveStatus(order: FieldOrder, work: OrderWork): OrderStatus {
  if (work.finalized || order.status === 'FINALIZED') return 'FINALIZED'
  if (work.started || order.status === 'IN_PROGRESS') return 'IN_PROGRESS'
  if (work.enRoute && order.status === 'SCHEDULED') return 'EN_ROUTE'
  return order.status
}

/** RN-OPS-06: lo mismo que valida operations-service antes de finalizar. Vacío = se puede finalizar. */
export function missingToFinalize(order: FieldOrder, work: OrderWork): string[] {
  const missing: string[] = []
  const pending = order.scope.filter((s) => !work.inspected.has(s.stationId) && !work.skipped.has(s.stationId)).length
  if (pending > 0) missing.push(`${pending} estación(es) sin inspeccionar`)
  if (work.applications.length === 0 && !work.noApplication) missing.push("Registrar productos aplicados o marcar 'sin aplicación'")
  // solo la app lo exige: el servidor acepta cierres de apps viejas que no lo envían
  if (!work.infestation) missing.push('Percepción de infestación')
  if (!work.signers.has('TECHNICIAN')) missing.push('Firma del técnico')
  if (!work.signers.has('CUSTOMER')) missing.push('Firma del cliente')
  return missing
}

/** El QR de la estación trae su código (p. ej. FP-E3CA4463E053). También se acepta el código visible (EC-01). */
export function findStation(order: FieldOrder, scanned: string): ScopeStation | undefined {
  const value = scanned.trim().toUpperCase()
  return order.scope.find((s) => s.qrCode.toUpperCase() === value || s.code.toUpperCase() === value)
}

// ---------- RN-OPS-05: formulario según el tipo de estación ----------
export const BAIT_LEVELS = [0, 25, 50, 75, 100] as const
export const STATION_STATUS = { GOOD: 'Buena', LOOSE: 'Suelta', DAMAGED: 'Dañada', MISSING: 'Faltante', REPLACED: 'Reemplazada' } as const
export const LAMP_STATUS = { OK: 'OK', TUBE_BROKEN: 'Tubo roto', NEEDS_CLEANING: 'Requiere limpieza', BALLAST_FAILING: 'Falla balasto' } as const
export const COUNTERS: Record<'UV' | 'TP', Record<string, string>> = {
  // mismas columnas que el formato FMP-SST-F-034
  UV: { flies: 'Moscas', mosquitoes: 'Zancudos', midges: 'Mosquitos', moths: 'Polillas', wasps: 'Avispas', others: 'Otros' },
  TP: { cockroaches: 'Cucarachas', ants: 'Hormigas', spiders: 'Arañas', others: 'Otros' },
}
// Cliente 2026-12-12: qué evidencia de roedor encontró (FMP-SST-F-036: "presencia de heces o individuo").
export const EVIDENCE = { NONE: 'Ninguna', ALIVE: 'Roedor vivo', DEAD: 'Roedor muerto', TRACES: 'Rastros o excremento', GNAWED: 'Cebo roído' } as const

/** Cliente 2026-12-13: estos hallazgos no se guardan sin foto de la estación. Devuelve el motivo, o null si no hace falta. */
export function evidenceRequired(type: StationType, data: InspectionData, observation = ''): string | null {
  if (type === 'EC' && data.evidence === 'DEAD') return 'Roedor muerto'
  const status = String(data.stationStatus ?? '')
  if (status === 'LOOSE' || status === 'DAMAGED' || status === 'MISSING') return `Estación ${STATION_STATUS[status].toLowerCase()}`
  if (type === 'UV' && (data.lampStatus === 'TUBE_BROKEN' || data.lampStatus === 'BALLAST_FAILING')) return 'Lámpara dañada'
  if (data.structuralBreach) return 'Brecha estructural'
  if (/obstruid/i.test(observation)) return 'Estación obstruida'
  return null
}
/** wa.me del contacto (celular colombiano de 10 dígitos → +57); sin número, WhatsApp deja elegir el chat. */
export function whatsappUrl(phone: string | null, text: string): string {
  let digits = (phone ?? '').replace(/\D/g, '')
  if (digits.length === 10 && digits.startsWith('3')) digits = `57${digits}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

export const STATION_LABEL: Record<StationType, string> = { EC: 'Cebo roedores', UV: 'Luz UV voladores', TP: 'Pegamento rastreros' }

export type InspectionData = Record<string, number | boolean | string>

/** Lo que dejó la última visita en una estación de cebo (GET /me/last-readings). */
export interface LastReading { stationId: string; baitInitialG: number | null; rodenticide: string | null; rodenticideSince: string | null }

/** Valores iniciales válidos: el técnico solo cambia lo que encontró. En cebo se precarga la lectura anterior. */
export function inspectionDefaults(type: StationType, last?: LastReading): InspectionData {
  if (type === 'EC') {
    const initial = last?.baitInitialG ?? 0
    return { baitInitialG: initial, baitFinalG: initial, evidence: 'NONE', baitReplaced: false, rodenticide: last?.rodenticide ?? '',
      rodenticideSince: last?.rodenticideSince ?? '', stationStatus: 'GOOD', structuralBreach: false }
  }
  // RN-OPS-08: brecha estructural (todas las estaciones)
  const counters = Object.fromEntries(Object.keys(COUNTERS[type]).map((k) => [k, 0]))
  return type === 'UV' ? { ...counters, unitCleaned: false, lampStatus: 'OK', structuralBreach: false } : { ...counters, structuralBreach: false }
}

/** % de cebo consumido (igual que el servidor): si pesa más, p. ej. por humedad, cuenta 0. */
export function consumedPct(initial: number, final: number): number {
  return initial > 0 ? Math.max(0, Math.min(100, Math.round(((initial - final) / initial) * 100))) : 0
}

/** Rango de capturas de una lámpara (el servidor lo guarda para la gráfica). */
export function rangeOf(total: number): string {
  return total <= 0 ? '0' : total <= 25 ? '1-25' : total <= 50 ? '26-50' : total <= 75 ? '51-75' : total <= 100 ? '76-100' : '100+'
}

export function totalCaptures(type: StationType, data: InspectionData): number {
  if (type === 'EC') return data.evidence === 'ALIVE' || data.evidence === 'DEAD' || data.rodentCaptured === true ? 1 : 0
  return Object.keys(COUNTERS[type]).reduce((sum, k) => sum + Number(data[k] ?? 0), 0)
}

export const SYNC_LABEL: Record<SyncType, string> = {
  EN_ROUTE: 'En camino', START: 'Inicio del servicio', INSPECTION: 'Inspección', SKIP_STATION: 'Estación sin inspeccionar', APPLICATION: 'Producto aplicado',
  NO_APPLICATION: 'Sin aplicación', SIGNATURE: 'Firma', FINDINGS: 'Infestación y hallazgos', FINALIZE: 'Cierre de la orden',
}

/** La orden cuya ubicación se comparte: la que va en camino o en ejecución (solo durante la visita). */
export function trackedOrder(orders: FieldOrder[], journal: SyncItem[]): FieldOrder | null {
  return orders.find((o) => {
    const s = effectiveStatus(o, workOf(o.id, journal))
    return s === 'EN_ROUTE' || s === 'IN_PROGRESS'
  }) ?? null
}
