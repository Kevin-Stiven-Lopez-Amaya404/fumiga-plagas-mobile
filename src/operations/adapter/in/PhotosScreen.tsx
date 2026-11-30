import { Image, Pressable, Text, View } from 'react-native'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import type { FieldOrder } from '../../domain/field'
import { Button, Icon, Muted, Screen } from '../../../shared/ui'
import { colors } from '../../../theme'
import type { Nav } from './TechnicianApp'
import { takePhoto } from './takePhoto'

/** HU-TEC-006 (Stitch "Fotografías"): las fotos por enviar de la orden o de una estación; se puede borrar una mala. */
export function PhotosScreen({ work, state, nav, order, stationId }: {
  work: FieldWork; state: FieldState; nav: Nav; order: FieldOrder; stationId: string | null
}) {
  const station = stationId ? order.scope.find((x) => x.stationId === stationId) : null
  const photos = state.photos.filter((p) => p.orderId === order.id && (stationId === null || p.stationId === stationId))
  const add = () => void takePhoto(work, order.id, stationId)

  return (
    <Screen title="Fotografías" subtitle={station ? `${order.code} · Estación ${station.code}` : order.code} onBack={nav.back}
      footer={<Button label="Tomar foto" icon="camera" onPress={add} />}>
      <Muted>Toma fotografías como evidencia. Se envían solas cuando hay señal; las que ya se enviaron no aparecen aquí.</Muted>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {photos.map((p) => (
          <View key={p.photoId} style={{ width: '47%', aspectRatio: 1, borderRadius: 14, overflow: 'hidden', backgroundColor: '#dfe6ee' }}>
            <Image source={{ uri: p.uri }} style={{ width: '100%', height: '100%' }} accessibilityLabel="Foto por enviar" />
            <Pressable accessibilityRole="button" accessibilityLabel="Borrar foto" onPress={() => void work.removePhoto(p.photoId)}
              style={{ position: 'absolute', top: 8, right: 8, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="trash-can-outline" color="#fff" />
            </Pressable>
          </View>
        ))}
        <Pressable accessibilityRole="button" accessibilityLabel="Añadir más fotos" onPress={add}
          style={{ width: '47%', aspectRatio: 1, borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.accent,
            backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Icon name="camera-plus-outline" size={32} color={colors.accent} />
          <Text style={{ color: colors.accent, fontWeight: '700' }}>Añadir más</Text>
        </Pressable>
      </View>
      {photos.length === 0 && <Muted>No hay fotos por enviar.</Muted>}
    </Screen>
  )
}
