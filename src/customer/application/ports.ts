import type { Alert, Certificate, Company, FumiplagasContact, Indicators, Rating, Tracking, Invoice, ServiceDetail, ServiceOrder } from '../domain/portal'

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
  /** null si aún no lo ha calificado. */
  rating(orderId: string): Promise<Rating | null>
  /** Una sola vez por servicio finalizado: 1 a 5 estrellas y comentario opcional. */
  rate(orderId: string, stars: number, comment: string): Promise<Rating>
  certificates(): Promise<Certificate[]>
  /** Abre o comparte el PDF del certificado. */
  openCertificate(c: Certificate): Promise<void>
  alerts(): Promise<Alert[]>
  requestReview(input: { siteId: string; title: string; description: string; urgent: boolean }): Promise<Alert>
  invoices(): Promise<Invoice[]>
}
