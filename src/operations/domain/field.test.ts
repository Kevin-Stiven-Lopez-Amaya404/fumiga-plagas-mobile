import { inspectionDefaults, totalCaptures, whatsappUrl } from './field'

describe('inspección (cliente 2026-12-12)', () => {
  it('la lámpara UV arranca en rango 0 y el cebo sin evidencia', () => {
    expect(inspectionDefaults('UV')).toEqual({ catchRange: '0', lampStatus: 'OK', structuralBreach: false })
    expect(inspectionDefaults('EC').evidence).toBe('NONE')
  })

  it('roedor vivo o muerto cuenta como captura; rastros no', () => {
    expect(totalCaptures('EC', { evidence: 'DEAD' })).toBe(1)
    expect(totalCaptures('EC', { evidence: 'TRACES' })).toBe(0)
    expect(totalCaptures('UV', { catchRange: '26-50' })).toBe(1)
    expect(totalCaptures('UV', { flies: 3, moths: 2 })).toBe(5) // registro de una app vieja
  })
})

describe('encuesta por WhatsApp (cliente 2026-12-12)', () => {
  it('arma el enlace wa.me con el celular colombiano y el texto', () => {
    expect(whatsappUrl('300 123 4567', 'Hola y gracias')).toBe('https://wa.me/573001234567?text=Hola%20y%20gracias')
    expect(whatsappUrl('+57 300-123-4567', 'x')).toBe('https://wa.me/573001234567?text=x')
    expect(whatsappUrl(null, 'x')).toBe('https://wa.me/?text=x') // sin número: elige el chat
  })
})
