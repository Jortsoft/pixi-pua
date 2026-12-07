import { Easing } from '@tweenjs/tween.js';
import type { EasingFn, EasingName, PuaEasing } from '../types.js';

export const easings: Record<EasingName, EasingFn> = {
  linear: Easing.Linear.None,
  quadIn: Easing.Quadratic.In,
  quadOut: Easing.Quadratic.Out,
  quadInOut: Easing.Quadratic.InOut,
  cubicIn: Easing.Cubic.In,
  cubicOut: Easing.Cubic.Out,
  cubicInOut: Easing.Cubic.InOut,
  sineInOut: Easing.Sinusoidal.InOut,
  backIn: Easing.Back.In,
  backOut: Easing.Back.Out,
  backInOut: Easing.Back.InOut,
  elasticOut: Easing.Elastic.Out,
  bounceOut: Easing.Bounce.Out
};

export const easingNames = Object.keys(easings) as EasingName[];

export function resolveEasing(easing: PuaEasing | undefined, fallback: EasingName): EasingFn {
  if (typeof easing === 'function') return easing;
  return easings[easing ?? fallback];
}

export function timeWarp(easing: PuaEasing | undefined, fallback: EasingName = 'linear'): EasingFn {
  const curve = resolveEasing(easing, fallback);
  return (t) => Math.max(0, Math.min(1, curve(t)));
}

const fading: EasingFn = (t) => 1 - t;

export const swelling: EasingFn = (t) => Math.sin(t * Math.PI);

export function oscillation(halfWaves: number, pace?: PuaEasing, envelope: EasingFn = fading): EasingFn {
  const warp = timeWarp(pace);
  return (t) => {
    const p = warp(t);
    return Math.sin(p * Math.PI * halfWaves) * envelope(p);
  };
}

export function arches(count: number, pace?: PuaEasing): EasingFn {
  const warp = timeWarp(pace);
  return (t) => Math.abs(Math.sin(warp(t) * Math.PI * count));
}

export function pulses(count: number, pace?: PuaEasing): EasingFn {
  const warp = timeWarp(pace);
  return (t) => 0.5 - 0.5 * Math.cos(warp(t) * Math.PI * 2 * count);
}

export function overshootOut(amount: number): EasingFn {
  let lo = 0;
  let hi = 10;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const peak = (4 * Math.pow(mid, 3)) / (27 * Math.pow(mid + 1, 2));
    if (peak < amount) lo = mid;
    else hi = mid;
  }
  const s = (lo + hi) / 2;
  return (t) => {
    const u = t - 1;
    return u * u * ((s + 1) * u + s) + 1;
  };
}
