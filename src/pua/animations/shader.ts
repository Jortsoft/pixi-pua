import { Easing, Tween } from '@tweenjs/tween.js';
import { arches, resolveEasing, timeWarp } from '../core/easing.js';
import { appear, fadeAway, fadeTo } from '../core/fade.js';
import { createFilter, playFilter, rgb } from '../core/filters.js';
import { blurFilter, setBlur } from '../core/compat.js';
import type { ShaderFilter } from '../core/compat.js';
import { DEG_TO_RAD, visualSize } from '../core/geometry.js';
import { arc, arcs, phases, swing } from '../core/keyframes.js';
import { resolveEnd } from '../core/options.js';
import {
  BLINDS,
  BRIGHTNESS,
  BULGE,
  CHROMATIC,
  CLOCK_WIPE,
  COOLDOWN,
  DISSOLVE,
  FLASH,
  GLITCH,
  GLITTER,
  GLOW,
  GRAYSCALE,
  HOLOGRAM,
  HUE,
  INVERT,
  IRIS,
  MELT,
  OUTLINE,
  PIXELATE,
  RING,
  RIPPLE,
  SCANLINES,
  SEPIA,
  SHIMMER,
  SHINE,
  SHOCKWAVE,
  SLICES,
  STATIC_NOISE,
  TILES,
  TINT,
  TWIST,
  WAVE,
  WIPE,
  ZOOM_BLUR
} from '../core/shaders.js';
import type { PuaEnd, PuaOptions, PuaTarget, SlideDirection } from '../types.js';

export interface ShineOptions extends PuaOptions {
  duration?: number;
  interval?: number;
  width?: number;
  angle?: number;
  color?: number;
  strength?: number;
}

export interface GlowPulseOptions {
  duration?: number;
  color?: number;
  radius?: number;
  strength?: number;
  delay?: number;
}

export interface HitFlashOptions extends PuaOptions {
  duration?: number;
  color?: number;
  flashes?: number;
}

export interface GlitchOptions extends PuaOptions {
  duration?: number;
  strength?: number;
  slices?: number;
  speed?: number;
  split?: number;
  shift?: number;
}

export interface ShockwaveOptions extends PuaOptions {
  duration?: number;
  amplitude?: number;
  width?: number;
}

export interface WaveOptions {
  duration?: number;
  amplitude?: number;
  frequency?: number;
  delay?: number;
}

export interface HueCycleOptions {
  duration?: number;
  delay?: number;
}

export interface DissolveOptions extends PuaOptions {
  scale?: number;
  edge?: number;
  edgeColor?: number;
}

export interface PixelateOptions extends PuaOptions {
  size?: number;
}

export interface BlurOptions extends PuaOptions {
  strength?: number;
}

