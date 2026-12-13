import type { FieldDay, FieldOrder, SyncItem, SyncResult } from '../domain/field'
import { effectiveStatus, missingToFinalize, trackedOrder, workOf } from '../domain/field'
import { FieldWork } from './fieldWork'
import { OfflineError, type FieldApi, type KeyValueStore } from './ports'

const order: FieldOrder = {
  id: 'o1', code: 'OS-2026-125', date: '2026-11-29', slotStart: '09:00:00', slotEnd: '11:00:00', status: 'SCHEDULED',
  serviceType: 'Control integral',
  site: { customerName: 'Empresa Ejemplo S.A.', siteName: 'Bodega 42', siteAddress: 'Cra 1', contactName: 'Carlos', contactPhone: '300' },
  scope: [
    { stationId: 's1', type: 'EC', code: 'EC-01', zone: 'A', qrCode: 'FP-1' },
    { stationId: 's2', type: 'UV', code: 'UV-01', zone: 'B', qrCode: 'FP-2' },
  ],
  plannedProducts: [],
}
const day: FieldDay = { orders: [order], lots: [] }

function memoryStore(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return { data, get: async (k) => data.get(k) ?? null, set: async (k, v) => { data.set(k, v) } }
}

function setup(api: Partial<FieldApi> = {}) {
  let n = 0
  const sent: SyncItem[][] = []
  const fullApi: FieldApi = {
    myOrders: async () => day,
    sync: async (items) => { sent.push(items); return items.map((i) => ({ clientId: i.clientId, result: 'ACCEPTED', reason: null })) },
    uploadPhoto: async () => {},
    lastReadings: async () => [], surveyLink: async () => ({ url: 'u', contactName: null, contactPhone: null, customerName: 'c' }),
    ...api,
  }
  const store = memoryStore()
  const work = new FieldWork({ api: fullApi, store, storageKey: 'k', newId: () => `id${++n}`, now: () => '2026-11-29T10:00:00Z' })
  return { work, store, sent }
}

const settle = () => new Promise((r) => setTimeout(r, 0))

describe('FieldWork (ADR-003, cola sin conexión)', () => {
  it('registra, envía y deja la cola vacía', async () => {
    const { work, sent } = setup()
    await work.record('START', 'o1')
    await settle()
    expect(sent).toHaveLength(1)
    expect(work.getState().pending).toEqual([])
    expect(workOf('o1', work.getState().journal).started).toBe(true)
  })

  it('sin conexión guarda en el teléfono y envía después en el mismo orden', async () => {
    let online = false
    const sent: string[] = []
    const { work, store } = setup({
      sync: async (items) => {
        if (!online) throw new OfflineError()
        sent.push(...items.map((i) => i.type))
        return items.map((i): SyncResult => ({ clientId: i.clientId, result: 'ACCEPTED', reason: null }))
      },
    })
    await work.record('START', 'o1')
    await work.record('INSPECTION', 'o1', { stationId: 's1', data: {} })
    await settle()
    expect(work.getState().pending).toHaveLength(2)
    expect(work.getState().error).toMatch(/Sin conexión/)

    // la app se cierra y se vuelve a abrir: la cola sigue ahí
    const reopened = new FieldWork({
      api: { myOrders: async () => day, uploadPhoto: async () => {}, lastReadings: async () => [], surveyLink: async () => ({ url: 'u', contactName: null, contactPhone: null, customerName: 'c' }),
        sync: async (items) => { sent.push(...items.map((i) => i.type)); return items.map((i) => ({ clientId: i.clientId, result: 'ACCEPTED', reason: null })) } },
      store, storageKey: 'k', newId: () => 'x', now: () => 'now',
    })
    await reopened.load()
    expect(reopened.getState().pending).toHaveLength(2)
    online = true
    await reopened.syncNow()
    expect(sent).toEqual(['START', 'INSPECTION'])
    expect(reopened.getState().pending).toEqual([])
  })

  it('un elemento rechazado sale del progreso y se muestra con su motivo', async () => {
    const { work } = setup({
      sync: async (items) => items.map((i) => i.type === 'FINALIZE'
        ? { clientId: i.clientId, result: 'REJECTED', reason: 'Falta: firma del cliente (RN-OPS-06)' }
        : { clientId: i.clientId, result: 'ACCEPTED', reason: null }),
    })
    await work.record('FINALIZE', 'o1')
    await settle()
    const s = work.getState()
    expect(s.pending).toEqual([])
    expect(workOf('o1', s.journal).finalized).toBe(false)
    expect(s.rejected[0]).toEqual({ what: 'Cierre de la orden', orderId: 'o1', reason: expect.stringContaining('firma del cliente') })
  })

  it('las fotos se suben después de la cola y salen de pendientes', async () => {
    const uploaded: string[] = []
    const { work } = setup({ uploadPhoto: async (p) => { uploaded.push(p.photoId) } })
    await work.addPhoto('o1', 's1', 'file://foto.jpg', 'image/jpeg')
    await settle()
    expect(uploaded).toHaveLength(1)
    expect(work.getState().photos).toEqual([])
  })

  it('una foto descartada no se envía y su archivo se borra; una subida también libera su archivo', async () => {
    const discarded: string[] = []
    const uploaded: string[] = []
    let online = false
    const work = new FieldWork({
      api: { myOrders: async () => day, sync: async () => [], lastReadings: async () => [], surveyLink: async () => ({ url: 'u', contactName: null, contactPhone: null, customerName: 'c' }),
        uploadPhoto: async (p) => { if (!online) throw new OfflineError(); uploaded.push(p.uri) } },
      store: memoryStore(), storageKey: 'k', newId: (() => { let n = 0; return () => `p${++n}` })(), now: () => 'now',
      discardFile: (uri) => discarded.push(uri),
    })
    await work.addPhoto('o1', 's1', 'file://mala.jpg', 'image/jpeg')
    await work.addPhoto('o1', 's1', 'file://buena.jpg', 'image/jpeg')
    await settle()
    await work.removePhoto('p1')
    expect(discarded).toEqual(['file://mala.jpg'])
    online = true
    await work.syncNow()
    expect(uploaded).toEqual(['file://buena.jpg'])
    expect(discarded).toEqual(['file://mala.jpg', 'file://buena.jpg'])
    expect(work.getState().photos).toEqual([])
  })
})

