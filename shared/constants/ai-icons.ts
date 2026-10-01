/**
 * Icon keys the AI may pick for a transaction (`aiIconKey`). The frontend maps each to an
 * icon in `categoryIconMap` (typed against this list, so the two can't drift apart).
 */
export const AI_ICON_KEYS = [
  'shopping',
  'home',
  'transport',
  'food',
  'coffee',
  'phone',
  'health',
  'work',
  'gift',
  'utilities',
  'salary',
  'groceries',
  'travel',
  'entertainment',
  'fuel',
  'pharmacy',
  'education',
  'subscription',
  'rent',
  'insurance',
  'misc',
] as const;

export type AiIconKey = (typeof AI_ICON_KEYS)[number];
