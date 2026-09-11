export interface StatementTable {
    data: Array<{
        cells: string[];
    }>;
}
interface PositionedTextItem {
    str: string;
    transform: number[];
}
export declare function extractTableFromPositionedItems(items: PositionedTextItem[]): StatementTable;
export declare function extractTablesFromText(text: string): StatementTable[];
export {};
