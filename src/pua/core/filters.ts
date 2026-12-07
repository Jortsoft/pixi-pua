import type { Tween } from '@tweenjs/tween.js';
import type { Filter } from 'pixi.js';
import type { PuaCallback, PuaTarget } from '../types.js';
import { play } from './engine.js';
import { shaderFilter } from './compat.js';
import type { ShaderFilter, Uniforms } from './compat.js';

export interface FilterEnd {
  keepFilter?: boolean;
  hideTarget?: boolean;
  onComplete?: PuaCallback;
}

const puaFilters = new WeakMap<PuaTarget, Filter>();

export function createFilter(fragment: string, uniforms: Uniforms, padding = 0): ShaderFilter {
  return shaderFilter(fragment, uniforms, padding);
}

export function rgb(color: number): number[] {
  return [((color >> 16) & 255) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255];
}

export function playFilter(target: PuaTarget, filter: Filter, tween: Tween, end: FilterEnd = {}): void {
  play(target, 'filter', tween, {
    onStop: () => detachFilter(target, filter),
    onComplete: () => {
      if (end.hideTarget) target.visible = false;
      if (!end.keepFilter) detachFilter(target, filter);
      end.onComplete?.();
    }
  });
  attachFilter(target, filter);
}

export function attachFilter(target: PuaTarget, filter: Filter): void {
  const previous = puaFilters.get(target);
  if (previous) detachFilter(target, previous);
  puaFilters.set(target, filter);
  target.filters = [...(target.filters ?? []), filter];
}

export function detachFilter(target: PuaTarget, filter: Filter): void {
  if (puaFilters.get(target) === filter) puaFilters.delete(target);
  const remaining = (target.filters ?? []).filter((f) => f !== filter);
  target.filters = remaining.length > 0 ? remaining : null;
}
