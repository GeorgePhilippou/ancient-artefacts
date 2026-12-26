// The real sky, for comparison: mean elements and largest terms from Meeus, "Astronomical Algorithms".
const D2R = Math.PI / 180, mod = (x, k = 360) => ((x % k) + k) % k;
const sin = x => Math.sin(x * D2R);
export function toJD(y, m, d) {               // y astronomical (205 BC = -204); Julian calendar before 15 Oct 1582
  const greg = y > 1582 || (y === 1582 && (m > 10 || (m === 10 && d >= 15)));
  if (m < 3) { y--; m += 12; }
  const a = Math.floor(y / 100), b = greg ? 2 - a + Math.floor(a / 4) : 0;
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5;
}
export function fromJD(jd) {
  const z = Math.floor(jd + .5), f = jd + .5 - z; let a = z;
  if (z >= 2299161) { const q = Math.floor((z - 1867216.25) / 36524.25); a = z + 1 + q - Math.floor(q / 4); }
  const b = a + 1524, c = Math.floor((b - 122.1) / 365.25), d = Math.floor(365.25 * c), e = Math.floor((b - d) / 30.6001);
  const m = e < 14 ? e - 1 : e - 13;
  return { y: m > 2 ? c - 4716 : c - 4715, m, d: b - d - Math.floor(30.6001 * e), h: f * 24 };
}
export function deltaT(jd) {                  // days; Espenak & Meeus fits, simplified after 1600
  const y = 2000 + (jd - 2451545) / 365.25; let s;
  if (y < 500) { const u = Math.max(y, -500) / 100; s = 10583.6 - 1014.41 * u + 33.78311 * u ** 2 - 5.952053 * u ** 3 - .1798452 * u ** 4 + .022174192 * u ** 5 + .0090316521 * u ** 6; }
  else if (y < 1600) { const u = (y - 1000) / 100; s = 1574.2 - 556.01 * u + 71.23472 * u ** 2 + .319781 * u ** 3 - .8503463 * u ** 4 - .005050998 * u ** 5 + .0083572073 * u ** 6; }
  else if (y < 1700) { const v = y - 1600; s = 120 - .9808 * v - .01532 * v * v + v ** 3 / 7129; }
  else s = 9 + (y - 1700) * .2;
  return s / 86400;
}
export function sky(jd) {
  const T = (jd + deltaT(jd) - 2451545) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + .0003032 * T * T, M = 357.52911 + 35999.05029 * T - .0001537 * T * T;
  const L = 218.3164477 + 481267.88123421 * T - .0015786 * T * T + T ** 3 / 538841;
  const D = 297.8501921 + 445267.1114034 * T - .0018819 * T * T + T ** 3 / 545868;
  const A = 134.9633964 + 477198.8675055 * T + .0087414 * T * T + T ** 3 / 69699;
  const F = 93.272095 + 483202.0175233 * T - .0036539 * T * T;
  const sun = L0 + (1.914602 - .004817 * T) * sin(M) + .019993 * sin(2 * M);
  const moon = L + 6.288774 * sin(A) + 1.274027 * sin(2 * D - A) + .658314 * sin(2 * D) + .213618 * sin(2 * A)
    - .185116 * sin(M) - .114332 * sin(2 * F) + .058793 * sin(2 * D - 2 * A) + .057066 * sin(2 * D - M - A)
    + .053322 * sin(2 * D + A) + .045758 * sin(2 * D - M) - .040923 * sin(M - A) - .03472 * sin(D) - .030383 * sin(M + A);
  const lat = 5.128122 * sin(F) + .280602 * sin(A + F) + .277693 * sin(A - F) + .173237 * sin(2 * D - F);
  return { sun: mod(sun), moon: mod(moon), lat, meanSun: mod(L0), meanMoon: mod(L), anomaly: mod(A), phase: mod(moon - sun) };
}
const wrap = x => mod(x + 180) - 180;
// nearest instant to jd when Moon minus Sun equals target degrees
export function phaseTime(jd, target) {
  for (let k = 0; k < 12; k++) jd -= wrap(sky(jd).phase - target) / 12.19;
  return jd;
}
