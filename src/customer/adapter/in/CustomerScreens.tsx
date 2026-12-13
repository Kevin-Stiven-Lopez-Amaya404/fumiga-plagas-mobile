import { useEffect, useState } from 'react'
import { Image, Linking, Pressable, Text, View } from 'react-native'
import { firstName, type Session } from '../../../iam/domain/session'
import { dayLabel, hhmm, todayIso } from '../../../operations/adapter/in/format'
import { STATION_LABEL } from '../../../operations/domain/field'
import {
  Badge, Button, Card, CardTitle, Chips, Choice, Icon, Info, Input, Label, MultiChips, Muted, Progress, Screen, Stat, Toggle, initials, s,
} from '../../../shared/ui'
import { OsmMap } from '../../../shared/OsmMap'
import { useLoad } from '../../../shared/useLoad'
import { colors } from '../../../theme'
import type { PortalApi } from '../../application/ports'
import {
  ago, ASPECTS, type Aspect, ALERT_STATUS_LABEL, cop, daysToExpire, FREQUENCY_LABEL, INVOICE_LABEL, nextVisit, rescheduleRequest, SEVERITY_LABEL, sitesOf, SPECIES_LABEL, EVIDENCE_LABEL,
  STATUS_LABEL, VALIDITY_LABEL, whatsappNumber, type Alert, type Certificate, type Company, type ServiceOrder, type NotificationPrefs,
} from '../../domain/portal'
import type { CustomerNav } from './CustomerApp'

// Portal del cliente con el diseño de Stitch (diseno/export-2 y export-3) y la marca de Fumiplagas Institucionales.

function Problem({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  if (!error) return null
  return <Card tone="alert"><Text style={{ color: colors.error }}>{error}</Text><Button label="Reintentar" variant="secondary" onPress={onRetry} /></Card>
}

/** Encabezado del cliente: logo, "Portal clientes · Empresa" y sus iniciales (lleva a Perfil). */
function brand(session: Session, nav: CustomerNav, company?: Company | null) {
  return { who: company ? company.customer.legalName : 'Portal clientes', initials: initials(session.fullName), onAvatar: () => nav.tab('account') }
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const monthLabel = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1] ?? ym
/** "2027-05-17" → "17 may 2027" */
const shortDate = (iso: string) => `${Number(iso.slice(8, 10))} ${monthLabel(iso)} ${iso.slice(0, 4)}`

/** Gráfico de barras de actividad por mes (Stitch "Actividad de plagas"); con tabla accesible en el lector de pantalla. */
function ActivityChart({ months }: { months: { month: string; insects: number; rodents: number }[] }) {
  const total = months.map((m) => m.insects + m.rodents)
  const max = Math.max(1, ...total)
  const summary = months.map((m, i) => `${monthLabel(m.month)}: ${total[i]}`).join(', ')
  return (
    <View accessible accessibilityLabel={`Capturas por mes: ${summary}`}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height: 140, paddingTop: 8 }}>
        {months.map((m, i) => {
          const last = i === months.length - 1
          return (
            <View key={m.month} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
              <Text style={{ fontSize: 11, color: colors.onSurfaceVariant }}>{total[i]}</Text>
              <View style={{ width: '70%', height: Math.max(4, (total[i] / max) * 100), borderTopLeftRadius: 4, borderTopRightRadius: 4,
                backgroundColor: last ? colors.primary : colors.accent, opacity: last ? 1 : 0.75 }} />
            </View>
          )
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 10, borderTopWidth: 1, borderColor: '#dfe6ee', paddingTop: 6 }}>
        {months.map((m, i) => (
          <Text key={m.month} style={{ flex: 1, textAlign: 'center', fontSize: 12, color: i === months.length - 1 ? colors.primary : colors.onSurfaceVariant,
            fontWeight: i === months.length - 1 ? '700' : '400' }}>{monthLabel(m.month)}</Text>
        ))}
      </View>
    </View>
  )
}

