// Where the pointers start. t = 0 is the new moon of 28 April 205 BC, the proposed start of the Saros dial;
// the calendar dial is counted from the new moon of 23 August 205 BC.
import { toJD, sky, phaseTime } from './sky.js';
import { TAU } from './model.js';
export const SYNODIC = 29.530589;
export const EPOCH = phaseTime(toJD(-204, 4, 28.5), 0);
export const CALENDAR = phaseTime(toJD(-204, 8, 23.5), 0);
const s = sky(EPOCH), R = TAU / 360;
export const START = { sun: s.meanSun * R, moon: s.meanMoon * R, anomaly: s.anomaly * R, saros: 0, metonic: -(CALENDAR - EPOCH) / SYNODIC };
// Eclipse possibilities for the 223 months of the first Saros, from the Moon's distance from the ecliptic.
export const ECLIPSES = Array.from({ length: 223 }, (_, k) => {
  const nw = phaseTime(EPOCH + k * SYNODIC, 0), full = phaseTime(nw + SYNODIC / 2, 180);
  return { solar: Math.abs(sky(nw).lat) < 1.4 ? nw : 0, lunar: Math.abs(sky(full).lat) < .95 ? full : 0 };
});
