import { Transaction, TransactionType } from '@database/entities';
export interface Citation {
    index: number;
    transactionId: string;
}
export interface TransactionContext {
    id: string;
    date: string;
    description: string;
    amount: number;
    category?: string;
    type: TransactionType;
}
export declare class CitationBuilder {
    private sources;
    addSource(transaction: Transaction): number;
    addSources(transactions: Transaction[]): number[];
    formatContext(): string;
    formatDisplay(): string;
    getCitations(): Citation[];
    getCitationDetails(): TransactionContext[];
    getSourceByIndex(index: number): TransactionContext | undefined;
    clear(): void;
    hasSources(): boolean;
    getSourceCount(): number;
    getCitationInstructions(): string;
}
