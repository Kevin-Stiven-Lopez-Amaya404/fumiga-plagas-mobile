import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import type { SessionStore } from '../../application/ports'
import { isExpired, type Session } from '../../domain/session'

const KEY = 'fumiga.session'
let memory: Session | null = null // web (expo web) no tiene SecureStore: la sesion vive en memoria

export const secureSessionStore: SessionStore = {
  async load() {
    const raw = Platform.OS === 'web' ? null : await SecureStore.getItemAsync(KEY)
    const s = raw ? (JSON.parse(raw) as Session) : memory
    return s && !isExpired(s, Date.now()) ? s : null
  },
  async save(session) {
    memory = session
    if (Platform.OS !== 'web') await SecureStore.setItemAsync(KEY, JSON.stringify(session))
  },
  async clear() {
    memory = null
    if (Platform.OS !== 'web') await SecureStore.deleteItemAsync(KEY)
  },
}
