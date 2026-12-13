export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

// ponytail: a fixed Korean calendar month is enough; no scheduler or remote flag.
export function getKoreanSeason(date = new Date()): Season {
  const month = new Date(date.getTime() + 9 * 60 * 60 * 1000).getUTCMonth() + 1;
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}
