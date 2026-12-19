import { describe, expect, it } from 'vitest'
import { LOGIN_MAX_FAILURES, LOGIN_WINDOW_MINUTES, shouldBlockLogin } from '../rateLimit'
import { isExclusionViolation, computeInterval } from '../appointments'

describe('rate limit de login', () => {
  it('libera até 4 falhas e bloqueia na 5ª', () => {
    expect(LOGIN_MAX_FAILURES).toBe(5)
    expect(LOGIN_WINDOW_MINUTES).toBe(15)
    expect(shouldBlockLogin(0)).toBe(false)
    expect(shouldBlockLogin(4)).toBe(false)
    expect(shouldBlockLogin(5)).toBe(true)
    expect(shouldBlockLogin(9)).toBe(true)
  })
})

describe('erro de exclusão do Postgres', () => {
  it('identifica o código 23P01 (sobreposição)', () => {
    expect(isExclusionViolation({ code: '23P01' })).toBe(true)
    expect(isExclusionViolation({ code: '23505' })).toBe(false)
    expect(isExclusionViolation(new Error('x'))).toBe(false)
  })
})

describe('computeInterval', () => {
  it('ends_at = starts_at + duração', () => {
    const { start, end } = computeInterval({
      date: '2026-06-10',
      time: '14:00',
      durationMinutes: 150,
      clientName: 'Ana',
      clientPhone: '11952899397',
      confirmPastDate: false,
    })
    expect(end.getTime() - start.getTime()).toBe(150 * 60_000)
  })
})
