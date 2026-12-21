import type { BookSection } from './types';
import { BOOK_A } from './bookA';
import { BOOK_B } from './bookB';
import { BOOK_C } from './bookC';
import { BOOK_D } from './bookD';
import { BOOK_E } from './bookE';
import { BOOK_F } from './bookF';
import { BOOK_G } from './bookG';

export const BOOK_SECTIONS: BookSection[] = [
  ...BOOK_A,
  ...BOOK_B,
  ...BOOK_C,
  ...BOOK_D,
  ...BOOK_E,
  ...BOOK_F,
  ...BOOK_G,
];

export const BOOK_BY_KEY: Record<string, BookSection> = Object.fromEntries(
  BOOK_SECTIONS.map((s) => [s.key, s])
);

export type { BookSection } from './types';
