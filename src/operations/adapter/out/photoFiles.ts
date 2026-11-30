import { randomUUID } from 'expo-crypto'
import { Directory, File, Paths } from 'expo-file-system'
import { Platform } from 'react-native'

// La cámara deja la foto en la caché, que el sistema puede borrar antes de sincronizar:
// se copia a Documentos (no se borra) y se elimina cuando el servidor la recibe o el técnico la descarta.
const folder = () => new Directory(Paths.document, 'fotos-pendientes')

export function keepPhoto(uri: string): string {
  if (Platform.OS === 'web') return uri
  const dir = folder()
  dir.create({ idempotent: true, intermediates: true })
  const dest = new File(dir, `${randomUUID()}.jpg`)
  new File(uri).copy(dest)
  return dest.uri
}

export function discardPhoto(uri: string): void {
  if (Platform.OS === 'web') return
  try {
    const f = new File(uri)
    if (f.exists) f.delete()
  } catch {
    // ya no existe: nada que borrar
  }
}
