"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.round2 = exports.CHARGES_LINE = exports.MAX_LINE_ITEMS = void 0;
exports.buildLineItems = buildLineItems;
exports.fitLineItemsToTotal = fitLineItemsToTotal;
exports.readLineItems = readLineItems;
exports.itemCategoryNames = itemCategoryNames;
const typeorm_1 = require("typeorm");
const entities_1 = require("../../database/entities");
exports.MAX_LINE_ITEMS = 200;
exports.CHARGES_LINE = 'Tax & other charges';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const round2 = (n) => Math.round(n * 100) / 100;
exports.round2 = round2;
const normalizeName = (name) => name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '');
async function buildLineItems(manager, userId, raw, total) {
    const items = readLineItems(raw);
    if (!items.length)
        return [];
    const categoryIds = await resolveCategoryNames(manager, userId, items.map((i) => i.category));
    const resolved = items.map(({ category, categoryId, ...rest }) => {
        const id = categoryId || (category ? categoryIds.get(normalizeName(category)) : undefined);
        return { ...rest, ...(id && { categoryId: id }) };
    });
    return fitLineItemsToTotal(resolved, total);
}
function fitLineItemsToTotal(items, total) {
    const target = (0, exports.round2)(total);
    if (!items.length || !(target > 0))
        return [];
    const sum = (0, exports.round2)(items.reduce((s, i) => s + i.amount, 0));
    if (Math.abs(sum - target) < 0.005)
        return items;
    if (sum < target)
        return [...items, { description: exports.CHARGES_LINE, amount: (0, exports.round2)(target - sum) }];
    const scaled = items.map((i) => ({ ...i, amount: (0, exports.round2)((i.amount * target) / sum) }));
    const largest = scaled.reduce((a, b) => (b.amount > a.amount ? b : a));
    largest.amount = (0, exports.round2)(largest.amount + target - scaled.reduce((s, i) => s + i.amount, 0));
    return scaled.filter((i) => i.amount >= 0.01);
}
function readLineItems(raw) {
    if (!Array.isArray(raw))
        return [];
    return raw.slice(0, exports.MAX_LINE_ITEMS).flatMap((item, index) => {
        if (!item || typeof item !== 'object')
            return [];
        const i = item;
        const amount = Math.abs(Number(i.amount ?? i.price ?? i.total));
        if (!Number.isFinite(amount) || amount < 0.01)
            return [];
        const quantity = Number(i.quantity ?? i.qty);
        const name = i.category ?? i.categoryName;
        const category = typeof name === 'string' ? name.trim().slice(0, 120) : '';
        return [
            {
                description: String(i.description ?? i.name ?? '')
                    .trim()
                    .slice(0, 500) || `Item ${index + 1}`,
                amount: (0, exports.round2)(amount),
                ...(Number.isFinite(quantity) && quantity > 0 && { quantity }),
                ...(typeof i.categoryId === 'string' &&
                    UUID_RE.test(i.categoryId) && {
                    categoryId: i.categoryId,
                }),
                ...(category && { category }),
            },
        ];
    });
}
async function resolveCategoryNames(manager, userId, names) {
    const wanted = new Set(names.filter((n) => !!n).map(normalizeName));
    const ids = new Map();
    if (!wanted.size)
        return ids;
    const categories = await usableCategories(manager, userId);
    for (const c of [...categories].sort((a, b) => Number(!!a.userId) - Number(!!b.userId))) {
        const key = normalizeName(c.name);
        if (wanted.has(key))
            ids.set(key, c.id);
    }
    return ids;
}
async function itemCategoryNames(manager, userId) {
    const categories = await usableCategories(manager, userId);
    return [...new Set(categories.map((c) => c.name))].sort((a, b) => a.localeCompare(b));
}
function usableCategories(manager, userId) {
    return manager.getRepository(entities_1.Category).find({
        where: [
            { userId, isArchived: false },
            { userId: (0, typeorm_1.IsNull)(), isArchived: false },
        ],
        select: ['id', 'name', 'userId'],
    });
}
