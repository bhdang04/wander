import type { Entry } from './entries'

const norm = (s: string) => s.trim().toLowerCase()

// Rule-based recap of one city's entries across all its trips. No AI.
export function lastTime(entries: Entry[]) {
  const beenNames = new Set(entries.filter((e) => e.status === 'been').map((e) => norm(e.name)))
  return {
    loved: entries
      .filter((e) => e.status === 'been' && e.type !== 'note' && (e.rating ?? 0) >= 4)
      .sort((a, b) => b.rating! - a.rating!),
    // Matched by name: a Want-to-go place you later logged as Been (on any trip here) drops off.
    stillWant: entries.filter((e) => e.status === 'want' && !beenNames.has(norm(e.name))),
    notes: entries.filter((e) => e.type === 'note'),
  }
}
