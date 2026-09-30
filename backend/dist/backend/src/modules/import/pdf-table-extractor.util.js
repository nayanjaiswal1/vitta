"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractTableFromPositionedItems = extractTableFromPositionedItems;
exports.extractTablesFromText = extractTablesFromText;
const statement_date_utils_1 = require("./statement-date-utils");
const ANNOTATION_LINE_PATTERN = /^(?:forex\s*fee|(?:dcc|foreign\s*currency)\s*markup|markup\s*fee|(?:i|c|s)?gst\s*@)/i;
const NULL_ARTIFACT_PATTERN = /^null\s+[\d,]+(?:\.\d+)?$/i;
const ROW_MERGE_TOLERANCE = 25;
function extractTableFromPositionedItems(items) {
    const rows = new Map();
    for (const item of items) {
        const text = item.str.trim();
        if (!text || ANNOTATION_LINE_PATTERN.test(text) || NULL_ARTIFACT_PATTERN.test(text))
            continue;
        const x = Math.round(item.transform[4] / 10) * 10;
        const y = Math.round(item.transform[5] / 10) * 10;
        if (!rows.has(y)) {
            rows.set(y, new Map());
        }
        const row = rows.get(y);
        row.set(x, row.has(x) ? `${row.get(x)} ${text}` : text);
    }
    mergeWrappedRowsIntoAnchors(rows);
    const sortedRows = Array.from(rows.entries()).sort((a, b) => b[0] - a[0]);
    const data = sortedRows
        .map(([, rowMap]) => {
        const sortedCols = Array.from(rowMap.entries()).sort((a, b) => a[0] - b[0]);
        return { cells: sortedCols.map(([, text]) => text) };
    })
        .filter((row) => row.cells.length >= 2);
    return { data };
}
function mergeWrappedRowsIntoAnchors(rows) {
    const anchorYs = Array.from(rows.entries())
        .filter(([, cells]) => Array.from(cells.values()).some((value) => (0, statement_date_utils_1.parseYearlessDate)(value) !== null))
        .map(([y]) => y);
    if (anchorYs.length === 0)
        return;
    const anchorSet = new Set(anchorYs);
    const candidates = [];
    for (const orphanY of rows.keys()) {
        if (anchorSet.has(orphanY))
            continue;
        let nearestAnchorY = anchorYs[0];
        let nearestDistance = Math.abs(orphanY - nearestAnchorY);
        for (const anchorY of anchorYs) {
            const distance = Math.abs(orphanY - anchorY);
            if (distance < nearestDistance) {
                nearestAnchorY = anchorY;
                nearestDistance = distance;
            }
        }
        if (nearestDistance <= ROW_MERGE_TOLERANCE) {
            candidates.push({ orphanY, anchorY: nearestAnchorY, distance: nearestDistance });
        }
    }
    candidates.sort((a, b) => a.distance - b.distance);
    for (const { orphanY, anchorY } of candidates) {
        const orphanRow = rows.get(orphanY);
        const anchorRow = rows.get(anchorY);
        if (!orphanRow || !anchorRow)
            continue;
        for (const [x, text] of orphanRow) {
            if (!anchorRow.has(x)) {
                anchorRow.set(x, text);
            }
        }
        rows.delete(orphanY);
    }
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