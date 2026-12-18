import { describe, expect, it } from 'vitest'
import { isTimeZone, toInstant, toWall } from '@/modules/planning/time'

const iso = (...args: Parameters<typeof toInstant>) => toInstant(...args)?.toISOString()

describe('hora local e instante', () => {
  it('cada fuso chega ao instante certo, e volta', () => {
    expect(iso('2027-01-10', '20:00', 'America/Sao_Paulo')).toBe('2027-01-10T23:00:00.000Z')
    expect(iso('2027-01-10', '23:30', 'Asia/Kathmandu')).toBe('2027-01-10T17:45:00.000Z')
    expect(iso('2027-01-01', '00:15', 'Pacific/Kiritimati')).toBe('2026-12-31T10:15:00.000Z')
    for (const zone of ['America/Sao_Paulo', 'Europe/Lisbon', 'Pacific/Kiritimati', 'UTC'])
      expect(toWall(toInstant('2027-07-01', '00:05', zone)!, zone)).toEqual({
        date: '2027-07-01',
        time: '00:05',
      })
  })

  it('no horário de verão, recusa a hora que não existe e usa a primeira da repetida', () => {
    // Nova York adianta às 2h de 14/03/2027 e atrasa às 2h de 07/11/2027.
    expect(toInstant('2027-03-14', '02:30', 'America/New_York')).toBeNull()
    expect(iso('2027-03-14', '01:59', 'America/New_York')).toBe('2027-03-14T06:59:00.000Z')
    expect(iso('2027-03-14', '03:00', 'America/New_York')).toBe('2027-03-14T07:00:00.000Z')
    expect(iso('2027-11-07', '01:30', 'America/New_York')).toBe('2027-11-07T05:30:00.000Z')
    expect(iso('2027-11-07', '02:00', 'America/New_York')).toBe('2027-11-07T07:00:00.000Z')
  })

  it('reconhece fusos', () => {
    expect(isTimeZone('America/Manaus')).toBe(true)
    expect(isTimeZone('Marte/Olimpo')).toBe(false)
  })
})
