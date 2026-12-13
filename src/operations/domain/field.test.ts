import { consumedPct, inspectionDefaults, rangeOf, totalCaptures } from './field'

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