/** HU-CLI-001 (Stitch "Inicio"): saludo, alertas activas, próxima visita, actividad y últimos certificados. */
export function HomeScreen({ api, nav, session }: { api: PortalApi; nav: CustomerNav; session: Session }) {
  const services = useLoad(() => api.services(), [api])
  const ind = useLoad(() => api.indicators(), [api])
  const certs = useLoad(() => api.certificates(), [api])
  const company = useLoad(() => api.company(), [api])
  const next = services.data ? nextVisit(services.data, todayIso()) : null
  const c = company.data

  return (
    <Screen title="Fumiplagas" brand={brand(session, nav, c)}
      onRefresh={() => Promise.all([services.reload(), ind.reload(), certs.reload(), company.reload()])}>
      <Problem error={services.error ?? ind.error} onRetry={() => { void services.reload(); void ind.reload() }} />
      <Card>
        <View style={s.row}>
          <Text style={[s.h2, { fontSize: 24 }]}>Hola, {firstName(session.fullName)}</Text>
          {c && <Badge label={c.customer.status === 'ACTIVE' ? 'Activo' : 'Inactivo'} tone={c.customer.status === 'ACTIVE' ? 'ok' : 'neutral'} />}
        </View>
        {c && <>
          <Muted>{c.customer.legalName}</Muted>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, borderTopWidth: 1, borderColor: '#e3e9ef', paddingTop: 8 }}>
            <Text style={{ color: colors.onSurfaceVariant }}>NIT: {c.customer.nit.value}</Text>
            {c.plan && <Text style={{ color: colors.accent, fontWeight: '700' }}>{c.plan.name}</Text>}
          </View>
        </>}
      </Card>

      {(ind.data?.openAlerts ?? 0) > 0 && (
        <Card tone="alert" onPress={() => nav.tab('alerts')} accessibilityLabel="Ver alertas activas">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#f8d4d4', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="bell-alert-outline" color={colors.error} size={24} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.h2, { color: colors.error }]}>{ind.data!.openAlerts} alerta(s) activa(s)</Text>
              <Muted>Toca para ver qué encontró el técnico</Muted>
            </View>
            <Icon name="chevron-right" color={colors.error} />
          </View>
        </Card>
      )}

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Card onPress={() => nav.tab('services')} accessibilityLabel="Servicios del mes">
            <View style={s.row}><Label>Servicios</Label><Icon name="bug-check-outline" /></View>
            <Text style={{ fontSize: 30, fontWeight: '800', color: colors.onSurface }}>{ind.data?.servicesFinalizedThisMonth ?? '–'}</Text>
            <Muted>de {ind.data?.servicesThisMonth ?? '–'} este mes</Muted>
          </Card>
        </View>
        <View style={{ flex: 1 }}>
          <Card onPress={next ? () => nav.go({ name: 'service', id: next.id }) : undefined} accessibilityLabel="Próxima visita">
            <View style={s.row}><Label>Próxima visita</Label><Icon name="calendar-check-outline" /></View>
            {next ? <>
              <Text style={[s.h2, { fontSize: 18 }]}>{dayLabel(next.date)}</Text>
              <Text style={{ color: colors.accent, fontWeight: '700' }}>{next.site.siteName}</Text>
              <Muted>{hhmm(next.slotStart)}–{hhmm(next.slotEnd)}</Muted>
              {(next.status === 'EN_ROUTE' || next.status === 'IN_PROGRESS') && (
                <Pressable accessibilityRole="button" onPress={() => nav.go({ name: 'tracking', order: { id: next.id, code: next.code, siteName: next.site.siteName } })}>
                  <Text style={{ color: colors.accent, fontWeight: '700' }}>Ver dónde va el técnico ›</Text>
                </Pressable>
              )}
            </> : <Muted>{services.loading ? 'Cargando…' : 'Sin visitas programadas'}</Muted>}
          </Card>
        </View>
      </View>

      {ind.data && ind.data.months.length > 0 && (
        <Card>
          <CardTitle right={<Pressable accessibilityRole="button" onPress={() => nav.go({ name: 'indicators' })} hitSlop={8}>
            <Text style={{ color: colors.accent, fontWeight: '700' }}>Ver detalle</Text></Pressable>}>
            Actividad de plagas
          </CardTitle>
          <Muted>Capturas en tus estaciones, últimos 6 meses</Muted>
          <ActivityChart months={ind.data.months} />
        </Card>
      )}

      <Card>
        <CardTitle icon="file-certificate-outline">Últimos certificados</CardTitle>
        {certs.data?.length === 0 && <Muted>Aún no tienes certificados. Se emiten al terminar cada servicio.</Muted>}
        {certs.data?.slice(0, 2).map((ct) => <CertificateRow key={ct.id} c={ct} api={api} />)}
        {(certs.data?.length ?? 0) > 0 && (
          <Pressable accessibilityRole="button" onPress={() => nav.tab('certificates')} style={{ alignItems: 'center', padding: 6 }}>
            <Text style={{ color: colors.accent, fontWeight: '700' }}>Ver todos los certificados</Text>
          </Pressable>
        )}
      </Card>
      <Button label="Solicitar un servicio o revisión" icon="plus-circle-outline" onPress={() => nav.go({ name: 'request' })} />
    </Screen>
  )
}

