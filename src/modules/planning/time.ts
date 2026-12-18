const DAY = 24 * 60 * 60 * 1000

/** O relógio de parede de um fuso naquele instante, escrito como se fosse UTC. */
function wallAt(instant: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(instant)
  const of = (type: string) => Number(parts.find((part) => part.type === type)!.value)
  return Date.UTC(of('year'), of('month') - 1, of('day'), of('hour'), of('minute'), of('second'))
}

export function isTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone })
    return true
  } catch {
    return false
  }
}

/**
 * Data e hora locais viram um instante. Na virada do horário de verão, uma hora que não existe
 * devolve `null`, e uma que acontece duas vezes vale a primeira.
 */
export function toInstant(date: string, time: string, timeZone: string) {
  const wall = Date.parse(`${date}T${time}:00Z`)
  const found = [wall - DAY, wall + DAY]
    // A diferença para UTC antes e depois de uma possível virada.
    .map((near) => wall - (wallAt(near, timeZone) - near))
    .filter((instant) => wallAt(instant, timeZone) === wall)
  return found.length ? new Date(Math.min(...found)) : null
}

/** O caminho de volta, para os campos do formulário. */
export function toWall(instant: Date, timeZone: string) {
  const [date, time] = new Date(wallAt(Math.floor(instant.getTime() / 1000) * 1000, timeZone))
    .toISOString()
    .split('T') as [string, string]
  return { date, time: time.slice(0, 5) }
}