describe('progreso de la orden (RN-OPS-06)', () => {
  it('lista lo que falta y queda vacío cuando todo está hecho', () => {
    const item = (type: SyncItem['type'], payload: Record<string, unknown> = {}): SyncItem =>
      ({ clientId: type + JSON.stringify(payload), type, orderId: 'o1', payload, deviceTime: '' })
    const journal = [item('START'), item('INSPECTION', { stationId: 's1' })]
    expect(missingToFinalize(order, workOf('o1', journal))).toEqual([
      '1 estación(es) sin inspeccionar', "Registrar productos aplicados o marcar 'sin aplicación'", 'Percepción de infestación', 'Firma del técnico', 'Firma del cliente',
    ])
    journal.push(item('SKIP_STATION', { stationId: 's2', reason: 'Bloqueada' }), item('NO_APPLICATION'), item('FINDINGS', { infestationLevel: 'NONE' }),
      item('SIGNATURE', { signer: 'TECHNICIAN', signerName: 'Roberto' }), item('SIGNATURE', { signer: 'CUSTOMER', signerName: 'Carlos' }))
    expect(missingToFinalize(order, workOf('o1', journal))).toEqual([])
  })
})

describe('fotos rechazadas', () => {
  it('una foto que el servidor no acepta no bloquea la cola', async () => {
    const { work } = setup({ uploadPhoto: async () => { throw new Error('La foto debe pesar entre 1 byte y 3 MB') } })
    await work.addPhoto('o1', null, 'file://grande.jpg', 'image/jpeg')
    await settle()
    expect(work.getState().photos).toEqual([])
    expect(work.getState().rejected).toEqual([{ what: 'Foto', orderId: 'o1', reason: 'La foto debe pesar entre 1 byte y 3 MB' }])
  })
})

describe('Voy en camino (seguimiento en vivo)', () => {
  const item = (type: SyncItem['type']): SyncItem => ({ clientId: type, type, orderId: 'o1', payload: {}, deviceTime: '' })
  it('pasa a En camino sin esperar al servidor, y al iniciar pasa a En ejecución', () => {
    expect(effectiveStatus(order, workOf('o1', []))).toBe('SCHEDULED')
    expect(effectiveStatus(order, workOf('o1', [item('EN_ROUTE')]))).toBe('EN_ROUTE')
    expect(effectiveStatus(order, workOf('o1', [item('EN_ROUTE'), item('START')]))).toBe('IN_PROGRESS')
  })
})

describe('trackedOrder', () => {
  const item = (type: SyncItem['type'], orderId: string): SyncItem => ({ clientId: type + orderId, type, orderId, payload: {}, deviceTime: '' })
  it('solo comparte la ubicación de la orden en camino o en ejecución', () => {
    const other = { ...order, id: 'o2' }
    expect(trackedOrder([order, other], [])).toBeNull()
    expect(trackedOrder([order, other], [item('EN_ROUTE', 'o2')])?.id).toBe('o2')
    expect(trackedOrder([{ ...order, status: 'FINALIZED' }], [item('START', 'o1')])).toBeNull()
  })
})

describe('foto de evidencia (cliente 2026-12-13: roedor muerto exige foto)', () => {
  it('cuenta la foto que espera envío y la que ya se subió', async () => {
    let online = false
    const { work } = setup({ uploadPhoto: async () => { if (!online) throw new OfflineError() } })
    expect(work.hasPhoto('o1', 's1')).toBe(false)
    await work.addPhoto('o1', 's1', 'file://a.jpg', 'image/jpeg')
    await settle()
    expect(work.hasPhoto('o1', 's1')).toBe(true) // sin señal: espera en el teléfono
    online = true
    await work.syncNow()
    expect(work.getState().photos).toHaveLength(0)
    expect(work.hasPhoto('o1', 's1')).toBe(true) // ya subida: sigue contando
    expect(work.hasPhoto('o1', 's2')).toBe(false)
    await work.addPhoto('o1', null, 'file://g.jpg', 'image/jpeg')
    await work.syncNow()
    expect(work.hasPhoto('o1', null)).toBe(true) // la foto general subida también cuenta para cerrar
  })
})
