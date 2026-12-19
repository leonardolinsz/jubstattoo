export interface Interval {
  id?: string
  startsAt: Date
  endsAt: Date
}

// Sobreposição estrita: contíguos (14h-16h e 16h-18h) NÃO conflitam.
export function overlaps(a: Interval, b: Interval): boolean {
  return a.startsAt.getTime() < b.endsAt.getTime() && a.endsAt.getTime() > b.startsAt.getTime()
}

// Retorna o primeiro existente que conflita com o candidato, ignorando o próprio registro na edição.
export function findConflict<T extends Interval>(
  candidate: Interval,
  existing: readonly T[],
): T | undefined {
  return existing.find((e) => e.id !== candidate.id && overlaps(candidate, e))
}
