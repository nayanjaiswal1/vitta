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

/**
 * Round to 2 decimal places (bankers-safe for display math).
 *
 * Single source of truth for the `Math.round(n * 100) / 100` pattern
 * previously copy-pasted ~30x across analytics/groups/salary-flow.
 */
export function round2(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

/** Convert a major-unit amount (e.g. rupees) to minor units (e.g. paise). */
export function toMinorUnits(value: number): number {
  return Math.round(Number(value) * 100);
}

/** Convert minor units back to a major-unit amount rounded to 2dp. */
export function fromMinorUnits(value: number): number {
  return round2(Number(value) / 100);
}
