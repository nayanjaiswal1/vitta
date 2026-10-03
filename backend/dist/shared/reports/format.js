"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.humanizeKey = humanizeKey;
exports.reportValueKind = reportValueKind;
exports.formatReportValue = formatReportValue;
exports.pickReportChart = pickReportChart;
const COUNT_KEY = /count|entries|groups|holdings|over$|score|transactions$/i;
const PERCENT_KEY = /percent|percentage|rate|margin|change/i;
function humanizeKey(key) {
    const words = key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
}
function reportValueKind(key, value) {
    if (typeof value === 'number') {
        if (PERCENT_KEY.test(key))
            return 'percent';
        if (COUNT_KEY.test(key))
            return 'count';
        return 'money';
    }
    if (typeof value === 'string' && /^\d{4}-\d{2}$/.test(value))
        return 'month';
    if (value instanceof Date ||
        key === 'date' ||
        (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value))) {
        return 'date';
    }
    return 'text';
}
const DATE_OPTS = { day: 'numeric', month: 'short', year: 'numeric' };
function formatReportValue(key, value, formatMoney, locale) {
    if (value === null || value === undefined || value === '')
        return '—';
    switch (reportValueKind(key, value)) {
        case 'percent':
            return `${value.toFixed(1)}%`;
        case 'count':
            return Math.round(value).toLocaleString(locale);
        case 'money':
            return formatMoney(value);
        case 'date':
            return new Date(value).toLocaleDateString(locale, DATE_OPTS);
        case 'month':
            return new Date(`${value}-01T00:00:00`).toLocaleDateString(locale, {
                month: 'short',
                year: 'numeric',
            });
        default: {
            const text = String(value).replace(/_/g, ' ');
            return text.charAt(0).toUpperCase() + text.slice(1);
        }
    }
}
const PAIRED_SERIES = [
    ['income', 'expenses'],
    ['thisYear', 'lastYear'],
    ['limit', 'spent'],
    ['investedAmount', 'currentValue'],
];
const MAX_BARS = 8;
const MAX_PERIODS = 12;
function pickReportChart(rows) {
    const first = rows[0];
    if (!first || 'date' in first)
        return null;
    const keys = Object.keys(first).filter((k) => k !== 'id' && k !== 'section');
    const label = keys.find((k) => ['text', 'month'].includes(reportValueKind(k, first[k])));
    if (!label)
        return null;
    const pair = PAIRED_SERIES.find(([a, b]) => typeof first[a] === 'number' && typeof first[b] === 'number');
    if (pair) {
        return { label, series: pair, ranked: false, rows: rows.slice(-MAX_PERIODS) };
    }
    const value = keys.find((k) => reportValueKind(k, first[k]) === 'money');
    if (!value)
        return null;
    const ranked = rows
        .filter((r) => typeof r[value] === 'number' && r[value] !== 0)
        .sort((a, b) => Math.abs(b[value]) - Math.abs(a[value]))
        .slice(0, MAX_BARS);
    return ranked.length > 1 ? { label, series: [value], ranked: true, rows: ranked } : null;
}
