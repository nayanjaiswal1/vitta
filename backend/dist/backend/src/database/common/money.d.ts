export type Money = number;
export interface MoneyColumnOptions {
    nullable?: boolean;
    default?: number;
    comment?: string;
    name?: string;
}
export declare function MoneyColumn(opts?: MoneyColumnOptions): PropertyDecorator;
export declare const CURRENCY_LENGTH = 3;
export declare function isValidCurrencyCode(code: string): boolean;
