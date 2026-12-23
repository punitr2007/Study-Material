import type { CSSProperties } from 'react';

/** Neighbouring subjects get hues that are far apart. */
const HUES = [205, 150, 28, 340, 48, 185, 100, 15, 222, 320];

/** A subject keeps one colour everywhere. Ids start with its number ("03_...") or contain its course code ("EAEPC401"). */
export function subjectHue(id: string): number {
  const number = parseInt(id, 10) || Number(id.match(/[A-Z](\d+)/)?.[1] ?? id.length);
  return HUES[(number + HUES.length - 1) % HUES.length];
}

/** Use with the `hue` class, which derives its colours from --h. */
export const hueStyle = (hue: number) => ({ '--h': hue }) as CSSProperties;
