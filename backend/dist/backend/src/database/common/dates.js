"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toDateOnlyString = toDateOnlyString;
exports.parseDateOnlyString = parseDateOnlyString;
function toDateOnlyString(date = new Date()) {
    return date.toISOString().split('T')[0];
}
function parseDateOnlyString(value) {
    if (!value)
        return undefined;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}
