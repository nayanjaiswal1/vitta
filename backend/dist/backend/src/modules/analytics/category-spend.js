"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.addCategorySpend = addCategorySpend;
function addCategorySpend(map, transaction) {
    const entries = transaction.lineItems?.length
        ? transaction.lineItems.map((item) => ({
            id: item.categoryId,
            category: item.category,
            amount: Number(item.amount),
        }))
        : [
            {
                id: transaction.categoryId,
                category: transaction.category,
                amount: Number(transaction.amount),
            },
        ];
    for (const entry of entries) {
        const key = entry.id || 'uncategorized';
        let bucket = map.get(key);
        if (!bucket) {
            bucket = {
                name: entry.category?.name || 'Uncategorized',
                icon: entry.category?.icon ?? null,
                color: entry.category?.color ?? null,
                amount: 0,
                count: 0,
            };
            map.set(key, bucket);
        }
        bucket.amount += entry.amount;
        bucket.count += 1;
    }
}