export function shine(target: PuaTarget, end?: PuaEnd<ShineOptions>): void {
  const o = resolveEnd(end);
  const sweep = Math.min(o.duration ?? 900, o.interval ?? Infinity);
  const delay = o.delay ?? 0;
  const width = o.width ?? 0.25;
  const angle = (o.angle ?? 25) * DEG_TO_RAD;
  const reach = (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle))) / 2 + width;
  const filter = createFilter(SHINE, {
    uProgress: -reach,
    uWidth: width,
    uAngle: angle,
    uStrength: o.strength ?? 0.8,
    uColor: rgb(o.color ?? 0xffffff)
  });

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: reach }, sweep)
    .easing(resolveEasing(o.easing, 'linear'))
    .delay(delay);
  if (o.interval !== undefined) tween.repeat(Infinity).repeatDelay(o.interval - sweep + delay);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function glowPulse(target: PuaTarget, options: GlowPulseOptions = {}): void {
  const radius = options.radius ?? 12;
  const filter = createFilter(
    GLOW,
    { uRadius: radius, uStrength: 0, uColor: rgb(options.color ?? 0x7c5cff) },
    Math.ceil(radius) + 2
  );

  const tween = new Tween(filter.uniforms)
    .to({ uStrength: [options.strength ?? 1, 0] }, options.duration ?? 1200)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

export function hitFlash(target: PuaTarget, end?: PuaEnd<HitFlashOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(FLASH, { uAmount: 0, uColor: rgb(o.color ?? 0xffffff) });

  const tween = new Tween(filter.uniforms)
    .to({ uAmount: 1 }, o.duration ?? 220)
    .easing(arches(o.flashes ?? 1, o.easing))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function glitch(target: PuaTarget, end?: PuaEnd<GlitchOptions>): void {
  const o = resolveEnd(end);
  const strength = o.strength ?? 1;
  const duration = o.duration ?? 500;
  const split = o.split ?? 4;
  const shift = o.shift ?? 0.25;
  const step = 1000 / Math.max(1, o.speed ?? 20);
  const pace = timeWarp(o.easing);
  const padding = Math.ceil((visualSize(target).width * shift * 0.24 + split) * strength) + 2;
  const filter = createFilter(
    GLITCH,
    { uStrength: 0, uSeed: 0, uSlices: o.slices ?? 12, uSplit: split, uShift: shift },
    padding
  );

  const tween = new Tween(filter.uniforms)
    .to({ uStrength: [strength, 0] }, duration)
    .interpolation(arcs)
    .easing(pace)
    .delay(o.delay ?? 0)
    .onUpdate((uniforms, elapsed) => {
      uniforms.uSeed = Math.floor((pace(elapsed) * duration) / step);
    });
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function glitchLoop(target: PuaTarget, options: GlitchLoopOptions = {}): void {
  const strength = options.strength ?? 1;
  const interval = options.interval ?? 2200;
  const burst = Math.min(options.duration ?? 400, interval);
  const split = options.split ?? 4;
  const shift = options.shift ?? 0.25;
  const step = 1000 / Math.max(1, options.speed ?? 20);
  const padding = Math.ceil((visualSize(target).width * shift * 0.24 + split) * strength) + 2;
  const filter = createFilter(
    GLITCH,
    { uStrength: 0, uSeed: 0, uSlices: options.slices ?? 12, uSplit: split, uShift: shift },
    padding
  );

  const tween = new Tween(filter.uniforms)
    .to({ uStrength: [strength, 0, 0] }, interval)
    .interpolation(phases(...arc(burst), [interval - burst]))
    .delay(options.delay ?? 0)
    .repeat(Infinity)
    .onUpdate((uniforms, elapsed) => {
      uniforms.uSeed = Math.floor((elapsed * interval) / step);
    });
  playFilter(target, filter, tween);
}

export function shockwave(target: PuaTarget, end?: PuaEnd<ShockwaveOptions>): void {
  const o = resolveEnd(end);
  const amplitude = o.amplitude ?? 20;
  const filter = createFilter(
    SHOCKWAVE,
    { uProgress: 0, uAmplitude: amplitude, uWidth: o.width ?? 0.25 },
    Math.ceil(amplitude) + 2
  );

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 1 }, o.duration ?? 700)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function wave(target: PuaTarget, options: WaveOptions = {}): void {
  const amplitude = options.amplitude ?? 6;
  const filter = createFilter(
    WAVE,
    { uTime: 0, uAmplitude: amplitude, uFrequency: options.frequency ?? 2 },
    Math.ceil(amplitude) + 1
  );

  const tween = new Tween(filter.uniforms)
    .to({ uTime: Math.PI * 2 }, options.duration ?? 1500)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

export function hueCycle(target: PuaTarget, options: HueCycleOptions = {}): void {
  const filter = createFilter(HUE, { uHue: 0 });

  const tween = new Tween(filter.uniforms)
    .to({ uHue: Math.PI * 2 }, options.duration ?? 2000)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

export function dissolveIn(target: PuaTarget, duration: number, end?: PuaEnd<DissolveOptions>): void {
  const o = resolveEnd(end);
  const filter = dissolveFilter(o, 1);
  target.visible = true;

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 0 }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function dissolveOut(target: PuaTarget, duration: number, end?: PuaEnd<DissolveOptions>): void {
  const o = resolveEnd(end);
  const filter = dissolveFilter(o, 0);

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 1 }, duration)
    .easing(resolveEasing(o.easing, 'quadIn'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { hideTarget: true, onComplete: o.onComplete });
}

function dissolveFilter(o: DissolveOptions, progress: number): ShaderFilter {
  return createFilter(DISSOLVE, {
    uProgress: progress,
    uScale: o.scale ?? 8,
    uEdge: o.edge ?? 0.08,
    uEdgeColor: rgb(o.edgeColor ?? 0x7c5cff)
  });
}

export function pixelateIn(target: PuaTarget, duration: number, end?: PuaEnd<PixelateOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(PIXELATE, { uSize: Math.max(1, o.size ?? 24) });
  const alpha = appear(target);

  fadeTo(target, alpha, duration, o.delay);
  const tween = new Tween(filter.uniforms)
    .to({ uSize: 1 }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function pixelateOut(target: PuaTarget, duration: number, end?: PuaEnd<PixelateOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(PIXELATE, { uSize: 1 });

  fadeAway(target, duration, o.delay);
  const tween = new Tween(filter.uniforms)
    .to({ uSize: Math.max(1, o.size ?? 24) }, duration)
    .easing(resolveEasing(o.easing, 'quadIn'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { hideTarget: true, onComplete: o.onComplete });
}

export function blurIn(target: PuaTarget, duration: number, end?: PuaEnd<BlurOptions>): void {
  const o = resolveEnd(end);
  const strength = o.strength ?? 12;
  const filter = blurFilter(strength);
  const alpha = appear(target);

  fadeTo(target, alpha, duration, o.delay);
  const tween = new Tween({ blur: strength })
    .to({ blur: 0 }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0)
    .onUpdate(({ blur }) => setBlur(filter, blur));
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function blurOut(target: PuaTarget, duration: number, end?: PuaEnd<BlurOptions>): void {
  const o = resolveEnd(end);
  const filter = blurFilter(0);

  fadeAway(target, duration, o.delay);
  const tween = new Tween({ blur: 0 })
    .to({ blur: o.strength ?? 12 }, duration)
    .easing(resolveEasing(o.easing, 'quadIn'))
    .delay(o.delay ?? 0)
    .onUpdate(({ blur }) => setBlur(filter, blur));
  playFilter(target, filter, tween, { hideTarget: true, onComplete: o.onComplete });
}

export function blurPulse(target: PuaTarget, options: BlurPulseOptions = {}): void {
  const filter = blurFilter(0);

  const tween = new Tween({ blur: 0 })
    .to({ blur: [options.strength ?? 6, 0] }, options.duration ?? 1600)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity)
    .onUpdate(({ blur }) => setBlur(filter, blur));
  playFilter(target, filter, tween);
}

export interface OutlinePulseOptions {
  duration?: number;
  color?: number;
  thickness?: number;
  strength?: number;
  delay?: number;
}

export interface ScanlinesOptions {
  duration?: number;
  count?: number;
  strength?: number;
  delay?: number;
}

export interface RippleOptions {
  duration?: number;
  amplitude?: number;
  frequency?: number;
  delay?: number;
}

export interface WipeOptions extends PuaOptions {
  edge?: number;
}

export interface IrisOptions extends PuaOptions {
  edge?: number;
}

export interface ChromaticOptions {
  duration?: number;
  strength?: number;
  delay?: number;
}

export interface TwistOptions extends PuaOptions {
  duration?: number;
  angle?: number;
  radius?: number;
}

export interface ShimmerOptions {
  duration?: number;
  amplitude?: number;
  scale?: number;
  delay?: number;
}

export interface BulgeOptions extends PuaOptions {
  duration?: number;
  strength?: number;
  radius?: number;
}

export interface InvertFlashOptions extends PuaOptions {
  duration?: number;
  flashes?: number;
}

export interface TintOptions extends PuaOptions {
  amount?: number;
}

export interface ZoomBlurOptions extends PuaOptions {
  duration?: number;
  strength?: number;
}

export interface BlindsOptions extends PuaOptions {
  count?: number;
  edge?: number;
}

export interface GlitterOptions {
  duration?: number;
  color?: number;
  density?: number;
  strength?: number;
  delay?: number;
}

const WIPE_DIRECTIONS: Record<SlideDirection, number[]> = {
  left: [1, 0],
  right: [-1, 0],
  top: [0, 1],
  bottom: [0, -1]
};

const grayFilters = new WeakMap<PuaTarget, ShaderFilter>();
const tintFilters = new WeakMap<PuaTarget, ShaderFilter>();

export function outlinePulse(target: PuaTarget, options: OutlinePulseOptions = {}): void {
  const thickness = options.thickness ?? 3;
  const filter = createFilter(
    OUTLINE,
    { uThickness: thickness, uStrength: 0, uColor: rgb(options.color ?? 0x7c5cff) },
    Math.ceil(thickness) + 2
  );

  const tween = new Tween(filter.uniforms)
    .to({ uStrength: [options.strength ?? 1, 0] }, options.duration ?? 1200)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

export function grayscale(target: PuaTarget, amount: number, duration: number, end?: PuaEnd): void {
  const o = resolveEnd(end);
  const filter = createFilter(GRAYSCALE, { uAmount: currentAmount(target, grayFilters) });
  grayFilters.set(target, filter);

  const tween = new Tween(filter.uniforms)
    .to({ uAmount: amount }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { keepFilter: amount > 0, onComplete: o.onComplete });
}

export function tintTo(target: PuaTarget, color: number, duration: number, end?: PuaEnd<TintOptions>): void {
  const o = resolveEnd(end);
  const amount = o.amount ?? 1;
  const filter = createFilter(TINT, { uAmount: currentAmount(target, tintFilters), uColor: rgb(color) });
  tintFilters.set(target, filter);

  const tween = new Tween(filter.uniforms)
    .to({ uAmount: amount }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { keepFilter: amount > 0, onComplete: o.onComplete });
}

export function scanlines(target: PuaTarget, options: ScanlinesOptions = {}): void {
  const filter = createFilter(SCANLINES, { uTime: 0, uCount: options.count ?? 24, uStrength: options.strength ?? 0.35 });

  const tween = new Tween(filter.uniforms)
    .to({ uTime: 1 }, options.duration ?? 2000)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

export function ripple(target: PuaTarget, options: RippleOptions = {}): void {
  const amplitude = options.amplitude ?? 4;
  const filter = createFilter(
    RIPPLE,
    { uTime: 0, uAmplitude: amplitude, uFrequency: options.frequency ?? 3 },
    Math.ceil(amplitude) + 1
  );

  const tween = new Tween(filter.uniforms)
    .to({ uTime: 1 }, options.duration ?? 1800)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

export function wipeIn(target: PuaTarget, direction: SlideDirection, duration: number, end?: PuaEnd<WipeOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(WIPE, { uProgress: 0, uDirection: WIPE_DIRECTIONS[direction], uEdge: o.edge ?? 0.1 });
  target.visible = true;

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 1 }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function wipeOut(target: PuaTarget, direction: SlideDirection, duration: number, end?: PuaEnd<WipeOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(WIPE, { uProgress: 1, uDirection: WIPE_DIRECTIONS[direction], uEdge: o.edge ?? 0.1 });

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 0 }, duration)
    .easing(resolveEasing(o.easing, 'quadIn'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { hideTarget: true, onComplete: o.onComplete });
}

export function irisIn(target: PuaTarget, duration: number, end?: PuaEnd<IrisOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(IRIS, { uProgress: 0, uEdge: o.edge ?? 0.15 });
  target.visible = true;

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 1 }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function irisOut(target: PuaTarget, duration: number, end?: PuaEnd<IrisOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(IRIS, { uProgress: 1, uEdge: o.edge ?? 0.15 });

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 0 }, duration)
    .easing(resolveEasing(o.easing, 'quadIn'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { hideTarget: true, onComplete: o.onComplete });
}

export function blindsIn(target: PuaTarget, duration: number, end?: PuaEnd<BlindsOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(BLINDS, { uProgress: 0, uCount: o.count ?? 6, uEdge: o.edge ?? 0.08 });
  target.visible = true;

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 1 }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function blindsOut(target: PuaTarget, duration: number, end?: PuaEnd<BlindsOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(BLINDS, { uProgress: 1, uCount: o.count ?? 6, uEdge: o.edge ?? 0.08 });

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 0 }, duration)
    .easing(resolveEasing(o.easing, 'quadIn'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { hideTarget: true, onComplete: o.onComplete });
}

export function chromatic(target: PuaTarget, options: ChromaticOptions = {}): void {
  const strength = options.strength ?? 4;
  const filter = createFilter(CHROMATIC, { uAmount: 0 }, Math.ceil(strength) + 1);

  const tween = new Tween(filter.uniforms)
    .to({ uAmount: [strength, 0] }, options.duration ?? 1400)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

export function twist(target: PuaTarget, end?: PuaEnd<TwistOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(TWIST, { uAngle: 0, uRadius: o.radius ?? 1 });

  const tween = new Tween(filter.uniforms)
    .to({ uAngle: [(o.angle ?? 180) * DEG_TO_RAD, 0] }, o.duration ?? 600)
    .interpolation(arcs)
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function shimmer(target: PuaTarget, options: ShimmerOptions = {}): void {
  const amplitude = options.amplitude ?? 4;
  const filter = createFilter(
    SHIMMER,
    { uTime: 0, uAmplitude: amplitude, uScale: options.scale ?? 6 },
    Math.ceil(amplitude) + 1
  );

  const tween = new Tween(filter.uniforms)
    .to({ uTime: [2, 0, -2, 0] }, options.duration ?? 3000)
    .interpolation(arcs)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

export function bulge(target: PuaTarget, end?: PuaEnd<BulgeOptions>): void {
  const o = resolveEnd(end);
  const strength = o.strength ?? 0.6;
  const padding = Math.ceil(visualSize(target).height * 0.25 * Math.max(0, strength));
  const filter = createFilter(BULGE, { uStrength: 0, uRadius: o.radius ?? 1 }, padding);

  const tween = new Tween(filter.uniforms)
    .to({ uStrength: [strength, 0] }, o.duration ?? 450)
    .interpolation(arcs)
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function invertFlash(target: PuaTarget, end?: PuaEnd<InvertFlashOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(INVERT, { uAmount: 0 });

  const tween = new Tween(filter.uniforms)
    .to({ uAmount: 1 }, o.duration ?? 250)
    .easing(arches(o.flashes ?? 1, o.easing))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function zoomBlur(target: PuaTarget, end?: PuaEnd<ZoomBlurOptions>): void {
  const o = resolveEnd(end);
  const strength = o.strength ?? 0.3;
  const size = visualSize(target);
  const filter = createFilter(ZOOM_BLUR, { uStrength: 0 }, Math.ceil(Math.max(size.width, size.height) * strength * 0.5));

  const tween = new Tween(filter.uniforms)
    .to({ uStrength: [strength, 0] }, o.duration ?? 400)
    .interpolation(arcs)
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function glitter(target: PuaTarget, options: GlitterOptions = {}): void {
  const filter = createFilter(GLITTER, {
    uTime: 0,
    uDensity: options.density ?? 10,
    uStrength: options.strength ?? 1,
    uColor: rgb(options.color ?? 0xffffff)
  });

  const tween = new Tween(filter.uniforms)
    .to({ uTime: 1 }, options.duration ?? 2000)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

function currentAmount(target: PuaTarget, store: WeakMap<PuaTarget, ShaderFilter>): number {
  const previous = store.get(target);
  if (!previous || !target.filters?.includes(previous)) return 0;
  return Number(previous.uniforms.uAmount) || 0;
}

export interface ColorPulseOptions {
  duration?: number;
  strength?: number;
  delay?: number;
}

export interface StaticNoiseOptions {
  strength?: number;
  size?: number;
  delay?: number;
  interval?: number;
}

export interface HologramOptions {
  duration?: number;
  strength?: number;
  scale?: number;
  delay?: number;
  angle?: number;
}

export interface CooldownOptions extends PuaOptions {
  dim?: number;
  clockwise?: boolean;
}

export interface RingPulseOptions {
  duration?: number;
  color?: number;
  width?: number;
  strength?: number;
  delay?: number;
}

export interface BlurPulseOptions {
  duration?: number;
  strength?: number;
  delay?: number;
}

export interface GlitchLoopOptions {
  interval?: number;
  duration?: number;
  strength?: number;
  slices?: number;
  delay?: number;
  speed?: number;
  split?: number;
  shift?: number;
}

export interface MeltOptions extends PuaOptions {
  columns?: number;
}

export interface ClockWipeOptions extends PuaOptions {
  edge?: number;
  clockwise?: boolean;
}

export interface TilesOptions extends PuaOptions {
  count?: number;
  spread?: number;
}

export interface SlicesOptions extends PuaOptions {
  count?: number;
}

export interface VortexOptions extends PuaOptions {
  angle?: number;
  radius?: number;
}

const sepiaFilters = new WeakMap<PuaTarget, ShaderFilter>();
const brightFilters = new WeakMap<PuaTarget, ShaderFilter>();

export function sepia(target: PuaTarget, amount: number, duration: number, end?: PuaEnd): void {
  const o = resolveEnd(end);
  const filter = createFilter(SEPIA, { uAmount: currentAmount(target, sepiaFilters) });
  sepiaFilters.set(target, filter);

  const tween = new Tween(filter.uniforms)
    .to({ uAmount: amount }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { keepFilter: amount > 0, onComplete: o.onComplete });
}

export function brightness(target: PuaTarget, amount: number, duration: number, end?: PuaEnd): void {
  const o = resolveEnd(end);
  const filter = createFilter(BRIGHTNESS, { uAmount: currentAmount(target, brightFilters) });
  brightFilters.set(target, filter);

  const tween = new Tween(filter.uniforms)
    .to({ uAmount: amount }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { keepFilter: amount !== 0, onComplete: o.onComplete });
}

export function colorPulse(target: PuaTarget, color: number, options: ColorPulseOptions = {}): void {
  const filter = createFilter(FLASH, { uAmount: 0, uColor: rgb(color) });

  const tween = new Tween(filter.uniforms)
    .to({ uAmount: [options.strength ?? 0.6, 0] }, options.duration ?? 1000)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

export function staticNoise(target: PuaTarget, options: StaticNoiseOptions = {}): void {
  const interval = options.interval ?? 0;
  const filter = createFilter(STATIC_NOISE, {
    uSeed: 0,
    uStrength: options.strength ?? 0.35,
    uSize: Math.max(1, options.size ?? 2)
  });
  const reseed = (): void => {
    filter.uniforms.uSeed = Math.random();
  };

  const tween = new Tween(filter.uniforms)
    .to({}, interval > 0 ? interval : 1000)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  if (interval > 0) tween.onStart(reseed).onRepeat(reseed);
  else tween.onUpdate(reseed);
  playFilter(target, filter, tween);
}

export function hologram(target: PuaTarget, options: HologramOptions = {}): void {
  const angle = (options.angle ?? 45) * DEG_TO_RAD;
  const filter = createFilter(HOLOGRAM, {
    uTime: 0,
    uStrength: options.strength ?? 0.6,
    uScale: options.scale ?? 1.5,
    uDirection: [Math.cos(angle) * Math.SQRT2, Math.sin(angle) * Math.SQRT2]
  });

  const tween = new Tween(filter.uniforms)
    .to({ uTime: 1 }, options.duration ?? 2400)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

export function cooldown(target: PuaTarget, duration: number, end?: PuaEnd<CooldownOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(COOLDOWN, { uProgress: 0, uDim: o.dim ?? 0.6, uSide: o.clockwise === false ? -1 : 1 });

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 1 }, duration)
    .easing(resolveEasing(o.easing, 'linear'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function ringPulse(target: PuaTarget, options: RingPulseOptions = {}): void {
  const filter = createFilter(RING, {
    uProgress: 0,
    uWidth: options.width ?? 0.18,
    uStrength: options.strength ?? 0.9,
    uColor: rgb(options.color ?? 0xffffff)
  });

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 1 }, options.duration ?? 1200)
    .easing(Easing.Quadratic.Out)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  playFilter(target, filter, tween);
}

export function meltIn(target: PuaTarget, duration: number, end?: PuaEnd<MeltOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(MELT, { uProgress: 1, uColumns: o.columns ?? 24 });
  target.visible = true;

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 0 }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function meltOut(target: PuaTarget, duration: number, end?: PuaEnd<MeltOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(MELT, { uProgress: 0, uColumns: o.columns ?? 24 });

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 1 }, duration)
    .easing(resolveEasing(o.easing, 'linear'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { hideTarget: true, onComplete: o.onComplete });
}

export function clockWipeIn(target: PuaTarget, duration: number, end?: PuaEnd<ClockWipeOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(CLOCK_WIPE, {
    uProgress: 0,
    uEdge: Math.max(0.001, o.edge ?? 0.03),
    uSide: o.clockwise === false ? -1 : 1
  });
  target.visible = true;

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 1 }, duration)
    .easing(resolveEasing(o.easing, 'quadInOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function clockWipeOut(target: PuaTarget, duration: number, end?: PuaEnd<ClockWipeOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(CLOCK_WIPE, {
    uProgress: 1,
    uEdge: Math.max(0.001, o.edge ?? 0.03),
    uSide: o.clockwise === false ? -1 : 1
  });

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 0 }, duration)
    .easing(resolveEasing(o.easing, 'quadInOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { hideTarget: true, onComplete: o.onComplete });
}

export function tilesIn(target: PuaTarget, duration: number, end?: PuaEnd<TilesOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(TILES, { uProgress: 0, uCount: o.count ?? 5, uEdge: Math.max(0.01, o.spread ?? 0.5) });
  target.visible = true;

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 1 }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function tilesOut(target: PuaTarget, duration: number, end?: PuaEnd<TilesOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(TILES, { uProgress: 1, uCount: o.count ?? 5, uEdge: Math.max(0.01, o.spread ?? 0.5) });

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 0 }, duration)
    .easing(resolveEasing(o.easing, 'quadIn'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { hideTarget: true, onComplete: o.onComplete });
}

export function slicesIn(target: PuaTarget, duration: number, end?: PuaEnd<SlicesOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(SLICES, { uProgress: 0, uCount: o.count ?? 6 });
  target.visible = true;

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 1 }, duration)
    .easing(resolveEasing(o.easing, 'cubicOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function slicesOut(target: PuaTarget, duration: number, end?: PuaEnd<SlicesOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(SLICES, { uProgress: 1, uCount: o.count ?? 6 });

  const tween = new Tween(filter.uniforms)
    .to({ uProgress: 0 }, duration)
    .easing(resolveEasing(o.easing, 'cubicIn'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { hideTarget: true, onComplete: o.onComplete });
}

export function vortexIn(target: PuaTarget, duration: number, end?: PuaEnd<VortexOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(TWIST, { uAngle: (o.angle ?? 360) * DEG_TO_RAD, uRadius: o.radius ?? 1 });
  const alpha = appear(target);

  fadeTo(target, alpha, duration, o.delay);
  const tween = new Tween(filter.uniforms)
    .to({ uAngle: 0 }, duration)
    .easing(resolveEasing(o.easing, 'cubicOut'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { onComplete: o.onComplete });
}

export function vortexOut(target: PuaTarget, duration: number, end?: PuaEnd<VortexOptions>): void {
  const o = resolveEnd(end);
  const filter = createFilter(TWIST, { uAngle: 0, uRadius: o.radius ?? 1 });

  fadeAway(target, duration, o.delay);
  const tween = new Tween(filter.uniforms)
    .to({ uAngle: (o.angle ?? 360) * DEG_TO_RAD }, duration)
    .easing(resolveEasing(o.easing, 'cubicIn'))
    .delay(o.delay ?? 0);
  playFilter(target, filter, tween, { hideTarget: true, onComplete: o.onComplete });
}
