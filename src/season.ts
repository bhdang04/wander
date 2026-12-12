export type Season = 'Winter' | 'Spring' | 'Summer' | 'Fall'

// Index = month - 1 (Dec-Feb Winter, Mar-May Spring, Jun-Aug Summer, Sep-Nov Fall).
const NORTH: Season[] = ['Winter', 'Winter', 'Spring', 'Spring', 'Spring', 'Summer', 'Summer', 'Summer', 'Fall', 'Fall', 'Fall', 'Winter']
const FLIP: Record<Season, Season> = { Winter: 'Summer', Summer: 'Winter', Spring: 'Fall', Fall: 'Spring' }

// startDate is 'YYYY-MM-DD' from <input type="date">; read the month as text so time zones can't shift it.
export function seasonOf(startDate: string, lat: number): Season {
  const season = NORTH[Number(startDate.slice(5, 7)) - 1]
  return lat < 0 ? FLIP[season] : season
}

export const tripTitle = (city: string, startDate: string, lat: number) =>
  `${city} ${seasonOf(startDate, lat)} ${startDate.slice(0, 4)}`
