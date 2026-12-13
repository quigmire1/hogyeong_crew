import assert from 'node:assert/strict';
import { getKoreanSeason } from '../utils/season.ts';

for (const [date, expected] of [
  ['2026-02-28T14:59:59Z', 'winter'],
  ['2026-02-28T15:00:00Z', 'spring'],
  ['2026-05-31T15:00:00Z', 'summer'],
  ['2026-08-31T15:00:00Z', 'autumn'],
  ['2026-11-30T15:00:00Z', 'winter'],
]) assert.equal(getKoreanSeason(new Date(date)), expected, date);

console.log('Korean seasonal boundaries passed');