function CertificateRow({ c, api }: { c: Certificate; api: PortalApi }) {
  const [busy, setBusy] = useState(false)
  return (
    <View style={[s.row, { backgroundColor: '#eef4fa', borderRadius: 12, padding: 10 }]}>
      <Icon name="check-decagram-outline" size={26} color={c.validity === 'VALID' ? colors.accent : colors.onSurfaceVariant} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: colors.onSurface }} numberOfLines={1}>Certificado {c.number}</Text>
        <Muted>{dayLabel(c.serviceDate)} · {c.siteName}</Muted>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Descargar ${c.number}`} disabled={busy}
        onPress={() => { setBusy(true); void api.openCertificate(c).finally(() => setBusy(false)) }}
        style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={busy ? 'progress-download' : 'download'} />
      </Pressable>
    </View>
  )
}

/** HU-CLI-002 (Stitch "Mis servicios"): filtros por sede y estado. */
export function ServicesScreen({ api, nav, session }: { api: PortalApi; nav: CustomerNav; session: Session }) {
  const { data, error, loading, reload } = useLoad(() => api.services(), [api])
  const [site, setSite] = useState('ALL')
  const [status, setStatus] = useState<'ALL' | 'SCHEDULED' | 'ACTIVE' | 'FINALIZED'>('ALL')
  const sites = data ? sitesOf(data) : []
  const bySite = (data ?? []).filter((o) => site === 'ALL' || o.siteId === site)
  const group = (o: { status: string }) => (o.status === 'FINALIZED' ? 'FINALIZED' : o.status === 'SCHEDULED' ? 'SCHEDULED' : 'ACTIVE')
  const shown = bySite.filter((o) => status === 'ALL' || group(o) === status)
  const count = (g: string) => bySite.filter((o) => g === 'ALL' || group(o) === g).length

  return (
    <Screen title="Mis servicios" brand={brand(session, nav)} onRefresh={reload}>
      <Button label="Solicitar nuevo servicio" icon="plus-circle-outline" onPress={() => nav.go({ name: 'request' })} />
      <Problem error={error} onRetry={() => void reload()} />
      {sites.length > 1 && <>
        <Label>Ubicación y sede</Label>
        <Chips label="Filtrar por sede" value={site} onChange={setSite}
          options={[{ value: 'ALL', label: 'Todas las sedes' }, ...sites.map((x) => ({ value: x.id, label: x.name }))]} />
      </>}
      <Chips label="Filtrar por estado" value={status} onChange={setStatus} options={[
        { value: 'ALL', label: `Todos (${count('ALL')})` }, { value: 'SCHEDULED', label: `Programados (${count('SCHEDULED')})` },
        { value: 'ACTIVE', label: `En proceso (${count('ACTIVE')})` }, { value: 'FINALIZED', label: `Completados (${count('FINALIZED')})` },
      ]} />
      {loading && <Muted>Cargando…</Muted>}
      {data && shown.length === 0 && <Muted>No hay servicios en este filtro.</Muted>}
      {shown.map((o) => {
        const active = o.status === 'EN_ROUTE' || o.status === 'IN_PROGRESS'
        return (
          <Card key={o.id} tone={active ? 'active' : undefined}>
            <View style={s.row}>
              <Text style={{ color: colors.onSurfaceVariant, fontWeight: '600' }}>{o.code}</Text>
              <Badge label={STATUS_LABEL[o.status]} tone={o.status === 'FINALIZED' ? 'ok' : active ? 'warn' : 'neutral'}
                icon={o.status === 'FINALIZED' ? 'check-circle-outline' : active ? 'progress-clock' : 'calendar-clock'} />
            </View>
            <Text style={[s.h2, { fontSize: 19 }]}>{o.serviceType}</Text>
            <View style={{ backgroundColor: '#eef4fa', borderRadius: 12, padding: 12, gap: 6 }}>
              <Info icon="map-marker-outline">{o.site.siteName}</Info>
              <Info icon="calendar-outline">{dayLabel(o.date)} · {hhmm(o.slotStart)}</Info>
              <Info icon="account-hard-hat-outline">Técnico: {o.technicianName ?? "por asignar"}</Info>
            </View>
            {active && (
              <Button label="Seguimiento en vivo" icon="map-marker-radius-outline"
                onPress={() => nav.go({ name: 'tracking', order: { id: o.id, code: o.code, siteName: o.site.siteName } })} />
            )}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {o.status === 'SCHEDULED' && (
                <View style={{ flex: 1 }}><Button label="Modificar fecha" variant="soft" icon="calendar-edit" onPress={() => nav.go({ name: 'reschedule', order: o })} /></View>
              )}
              {o.status === 'FINALIZED' && (
                <View style={{ flex: 1 }}><Button label="Ver certificado" variant="soft" icon="file-certificate-outline" onPress={() => nav.tab('certificates')} /></View>
              )}
              <View style={{ flex: 1 }}><Button label="Ver detalle" icon="eye-outline" onPress={() => nav.go({ name: 'service', id: o.id })} /></View>
            </View>
          </Card>
        )
      })}
    </Screen>
  )
}

const STARS = [1, 2, 3, 4, 5].map((n) => ({ value: n, label: '★'.repeat(n) }))

/** El cliente califica el servicio finalizado una sola vez; sirve para medir a los técnicos. */
function RatingCard({ api, orderId }: { api: PortalApi; orderId: string }) {
  const { data, error, loading, reload } = useLoad(() => api.rating(orderId), [api, orderId])
  const [stars, setStars] = useState(0)
  const [comment, setComment] = useState('')
  const [liked, setLiked] = useState<Aspect[]>([])
  const [improve, setImprove] = useState<Aspect[]>([])
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  async function send() {
    setBusy(true)
    setProblem(null)
    try { await api.rate(orderId, { stars, comment: comment.trim(), liked, improve }); await reload() }
    catch (e) { setProblem(e instanceof Error ? e.message : 'No se pudo enviar') }
    finally { setBusy(false) }
  }
  if (loading && !data) return null
  return (
    <Card>
      <CardTitle icon="star-outline">Califica el servicio</CardTitle>
      {data ? <>
        <Text style={{ fontSize: 22, color: colors.accent }} accessibilityLabel={`${data.stars} de 5 estrellas`}>{'★'.repeat(data.stars)}{'☆'.repeat(5 - data.stars)}</Text>
        {!!data.liked?.length && <Muted>Te gustó: {data.liked.map((a) => ASPECTS[a]).join(', ')}</Muted>}
        {!!data.improve?.length && <Muted>Por mejorar: {data.improve.map((a) => ASPECTS[a]).join(', ')}</Muted>}
        {data.comment && <Muted>{data.comment}</Muted>}
        <Muted>¡Gracias por tu opinión!</Muted>
      </> : <>
        <Choice label="¿Cómo fue el servicio?" options={STARS} value={stars} onChange={setStars} />
        <MultiChips label="¿Qué te gustó?" value={liked} onChange={setLiked}
          options={(Object.keys(ASPECTS) as Aspect[]).map((a) => ({ value: a, label: ASPECTS[a] }))} />
        <MultiChips label="¿Qué podemos mejorar?" value={improve} onChange={setImprove}
          options={(Object.keys(ASPECTS) as Aspect[]).map((a) => ({ value: a, label: ASPECTS[a] }))} />
        <Input label="¿Algo más que quieras contarnos? (opcional)" value={comment} onChangeText={setComment} maxLength={500} multiline />
        <Problem error={error ?? problem} onRetry={() => void reload()} />
        <Button label={busy ? 'Enviando…' : 'Enviar calificación'} disabled={stars === 0 || busy} onPress={() => void send()} />
      </>}
    </Card>
  )
}

/** HU-CLI-002: detalle de un servicio (resultado por estación, productos, firmas y fotos). */
export function ServiceScreen({ api, nav, id }: { api: PortalApi; nav: CustomerNav; id: string }) {
  const { data, error, reload } = useLoad(() => api.service(id), [api, id])
  if (!data) return <Screen title="Servicio" onBack={nav.back}>{error ? <Problem error={error} onRetry={() => void reload()} /> : <Muted>Cargando…</Muted>}</Screen>
  const o = data.order
  const byStation = new Map(data.inspections.map((i) => [i.stationId, i.data]))
  const captures = (d: Record<string, unknown>) => Object.entries(d).filter(([k, v]) => typeof v === 'number' && k !== 'baitConsumptionPct').reduce((t, [, v]) => t + (v as number), 0)
  return (
    <Screen title={o.code} subtitle={`${dayLabel(o.date)} · ${hhmm(o.slotStart)}–${hhmm(o.slotEnd)}`} onBack={nav.back}>
      <Card>
        <Badge label={STATUS_LABEL[o.status]} tone={o.status === 'FINALIZED' ? 'ok' : 'neutral'} />
        <Text style={[s.h2, { fontSize: 19 }]}>{o.serviceType}</Text>
        <Info icon="map-marker-outline">{o.site.siteName} · {o.site.siteAddress}</Info>
      </Card>
      {o.status === 'FINALIZED' && <>
        <Card>
          <CardTitle icon="map-marker-check-outline">Resultado por estación</CardTitle>
          {o.scope.map((st) => {
            const d = byStation.get(st.stationId)
            const skipped = data.skippedStations[st.stationId]
            return (
              <View key={st.stationId} style={[s.row, { paddingVertical: 6, borderTopWidth: 1, borderColor: '#eef2f6' }]}>
                <Text style={{ fontWeight: '700', color: colors.onSurface }}>{st.code}</Text>
                <Muted>{skipped ? `No inspeccionada: ${skipped}`
                  : !d ? '—'
                  : st.type === 'EC' ? `Cebo ${String(d.baitConsumptionPct ?? 0)}%${EVIDENCE_LABEL[String(d.evidence)] ? ` · ${EVIDENCE_LABEL[String(d.evidence)]}` : d.rodentCaptured ? ' · roedor capturado' : ''}`
                  : `${d.catchRange !== undefined ? String(d.catchRange) : captures(d)} capturas · ${STATION_LABEL[st.type]}`}</Muted>
              </View>
            )
          })}
        </Card>
        {data.photos.length > 0 && (
          <Card>
            <CardTitle icon="image-multiple-outline">Evidencia fotográfica ({data.photos.length})</CardTitle>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {data.photos.map((p) => (
                <Image key={p.id} source={api.photo(o.id, p.id)} accessibilityLabel="Foto del servicio"
                  style={{ width: '31%', aspectRatio: 1, borderRadius: 10, backgroundColor: '#dfe6ee' }} />
              ))}
            </View>
          </Card>
        )}
        <Card>
          <CardTitle icon="flask-outline">Productos aplicados</CardTitle>
          {data.applications.length === 0 ? <Muted>No se aplicaron productos.</Muted>
            : data.applications.map((a, i) => <Muted key={i}>• {a.productName} · {a.quantity} {a.unit} · lote {a.lotNumber} ({a.registryNumber})</Muted>)}
        </Card>
        <Card>
          <CardTitle icon="draw">Firmas</CardTitle>
          {data.signatures.map((sg) => <Muted key={sg.signer}>{sg.signer === 'TECHNICIAN' ? 'Técnico' : 'Cliente'}: {sg.signerName}{sg.signerRole ? ` (${sg.signerRole})` : ''}</Muted>)}
        </Card>
        <RatingCard api={api} orderId={o.id} />
      </>}
    </Screen>
  )
}

/** HU-CLI-003 (Stitch "Reportes y certificados"): filtro por sede, PDF y verificación por QR. */
export function CertificatesScreen({ api, nav, session }: { api: PortalApi; nav: CustomerNav; session: Session }) {
  const { data, error, loading, reload } = useLoad(() => api.certificates(), [api])
  const [busy, setBusy] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [site, setSite] = useState('ALL')
  const sites = [...new Set((data ?? []).map((c) => c.siteName))]
  const shown = (data ?? []).filter((c) => site === 'ALL' || c.siteName === site)
  const valid = (data ?? []).filter((c) => c.validity === 'VALID').length
  async function open(c: Certificate, kind: 'certificate' | 'forms' = 'certificate') {
    setBusy(c.id)
    setProblem(null)
    try { await api.openCertificate(c, kind) } catch (e) { setProblem(e instanceof Error ? e.message : 'No se pudo abrir') } finally { setBusy(null) }
  }
  return (
    <Screen title="Reportes y certificados" brand={brand(session, nav)} onRefresh={reload}>
      <Muted>Documentación técnica oficial de tus servicios de fumigación.</Muted>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Stat value={valid} label="Certificados vigentes" tone="ok" />
        <Stat value={data?.length ?? '–'} label="Documentos" />
      </View>
      {sites.length > 1 && <Chips label="Filtrar por sede" value={site} onChange={setSite}
        options={[{ value: 'ALL', label: 'Todas las sedes' }, ...sites.map((x) => ({ value: x, label: x }))]} />}
      <Problem error={error ?? problem} onRetry={() => void reload()} />
      {loading && <Muted>Cargando…</Muted>}
      {data?.length === 0 && <Muted>Aún no tienes certificados. Se emiten al terminar cada servicio.</Muted>}
      {shown.map((c) => (
        <Card key={c.id}>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="check-decagram-outline" color={colors.accent} size={24} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <Badge label={VALIDITY_LABEL[c.validity]} tone={c.validity === 'VALID' ? 'ok' : c.validity === 'EXPIRED' ? 'warn' : 'error'} />
                <Text style={{ color: colors.onSurfaceVariant }}>#{c.number}</Text>
              </View>
              <Text style={s.h2}>Certificado de fumigación y control sanitario</Text>
            </View>
          </View>
          <View style={{ backgroundColor: '#eef4fa', borderRadius: 12, padding: 12, gap: 6 }}>
            <View style={s.row}><Info icon="map-marker-outline">Sede</Info><Text style={{ fontWeight: '600' }}>{c.siteName}</Text></View>
            <View style={s.row}><Info icon="calendar-range">Vigencia</Info><Text style={{ fontWeight: '600' }}>{shortDate(c.serviceDate)} – {shortDate(c.validUntil)}</Text></View>
            {c.validity === 'VALID' && daysToExpire(c, todayIso()) <= 30 &&
              <Badge label={`Vence en ${daysToExpire(c, todayIso())} días: programa la renovación`} tone="warn" />}
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button label={busy === c.id ? 'Abriendo…' : 'Descargar PDF'} icon="download" disabled={busy === c.id} onPress={() => void open(c)} /></View>
            <View style={{ width: 120 }}><Button label="Verificar" variant="soft" icon="qrcode" onPress={() => void Linking.openURL(c.verificationUrl)} /></View>
          </View>
          <Button label="Formatos del servicio (PDF)" variant="secondary" icon="file-document-multiple-outline" disabled={busy === c.id}
            onPress={() => void open(c, 'forms')} />
        </Card>
      ))}
      <Card tone="soft">
        <Info icon="qrcode-scan">Cada certificado trae un código QR de verificación, válido ante la Secretaría de Salud y para auditorías INVIMA / BPM.</Info>
      </Card>
    </Screen>
  )
}

/** HU-CLI-004 (Stitch "Alertas"): activas con su detalle, pedir revisión de esa alerta e historial de resueltas. */
export function AlertsScreen({ api, nav, session }: { api: PortalApi; nav: CustomerNav; session: Session }) {
  const { data, error, loading, reload } = useLoad(() => api.alerts(), [api])
  const [level, setLevel] = useState<'ALL' | 'HIGH' | 'MEDIUM'>('ALL')
  const open = (data ?? []).filter((a) => a.status !== 'RESOLVED')
  const resolved = (data ?? []).filter((a) => a.status === 'RESOLVED')
  const shown = open.filter((a) => level === 'ALL' || a.severity === level || (level === 'MEDIUM' && a.severity === 'LOW'))
  const high = open.filter((a) => a.severity === 'HIGH').length

  return (
    <Screen title="Alertas" brand={brand(session, nav)} onRefresh={reload}>
      <Problem error={error} onRetry={() => void reload()} />
      <Card>
        <Label>Monitoreo de tus sedes</Label>
        <Text style={[s.h2, { fontSize: 24 }]}>{open.length} alerta(s) activa(s)</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Stat value={high} label="Alta: acción requerida" tone={high ? 'error' : undefined} />
          <Stat value={open.length - high} label="Media: en monitoreo" />
        </View>
      </Card>
      <Chips label="Filtrar por nivel" value={level} onChange={setLevel}
        options={[{ value: 'ALL', label: 'Todas' }, { value: 'HIGH', label: 'Alta' }, { value: 'MEDIUM', label: 'Media' }]} />
      {loading && <Muted>Cargando…</Muted>}
      {data && open.length === 0 && <Badge label="No hay alertas activas. Todo en orden." tone="ok" icon="check-circle-outline" />}
      {shown.map((a) => <AlertCard key={a.id} a={a} onRequest={() => nav.go({ name: 'request', about: a })} />)}

      {resolved.length > 0 && <>
        <CardTitle icon="check-decagram-outline">Historial de resueltas</CardTitle>
        {resolved.slice(0, 5).map((a) => (
          <Card key={a.id}>
            <View style={s.row}><Badge label="Subsanada" tone="ok" icon="check" /><Muted>{a.siteName}</Muted></View>
            <Text style={s.h2}>{a.title}</Text>
            {a.resolutionNote && <Muted>Solución: {a.resolutionNote}</Muted>}
          </Card>
        ))}
      </>}
    </Screen>
  )
}

function AlertCard({ a, onRequest }: { a: Alert; onRequest: () => void }) {
  return (
    <Card>
      <View style={s.row}>
        <Badge label={`Severidad ${SEVERITY_LABEL[a.severity].toLowerCase()}`} tone={a.severity === 'HIGH' ? 'error' : 'warn'} icon="circle-medium" />
        <Text style={{ color: colors.onSurfaceVariant, fontSize: 13 }}>#{a.code} · {a.createdAt.slice(0, 10)}</Text>
      </View>
      <Text style={[s.h2, { fontSize: 19 }]}>{a.title}</Text>
      <Info icon="map-marker-outline">{a.siteName}{a.stationCode ? ` · Estación ${a.stationCode}` : ''}</Info>
      {a.description && <View style={{ backgroundColor: '#eef4fa', borderRadius: 12, padding: 12 }}><Text style={{ color: colors.onSurface, lineHeight: 21 }}>{a.description}</Text></View>}
      <Badge label={ALERT_STATUS_LABEL[a.status]} tone={a.status === 'SCHEDULED' ? 'info' : 'neutral'} />
      {a.status === 'OPEN' && <Button label="Solicitar revisión" icon="calendar-plus" onPress={onRequest} />}
    </Card>
  )
}

/** Stitch "Indicadores": consolidado o por sede; red de monitoreo, cebo y capturas por especie vs. el mes anterior. */
export function IndicatorsScreen({ api, nav }: { api: PortalApi; nav: CustomerNav }) {
  const all = useLoad(() => api.indicators(), [api])
  const [site, setSite] = useState('ALL')
  const ind = useLoad(() => api.indicators(site === 'ALL' ? undefined : site), [api, site])
  const d = ind.data
  const stations = (all.data?.sites ?? []).filter((x) => site === 'ALL' || x.siteId === site).reduce((t, x) => t + x.stations, 0)
  const totalNow = d?.species.reduce((t, x) => t + x.thisMonth, 0) ?? 0
  const totalPrev = d?.species.reduce((t, x) => t + x.lastMonth, 0) ?? 0
  const change = totalPrev ? Math.round(((totalNow - totalPrev) / totalPrev) * 100) : null

  return (
    <Screen title="Indicadores" subtitle="Control de plagas de este mes" onBack={nav.back} onRefresh={() => Promise.all([all.reload(), ind.reload()])}>
      <Chips label="Sede" value={site} onChange={setSite}
        options={[{ value: 'ALL', label: 'Consolidado' }, ...(all.data?.sites ?? []).map((x) => ({ value: x.siteId, label: x.siteName }))]} />
      <Problem error={ind.error} onRetry={() => void ind.reload()} />
      {!d ? <Muted>Cargando…</Muted> : <>
        <Card>
          <Label>Tendencia del mes</Label>
          <Text style={[s.h2, { fontSize: 26 }]}>{totalNow} capturas</Text>
          {change !== null && (
            <Badge label={`${change <= 0 ? '↓' : '↑'} ${Math.abs(change)}% respecto al mes anterior`} tone={change <= 0 ? 'ok' : 'warn'}
              icon={change <= 0 ? 'trending-down' : 'trending-up'} />
          )}
        </Card>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Stat value={stations} label="Estaciones de monitoreo" />
          <Stat value={d.baitAvgPct === null ? '–' : `${d.baitAvgPct}%`} label="Consumo promedio de cebo" />
          <Stat value={d.openAlerts} label="Alertas abiertas" tone={d.openAlerts ? 'error' : 'ok'} />
        </View>
        <Card>
          <CardTitle icon="chart-bar">Capturas del mes por especie</CardTitle>
          {d.species.filter((x) => x.thisMonth > 0 || x.lastMonth > 0).length === 0 && <Muted>Sin capturas este mes ni el anterior.</Muted>}
          {d.species.filter((x) => x.thisMonth > 0 || x.lastMonth > 0).map((x) => {
            const diff = x.thisMonth - x.lastMonth
            return (
              <View key={x.key} style={{ gap: 4, paddingVertical: 4 }}>
                <View style={s.row}>
                  <Text style={{ fontWeight: '700', color: colors.onSurface }}>{SPECIES_LABEL[x.key] ?? x.key}</Text>
                  <Text style={{ color: diff > 0 ? colors.error : colors.accent, fontWeight: '700' }}>
                    {x.thisMonth} {diff === 0 ? '=' : diff > 0 ? `↑${diff}` : `↓${-diff}`}
                  </Text>
                </View>
                <Progress done={x.thisMonth} total={Math.max(1, totalNow)} label={`${SPECIES_LABEL[x.key]}: ${x.thisMonth} este mes, ${x.lastMonth} el anterior`} />
                <Muted>Mes anterior: {x.lastMonth}</Muted>
              </View>
            )
          })}
        </Card>
        {(d.uvRanges ?? []).some((r) => r.lamps > 0) && (
          <Card>
            <CardTitle icon="lightbulb-on-outline">Lámparas por rango de capturas</CardTitle>
            {d.uvRanges!.map((r) => (
              <View key={r.range} style={{ gap: 4, paddingVertical: 4 }}>
                <View style={s.row}>
                  <Text style={{ fontWeight: '700', color: colors.onSurface }}>{r.range === '100+' ? 'Más de 100' : r.range} insectos</Text>
                  <Text style={{ fontWeight: '700', color: colors.onSurface }}>{r.lamps}</Text>
                </View>
                <Progress done={r.lamps} total={Math.max(1, ...d.uvRanges!.map((x) => x.lamps))} label={`${r.lamps} lámparas con ${r.range} insectos`} />
              </View>
            ))}
          </Card>
        )}
      </>}
    </Screen>
  )
}

/** HU-CLI-004 / HU-CLI-006: pedir una revisión o un servicio (le llega al administrador como alerta). */
/** Stitch "Modificar fecha": el cliente propone otra fecha; el administrador la confirma y reprograma la orden. */
export function RescheduleScreen({ api, nav, order }: { api: PortalApi; nav: CustomerNav; order: ServiceOrder }) {
  const [wanted, setWanted] = useState("")
  const [reason, setReason] = useState("")
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const sent = result?.ok === true

  async function send() {
    setBusy(true)
    try {
      const a = await api.requestReview(rescheduleRequest(order, wanted, reason))
      setResult({ ok: true, text: `Recibimos tu solicitud (${a.code}). Te confirmaremos la nueva fecha.` })
    } catch (e) {
      setResult({ ok: false, text: e instanceof Error ? e.message : "No se pudo enviar" })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen title="Modificar fecha" subtitle={order.code} onBack={nav.back}
      footer={sent ? <Button label="Volver a mis servicios" onPress={nav.back} />
        : <Button label={busy ? "Enviando…" : "Enviar solicitud"} icon="send" disabled={busy || !wanted.trim()} onPress={() => void send()} />}>
      {result && <Card tone={result.ok ? undefined : "alert"}><Text style={{ color: result.ok ? colors.accent : colors.error, fontWeight: "600" }}>{result.text}</Text></Card>}
      <Card>
        <Text style={[s.h2, { fontSize: 17 }]}>{order.serviceType}</Text>
        <Info icon="map-marker-outline">{order.site.siteName}</Info>
        <Info icon="calendar-outline">Fecha actual: {dayLabel(order.date)} · {hhmm(order.slotStart)}</Info>
      </Card>
      {!sent && <Card>
        <Input label="¿Qué fecha y hora te sirven?" value={wanted} onChangeText={setWanted} placeholder="Ej.: martes 15 de diciembre en la mañana" />
        <Input label="Motivo (opcional)" value={reason} onChangeText={setReason} multiline />
        <Muted>La fecha no cambia hasta que Fumiplagas Institucionales la confirme.</Muted>
      </Card>}
    </Screen>
  )
}

export function RequestScreen({ api, nav, about }: { api: PortalApi; nav: CustomerNav; about?: Alert }) {
  const services = useLoad(() => api.services(), [api])
  const sites = services.data ? sitesOf(services.data) : []
  const [siteId, setSiteId] = useState('')
  const [title, setTitle] = useState(about ? `Revisión de la alerta ${about.code}: ${about.title}` : '')
  const [description, setDescription] = useState('')
  const [urgent, setUrgent] = useState(about?.severity === 'HIGH')
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)
  const site = siteId || sites.find((x) => x.name === about?.siteName)?.id || sites[0]?.id || ''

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
    <Screen title="Solicitar servicio o revisión" onBack={nav.back}
      footer={<Button label="Enviar solicitud" icon="send" disabled={!site || !title.trim()} onPress={() => void send()} />}>
      {result && <Card tone={result.ok ? undefined : 'alert'}><Text style={{ color: result.ok ? colors.accent : colors.error, fontWeight: '600' }}>{result.text}</Text></Card>}
      <Card>
        {sites.length > 1 && <Choice label="Sede" value={site} onChange={setSiteId} options={sites.map((x) => ({ value: x.id, label: x.name }))} />}
        {sites.length === 1 && <Info icon="map-marker-outline">Sede: {sites[0].name}</Info>}
        {services.data && sites.length === 0 && <Muted>Aún no tienes sedes con servicios. Comunícate con Fumiplagas Institucionales.</Muted>}
        <Input label="¿Qué pasó?" value={title} onChangeText={setTitle} placeholder="Ej.: vimos cucarachas en la cocina" />
        <Input label="Detalles (opcional)" value={description} onChangeText={setDescription} multiline />
        <Choice label="Urgencia" value={urgent ? 'si' : 'no'} onChange={(v) => setUrgent(v === 'si')}
          options={[{ value: 'no', label: 'Normal (72 h)' }, { value: 'si', label: 'Urgente (24 h)' }]} />
      </Card>
    </Screen>
  )
}

/** HU-CLI-007 (Stitch "Perfil"): su empresa, plan, sedes, contacto con Fumiplagas, cuentas de cobro y salir. */
/** HU-CLI-007 (Stitch "Configuración"): avisos por correo a los contactos de la empresa. Se guarda al tocar. */
export function NotificationPrefsCard({ api }: { api: PortalApi }) {
  const { data, error, reload } = useLoad(() => api.notificationPrefs(), [api])
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const shown = prefs ?? data
  async function change(next: NotificationPrefs) {
    const before = shown
    setPrefs(next)
    setProblem(null)
    try { setPrefs(await api.saveNotificationPrefs(next)) }
    catch (e) { setPrefs(before); setProblem(e instanceof Error ? e.message : "No se pudo guardar") }
  }
  return (
    <Card>
      <CardTitle icon="bell-ring-outline">Avisos por correo</CardTitle>
      <Muted>Llegan a los correos de contacto de tu empresa.</Muted>
      <Problem error={error ?? problem} onRetry={() => void reload()} />
      {shown && <>
        <Toggle label="Cuando el técnico va en camino" value={shown.enRouteEmail} onChange={(v) => void change({ ...shown, enRouteEmail: v })} />
        <Toggle label="Cuando un certificado está por vencer" value={shown.certificateExpiringEmail} onChange={(v) => void change({ ...shown, certificateExpiringEmail: v })} />
        <Toggle label="Resumen del mes (el día 1)" value={shown.monthlySummaryEmail} onChange={(v) => void change({ ...shown, monthlySummaryEmail: v })} />
      </>}
    </Card>
  )
}

export function AccountScreen({ api, session, onLogout, onChangePassword }: {
  api: PortalApi; session: Session; onLogout: () => void; onChangePassword: () => void
}) {
  const invoices = useLoad(() => api.invoices(), [api])
  const company = useLoad(() => api.company(), [api])
  const contact = useLoad(() => api.contact(), [api])
  const c = company.data
  const fp = contact.data
  return (
    <Screen title="Mi perfil" brand={{ who: c?.customer.legalName ?? 'Portal clientes' }}
      onRefresh={() => Promise.all([invoices.reload(), company.reload(), contact.reload()])}>
      <Card>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontSize: 22, fontWeight: '800' }}>{initials(session.fullName)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.h2, { fontSize: 20 }]}>{session.fullName}</Text>
            {c && <><Text style={{ fontWeight: '600', color: colors.onSurface }}>{c.customer.legalName}</Text><Muted>NIT {c.customer.nit.value}</Muted></>}
          </View>
        </View>
        {c?.plan && (
          <View style={[s.row, { borderTopWidth: 1, borderColor: '#e3e9ef', paddingTop: 10 }]}>
            <Badge label={c.plan.name} tone="ok" icon="check-decagram-outline" />
            {c.contract && <Muted>Hasta {c.contract.endsOn}</Muted>}
          </View>
        )}
        {c?.plan && <Muted>{FREQUENCY_LABEL[c.plan.frequency]}</Muted>}
      </Card>

      {c && c.sites.length > 0 && (
        <Card>
          <CardTitle icon="office-building-outline">Sedes monitoreadas</CardTitle>
          {c.sites.map(({ site, stationCount }) => (
            <View key={site.id} style={{ backgroundColor: '#eef4fa', borderRadius: 10, padding: 10, gap: 2 }}>
              <Text style={{ fontWeight: '700', color: colors.onSurface }}>{site.name}</Text>
              <Muted>{site.address} · {stationCount} estaciones</Muted>
            </View>
          ))}
        </Card>
      )}

      {fp?.phone && (
        <Card>
          <Badge label={`Tu equipo ${fp.name}`} tone="ok" />
          <Text style={s.h2}>Atención al cliente</Text>
          <Info icon="map-marker-outline">{fp.address}, {fp.city}</Info>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Button label="Llamar" icon="phone" onPress={() => void Linking.openURL(`tel:${fp.phone!.replace(/\s/g, '')}`)} /></View>
            <View style={{ flex: 1 }}><Button label="WhatsApp" variant="soft" icon="whatsapp"
              onPress={() => void Linking.openURL(`https://wa.me/${whatsappNumber(fp.phone!)}`)} /></View>
          </View>
        </Card>
      )}

      <Card>
        <CardTitle icon="receipt-text-outline">Cuentas de cobro</CardTitle>
        {invoices.data?.length === 0 && <Muted>No tienes cuentas de cobro.</Muted>}
        {invoices.data?.map((v) => (
          <View key={v.invoice.id} style={[s.row, { paddingVertical: 6 }]}>
            <View><Text style={{ fontWeight: '700' }}>{v.invoice.number}</Text><Muted>{cop(v.invoice.totalCop)} · vence {dayLabel(v.invoice.dueOn)}</Muted></View>
            <Badge label={INVOICE_LABEL[v.display]} tone={v.display === 'PAID' ? 'ok' : v.display === 'OVERDUE' ? 'error' : 'neutral'} />
          </View>
        ))}
      </Card>
      <NotificationPrefsCard api={api} />
      <Button label="Cambiar contraseña" variant="secondary" icon="lock-reset" onPress={onChangePassword} />
      <Button label="Cerrar sesión" variant="danger" icon="logout" onPress={onLogout} />
      <Text style={{ textAlign: 'center', color: colors.onSurfaceVariant, fontSize: 12 }}>Fumiplagas Institucionales · Neiva, Huila</Text>
    </Screen>
  )
}

