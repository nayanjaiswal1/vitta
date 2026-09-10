import { ApiTokenScope } from '@database/entities';
export declare function redactMcpResult(value: any, scopes: ApiTokenScope[], maskBalances: boolean): any;
export declare function redactPii(text: string): string;
