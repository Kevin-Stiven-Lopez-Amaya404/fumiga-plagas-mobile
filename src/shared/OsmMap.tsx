import { useState } from 'react'
import { Image, Platform, Text, View } from 'react-native'
import { colors } from '../theme'
import { tilesFor } from './osm'
import { Icon, type IconName } from './ui'

// La política de OpenStreetMap pide identificar la app; el navegador ya manda la suya.
const HEADERS = Platform.OS === 'web' ? undefined : { 'User-Agent': 'FumiplagasInstitucionales/1.0 (app movil)' }

/** Mapa de OpenStreetMap centrado en un punto, con un marcador. Sin dependencias ni clave. */
export function OsmMap({ lat, lng, zoom = 16, height = 260, icon = 'truck-fast', label }: {
  lat: number; lng: number; zoom?: number; height?: number; icon?: IconName; label: string
}) {
  const [width, setWidth] = useState(0)
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} accessible accessibilityRole="image" accessibilityLabel={label}
      style={{ height, borderRadius: 14, overflow: 'hidden', backgroundColor: '#dfe6ee' }}>
      {width > 0 && tilesFor(lat, lng, zoom, width, height).map((t) => (
        <Image key={t.key} source={{ uri: t.url, headers: HEADERS }} style={{ position: 'absolute', left: t.x, top: t.y, width: 256, height: 256 }} />
      ))}
      <View style={{ position: 'absolute', left: width / 2 - 22, top: height / 2 - 22, width: 44, height: 44, borderRadius: 22,
        backgroundColor: colors.primary, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color="#fff" size={22} />
      </View>
      <Text style={{ position: 'absolute', right: 4, bottom: 2, fontSize: 10, color: '#333', backgroundColor: 'rgba(255,255,255,0.8)', paddingHorizontal: 4 }}>
        © OpenStreetMap
      </Text>
    </View>
  )
}
