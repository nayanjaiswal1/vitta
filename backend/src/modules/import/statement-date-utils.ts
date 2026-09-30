/**
 * Many Indian bank statements print transaction dates without a year (e.g. "01/12" or
 * "01-Dec") because the year is only stated once, in the statement period header. This
 * infers the year for each row from the sequence's sort direction (statements are printed
 * either oldest-first or newest-first, never mixed) rather than guessing per-row.
 */

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

const YEARLESS_NUMERIC = /^(\d{1,2})[\/\-](\d{1,2})$/;
const YEARLESS_TEXT = /^(\d{1,2})[\s\-](\w{3,})$/i;

export interface DayMonth {
  day: number;
  month: number;
}

/** Returns the {day, month} for a yearless date token, or null if it's not one of those formats. */
export function parseYearlessDate(token: string): DayMonth | null {
  const trimmed = token.trim();

  const numeric = trimmed.match(YEARLESS_NUMERIC);
  if (numeric) {
    const a = parseInt(numeric[1], 10);
    const b = parseInt(numeric[2], 10);
    // Ambiguous DD/MM vs MM/DD: if either exceeds 12 it must be the day.
    if (a > 12) return { day: a, month: b };
    if (b > 12) return { day: b, month: a };
    return { day: a, month: b }; // both <=12: assume DD/MM (India/UK/EU convention)
  }

  const text = trimmed.match(YEARLESS_TEXT);
  if (text) {
    const month = MONTH_MAP[text[2].toLowerCase().slice(0, 3)];
    if (month) return { day: parseInt(text[1], 10), month };
  }

  return null;
}

/**
 * Infers a year for each entry in `dates` (same order as they appear in the statement), given
 * a starting year to seed the walk. Detects whether the statement is printed oldest-first or
 * newest-first from the first 20 unique day/month pairs, then increments/decrements the running
 * year each time the sequence would otherwise go backward/forward against that direction.
 */
export function inferYears(dates: DayMonth[], seedYear: number): number[] {
  if (dates.length === 0) return [];

  const ordinal = (d: DayMonth) => d.month * 31 + d.day;

  const uniqueOrdinals: number[] = [];
  const seen = new Set<number>();
  for (const d of dates) {
    const o = ordinal(d);
    if (!seen.has(o)) {
      seen.add(o);
      uniqueOrdinals.push(o);
    }
    if (uniqueOrdinals.length >= 20) break;
  }

  let ascending = true;
  if (uniqueOrdinals.length > 1) {
    let ascVotes = 0;
    let descVotes = 0;
    for (let i = 1; i < uniqueOrdinals.length; i++) {
      if (uniqueOrdinals[i] > uniqueOrdinals[i - 1]) ascVotes++;
      else if (uniqueOrdinals[i] < uniqueOrdinals[i - 1]) descVotes++;
    }
    ascending = ascVotes >= descVotes;
  }

  const years: number[] = [];
  let year = seedYear;
  let prevOrdinal: number | null = null;

  for (const d of dates) {
    const o = ordinal(d);
    if (prevOrdinal !== null) {
      if (ascending && o < prevOrdinal) year += 1;
      else if (!ascending && o > prevOrdinal) year -= 1;
    }
    years.push(year);
    prevOrdinal = o;
  }

  return years;
}
