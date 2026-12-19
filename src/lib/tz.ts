// São Paulo está em UTC-03:00 fixo desde o fim do horário de verão (2019).
export const SP_OFFSET_HOURS = -3
const SP_OFFSET_MS = SP_OFFSET_HOURS * 60 * 60 * 1000

// Converte "YYYY-MM-DD" + "HH:mm" (relógio de São Paulo) para o instante UTC equivalente.
export function spWallClockToUtc(date: string, time: string): Date {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  const [hh, mm] = time.split(':').map(Number) as [number, number]
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - SP_OFFSET_MS)
}

const timeFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

// "HH:mm" no relógio de São Paulo para um instante ISO.
export function formatSpTime(iso: string): string {
  return timeFormatter.format(new Date(iso))
}

const dateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

// "YYYY-MM-DD" do dia civil em São Paulo para um instante ISO.
export function formatSpDate(iso: string): string {
  return dateFormatter.format(new Date(iso))
}


// "YYYY-MM-DDTHH:mm:ss" no relógio de São Paulo (sem offset), para o FullCalendar desenhar no horário certo.
export function spIsoLocal(iso: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso))
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}:${get('second')}`
}

// Duração em horas: 150 -> "2 h 30 min", 120 -> "2 h", 30 -> "30 min".
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${String(m)} min`
  if (m === 0) return `${String(h)} h`
  return `${String(h)} h ${String(m)} min`
}
