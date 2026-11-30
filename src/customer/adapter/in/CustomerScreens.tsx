import { useState } from 'react'
import { Linking, Text, View } from 'react-native'
import { firstName, type Session } from '../../../iam/domain/session'
import { dayLabel, hhmm, todayIso } from '../../../operations/adapter/in/format'
import { STATION_LABEL } from '../../../operations/domain/field'
import { Badge, Button, Card, Choice, Input, Label, Muted, Screen, s } from '../../../shared/ui'
import { useLoad } from '../../../shared/useLoad'
import { colors } from '../../../theme'
import type { PortalApi } from '../../application/ports'
import {
  ALERT_STATUS_LABEL, cop, daysToExpire, INVOICE_LABEL, nextVisit, SEVERITY_LABEL, sitesOf, STATUS_LABEL, VALIDITY_LABEL, type Certificate,
} from '../../domain/portal'
import type { CustomerNav } from './CustomerApp'

function Problem({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  if (!error) return null
  return <Card><Text style={{ color: colors.error }}>{error}</Text><Button label="Reintentar" variant="secondary" onPress={onRetry} /></Card>
}

/** HU-CLI-001 + HU-CLI-005: resumen de mi empresa e indicadores de mis sedes. */
export function HomeScreen({ api, nav, session }: { api: PortalApi; nav: CustomerNav; session: Session }) {
  const services = useLoad(() => api.services(), [api])
  const ind = useLoad(() => api.indicators(), [api])
  const certs = useLoad(() => api.certificates(), [api])
  const next = services.data ? nextVisit(services.data, todayIso()) : null
  const lastCert = certs.data?.find((c) => c.validity === 'VALID')

  return (
    <Screen title={`Hola, ${firstName(session.fullName)}`} subtitle="Estado de tu control de plagas">
      <Problem error={services.error ?? ind.error} onRetry={() => { void services.reload(); void ind.reload() }} />
      <Card onPress={next ? () => nav.go({ name: 'service', id: next.id }) : undefined} accessibilityLabel="Próxima visita">
        <Label>Próxima visita</Label>
        {next ? <>
          <Text style={s.h2}>{dayLabel(next.date)} · {hhmm(next.slotStart)}–{hhmm(next.slotEnd)}</Text>
          <Muted>{next.site.siteName} · {next.serviceType}</Muted>
          <Badge label={STATUS_LABEL[next.status]} tone={next.status === 'SCHEDULED' ? 'neutral' : 'warn'} />
        </> : <Muted>{services.loading ? 'Cargando…' : 'No hay visitas programadas.'}</Muted>}
      </Card>

      {ind.data && (
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}><Card onPress={() => nav.go({ name: 'services' })} accessibilityLabel="Servicios del mes">
            <Label>Servicios del mes</Label><Text style={s.h2}>{ind.data.servicesFinalizedThisMonth} de {ind.data.servicesThisMonth}</Text><Muted>realizados</Muted>
          </Card></View>
          <View style={{ flex: 1 }}><Card onPress={() => nav.go({ name: 'alerts' })} accessibilityLabel="Alertas abiertas">
            <Label>Alertas abiertas</Label><Text style={[s.h2, ind.data.openAlerts ? { color: colors.error } : null]}>{ind.data.openAlerts}</Text><Muted>ver detalle</Muted>
          </Card></View>
        </View>
      )}

      <Card onPress={lastCert ? () => nav.go({ name: 'certificates' }) : undefined} accessibilityLabel="Certificado vigente">
        <Label>Certificado vigente</Label>
        {lastCert ? <><Text style={s.h2}>{lastCert.number}</Text><Muted>{lastCert.siteName} · vence {dayLabel(lastCert.validUntil)}</Muted>
          {daysToExpire(lastCert, todayIso()) <= 30 && <Badge label={`Vence en ${daysToExpire(lastCert, todayIso())} días: programa la renovación`} tone="warn" />}</>
          : <Muted>{certs.loading ? 'Cargando…' : 'Aún no tienes certificados vigentes.'}</Muted>}
      </Card>

      {ind.data && ind.data.sites.length > 0 && (
        <Card>
          <Label>Indicadores de los últimos 6 meses</Label>
          {ind.data.sites.map((site) => (
            <View key={site.siteId} style={{ paddingVertical: 6, borderTopWidth: 1, borderColor: '#eef2ee' }}>
              <Text style={{ fontSize: 16, fontWeight: '600' }}>{site.siteName}</Text>
              <Muted>{site.stations} estaciones · {site.services} servicios realizados</Muted>
              <Muted>{site.insects} insectos capturados · {site.rodents} roedor(es)</Muted>
            </View>
          ))}
        </Card>
      )}
      <Button label="Pedir una revisión o un servicio" onPress={() => nav.go({ name: 'request' })} />
    </Screen>
  )
}

