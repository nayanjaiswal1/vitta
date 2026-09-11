"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractTableFromPositionedItems = extractTableFromPositionedItems;
exports.extractTablesFromText = extractTablesFromText;
function extractTableFromPositionedItems(items) {
    const rows = new Map();
    for (const item of items) {
        const text = item.str.trim();
        if (!text)
            continue;
        const x = Math.round(item.transform[4] / 10) * 10;
        const y = Math.round(item.transform[5] / 10) * 10;
        if (!rows.has(y)) {
            rows.set(y, new Map());
        }
        const row = rows.get(y);
        row.set(x, row.has(x) ? `${row.get(x)} ${text}` : text);
    }
    const sortedRows = Array.from(rows.entries()).sort((a, b) => b[0] - a[0]);
    const data = sortedRows
        .map(([, rowMap]) => {
        const sortedCols = Array.from(rowMap.entries()).sort((a, b) => a[0] - b[0]);
        return { cells: sortedCols.map(([, text]) => text) };
    })
        .filter((row) => row.cells.length >= 2);
    return { data };
}
function extractTablesFromText(text) {
    const tables = [];
    let current = [];
    const flush = () => {
        if (current.length > 0) {
            tables.push({ data: current });
            current = [];
        }
    };
    for (const line of text.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed) {
            flush();
            continue;
        }
        const cells = trimmed.split(/\s{2,}/);
        if (cells.length > 1) {
            current.push({ cells });
        }
        else {
            flush();
        }
    }
    flush();
    return tables;
}
//# sourceMappingURL=pdf-table-extractor.util.js.map