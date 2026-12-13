import type { NotificationPrefs, Rating, RatingInput, Alert, Certificate, Company, FumiplagasContact, Indicators, Tracking, Invoice, ServiceDetail, ServiceOrder } from '../domain/portal'

/** Lo que el portal del cliente lee de operations, documents y billing (por el gateway, siempre limitado a su empresa). */
export interface PortalApi {
  services(): Promise<ServiceOrder[]>
  service(id: string): Promise<ServiceDetail>
  /** siteId: una sede; sin él, todas las que su usuario puede ver. */
  indicators(siteId?: string): Promise<Indicators>
  company(): Promise<Company>
  contact(): Promise<FumiplagasContact>
  /** null si el técnico aún no comparte su ubicación para esa visita. */
  tracking(orderId: string): Promise<Tracking | null>
  /** Foto de un servicio con la cabecera de sesión, para <Image source>. */
  photo(orderId: string, photoId: string): { uri: string; headers: Record<string, string> }
  /** null si aún no lo califica. */
  rating(orderId: string): Promise<Rating | null>
  /** Una sola vez por servicio finalizado (1 a 5). */
  rate(orderId: string, input: RatingInput): Promise<Rating>
  certificates(): Promise<Certificate[]>
  /** Abre o comparte el PDF del certificado. */
  /** forms: los formatos FMP-SST-F-037, 036 y 034 del servicio en lugar del certificado. */
  openCertificate(c: Certificate, kind?: 'certificate' | 'forms'): Promise<void>
  alerts(): Promise<Alert[]>
  requestReview(input: { siteId: string; title: string; description: string; urgent: boolean }): Promise<Alert>
  invoices(): Promise<Invoice[]>
  notificationPrefs(): Promise<NotificationPrefs>
  saveNotificationPrefs(p: NotificationPrefs): Promise<NotificationPrefs>
}
