"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const pdf_table_extractor_util_1 = require("./pdf-table-extractor.util");
function item(str, x, y) {
    return { str, transform: [1, 0, 0, 1, x, y] };
}
describe('extractTableFromPositionedItems', () => {
    it('reattaches a merchant name rendered above its date row, and drops forex/GST footnotes', () => {
        const items = [
            item('01 Jun', 42, 163.0),
            item('Claude.AI', 83, 176.5),
            item('Electronics', 253, 164.1),
            item('ECOM', 394, 163.0),
            item('45.18', 489, 163.0),
            item('2,285.41', 598, 168.2),
            item('Forex Fee = 22.59', 83, 164.7),
            item('GST @ 18% = 4.06', 83, 151.2),
            item('null 23.60', 599, 151.2),
        ];
        const table = (0, pdf_table_extractor_util_1.extractTableFromPositionedItems)(items);
        expect(table.data).toEqual([
            { cells: ['01 Jun', 'Claude.AI', 'Electronics', 'ECOM', '45.18', '2,285.41'] },
        ]);
    });
    it('drops a "null 2,399.00"-shaped template artifact even when it lands in its own cell slot', () => {
        const items = [
            item('30 Jul', 42, 163.0),
            item('Claude.AI', 83, 176.5),
            item('Electronics', 253, 164.1),
            item('ECOM', 394, 163.0),
            item('47.98', 489, 163.0),
            item('2,427.31', 598, 163.0),
            item('null 2,399.00', 540, 168.2),
        ];
        const table = (0, pdf_table_extractor_util_1.extractTableFromPositionedItems)(items);
        expect(table.data).toEqual([
            { cells: ['30 Jul', 'Claude.AI', 'Electronics', 'ECOM', '47.98', '2,427.31'] },
        ]);
    });
    it('keeps unrelated rows independent when nothing is within merge tolerance', () => {
        const items = [
            item('24 May', 42, 246.3),
            item('Blinkit', 83, 246.3),
            item('167.00', 598, 246.3),
            item('Some unrelated header text', 42, 500),
        ];
        const table = (0, pdf_table_extractor_util_1.extractTableFromPositionedItems)(items);
        expect(table.data).toEqual([{ cells: ['24 May', 'Blinkit', '167.00'] }]);
    });
});
//# sourceMappingURL=pdf-table-extractor.util.spec.js.map