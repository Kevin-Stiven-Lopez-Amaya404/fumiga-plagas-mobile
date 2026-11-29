import AsyncStorage from '@react-native-async-storage/async-storage'
import type { KeyValueStore } from '../../application/ports'

// En el telefono es almacenamiento nativo; en Expo web, localStorage. Sobrevive a cerrar la app (ADR-003).
export const asyncStorageKv: KeyValueStore = {
  get: (key) => AsyncStorage.getItem(key),
  set: (key, value) => AsyncStorage.setItem(key, value),
}
