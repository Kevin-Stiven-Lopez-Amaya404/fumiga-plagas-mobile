import { consumedPct, evidenceRequired, inspectionDefaults, rangeOf, totalCaptures, whatsappUrl } from './field'

describe('inspección como los formatos en papel (FMP-SST-F-034 y F-036)', () => {
  it('el cebo precarga la lectura anterior y la lámpara arranca en 0 por especie', () => {
    const ec = inspectionDefaults('EC', { stationId: 's1', baitInitialG: 5, rodenticide: 'Brodifacoum', rodenticideSince: '2026-11-15' })
    expect(ec).toMatchObject({ baitInitialG: 5, baitFinalG: 5, rodenticide: 'Brodifacoum', rodenticideSince: '2026-11-15', evidence: 'NONE' })
    expect(inspectionDefaults('EC').baitInitialG).toBe(0) // primera visita: el técnico lo escribe
    expect(inspectionDefaults('UV')).toMatchObject({ flies: 0, midges: 0, unitCleaned: false, lampStatus: 'OK' })
  })

  it('el % de consumo y el rango salen solos', () => {
    expect(consumedPct(5, 2)).toBe(60)
    expect(consumedPct(5, 5.4)).toBe(0) // humedad: no da negativo
    expect(rangeOf(158)).toBe('100+')
    expect(rangeOf(25)).toBe('1-25')
    expect(rangeOf(0)).toBe('0')
  })

  it('roedor vivo o muerto cuenta como captura; en lámparas se suman las especies', () => {
    expect(totalCaptures('EC', { evidence: 'DEAD' })).toBe(1)
    expect(totalCaptures('EC', { evidence: 'TRACES' })).toBe(0)
    expect(totalCaptures('UV', { flies: 150, moths: 8, midges: 2 })).toBe(160)
  })
})

describe('encuesta por WhatsApp (cliente 2026-12-12)', () => {
  it('arma el enlace wa.me con el celular colombiano y el texto', () => {
    expect(whatsappUrl('300 123 4567', 'Hola y gracias')).toBe('https://wa.me/573001234567?text=Hola%20y%20gracias')
    expect(whatsappUrl('+57 300-123-4567', 'x')).toBe('https://wa.me/573001234567?text=x')
    expect(whatsappUrl(null, 'x')).toBe('https://wa.me/?text=x') // sin número: elige el chat
  })
})

describe('evidenceRequired (cliente 2026-12-13)', () => {
  it('pide foto ante roedor muerto, estación dañada, lámpara dañada, brecha u obstrucción', () => {
    expect(evidenceRequired('EC', { evidence: 'DEAD', stationStatus: 'GOOD' })).toBe('Roedor muerto')
    expect(evidenceRequired('EC', { evidence: 'NONE', stationStatus: 'DAMAGED' })).toBe('Estación dañada')
    expect(evidenceRequired('UV', { lampStatus: 'TUBE_BROKEN' })).toBe('Lámpara dañada')
    expect(evidenceRequired('TP', { structuralBreach: true })).toBe('Brecha estructural')
    expect(evidenceRequired('EC', { evidence: 'NONE', stationStatus: 'GOOD' }, 'Estación obstruida')).toBe('Estación obstruida')
  })
  it('no la pide en una estación sin novedad', () => {
    expect(evidenceRequired('EC', { evidence: 'TRACES', stationStatus: 'GOOD' })).toBeNull()
    expect(evidenceRequired('UV', { lampStatus: 'OK' })).toBeNull()
  })
})