/** HU-CLI-002: mis servicios. */
export function ServicesScreen({ api, nav }: { api: PortalApi; nav: CustomerNav }) {
  const { data, error, loading, reload } = useLoad(() => api.services(), [api])
  return (
    <Screen title="Mis servicios" subtitle="Últimos 6 meses y próximos 2">
      <Problem error={error} onRetry={() => void reload()} />
      {loading && <Muted>Cargando…</Muted>}
      {data?.length === 0 && <Muted>Aún no hay servicios.</Muted>}
      {data?.map((o) => (
        <Card key={o.id} onPress={() => nav.go({ name: 'service', id: o.id })} accessibilityLabel={`Servicio ${o.code}`}>
          <View style={s.row}><Text style={s.h2}>{dayLabel(o.date)}</Text>
            <Badge label={STATUS_LABEL[o.status]} tone={o.status === 'FINALIZED' ? 'ok' : o.status === 'SCHEDULED' ? 'neutral' : 'warn'} /></View>
          <Muted>{o.code} · {hhmm(o.slotStart)}–{hhmm(o.slotEnd)}</Muted>
          <Text style={{ fontSize: 15 }}>{o.site.siteName}</Text>
          <Muted>{o.serviceType}</Muted>
        </Card>
      ))}
    </Screen>
  )
}

/** HU-CLI-002: detalle de un servicio (resultado por estacion, productos, firmas). */
export function ServiceScreen({ api, nav, id }: { api: PortalApi; nav: CustomerNav; id: string }) {
  const { data, error, reload } = useLoad(() => api.service(id), [api, id])
  if (!data) return <Screen title="Servicio" onBack={nav.back}>{error ? <Problem error={error} onRetry={() => void reload()} /> : <Muted>Cargando…</Muted>}</Screen>
  const o = data.order
  const byStation = new Map(data.inspections.map((i) => [i.stationId, i.data]))
  const captures = (d: Record<string, unknown>) => Object.entries(d).filter(([k, v]) => typeof v === 'number' && k !== 'baitConsumptionPct').reduce((t, [, v]) => t + (v as number), 0)
  return (
    <Screen title={o.code} subtitle={`${dayLabel(o.date)} · ${hhmm(o.slotStart)}–${hhmm(o.slotEnd)}`} onBack={nav.back}>
      <Badge label={STATUS_LABEL[o.status]} tone={o.status === 'FINALIZED' ? 'ok' : 'neutral'} />
      <Card><Text style={s.h2}>{o.site.siteName}</Text><Muted>{o.site.siteAddress}</Muted><Muted>{o.serviceType}</Muted></Card>
      {o.status === 'FINALIZED' && <>
        <Card>
          <Label>Resultado por estación</Label>
          {o.scope.map((st) => {
            const d = byStation.get(st.stationId)
            const skipped = data.skippedStations[st.stationId]
            return (
              <View key={st.stationId} style={[s.row, { paddingVertical: 4 }]}>
                <Text style={{ fontWeight: '600' }}>{st.code}</Text>
                <Muted>{skipped ? `No inspeccionada: ${skipped}`
                  : !d ? '—'
                  : st.type === 'EC' ? `Cebo ${String(d.baitConsumptionPct ?? 0)}%${d.rodentCaptured ? ' · roedor capturado' : ''}`
                  : `${captures(d)} capturas · ${STATION_LABEL[st.type]}`}</Muted>
              </View>
            )
          })}
        </Card>
        <Card>
          <Label>Productos aplicados</Label>
          {data.applications.length === 0 ? <Muted>No se aplicaron productos.</Muted>
            : data.applications.map((a, i) => <Muted key={i}>• {a.productName} · {a.quantity} {a.unit} · lote {a.lotNumber} ({a.registryNumber})</Muted>)}
        </Card>
        <Card>
          <Label>Firmas</Label>
          {data.signatures.map((sg) => <Muted key={sg.signer}>{sg.signer === 'TECHNICIAN' ? 'Técnico' : 'Cliente'}: {sg.signerName}</Muted>)}
        </Card>
      </>}
    </Screen>
  )
}

