import type { Zones } from './metrics';
// Shared context passed to every stage (design "Stage design").
export type StageContext = {
  /** Top of the capital H in the starter font. */
  cap: number;
  /** Font zones (spec 6, design 2). `zones.cap` equals `cap`. */
  zones: Zones;
  /** unitsPerEm / 1000. */
  scale: number;
};
