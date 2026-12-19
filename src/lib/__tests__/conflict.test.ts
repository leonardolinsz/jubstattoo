import { describe, expect, it } from 'vitest'
import { findConflict, overlaps, type Interval } from '../conflict'
import { spWallClockToUtc } from '../tz'

const at = (h: number, m = 0): Date => new Date(Date.UTC(2026, 5, 10, h + 3, m))
const iv = (startH: number, endH: number, id?: string): Interval & { id?: string } => ({
  startsAt: at(startH),
  endsAt: at(endH),
  ...(id ? { id } : {}),
})

describe('overlaps', () => {
  it('detecta intervalos iguais', () => {
    expect(overlaps(iv(14, 16), iv(14, 16))).toBe(true)
  })
  it('detecta sobreposição parcial no início do existente', () => {
    expect(overlaps(iv(13, 15), iv(14, 16))).toBe(true)
  })
  it('detecta sobreposição parcial no fim do existente', () => {
    expect(overlaps(iv(15, 17), iv(14, 16))).toBe(true)
  })
  it('detecta quando o novo contém o existente', () => {
    expect(overlaps(iv(13, 18), iv(14, 16))).toBe(true)
  })
  it('detecta quando o novo está contido no existente', () => {
    expect(overlaps(iv(14.5, 15.5), iv(14, 16))).toBe(true)
  })
  it('NÃO conflita quando é contíguo (14h-16h e 16h-18h)', () => {
    expect(overlaps(iv(16, 18), iv(14, 16))).toBe(false)
    expect(overlaps(iv(12, 14), iv(14, 16))).toBe(false)
  })
  it('NÃO conflita quando não há interseção', () => {
    expect(overlaps(iv(18, 19), iv(14, 16))).toBe(false)
  })
  it('trata atendimento que cruza a meia-noite', () => {
    const noturno = { startsAt: at(23), endsAt: new Date(at(23).getTime() + 2 * 3600_000) }
    const madrugada = { startsAt: new Date(at(0, 30).getTime() + 24 * 3600_000), endsAt: new Date(at(1).getTime() + 24 * 3600_000) }
    expect(overlaps(madrugada, noturno)).toBe(true)
    const depois = { startsAt: new Date(at(1).getTime() + 24 * 3600_000), endsAt: new Date(at(2).getTime() + 24 * 3600_000) }
    expect(overlaps(depois, noturno)).toBe(false)
  })
})

describe('findConflict', () => {
  it('ignora o próprio registro ao editar', () => {
    const existing = [{ ...iv(14, 16, 'a') }]
    expect(findConflict({ ...iv(14, 16), id: 'a' }, existing)).toBeUndefined()
  })
  it('acusa conflito com outro registro mesmo quando o próprio existe na lista', () => {
    const existing = [{ ...iv(14, 16, 'a') }, { ...iv(15, 17, 'b') }]
    expect(findConflict({ ...iv(14, 16), id: 'a' }, existing)?.id).toBe('b')
  })
  it('retorna o agendamento com o qual conflita', () => {
    const existing = [{ ...iv(9, 11, 'x') }, { ...iv(14, 16, 'y') }]
    expect(findConflict(iv(15, 15.5), existing)?.id).toBe('y')
  })
})

describe('spWallClockToUtc', () => {
  it('converte horário de São Paulo para UTC (UTC-3)', () => {
    expect(spWallClockToUtc('2026-06-10', '14:00').toISOString()).toBe('2026-06-10T17:00:00.000Z')
  })
  it('vira o dia ao cruzar a meia-noite', () => {
    expect(spWallClockToUtc('2026-06-10', '23:00').toISOString()).toBe('2026-06-11T02:00:00.000Z')
  })
})
