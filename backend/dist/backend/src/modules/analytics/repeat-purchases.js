"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.itemKey = void 0;
exports.buildRepeatPurchases = buildRepeatPurchases;
const SOON_DAYS = 7;
const HISTORY_SIZE = 6;
const DAY = 86_400_000;
const round2 = (n) => Math.round(n * 100) / 100;
const day = (iso) => Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY);
const isoOf = (days) => new Date(days * DAY).toISOString().slice(0, 10);
const itemKey = (description) => description
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
exports.itemKey = itemKey;
const median = (values) => {
    const sorted = [...values].sort((a, b) => a - b);
    const mid = sorted.length >> 1;
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const mostCommon = (values) => {
    const counts = new Map();
    for (const v of values)
        if (v)
            counts.set(v, (counts.get(v) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};
function buildRepeatPurchases(lines, today) {
    const byItem = new Map();
    for (const line of lines) {
        const key = (0, exports.itemKey)(line.description);
        if (!key)
            continue;
        byItem.set(key, [...(byItem.get(key) ?? []), line]);
    }
    const items = [];
    for (const [key, group] of byItem) {
        const perDay = new Map();
        for (const l of group) {
            const d = perDay.get(l.date) ?? { spend: 0, qty: 0, merchant: l.merchant };
            d.spend += l.amount;
            d.qty += l.quantity || 1;
            perDay.set(l.date, d);
        }
        if (perDay.size < 2)
            continue;
        const dates = [...perDay.keys()].sort().reverse();
        const history = dates.map((date) => {
            const d = perDay.get(date);
            return { date, unitPrice: round2(d.spend / d.qty), merchant: d.merchant };
        });
        const gaps = dates.slice(0, -1).map((d, i) => day(d) - day(dates[i + 1]));
        const everyDays = Math.max(1, Math.round(median(gaps)));
        const nextDay = day(dates[0]) + everyDays;
        const daysUntil = nextDay - day(today);
        const earlier = history.slice(1).map((h) => h.unitPrice);
        const earlierAvg = earlier.reduce((a, b) => a + b, 0) / earlier.length;
        const newest = group.filter((l) => l.date === dates[0]).at(-1);
        items.push({
            key,
            name: newest.description.trim(),
            merchant: mostCommon(group.map((l) => l.merchant)),
            timesBought: dates.length,
            firstDate: dates.at(-1),
            lastDate: dates[0],
            everyDays,
            nextDate: isoOf(nextDay),
            daysUntil,
            status: daysUntil < 0 ? 'overdue' : daysUntil <= SOON_DAYS ? 'soon' : 'later',
            lastPrice: history[0].unitPrice,
            avgPrice: round2(history.reduce((a, h) => a + h.unitPrice, 0) / history.length),
            priceChangePct: earlierAvg > 0 ? round2(((history[0].unitPrice - earlierAvg) / earlierAvg) * 100) : 0,
            history: history.slice(0, HISTORY_SIZE),
        });
    }
    return items.sort((a, b) => a.daysUntil - b.daysUntil || b.timesBought - a.timesBought);
}
