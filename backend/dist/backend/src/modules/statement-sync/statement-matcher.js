"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MATCH_WINDOW_DAYS = void 0;
exports.matchStatement = matchStatement;
exports.dayNumber = dayNumber;
exports.descriptionSimilarity = descriptionSimilarity;
exports.MATCH_WINDOW_DAYS = 3;
const DAY_MS = 86_400_000;
function matchStatement(statement, app) {
    const byDay = new Map();
    for (const a of app) {
        const day = dayNumber(a.date);
        byDay.set(day, [...(byDay.get(day) ?? []), a]);
    }
    const candidates = [];
    statement.forEach((tx, s) => {
        const day = dayNumber(tx.date);
        const tokens = tokenize(tx.description);
        for (let offset = -exports.MATCH_WINDOW_DAYS; offset <= exports.MATCH_WINDOW_DAYS; offset++) {
            for (const a of byDay.get(day + offset) ?? []) {
                const refMatch = !!tx.referenceNumber && !!a.referenceNumber && tx.referenceNumber === a.referenceNumber;
                const amountMatch = Math.abs(tx.amount - a.amount) < 0.005;
                const similarity = overlap(tokens, tokenize(a.description));
                const dayGap = Math.abs(offset);
                if (!refMatch && !amountMatch && !(dayGap <= 2 && similarity >= 0.5))
                    continue;
                const directionScore = a.type === tx.type ? 10 : -10;
                candidates.push({
                    s,
                    a,
                    score: (refMatch ? 100 : 0) +
                        (amountMatch ? 50 : 0) +
                        similarity * 20 +
                        directionScore -
                        dayGap * 5,
                });
            }
        }
    });
    candidates.sort((x, y) => y.score - x.score);
    const matchOf = new Map();
    const claimed = new Set();
    for (const c of candidates) {
        if (matchOf.has(c.s) || claimed.has(c.a.id))
            continue;
        matchOf.set(c.s, c.a);
        claimed.add(c.a.id);
    }
    const days = statement.map((tx) => tx.date).sort();
    const [first, last] = [days[0], days[days.length - 1]];
    return {
        lines: statement.map((tx, s) => ({ tx, match: matchOf.get(s) ?? null })),
        onlyInApp: app.filter((a) => !claimed.has(a.id) && !a.fromStatement && a.date >= first && a.date <= last),
    };
}
function dayNumber(isoDay) {
    return Math.round(Date.parse(`${isoDay}T00:00:00Z`) / DAY_MS);
}
function descriptionSimilarity(a, b) {
    return overlap(tokenize(a), tokenize(b));
}
function tokenize(text) {
    return new Set(text.toLowerCase().match(/[a-z]{3,}/g) ?? []);
}
function overlap(a, b) {
    if (!a.size || !b.size)
        return 0;
    let shared = 0;
    for (const t of a)
        if (b.has(t))
            shared++;
    return shared / Math.min(a.size, b.size);
}
