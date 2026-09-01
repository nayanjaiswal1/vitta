import { ValueTransformer } from 'typeorm';
export declare const encryptedTransformer: ValueTransformer;
export declare function sha256Hex(value: string): string;
export declare const hashedTokenTransformer: ValueTransformer;
export declare const numericTransformer: ValueTransformer;
