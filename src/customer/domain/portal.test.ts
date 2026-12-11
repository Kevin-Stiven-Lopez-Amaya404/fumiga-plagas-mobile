import { daysToExpire, nextVisit, rescheduleRequest, sitesOf, whatsappNumber, type ServiceOrder } from './portal'

const order = (id: string, date: string, status: ServiceOrder['status'], siteId = 's1', siteName = 'Bodega 42') => ({
  id, code: id, date, slotStart: '09:00:00', slotEnd: '11:00:00', status, serviceType: 'MIP', customerId: 'c', siteId, technicianId: null,
  site: { customerName: 'E', siteName, siteAddress: '', contactName: null, contactPhone: null }, scope: [], plannedProducts: [],
}) as ServiceOrder

describe('portal del cliente (HU-CLI-001/004)', () => {
  it('la próxima visita es la más cercana desde hoy que aún no se hace', () => {
    const list = [order('a', '2026-11-28', 'SCHEDULED'), order('b', '2026-12-10', 'SCHEDULED'), order('c', '2026-12-01', 'SCHEDULED'), order('d', '2026-11-29', 'FINALIZED')]
    expect(nextVisit(list, '2026-11-29')?.id).toBe('c')
    expect(nextVisit([order('x', '2026-11-29', 'FINALIZED')], '2026-11-29')).toBeNull()
  })

  it('las sedes salen de sus servicios, sin repetir', () => {
    expect(sitesOf([order('a', '2026-11-01', 'FINALIZED'), order('b', '2026-11-02', 'FINALIZED'), order('c', '2026-11-03', 'SCHEDULED', 's2', 'Sede Norte')]))
      .toEqual([{ id: 's1', name: 'Bodega 42' }, { id: 's2', name: 'Sede Norte' }])
  })
})

describe('daysToExpire (RN-DOC-07)', () => {
  it('cuenta los días que faltan', () => {
    expect(daysToExpire({ validUntil: '2026-12-29' } as Parameters<typeof daysToExpire>[0], '2026-11-29')).toBe(30)
  })
})

describe('whatsappNumber', () => {
  it('agrega el 57 a un celular colombiano y quita espacios', () => {
    expect(whatsappNumber('317 703 2257')).toBe('573177032257')
    expect(whatsappNumber('+57 317 703 2257')).toBe('573177032257')
  })
})

describe('Modificar fecha (Stitch "Mis servicios")', () => {
  it('arma la solicitud con la fecha actual, la propuesta y el motivo', () => {
    const r = rescheduleRequest(order('OS-2026-129', '2026-12-15', 'SCHEDULED', 's9'), ' jueves 18 en la tarde ', ' inventario ')
    expect(r).toEqual({
      siteId: 's9', urgent: false, title: 'Cambio de fecha OS-2026-129',
      description: 'Fecha programada: 2026-12-15 09:00. Fecha que propone el cliente: jueves 18 en la tarde. Motivo: inventario.',
    })
    expect(rescheduleRequest(order('x', '2026-12-15', 'SCHEDULED'), 'lunes', '').description).not.toContain('Motivo')
  })
})