/** HU-CLI-003: mis certificados, para descargar o compartir (p. ej. con un auditor). */
export function CertificatesScreen({ api }: { api: PortalApi }) {
  const { data, error, loading, reload } = useLoad(() => api.certificates(), [api])
  const [busy, setBusy] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  async function open(c: Certificate) {
    setBusy(c.id)
    setProblem(null)
    try { await api.openCertificate(c) } catch (e) { setProblem(e instanceof Error ? e.message : 'No se pudo abrir') } finally { setBusy(null) }
  }
  return (
    <Screen title="Certificados" subtitle="Válidos para tus auditorías: cada uno trae un QR de verificación">
      <Problem error={error ?? problem} onRetry={() => void reload()} />
      {loading && <Muted>Cargando…</Muted>}
      {data?.length === 0 && <Muted>Aún no tienes certificados. Se emiten al terminar cada servicio.</Muted>}
      {data?.map((c) => (
        <Card key={c.id}>
          <View style={s.row}><Text style={s.h2}>{c.number}</Text>
            <Badge label={VALIDITY_LABEL[c.validity]} tone={c.validity === 'VALID' ? 'ok' : c.validity === 'EXPIRED' ? 'warn' : 'error'} /></View>
          <Muted>{c.siteName} · servicio del {dayLabel(c.serviceDate)}</Muted>
          <Muted>Vigente hasta {dayLabel(c.validUntil)}</Muted>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button label={busy === c.id ? 'Abriendo…' : 'Ver o compartir PDF'} disabled={busy === c.id} onPress={() => void open(c)} /></View>
            <View style={{ flex: 1 }}><Button label="Verificación" variant="secondary" onPress={() => void Linking.openURL(c.verificationUrl)} /></View>
          </View>
        </Card>
      ))}
    </Screen>
  )
}

/** HU-CLI-004: mis alertas. */
export function AlertsScreen({ api, nav }: { api: PortalApi; nav: CustomerNav }) {
  const { data, error, loading, reload } = useLoad(() => api.alerts(), [api])
  return (
    <Screen title="Alertas" subtitle="Lo que encontró el técnico y lo que has reportado"
      footer={<Button label="Pedir una revisión" onPress={() => nav.go({ name: 'request' })} />}>
      <Problem error={error} onRetry={() => void reload()} />
      {loading && <Muted>Cargando…</Muted>}
      {data?.length === 0 && <Muted>No hay alertas. Todo en orden.</Muted>}
      {data?.map((a) => (
        <Card key={a.id}>
          <View style={s.row}><Text style={s.h2}>{a.code}</Text>
            <Badge label={`${SEVERITY_LABEL[a.severity]} · ${ALERT_STATUS_LABEL[a.status]}`} tone={a.status === 'RESOLVED' ? 'ok' : a.severity === 'HIGH' ? 'error' : 'warn'} /></View>
          <Text style={{ fontSize: 15 }}>{a.title}</Text>
          <Muted>{a.siteName}{a.stationCode ? ` · ${a.stationCode}` : ''}</Muted>
          {a.resolutionNote && <Muted>Solución: {a.resolutionNote}</Muted>}
        </Card>
      ))}
    </Screen>
  )
}