/** Stitch "Seguimiento en vivo": dónde va el técnico que viene a tu sede (solo durante la visita). */
export function TrackingScreen({ api, nav, order }: { api: PortalApi; nav: CustomerNav; order: { id: string; code: string; siteName: string } }) {
  const [tick, setTick] = useState(0)
  const { data, error, loading } = useLoad(() => api.tracking(order.id), [api, order.id, tick])
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 15_000) // la app del técnico envía cada ~30 s
    return () => clearInterval(id)
  }, [])

  return (
    <Screen title="Seguimiento en vivo" subtitle={`${order.code} · ${order.siteName}`} onBack={nav.back}>
      {error && <Card tone="alert"><Text style={{ color: colors.error }}>{error}</Text></Card>}
      {!data && !loading && !error && (
        <Card tone="soft">
          <Info icon="map-marker-question-outline">El técnico aún no comparte su ubicación. Aparecerá aquí cuando salga hacia tu sede.</Info>
        </Card>
      )}
      {data && <>
        <OsmMap lat={data.lat} lng={data.lng} label={`Ubicación de ${data.technicianName}`} />
        <Card>
          <View style={s.row}>
            <Badge label={data.status === 'EN_ROUTE' ? 'En camino' : 'En tu sede'} tone={data.status === 'EN_ROUTE' ? 'warn' : 'ok'}
              icon={data.status === 'EN_ROUTE' ? 'truck-fast-outline' : 'map-marker-check-outline'} />
            <Muted>Actualizado {ago(data.recordedAt)}</Muted>
          </View>
          <Text style={[s.h2, { fontSize: 19 }]}>{data.technicianName}</Text>
          <Info icon="map-marker-outline">Hacia {data.siteName} · {data.siteAddress}</Info>
          {data.accuracyM != null && data.accuracyM > 200 && <Muted>Ubicación aproximada (±{data.accuracyM} m).</Muted>}
        </Card>
        <Button label="Abrir en Google Maps" variant="soft" icon="map-outline"
          onPress={() => void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${data.lat},${data.lng}`)} />
      </>}
      <Muted>Por privacidad, la ubicación del técnico solo se comparte mientras va en camino o está en tu sede, y se borra al terminar el servicio.</Muted>
    </Screen>
  )
}
