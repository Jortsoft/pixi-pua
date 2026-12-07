import { Easing } from '@tweenjs/tween.js';
import type { EasingFn } from '../types.js';
import type { XY } from './rest.js';

export type Phase = [share: number, easing?: EasingFn];

const EDGE = 1e-9;

export function phases(...steps: Phase[]): (values: number[], k: number) => number {
  const total = steps.reduce((sum, [share]) => sum + share, 0) || 1;
  return (values, k) => {
    let start = 0;
    for (let i = 0; i < steps.length; i++) {
      const [share, easing] = steps[i];
      const span = share / total;
      if (i === steps.length - 1 || k < start + span - EDGE) {
        const t = span > 0 ? Math.max(0, Math.min(1, (k - start) / span)) : 1;
        return values[i] + (values[i + 1] - values[i]) * (easing ? easing(t) : t);
      }
      start += span;
    }
    return values[values.length - 1];
  };
}

export function arc(share = 1): Phase[] {
  return [
    [share / 2, Easing.Sinusoidal.Out],
    [share / 2, Easing.Sinusoidal.In]
  ];
}

export function arcs(values: number[], k: number): number {
  const count = values.length - 1;
  const i = Math.max(0, Math.min(count - 1, Math.floor(k * count)));
  const t = k * count - i;
  return values[i] + (values[i + 1] - values[i]) * (i % 2 === 0 ? Easing.Sinusoidal.Out(t) : Easing.Sinusoidal.In(t));
}

export function stepped(values: number[], k: number): number {
  return values[Math.max(0, Math.min(values.length - 1, Math.floor(k * values.length)))];
}

export function alternating(other: number, rest: number, times: number): number[] {
  return Array.from({ length: Math.max(1, Math.round(times)) * 2 }, (_, i) => (i % 2 === 0 ? other : rest));
}

export function loopPath(samples: number, shape: EasingFn): number[] {
  return Array.from({ length: samples }, (_, i) => shape(i + 1 === samples ? 0 : (i + 1) / samples));
}

export function xyPath(...points: XY[]): { x: number[]; y: number[] } {
  return { x: points.map((point) => point.x), y: points.map((point) => point.y) };
}

export function swing(values: number[], k: number): number {
  const count = values.length - 1;
  const i = Math.max(0, Math.min(count - 1, Math.floor(k * count)));
  return values[i] + (values[i + 1] - values[i]) * Easing.Sinusoidal.InOut(k * count - i);
}
