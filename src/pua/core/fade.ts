import { Easing, Tween } from '@tweenjs/tween.js';
import type { EasingFn, PuaCallback, PuaTarget } from '../types.js';
import { find, play } from './engine.js';
import { keepRestAlpha, takeRestAlpha } from './rest.js';

export function appear(target: PuaTarget): number {
  const alpha = takeRestAlpha(target);
  if (!find(target, 'alpha')) target.alpha = 0;
  target.visible = true;
  return alpha;
}

export function fadeTo(
  target: PuaTarget,
  alpha: number,
  duration: number,
  delay: number | undefined,
  easing: EasingFn = Easing.Quadratic.Out,
  onComplete?: PuaCallback
): void {
  const tween = new Tween(target)
    .to({ alpha }, duration)
    .easing(easing)
    .delay(delay ?? 0);
  play(target, 'alpha', tween, { base: { alpha }, onComplete });
}

export function fadeAway(
  target: PuaTarget,
  duration: number,
  delay: number | undefined,
  easing: EasingFn = Easing.Quadratic.In
): void {
  const alpha = takeRestAlpha(target);
  const tween = new Tween(target)
    .to({ alpha: 0 }, duration)
    .easing(easing)
    .delay(delay ?? 0);
  play(target, 'alpha', tween, { base: { alpha }, onComplete: () => keepRestAlpha(target, alpha) });
}
