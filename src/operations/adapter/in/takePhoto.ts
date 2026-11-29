import * as ImagePicker from 'expo-image-picker'
import type { FieldWork } from '../../application/fieldWork'

/** HU-TEC-006: foto comprimida en el teléfono (RNF-05: máx. 3 MB en el servidor). Devuelve false si se canceló. */
export async function takePhoto(work: FieldWork, orderId: string, stationId: string | null): Promise<boolean> {
  const permission = await ImagePicker.requestCameraPermissionsAsync()
  if (!permission.granted) return false
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.5 })
  if (result.canceled || result.assets.length === 0) return false
  const asset = result.assets[0]
  // shortcut: la foto queda en la cache del teléfono hasta subirse; si se pierden fotos al limpiar cache, copiarlas con expo-file-system.
  await work.addPhoto(orderId, stationId, asset.uri, asset.mimeType ?? 'image/jpeg')
  return true
}
