import type { StarterFont } from './catalog';

/** URL of a bundled starter font. Relative to the page, so the build works from any folder. */
export function starterFontUrl(
  starter: Pick<StarterFont, 'id' | 'file'>,
  base: string = import.meta.env.BASE_URL,
): string {
  return `${base}fonts/${starter.id}/${starter.file}`;
}
