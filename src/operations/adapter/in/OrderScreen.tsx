import { useState } from 'react'
import { Linking, Pressable, Text, View } from 'react-native'
import type { FieldState, FieldWork } from '../../application/fieldWork'
import { OfflineError } from '../../application/ports'
import { effectiveStatus, missingToFinalize, whatsappUrl, workOf, type FieldOrder } from '../../domain/field'
import { Badge, Button, Card, CardTitle, Icon, Info, Label, Muted, Progress, Screen, Stat, s } from '../../../shared/ui'
import { colors } from '../../../theme'
import { dayLabel, hhmm, STATUS_ICON, STATUS_LABEL, STATUS_TONE } from './format'
import type { Sharing } from './liveLocation'
import type { Nav } from './TechnicianApp'

/** HU-TEC-003 (Stitch "Detalle de la orden"): sede, contacto, alcance, productos y EPP verificable antes de iniciar. */
export function OrderScreen({ work, state, nav, order, sharing = 'off' }: {
  work: FieldWork; state: FieldState; nav: Nav; order: FieldOrder; sharing?: Sharing
}) {
  const progress = workOf(order.id, state.journal, state.photos)
  const status = effectiveStatus(order, progress)
  const done = progress.inspected.size + progress.skipped.size
  const missing = missingToFinalize(order, progress)
  const ppe = state.day?.ppe?.[order.id] ?? []
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const ppeReady = ppe.every((p) => checked.has(p))
  const zones = [...order.scope.reduce((m, st) => m.set(st.zone ?? 'Sin zona', (m.get(st.zone ?? 'Sin zona') ?? 0) + 1), new Map<string, number>())]

  const [surveyError, setSurveyError] = useState<string | null>(null)
  // Cliente 2026-12-12: al terminar, el técnico le manda la encuesta al contacto por WhatsApp (el correo sale solo).
  async function sendSurvey() {
    setSurveyError(null)
    try {
      const l = await work.surveyLink(order.id)
      const hello = l.contactName ? `Hola, ${l.contactName}.` : 'Hola.'
      await Linking.openURL(whatsappUrl(l.contactPhone, `${hello} Terminamos el servicio ${order.code} en ${order.site.siteName}. `
        + `¿Nos ayuda calificándolo? Toma menos de un minuto: ${l.url}`))
    } catch (e) {
      setSurveyError(e instanceof OfflineError ? 'Se necesita señal para enviar la encuesta. Inténtalo de nuevo con conexión.'
        : e instanceof Error ? e.message : 'No se pudo abrir WhatsApp')
    }
  }

  async function start() {
    // RN-OPS-12: queda registrado qué EPP confirmó el técnico al iniciar.
    await work.record('START', order.id, { ppeConfirmed: ppe })
    nav.go({ name: 'stations', orderId: order.id })
  }

  const footer = status === 'SCHEDULED'
    ? <>
        <Button label="Voy en camino" icon="truck-fast-outline" onPress={() => void work.record('EN_ROUTE', order.id)} />
        <Button label="Ya llegué: iniciar servicio" variant="secondary" icon="clipboard-check-outline" disabled={!ppeReady} onPress={() => void start()} />
        {!ppeReady && <Muted>Verifica tu EPP para poder iniciar.</Muted>}
      </>
    : status === 'EN_ROUTE'
    ? <>
        {!ppeReady && <Muted>Verifica tu EPP para poder iniciar.</Muted>}
        <Button label="Ya llegué: iniciar servicio" icon="clipboard-check-outline" disabled={!ppeReady} onPress={() => void start()} />
      </>
    : status === 'IN_PROGRESS'
      ? <>
          <Button label={order.scope.length ? `Continuar inspección (${done}/${order.scope.length})` : 'Continuar servicio'} icon="clipboard-check-outline"
            onPress={() => nav.go({ name: 'stations', orderId: order.id })} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button label="Productos" variant="secondary" icon="flask-outline" onPress={() => nav.go({ name: 'products', orderId: order.id })} /></View>
            <View style={{ flex: 1 }}><Button label="Cierre" variant="secondary" icon="draw" onPress={() => nav.go({ name: 'closing', orderId: order.id })} /></View>
          </View>
        </>
      : status === 'FINALIZED'
        ? <>
            <Button label="Enviar encuesta por WhatsApp" icon="whatsapp" onPress={() => void sendSurvey()} />
            {surveyError && <Muted>{surveyError}</Muted>}
          </>
        : undefined

  return (
    <Screen title={`Orden ${order.code}`} subtitle={order.site.customerName} onBack={nav.back} footer={footer}>
      <Card>
        <View style={s.row}>
          <Badge label={order.code} tone="info" />
          <Badge label={STATUS_LABEL[status]} tone={STATUS_TONE[status]} icon={STATUS_ICON[status]} />
        </View>
        <Text style={{ fontSize: 22, fontWeight: '700', color: colors.onSurface }}>{order.site.customerName} – {order.site.siteName}</Text>
        <View style={{ backgroundColor: '#eef4fa', borderRadius: 10, padding: 10 }}>
          <Info icon="clock-outline">{dayLabel(order.date)} • {hhmm(order.slotStart)} – {hhmm(order.slotEnd)}</Info>
        </View>
        <Muted>{order.serviceType}</Muted>
      </Card>

      {(status === 'EN_ROUTE' || status === 'IN_PROGRESS') && (
        <Card tone={sharing === 'denied' ? 'alert' : 'soft'}>
          <Info icon={sharing === 'denied' ? 'map-marker-off-outline' : 'map-marker-radius-outline'}>
            {sharing === 'denied'
              ? 'Sin permiso de ubicación: el cliente no puede ver por dónde vas. Actívalo en los ajustes del teléfono.'
              : 'Compartiendo tu ubicación con el cliente mientras dure la visita. Se apaga al finalizar la orden.'}
          </Info>
        </Card>
      )}

      <Card>
        <CardTitle icon="map-marker-outline">Dirección del servicio</CardTitle>
        <Text style={{ fontSize: 16, color: colors.onSurface }}>{order.site.siteAddress}</Text>
        <Button label="Cómo llegar" variant="soft" icon="map-outline"
          onPress={() => void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.site.siteAddress)}`)} />
      </Card>

      {order.site.contactName && (
        <Card>
          <View style={s.row}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', flex: 1 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#eef4fa', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="account-hard-hat-outline" size={24} />
              </View>
              <View style={{ flex: 1 }}><Label>Contacto en sitio</Label><Text style={s.h2}>{order.site.contactName}</Text></View>
            </View>
            {order.site.contactPhone && (
              <Button label="Llamar" icon="phone" onPress={() => void Linking.openURL(`tel:${order.site.contactPhone!.replace(/\s/g, '')}`)} />
            )}
          </View>
        </Card>
      )}

      <Card>
        <CardTitle icon="target" right={<Text style={{ fontSize: 22, fontWeight: '800', color: colors.accent }}>{order.scope.length}</Text>}>
          Alcance del servicio
        </CardTitle>
        {status === 'IN_PROGRESS' && <Progress done={done} total={order.scope.length} />}
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {zones.slice(0, 3).map(([zone, n]) => <Stat key={zone} value={n} label={zone} />)}
        </View>
        {zones.length > 3 && <Muted>y {zones.length - 3} zona(s) más</Muted>}
      </Card>

      {order.plannedProducts.length > 0 && (
        <Card>
          <CardTitle icon="flask-outline">Productos a aplicar</CardTitle>
          {order.plannedProducts.map((p) => (
            <View key={p.productId} style={[s.row, { backgroundColor: '#eef4fa', borderRadius: 10, padding: 10 }]}>
              <Text style={{ flex: 1, fontSize: 15, color: colors.onSurface }} numberOfLines={1}>● {p.name}</Text>
              {p.dose && <Badge label={p.dose} />}
            </View>
          ))}
        </Card>
      )}

      {ppe.length > 0 && (
        <Card>
          <CardTitle icon="shield-check-outline" right={<Muted>{status === 'SCHEDULED' || status === 'EN_ROUTE' ? 'Toca para verificar' : 'Verificado'}</Muted>}>
            Seguridad (EPP)
          </CardTitle>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ppe.map((p) => {
              const on = checked.has(p) || status === 'IN_PROGRESS' || status === 'FINALIZED'
              return (
                <Pressable key={p} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={p}
                  onPress={() => setChecked((c) => { const n = new Set(c); if (n.has(p)) n.delete(p); else n.add(p); return n })}
                  style={{ width: '48%', minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12,
                    backgroundColor: on ? colors.accentSoft : '#eef4fa', borderWidth: 1.5, borderColor: on ? colors.accent : 'transparent' }}>
                  <Icon name={on ? 'checkbox-marked-circle' : 'checkbox-blank-circle-outline'} color={on ? colors.accent : colors.onSurfaceVariant} />
                  <Text style={{ flex: 1, fontSize: 14, color: colors.onSurface }}>{p}</Text>
                </Pressable>
              )
            })}
          </View>
        </Card>
      )}

      {status === 'IN_PROGRESS' && missing.length > 0 && (
        <Card tone="soft">
          <Label>Para cerrar falta</Label>
          {missing.map((m) => <Muted key={m}>• {m}</Muted>)}
        </Card>
      )}
    </Screen>
  )
}
