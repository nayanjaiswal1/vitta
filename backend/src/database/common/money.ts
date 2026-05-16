import { Column, ColumnOptions } from 'typeorm';
import { numericTransformer } from './transformers';

const MONEY_PRECISION = 19;
const MONEY_SCALE = 4;

export type Money = number;

export interface MoneyColumnOptions {
  nullable?: boolean;
  default?: number;
  comment?: string;
  name?: string;
}

export function MoneyColumn(opts: MoneyColumnOptions = {}): PropertyDecorator {
  const options: ColumnOptions = {
    type: 'numeric',
    precision: MONEY_PRECISION,
    scale: MONEY_SCALE,
    transformer: numericTransformer,
    nullable: opts.nullable ?? false,
    comment: opts.comment,
    name: opts.name,
  };
  if (opts.default !== undefined) {
    options.default = opts.default;
  }
  return Column(options);
}

const CURRENCY_PATTERN = /^[A-Z]{3}$/;

export const CURRENCY_LENGTH = 3;

export function isValidCurrencyCode(code: string): boolean {
  return CURRENCY_PATTERN.test(code);
}
