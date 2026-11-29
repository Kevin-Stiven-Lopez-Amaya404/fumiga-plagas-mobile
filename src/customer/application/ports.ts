import type { Alert, Certificate, Indicators, Invoice, ServiceDetail, ServiceOrder } from '../domain/portal'

/** Lo que el portal del cliente lee de operations, documents y billing (por el gateway, siempre limitado a su empresa). */
export interface PortalApi {
  services(): Promise<ServiceOrder[]>
  service(id: string): Promise<ServiceDetail>
  indicators(): Promise<Indicators>
  certificates(): Promise<Certificate[]>
  /** Abre o comparte el PDF del certificado. */
  openCertificate(c: Certificate): Promise<void>
  alerts(): Promise<Alert[]>
  requestReview(input: { siteId: string; title: string; description: string; urgent: boolean }): Promise<Alert>
  invoices(): Promise<Invoice[]>
}
