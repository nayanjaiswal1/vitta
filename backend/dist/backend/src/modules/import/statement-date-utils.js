"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseYearlessDate = parseYearlessDate;
exports.inferYears = inferYears;
const MONTH_MAP = {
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
function parseYearlessDate(token) {
    const trimmed = token.trim();
    const numeric = trimmed.match(YEARLESS_NUMERIC);
    if (numeric) {
        const a = parseInt(numeric[1], 10);
        const b = parseInt(numeric[2], 10);
        if (a > 12)
            return { day: a, month: b };
        if (b > 12)
            return { day: b, month: a };
        return { day: a, month: b };
    }
    const text = trimmed.match(YEARLESS_TEXT);
    if (text) {
        const month = MONTH_MAP[text[2].toLowerCase().slice(0, 3)];
        if (month)
            return { day: parseInt(text[1], 10), month };
    }
    return null;
}
function inferYears(dates, seedYear) {
    if (dates.length === 0)
        return [];
    const ordinal = (d) => d.month * 31 + d.day;
    const uniqueOrdinals = [];
    const seen = new Set();
    for (const d of dates) {
        const o = ordinal(d);
        if (!seen.has(o)) {
            seen.add(o);
            uniqueOrdinals.push(o);
        }
        if (uniqueOrdinals.length >= 20)
            break;
    }
    let ascending = true;
    if (uniqueOrdinals.length > 1) {
        let ascVotes = 0;
        let descVotes = 0;
        for (let i = 1; i < uniqueOrdinals.length; i++) {
            if (uniqueOrdinals[i] > uniqueOrdinals[i - 1])
                ascVotes++;
            else if (uniqueOrdinals[i] < uniqueOrdinals[i - 1])
                descVotes++;
        }
        ascending = ascVotes >= descVotes;
    }
    const years = [];
    let year = seedYear;
    let prevOrdinal = null;
    for (const d of dates) {
        const o = ordinal(d);
        if (prevOrdinal !== null) {
            if (ascending && o < prevOrdinal)
                year += 1;
            else if (!ascending && o > prevOrdinal)
                year -= 1;
        }
        years.push(year);
        prevOrdinal = o;
    }
    return years;
}
//# sourceMappingURL=statement-date-utils.js.map