import { useMemo, useRef, useState } from 'react'
import { PanResponder, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { Button } from '../../../shared/ui'
import { colors } from '../../../theme'

/** HU-TEC-008: firma con el dedo. Se guarda como trazo SVG ("M x y L x y ..."), que es lo que recibe el servidor. */
export function SignaturePad({ label, onSave }: { label: string; onSave: (svgPath: string) => void }) {
  const [path, setPath] = useState('')
  const pathRef = useRef('')
  const responder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: (e) => add(`M${r(e.nativeEvent.locationX)} ${r(e.nativeEvent.locationY)}`),
    onPanResponderMove: (e) => add(`L${r(e.nativeEvent.locationX)} ${r(e.nativeEvent.locationY)}`),
  }), [])

  function add(segment: string) {
    pathRef.current = `${pathRef.current} ${segment}`.trim()
    setPath(pathRef.current)
  }

  function clear() {
    pathRef.current = ''
    setPath('')
  }

  return (
    <View style={{ gap: 8 }}>
      <View accessibilityLabel={label} {...responder.panHandlers}
        style={{ height: 180, borderRadius: 8, borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: '#fff', overflow: 'hidden' }}>
        <Svg width="100%" height="100%" pointerEvents="none">
          <Path d={path || 'M0 0'} stroke={colors.onSurface} strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><Button label="Limpiar" variant="secondary" onPress={clear} disabled={!path} /></View>
        <View style={{ flex: 1 }}><Button label="Guardar firma" onPress={() => onSave(path)} disabled={path.split('L').length < 4} /></View>
      </View>
    </View>
  )
}

const r = (n: number) => Math.round(n)
