/**
 * Damped harmonic spring, sampled for CSS / Web Animations.
 * x(t) = 1 − e^(−ζωt) · (cos ω_d t + ζω/ω_d · sin ω_d t), ζ < 1.
 */
export type Spring = { zeta: number; omega: number; duration: number };

/** Release and hover: overshoots about 12 % and settles. */
export const SPRING_SNAPPY: Spring = { zeta: 0.55, omega: 20, duration: 620 };
/** Heavier, slower settle for surfaces that open (menus, popovers). */
export const SPRING_BOUNCY: Spring = { zeta: 0.45, omega: 14, duration: 900 };

export function springProgress({ zeta, omega }: Spring, t: number) {
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
}

/** Values travelling from `from` to `to` along the spring, ready for keyframes. */
export function springValues(spring: Spring, from: number, to: number, samples = 32) {
  const values: number[] = [];
  const seconds = spring.duration / 1000;
  for (let i = 0; i <= samples; i++) {
    const x = i === samples ? 1 : springProgress(spring, (seconds * i) / samples);
    values.push(from + (to - from) * x);
  }
  return values;
}
