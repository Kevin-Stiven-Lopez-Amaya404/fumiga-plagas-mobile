import { File, Paths } from 'expo-file-system'
import * as Sharing from 'expo-sharing'
import { Platform } from 'react-native'
import { API_URL } from '../../../shared/config'
import type { PortalApi } from '../../application/ports'
import type { Alert } from '../../domain/portal'

export function httpPortalApi(token: string): PortalApi {
  const auth = { Authorization: `Bearer ${token}` }

  async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
    let res: Response
    try {
      res = await fetch(`${API_URL}/api/v1${path}`, { ...init, headers: { ...auth, ...init.headers } })
    } catch {
      throw new Error('Sin conexión. Revisa tu internet e intenta de nuevo.')
    }
    if (res.status === 401) throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.')
    const body = await res.json().catch(() => null)
    if (!res.ok) throw new Error((body as { message?: string } | null)?.message ?? `Error ${res.status}`)
    return body as T
  }

  return {
    services: () => call('/me/services'),
    service: (id) => call(`/me/services/${id}`),
    indicators: (siteId) => call(siteId ? `/me/indicators?siteId=${siteId}` : '/me/indicators'),
    company: () => call('/customers/mine'),
    contact: () => call('/public/company'),
    async tracking(orderId) {
      const res = await fetch(`${API_URL}/api/v1/me/services/${orderId}/tracking`, { headers: auth }).catch(() => null)
      if (!res) throw new Error('Sin conexión. Revisa tu internet e intenta de nuevo.')
      if (res.status === 404) return null
      if (!res.ok) throw new Error(`Error ${res.status}`)
      return res.json()
    },
    photo: (orderId, photoId) => ({ uri: `${API_URL}/api/v1/me/services/${orderId}/photos/${photoId}`, headers: auth }),
    async rating(orderId) {
      const res = await fetch(`${API_URL}/api/v1/me/services/${orderId}/rating`, { headers: auth }).catch(() => null)
      if (!res) throw new Error('Sin conexión. Revisa tu internet e intenta de nuevo.')
      if (res.status === 404) return null
      if (!res.ok) throw new Error(`Error ${res.status}`)
      return res.json()
    },
    rate: (orderId, stars, comment) => call(`/me/services/${orderId}/rating`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stars, comment }),
    }),
    certificates: () => call('/certificates'),
    async openCertificate(c, kind = 'certificate') {
      const forms = kind === 'forms'
      const url = `${API_URL}/api/v1/certificates/${c.id}/${forms ? 'forms' : 'pdf'}`
      if (Platform.OS === 'web') {
        const res = await fetch(url, { headers: auth })
        if (!res.ok) throw new Error(forms ? 'No se pudieron descargar los formatos' : 'No se pudo descargar el certificado')
        window.open(URL.createObjectURL(await res.blob()), '_blank')
        return
      }
      // En el telefono: se descarga y se abre el menu de compartir (WhatsApp, correo, Archivos…)
      const name = forms ? `formatos-${c.orderCode}.pdf` : `certificado-${c.number}.pdf`
      const file = await File.downloadFileAsync(url, new File(Paths.cache, name), { headers: auth, idempotent: true })
      await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', dialogTitle: forms ? `Formatos ${c.orderCode}` : `Certificado ${c.number}` })
    },
    alerts: async () => (await call<{ alert: Alert }[]>('/alerts')).map((v) => v.alert),
    requestReview: (input) => call('/me/alerts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) }),
    invoices: () => call('/invoices'),
    notificationPrefs: () => call('/notifications/preferences'),
    saveNotificationPrefs: (p) => call('/notifications/preferences', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(p),
    }),
  }
}
