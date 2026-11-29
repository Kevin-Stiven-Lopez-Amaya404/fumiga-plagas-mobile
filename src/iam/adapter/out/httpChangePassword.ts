import { API_URL } from '../../../shared/config'

/** POST /api/v1/auth/change-password (iam-service). */
export async function changePassword(token: string, currentPassword: string, newPassword: string): Promise<void> {
  let res: Response
  try {
    res = await fetch(`${API_URL}/api/v1/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ currentPassword, newPassword }),
    })
  } catch {
    throw new Error('Sin conexión con el servidor')
  }
  if (res.ok) return
  const body = (await res.json().catch(() => null)) as { message?: string } | null
  throw new Error(body?.message ?? 'No se pudo cambiar la clave')
}
