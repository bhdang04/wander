import { describe, expect, it } from 'vitest'
import { seasonOf, tripTitle } from './season'

const TOKYO = 35.68
const SYDNEY = -33.87

describe('seasonOf', () => {
  it('maps every northern month', () => {
    const want = ['Winter', 'Winter', 'Spring', 'Spring', 'Spring', 'Summer', 'Summer', 'Summer', 'Fall', 'Fall', 'Fall', 'Winter']
    want.forEach((s, i) => expect(seasonOf(`2026-${String(i + 1).padStart(2, '0')}-15`, TOKYO)).toBe(s))
  })

  it('handles the Dec/Jan/Feb winter boundaries', () => {
    expect(seasonOf('2026-11-30', TOKYO)).toBe('Fall')
    expect(seasonOf('2026-12-01', TOKYO)).toBe('Winter')
    expect(seasonOf('2026-12-31', TOKYO)).toBe('Winter')
    expect(seasonOf('2027-01-01', TOKYO)).toBe('Winter')
    expect(seasonOf('2027-02-28', TOKYO)).toBe('Winter')
    expect(seasonOf('2028-02-29', TOKYO)).toBe('Winter')
    expect(seasonOf('2027-03-01', TOKYO)).toBe('Spring')
  })

  it('flips the southern hemisphere', () => {
    expect(seasonOf('2026-12-27', SYDNEY)).toBe('Summer')
    expect(seasonOf('2027-01-15', SYDNEY)).toBe('Summer')
    expect(seasonOf('2027-02-28', SYDNEY)).toBe('Summer')
    expect(seasonOf('2027-03-01', SYDNEY)).toBe('Fall')
    expect(seasonOf('2027-07-01', SYDNEY)).toBe('Winter')
    expect(seasonOf('2027-10-01', SYDNEY)).toBe('Spring')
  })

  it('treats the equator (lat 0) as northern', () => {
    expect(seasonOf('2026-12-27', 0)).toBe('Winter')
  })
})

describe('tripTitle', () => {
  it('builds city + season + start year', () => {
    expect(tripTitle('Tokyo', '2026-12-27', TOKYO)).toBe('Tokyo Winter 2026')
    expect(tripTitle('Sydney', '2026-12-27', SYDNEY)).toBe('Sydney Summer 2026')
  })
})