/** HU-CLI-004 / HU-CLI-006: pedir una revision o un servicio (le llega al administrador como alerta). */
export function RequestScreen({ api, nav }: { api: PortalApi; nav: CustomerNav }) {
  const services = useLoad(() => api.services(), [api])
  const sites = services.data ? sitesOf(services.data) : []
  const [siteId, setSiteId] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [urgent, setUrgent] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const site = siteId || sites[0]?.id || ''

  async function send() {
    try {
      const a = await api.requestReview({ siteId: site, title: title.trim(), description: description.trim(), urgent })
      setResult({ ok: true, text: `Recibimos tu solicitud (${a.code}). Te contactaremos para programar la visita.` })
      setTitle('')
      setDescription('')
    } catch (e) {
      setResult({ ok: false, text: e instanceof Error ? e.message : 'No se pudo enviar' })
    }
  }

  return (
    <Screen title="Pedir revisión o servicio" onBack={nav.back}
      footer={<Button label="Enviar solicitud" disabled={!site || !title.trim()} onPress={() => void send()} />}>
      {result && <Card><Text style={{ color: result.ok ? colors.primary : colors.error }}>{result.text}</Text></Card>}
      <Card>
        {sites.length > 1 && <Choice label="Sede" value={site} onChange={setSiteId} options={sites.map((x) => ({ value: x.id, label: x.name }))} />}
        {sites.length === 1 && <Muted>Sede: {sites[0].name}</Muted>}
        {services.data && sites.length === 0 && <Muted>Aún no tienes sedes con servicios. Comunícate con Fumiplagas Institucionales.</Muted>}
        <Input label="¿Qué pasó?" value={title} onChangeText={setTitle} placeholder="Ej.: vimos cucarachas en la cocina" />
        <Input label="Detalles (opcional)" value={description} onChangeText={setDescription} multiline />
        <Choice label="Urgencia" value={urgent ? 'si' : 'no'} onChange={(v) => setUrgent(v === 'si')}
          options={[{ value: 'no', label: 'Normal (72 h)' }, { value: 'si', label: 'Urgente (24 h)' }]} />
      </Card>
    </Screen>
  )
}

/** HU-CLI-007: mi cuenta (cuentas de cobro y salir). */
export function AccountScreen({ api, session, onLogout }: { api: PortalApi; session: Session; onLogout: () => void }) {
  const { data, error, reload } = useLoad(() => api.invoices(), [api])
  return (
    <Screen title="Mi cuenta">
      <Card><Text style={s.h2}>{session.fullName}</Text><Muted>Cliente</Muted></Card>
      <Problem error={error} onRetry={() => void reload()} />
      <Card>
        <Label>Cuentas de cobro</Label>
        {data?.length === 0 && <Muted>No tienes cuentas de cobro.</Muted>}
        {data?.map((v) => (
          <View key={v.invoice.id} style={[s.row, { paddingVertical: 6 }]}>
            <View><Text style={{ fontWeight: '600' }}>{v.invoice.number}</Text><Muted>{cop(v.invoice.totalCop)} · vence {dayLabel(v.invoice.dueOn)}</Muted></View>
            <Badge label={INVOICE_LABEL[v.display]} tone={v.display === 'PAID' ? 'ok' : v.display === 'OVERDUE' ? 'error' : 'neutral'} />
          </View>
        ))}
      </Card>
      <Muted>Las notificaciones por correo y al celular llegarán en una próxima versión.</Muted>
      <Button label="Cerrar sesión" variant="danger" onPress={onLogout} />
    </Screen>
  )
}
