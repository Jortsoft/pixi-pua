import { Easing, Interpolation, Tween } from '@tweenjs/tween.js';
import { oscillation, overshootOut, pulses, resolveEasing, swelling, timeWarp } from '../core/easing.js';
import { play } from '../core/engine.js';
import { appear, fadeAway, fadeTo } from '../core/fade.js';
import { DEG_TO_RAD, DIRECTIONS, scaleBy, visualSize } from '../core/geometry.js';
import { alternating, arc, arcs, loopPath, phases, stepped, swing, xyPath } from '../core/keyframes.js';
import type { Phase } from '../core/keyframes.js';
import { resolveEnd } from '../core/options.js';
import {
  keepRestAlpha,
  keepRestPosition,
  keepRestScale,
  takeRestAlpha,
  takeRestPosition,
  takeRestRotation,
  takeRestScale
} from '../core/rest.js';
import type { PuaEnd, PuaOptions, PuaTarget, SlideDirection } from '../types.js';

export interface PopOptions extends PuaOptions {
  duration?: number;
  overshoot?: number;
}

export interface BounceOptions extends PuaOptions {
  duration?: number;
  height?: number;
}

export interface PulseOptions {
  duration?: number;
  strength?: number;
  delay?: number;
}

export interface ShakeOptions extends PuaOptions {
  duration?: number;
  amplitude?: number;
  shakes?: number;
}

export interface JellyOptions extends PuaOptions {
  duration?: number;
  strength?: number;
  wobbles?: number;
}

export interface WobbleOptions extends PuaOptions {
  duration?: number;
  angle?: number;
  wobbles?: number;
}

export interface FlipOptions extends PuaOptions {
  duration?: number;
  axis?: 'x' | 'y';
}

export interface TadaOptions extends PuaOptions {
  duration?: number;
  strength?: number;
  angle?: number;
  wiggles?: number;
}

export interface SpinOptions extends PuaOptions {
  duration?: number;
  turns?: number;
}

export interface FlashOptions extends PuaOptions {
  duration?: number;
  flashes?: number;
}

export interface DropInOptions extends PuaOptions {
  duration?: number;
  height?: number;
}

export interface NudgeOptions extends PuaOptions {
  duration?: number;
  distance?: number;
}

export interface HeartbeatOptions {
  duration?: number;
  strength?: number;
  delay?: number;
}

export interface FloatOptions {
  duration?: number;
  height?: number;
  delay?: number;
}

export interface RubberBandOptions extends PuaOptions {
  duration?: number;
  strength?: number;
}

export interface StampOptions extends PuaOptions {
  duration?: number;
  from?: number;
}

export interface RollInOptions extends PuaOptions {
  duration?: number;
  distance?: number;
  turns?: number;
  direction?: 'left' | 'right';
}

export interface FlipInOptions extends PuaOptions {
  duration?: number;
  axis?: 'x' | 'y';
}

export interface SwirlOptions extends PuaOptions {
  duration?: number;
  turns?: number;
}

export interface JumpOptions extends PuaOptions {
  duration?: number;
  height?: number;
  squash?: number;
}

export interface ImpactOptions extends PuaOptions {
  duration?: number;
  strength?: number;
}

export interface ElasticInOptions extends PuaOptions {
  duration?: number;
  from?: number;
}

export interface BounceInOptions extends PuaOptions {
  duration?: number;
  from?: number;
}

export interface PopOutOptions extends PuaOptions {
  duration?: number;
  overshoot?: number;
}

export interface LightSpeedInOptions extends PuaOptions {
  duration?: number;
  distance?: number;
  skew?: number;
  direction?: 'left' | 'right';
}

export interface VibrateOptions extends PuaOptions {
  duration?: number;
  angle?: number;
  shakes?: number;
}

export interface FlickerOptions extends PuaOptions {
  duration?: number;
  intensity?: number;
}

export interface BlinkOptions {
  interval?: number;
  delay?: number;
  alpha?: number;
}

export interface BreatheOptions {
  duration?: number;
  strength?: number;
  alpha?: number;
  delay?: number;
}

export interface SwayOptions {
  duration?: number;
  angle?: number;
  delay?: number;
}

export interface JitterOptions {
  amplitude?: number;
  delay?: number;
  interval?: number;
}

export interface FadeOptions extends PuaOptions {
  duration?: number;
}

export interface SlideOptions extends PuaOptions {
  duration?: number;
  distance?: number;
}

export interface ZoomInOptions extends PuaOptions {
  duration?: number;
  from?: number;
}

export interface ZoomOutOptions extends PuaOptions {
  duration?: number;
  to?: number;
}

export interface FlipOutOptions extends PuaOptions {
  duration?: number;
  axis?: 'x' | 'y';
}

export interface RollOutOptions extends PuaOptions {
  duration?: number;
  distance?: number;
  turns?: number;
  direction?: 'left' | 'right';
}

export interface SpringOutOptions extends PuaOptions {
  duration?: number;
  strength?: number;
}

export interface FallOutOptions extends PuaOptions {
  duration?: number;
  distance?: number;
  angle?: number;
}

export interface PunchUpOptions extends PuaOptions {
  duration?: number;
  strength?: number;
}

export interface CoinFlipOptions extends PuaOptions {
  duration?: number;
  flips?: number;
  height?: number;
}

export interface NodOptions extends PuaOptions {
  duration?: number;
  amplitude?: number;
  nods?: number;
}

export interface SpinLoopOptions {
  duration?: number;
  clockwise?: boolean;
  delay?: number;
}

export interface OrbitOptions {
  duration?: number;
  radius?: number;
  clockwise?: boolean;
  delay?: number;
}

export interface PingOptions {
  duration?: number;
  scale?: number;
  delay?: number;
}

const RUBBER_BAND = [1, -1, 0.6, -0.2, 0.2, 0];
const RUBBER_BAND_TIMING = [0.3, 0.1, 0.1, 0.15, 0.1, 0.25].map((share): Phase => [share, Easing.Sinusoidal.InOut]);
const ZERO = { x: 0, y: 0 };
const FLICKER = [0.2, 0.9, 0.1, 1, 1, 0.3, 1, 0.1, 0.8, 1, 0.2, 1, 1, 1, 1];

export function pop(target: PuaTarget, end?: PuaEnd<PopOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  target.visible = true;
  target.scale.set(0);

  const tween = new Tween(target.scale)
    .to(rest, o.duration ?? 420)
    .easing(o.easing ? resolveEasing(o.easing, 'backOut') : overshootOut(o.overshoot ?? 0.15))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function bounce(target: PuaTarget, end?: PuaEnd<BounceOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(target);
  const height = o.height ?? Math.max(16, visualSize(target).height * 0.35);
  target.position.copyFrom(rest);

  const tween = new Tween(target.position)
    .to({ y: [rest.y - height, rest.y] }, o.duration ?? 650)
    .interpolation(phases([0.3, Easing.Quadratic.Out], [0.7, Easing.Bounce.Out]))
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'position', tween, { base: rest, onComplete: o.onComplete });
}

export function pulse(target: PuaTarget, options: PulseOptions = {}): void {
  const rest = takeRestScale(target);
  target.scale.copyFrom(rest);

  const tween = new Tween(target.scale)
    .to(xyPath(scaleBy(rest, 1 + (options.strength ?? 0.1)), rest), options.duration ?? 900)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(target, 'scale', tween, { base: rest });
}

export function shake(target: PuaTarget, end?: PuaEnd<ShakeOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(target);
  const amplitude = o.amplitude ?? Math.min(20, Math.max(6, visualSize(target).width * 0.06));
  target.position.copyFrom(rest);

  const tween = new Tween(target.position)
    .to({ x: rest.x + amplitude }, o.duration ?? 450)
    .easing(oscillation(o.shakes ?? 6, o.easing))
    .delay(o.delay ?? 0);
  play(target, 'position', tween, { base: rest, onComplete: o.onComplete });
}

export function jelly(target: PuaTarget, end?: PuaEnd<JellyOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  const strength = o.strength ?? 0.25;
  target.scale.copyFrom(rest);

  const tween = new Tween(target.scale)
    .to(scaleBy(rest, 1 + strength, 1 - strength), o.duration ?? 650)
    .easing(oscillation(o.wobbles ?? 5, o.easing))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function wobble(target: PuaTarget, end?: PuaEnd<WobbleOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestRotation(target);
  target.rotation = rest;

  const tween = new Tween(target)
    .to({ rotation: rest + (o.angle ?? 10) * DEG_TO_RAD }, o.duration ?? 700)
    .easing(oscillation(o.wobbles ?? 4, o.easing))
    .delay(o.delay ?? 0);
  play(target, 'rotation', tween, { base: { rotation: rest }, onComplete: o.onComplete });
}

export function flip(target: PuaTarget, end?: PuaEnd<FlipOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  target.scale.copyFrom(rest);

  const tween = new Tween(target.scale)
    .to(o.axis === 'y' ? { y: [0, rest.y] } : { x: [0, rest.x] }, o.duration ?? 500)
    .interpolation(phases([1, Easing.Sinusoidal.In], [1, Easing.Sinusoidal.Out]))
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function tada(target: PuaTarget, end?: PuaEnd<TadaOptions>): void {
  const o = resolveEnd(end);
  const scaleRest = takeRestScale(target);
  const rotationRest = takeRestRotation(target);
  const peak = scaleBy(scaleRest, 1 + (o.strength ?? 0.1));
  const angle = (o.angle ?? 4) * DEG_TO_RAD;
  const duration = o.duration ?? 800;
  target.rotation = rotationRest;
  target.scale.copyFrom(scaleRest);

  const wiggle = new Tween(target)
    .to({ rotation: rotationRest + angle }, duration)
    .easing(oscillation(o.wiggles ?? 5, o.easing, swelling))
    .delay(o.delay ?? 0);
  play(target, 'rotation', wiggle, { base: { rotation: rotationRest } });

  const grow = new Tween(target.scale)
    .to(xyPath(peak, scaleRest), duration)
    .interpolation(arcs)
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'scale', grow, { base: scaleRest, onComplete: o.onComplete });
}

export function spin(target: PuaTarget, end?: PuaEnd<SpinOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestRotation(target);
  target.rotation = rest;

  const tween = new Tween(target)
    .to({ rotation: rest + (o.turns ?? 1) * Math.PI * 2 }, o.duration ?? 800)
    .easing(resolveEasing(o.easing, 'cubicInOut'))
    .delay(o.delay ?? 0);
  play(target, 'rotation', tween, {
    base: { rotation: rest },
    onComplete: () => {
      target.rotation = rest;
      o.onComplete?.();
    }
  });
}

export function flash(target: PuaTarget, end?: PuaEnd<FlashOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestAlpha(target);
  target.visible = true;
  target.alpha = rest;

  const tween = new Tween(target)
    .to({ alpha: 0 }, o.duration ?? 600)
    .easing(pulses(o.flashes ?? 2, o.easing))
    .delay(o.delay ?? 0);
  play(target, 'alpha', tween, { base: { alpha: rest }, onComplete: o.onComplete });
}

export function dropIn(target: PuaTarget, end?: PuaEnd<DropInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(target);
  const height = o.height ?? Math.max(40, visualSize(target).height * 1.5);
  target.visible = true;
  target.position.set(rest.x, rest.y - height);

  const tween = new Tween(target.position)
    .to(rest, o.duration ?? 600)
    .easing(resolveEasing(o.easing, 'bounceOut'))
    .delay(o.delay ?? 0);
  play(target, 'position', tween, { base: rest, onComplete: o.onComplete });
}

export function nudge(target: PuaTarget, direction: SlideDirection, end?: PuaEnd<NudgeOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(target);
  const dir = DIRECTIONS[direction];
  const distance = o.distance ?? 12;
  target.position.copyFrom(rest);

  const tween = new Tween(target.position)
    .to(xyPath({ x: rest.x + dir.x * distance, y: rest.y + dir.y * distance }, rest), o.duration ?? 400)
    .interpolation(arcs)
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'position', tween, { base: rest, onComplete: o.onComplete });
}

export function heartbeat(target: PuaTarget, options: HeartbeatOptions = {}): void {
  const rest = takeRestScale(target);
  const strength = options.strength ?? 0.12;
  target.scale.copyFrom(rest);

  const tween = new Tween(target.scale)
    .to(
      xyPath(scaleBy(rest, 1 + strength), rest, rest, scaleBy(rest, 1 + strength * 0.8), rest, rest),
      options.duration ?? 1000
    )
    .interpolation(phases(...arc(0.18), [0.04], ...arc(0.2), [0.58]))
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(target, 'scale', tween, { base: rest });
}

export function float(target: PuaTarget, options: FloatOptions = {}): void {
  const rest = takeRestPosition(target);
  target.position.copyFrom(rest);

  const tween = new Tween(target.position)
    .to({ y: [rest.y - (options.height ?? 10), rest.y] }, options.duration ?? 2000)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(target, 'position', tween, { base: rest });
}

export function rubberBand(target: PuaTarget, end?: PuaEnd<RubberBandOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  const strength = o.strength ?? 0.25;
  target.scale.copyFrom(rest);

  const tween = new Tween(target.scale)
    .to(xyPath(...RUBBER_BAND.map((k) => scaleBy(rest, 1 + k * strength, 1 - k * strength))), o.duration ?? 900)
    .interpolation(phases(...RUBBER_BAND_TIMING))
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function stamp(target: PuaTarget, end?: PuaEnd<StampOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  const alpha = appear(target);
  const duration = o.duration ?? 450;
  target.scale.copyFrom(scaleBy(rest, o.from ?? 2.5));

  fadeTo(target, alpha, duration * 0.7, o.delay, Easing.Quadratic.In);
  const tween = new Tween(target.scale)
    .to(rest, duration)
    .easing(resolveEasing(o.easing, 'cubicIn'))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function rollIn(target: PuaTarget, end?: PuaEnd<RollInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(target);
  const rotation = takeRestRotation(target);
  const alpha = appear(target);
  const distance = o.distance ?? Math.max(80, visualSize(target).width * 1.5);
  const turns = (o.turns ?? 1) * Math.PI * 2;
  const duration = o.duration ?? 700;
  const easing = resolveEasing(o.easing, 'cubicOut');
  const side = o.direction === 'right' ? 1 : -1;
  target.rotation = rotation + side * turns;
  target.position.set(rest.x + side * distance, rest.y);

  fadeTo(target, alpha, duration * 0.5, o.delay, Easing.Quadratic.Out);
  const roll = new Tween(target)
    .to({ rotation }, duration)
    .easing(easing)
    .delay(o.delay ?? 0);
  play(target, 'rotation', roll, { base: { rotation } });

  const travel = new Tween(target.position)
    .to(rest, duration)
    .easing(easing)
    .delay(o.delay ?? 0);
  play(target, 'position', travel, { base: rest, onComplete: o.onComplete });
}

export function flipIn(target: PuaTarget, end?: PuaEnd<FlipInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  const alpha = appear(target);
  const duration = o.duration ?? 600;
  if (o.axis === 'y') target.scale.set(rest.x, 0);
  else target.scale.set(0, rest.y);

  fadeTo(target, alpha, duration * 0.4, o.delay, Easing.Quadratic.Out);
  const tween = new Tween(target.scale)
    .to(rest, duration)
    .easing(resolveEasing(o.easing, 'backOut'))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function swirl(target: PuaTarget, end?: PuaEnd<SwirlOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  const rotation = takeRestRotation(target);
  const alpha = appear(target);
  const duration = o.duration ?? 700;
  const easing = resolveEasing(o.easing, 'cubicOut');
  target.rotation = rotation - (o.turns ?? 1) * Math.PI * 2;
  target.scale.set(0);

  fadeTo(target, alpha, duration * 0.5, o.delay, Easing.Quadratic.Out);
  const unwind = new Tween(target)
    .to({ rotation }, duration)
    .easing(easing)
    .delay(o.delay ?? 0);
  play(target, 'rotation', unwind, { base: { rotation } });

  const grow = new Tween(target.scale)
    .to(rest, duration)
    .easing(easing)
    .delay(o.delay ?? 0);
  play(target, 'scale', grow, { base: rest, onComplete: o.onComplete });
}

export function jump(target: PuaTarget, end?: PuaEnd<JumpOptions>): void {
  const o = resolveEnd(end);
  const restPosition = takeRestPosition(target);
  const restScale = takeRestScale(target);
  const height = o.height ?? Math.max(24, visualSize(target).height * 0.6);
  const squash = o.squash ?? 0.2;
  const duration = o.duration ?? 700;
  const squashed = (amount: number) => scaleBy(restScale, 1 + amount, 1 - amount);
  target.position.copyFrom(restPosition);
  target.scale.copyFrom(restScale);

  const leap = new Tween(target.position)
    .to({ y: [restPosition.y, restPosition.y - height, restPosition.y, restPosition.y] }, duration)
    .interpolation(phases([0.2], ...arc(0.6), [0.2]))
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'position', leap, { base: restPosition, onComplete: o.onComplete });

  const deform = new Tween(target.scale)
    .to(xyPath(squashed(squash), restScale, squashed(-squash * 0.5), restScale, squashed(squash * 0.6), restScale), duration)
    .interpolation(phases(...arc(0.2), ...arc(0.6), ...arc(0.2)))
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'scale', deform, { base: restScale });
}

export function impact(target: PuaTarget, end?: PuaEnd<ImpactOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  const strength = o.strength ?? 0.3;
  target.scale.copyFrom(rest);

  const tween = new Tween(target.scale)
    .to(xyPath(scaleBy(rest, 1 + strength, 1 - strength), rest), o.duration ?? 350)
    .interpolation(phases([0.25, Easing.Quadratic.Out], [0.75, overshootOut(0.12)]))
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function elasticIn(target: PuaTarget, end?: PuaEnd<ElasticInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  target.visible = true;
  target.scale.copyFrom(scaleBy(rest, o.from ?? 0));

  const tween = new Tween(target.scale)
    .to(rest, o.duration ?? 900)
    .easing(resolveEasing(o.easing, 'elasticOut'))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function bounceIn(target: PuaTarget, end?: PuaEnd<BounceInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  const alpha = appear(target);
  const duration = o.duration ?? 800;
  target.scale.copyFrom(scaleBy(rest, o.from ?? 0));

  fadeTo(target, alpha, duration * 0.3, o.delay, Easing.Quadratic.Out);
  const tween = new Tween(target.scale)
    .to(rest, duration)
    .easing(resolveEasing(o.easing, 'bounceOut'))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function popOut(target: PuaTarget, end?: PuaEnd<PopOutOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  target.scale.copyFrom(rest);

  const tween = new Tween(target.scale)
    .to(xyPath(scaleBy(rest, 1 + (o.overshoot ?? 0.15)), ZERO), o.duration ?? 350)
    .interpolation(phases([0.3, Easing.Quadratic.Out], [0.7, Easing.Quadratic.In]))
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, {
    base: rest,
    onComplete: () => {
      target.visible = false;
      keepRestScale(target, rest);
      o.onComplete?.();
    }
  });
}

export function lightSpeedIn(target: PuaTarget, end?: PuaEnd<LightSpeedInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(target);
  const alpha = appear(target);
  const distance = o.distance ?? Math.max(80, visualSize(target).width * 1.5);
  const skew = (o.skew ?? 30) * DEG_TO_RAD;
  const restSkew = target.skew.x;
  const duration = o.duration ?? 600;
  const side = o.direction === 'left' ? -1 : 1;
  target.skew.x = restSkew - side * skew;
  target.position.set(rest.x + side * distance, rest.y);

  fadeTo(target, alpha, duration * 0.6, o.delay, Easing.Quadratic.Out);
  const lean = new Tween(target.skew)
    .to({ x: [restSkew + side * skew * 0.6, restSkew - side * skew * 0.15, restSkew] }, duration)
    .interpolation(phases([0.6, Easing.Sinusoidal.InOut], [0.2, Easing.Sinusoidal.InOut], [0.2, Easing.Sinusoidal.InOut]))
    .delay(o.delay ?? 0);
  play(target, 'skew', lean, { base: { skew: restSkew } });

  const dash = new Tween(target.position)
    .to(rest, duration)
    .easing(resolveEasing(o.easing, 'cubicOut'))
    .delay(o.delay ?? 0);
  play(target, 'position', dash, { base: rest, onComplete: o.onComplete });
}

export function vibrate(target: PuaTarget, end?: PuaEnd<VibrateOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestRotation(target);
  target.rotation = rest;

  const tween = new Tween(target)
    .to({ rotation: rest + (o.angle ?? 3) * DEG_TO_RAD }, o.duration ?? 400)
    .easing(oscillation(o.shakes ?? 12, o.easing))
    .delay(o.delay ?? 0);
  play(target, 'rotation', tween, { base: { rotation: rest }, onComplete: o.onComplete });
}

export function flicker(target: PuaTarget, end?: PuaEnd<FlickerOptions>): void {
  const o = resolveEnd(end);
  const alpha = takeRestAlpha(target);
  const intensity = o.intensity ?? 1;
  target.visible = true;
  target.alpha = alpha;

  const tween = new Tween(target)
    .to({ alpha: FLICKER.map((level) => alpha * (1 - intensity * (1 - level))) }, o.duration ?? 800)
    .interpolation(stepped)
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'alpha', tween, {
    base: { alpha },
    onComplete: () => {
      target.alpha = alpha;
      o.onComplete?.();
    }
  });
}

export function blink(target: PuaTarget, options: BlinkOptions = {}): void {
  const alpha = takeRestAlpha(target);
  target.visible = true;
  target.alpha = alpha;

  const tween = new Tween(target)
    .to({ alpha: [alpha * (options.alpha ?? 0)] }, (options.interval ?? 500) * 2)
    .interpolation(stepped)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(target, 'alpha', tween, { base: { alpha } });
}

export function breathe(target: PuaTarget, options: BreatheOptions = {}): void {
  const restScale = takeRestScale(target);
  const alpha = takeRestAlpha(target);
  const peak = scaleBy(restScale, 1 + (options.strength ?? 0.05));
  const dim = alpha * (options.alpha ?? 0.7);
  const duration = options.duration ?? 2400;
  target.scale.copyFrom(restScale);
  target.alpha = dim;

  const swell = new Tween(target.scale)
    .to(xyPath(peak, restScale), duration)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(target, 'scale', swell, { base: restScale });

  const glow = new Tween(target)
    .to({ alpha: [alpha, dim] }, duration)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(target, 'alpha', glow, { base: { alpha } });
}

export function sway(target: PuaTarget, options: SwayOptions = {}): void {
  const rest = takeRestRotation(target);
  const angle = (options.angle ?? 6) * DEG_TO_RAD;
  target.rotation = rest;

  const tween = new Tween(target)
    .to({ rotation: [rest + angle, rest, rest - angle, rest] }, options.duration ?? 2000)
    .interpolation(arcs)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(target, 'rotation', tween, { base: { rotation: rest } });
}

export function jitter(target: PuaTarget, options: JitterOptions = {}): void {
  const rest = takeRestPosition(target);
  const amplitude = options.amplitude ?? 2;
  const interval = options.interval ?? 0;
  const scatter = (): void => {
    target.position.set(rest.x + (Math.random() - 0.5) * 2 * amplitude, rest.y + (Math.random() - 0.5) * 2 * amplitude);
  };

  const tween = new Tween(target.position)
    .to({}, interval > 0 ? interval : 1000)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  if (interval > 0) tween.onStart(scatter).onRepeat(scatter);
  else tween.onUpdate(scatter);
  play(target, 'position', tween, { base: rest });
}

function slideDistance(target: PuaTarget, direction: SlideDirection): number {
  const size = visualSize(target);
  return Math.max(60, (DIRECTIONS[direction].x !== 0 ? size.width : size.height) * 1.2);
}

export function fadeIn(target: PuaTarget, end?: PuaEnd<FadeOptions>): void {
  const o = resolveEnd(end);
  const alpha = appear(target);

  const tween = new Tween(target)
    .to({ alpha }, o.duration ?? 300)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  play(target, 'alpha', tween, { base: { alpha }, onComplete: o.onComplete });
}

export function fadeOut(target: PuaTarget, end?: PuaEnd<FadeOptions>): void {
  const o = resolveEnd(end);
  const alpha = takeRestAlpha(target);

  const tween = new Tween(target)
    .to({ alpha: 0 }, o.duration ?? 300)
    .easing(resolveEasing(o.easing, 'quadIn'))
    .delay(o.delay ?? 0);
  play(target, 'alpha', tween, {
    base: { alpha },
    onComplete: () => {
      target.visible = false;
      keepRestAlpha(target, alpha);
      o.onComplete?.();
    }
  });
}

export function slideIn(target: PuaTarget, direction: SlideDirection, end?: PuaEnd<SlideOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(target);
  const alpha = appear(target);
  const dir = DIRECTIONS[direction];
  const distance = o.distance ?? slideDistance(target, direction);
  const duration = o.duration ?? 450;
  target.position.set(rest.x + dir.x * distance, rest.y + dir.y * distance);

  fadeTo(target, alpha, duration * 0.6, o.delay, Easing.Quadratic.Out);
  const tween = new Tween(target.position)
    .to(rest, duration)
    .easing(resolveEasing(o.easing, 'cubicOut'))
    .delay(o.delay ?? 0);
  play(target, 'position', tween, { base: rest, onComplete: o.onComplete });
}

export function slideOut(target: PuaTarget, direction: SlideDirection, end?: PuaEnd<SlideOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(target);
  const dir = DIRECTIONS[direction];
  const distance = o.distance ?? slideDistance(target, direction);
  const duration = o.duration ?? 400;

  fadeAway(target, duration, o.delay);
  const tween = new Tween(target.position)
    .to({ x: rest.x + dir.x * distance, y: rest.y + dir.y * distance }, duration)
    .easing(resolveEasing(o.easing, 'cubicIn'))
    .delay(o.delay ?? 0);
  play(target, 'position', tween, {
    base: rest,
    onComplete: () => {
      target.visible = false;
      keepRestPosition(target, rest);
      o.onComplete?.();
    }
  });
}

export function zoomIn(target: PuaTarget, end?: PuaEnd<ZoomInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  const alpha = appear(target);
  const duration = o.duration ?? 400;
  target.scale.copyFrom(scaleBy(rest, o.from ?? 0.3));

  fadeTo(target, alpha, duration * 0.6, o.delay, Easing.Quadratic.Out);
  const tween = new Tween(target.scale)
    .to(rest, duration)
    .easing(resolveEasing(o.easing, 'cubicOut'))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function zoomOut(target: PuaTarget, end?: PuaEnd<ZoomOutOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  const duration = o.duration ?? 350;

  fadeAway(target, duration, o.delay);
  const tween = new Tween(target.scale)
    .to(scaleBy(rest, o.to ?? 1.8), duration)
    .easing(resolveEasing(o.easing, 'cubicIn'))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, {
    base: rest,
    onComplete: () => {
      target.visible = false;
      keepRestScale(target, rest);
      o.onComplete?.();
    }
  });
}

export function flipOut(target: PuaTarget, end?: PuaEnd<FlipOutOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  const duration = o.duration ?? 400;
  target.scale.copyFrom(rest);

  fadeAway(target, duration, o.delay);
  const tween = new Tween(target.scale)
    .to(o.axis === 'y' ? { y: 0 } : { x: 0 }, duration)
    .easing(resolveEasing(o.easing, 'backIn'))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, {
    base: rest,
    onComplete: () => {
      target.visible = false;
      keepRestScale(target, rest);
      o.onComplete?.();
    }
  });
}

export function rollOut(target: PuaTarget, end?: PuaEnd<RollOutOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(target);
  const rotation = takeRestRotation(target);
  const distance = o.distance ?? Math.max(80, visualSize(target).width * 1.5);
  const turns = (o.turns ?? 1) * Math.PI * 2;
  const duration = o.duration ?? 600;
  const easing = resolveEasing(o.easing, 'cubicIn');
  const side = o.direction === 'left' ? -1 : 1;
  target.rotation = rotation;
  target.position.copyFrom(rest);

  fadeAway(target, duration, o.delay);
  const roll = new Tween(target)
    .to({ rotation: rotation + side * turns }, duration)
    .easing(easing)
    .delay(o.delay ?? 0);
  play(target, 'rotation', roll, {
    base: { rotation },
    onComplete: () => {
      target.rotation = rotation;
    }
  });

  const travel = new Tween(target.position)
    .to({ x: rest.x + side * distance }, duration)
    .easing(easing)
    .delay(o.delay ?? 0);
  play(target, 'position', travel, {
    base: rest,
    onComplete: () => {
      target.visible = false;
      keepRestPosition(target, rest);
      o.onComplete?.();
    }
  });
}

export function springOut(target: PuaTarget, end?: PuaEnd<SpringOutOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  const strength = o.strength ?? 1;
  target.scale.copyFrom(rest);

  const tween = new Tween(target.scale)
    .to(xyPath(scaleBy(rest, 1 - 0.1 * strength), scaleBy(rest, 1 + 0.12 * strength), ZERO), o.duration ?? 500)
    .interpolation(phases([0.2, Easing.Sinusoidal.InOut], [0.35, Easing.Sinusoidal.InOut], [0.45, Easing.Sinusoidal.InOut]))
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, {
    base: rest,
    onComplete: () => {
      target.visible = false;
      keepRestScale(target, rest);
      o.onComplete?.();
    }
  });
}

export function fallOut(target: PuaTarget, end?: PuaEnd<FallOutOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(target);
  const rotation = takeRestRotation(target);
  const distance = o.distance ?? Math.max(80, visualSize(target).height * 1.5);
  const duration = o.duration ?? 600;
  target.rotation = rotation;
  target.position.copyFrom(rest);

  fadeAway(target, duration, o.delay);
  const tilt = new Tween(target)
    .to({ rotation: rotation + (o.angle ?? 20) * DEG_TO_RAD }, duration)
    .easing(Easing.Quadratic.Out)
    .delay(o.delay ?? 0);
  play(target, 'rotation', tilt, {
    base: { rotation },
    onComplete: () => {
      target.rotation = rotation;
    }
  });

  const fall = new Tween(target.position)
    .to({ y: rest.y + distance }, duration)
    .easing(resolveEasing(o.easing, 'quadIn'))
    .delay(o.delay ?? 0);
  play(target, 'position', fall, {
    base: rest,
    onComplete: () => {
      target.visible = false;
      keepRestPosition(target, rest);
      o.onComplete?.();
    }
  });
}

export function punchUp(target: PuaTarget, end?: PuaEnd<PunchUpOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(target);
  target.scale.copyFrom(rest);

  const tween = new Tween(target.scale)
    .to(xyPath(scaleBy(rest, 1 + (o.strength ?? 0.25)), rest), o.duration ?? 320)
    .interpolation(phases([0.3, Easing.Quadratic.Out], [0.7, overshootOut(0.15)]))
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(target, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function coinFlip(target: PuaTarget, end?: PuaEnd<CoinFlipOptions>): void {
  const o = resolveEnd(end);
  const restScale = takeRestScale(target);
  const restPosition = takeRestPosition(target);
  const height = o.height ?? Math.max(24, visualSize(target).height * 0.5);
  const duration = o.duration ?? 800;
  const pace = timeWarp(o.easing);
  target.position.copyFrom(restPosition);
  target.scale.copyFrom(restScale);

  const toss = new Tween(target.position)
    .to({ y: [restPosition.y - height, restPosition.y] }, duration)
    .interpolation(arcs)
    .easing(pace)
    .delay(o.delay ?? 0);
  play(target, 'position', toss, { base: restPosition });

  const turn = new Tween(target.scale)
    .to({ x: alternating(-restScale.x, restScale.x, o.flips ?? 2) }, duration)
    .interpolation(swing)
    .easing((t) => Easing.Sinusoidal.InOut(pace(t)))
    .delay(o.delay ?? 0);
  play(target, 'scale', turn, { base: restScale, onComplete: o.onComplete });
}

export function nod(target: PuaTarget, end?: PuaEnd<NodOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(target);
  const amplitude = o.amplitude ?? Math.min(16, Math.max(5, visualSize(target).height * 0.08));
  target.position.copyFrom(rest);

  const tween = new Tween(target.position)
    .to({ y: rest.y + amplitude }, o.duration ?? 450)
    .easing(oscillation((o.nods ?? 2) * 2, o.easing))
    .delay(o.delay ?? 0);
  play(target, 'position', tween, { base: rest, onComplete: o.onComplete });
}

export function spinLoop(target: PuaTarget, options: SpinLoopOptions = {}): void {
  const rest = takeRestRotation(target);
  const turn = options.clockwise === false ? -Math.PI * 2 : Math.PI * 2;
  target.rotation = rest;

  const tween = new Tween(target)
    .to({ rotation: rest + turn }, options.duration ?? 1200)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(target, 'rotation', tween, { base: { rotation: rest } });
}

export function orbit(target: PuaTarget, options: OrbitOptions = {}): void {
  const rest = takeRestPosition(target);
  const radius = options.radius ?? 8;
  const turn = options.clockwise === false ? -Math.PI * 2 : Math.PI * 2;
  target.position.copyFrom(rest);

  const tween = new Tween(target.position)
    .to(
      {
        x: loopPath(8, (p) => rest.x + Math.sin(p * turn) * radius),
        y: loopPath(8, (p) => rest.y + (1 - Math.cos(p * turn)) * radius)
      },
      options.duration ?? 1800
    )
    .interpolation(Interpolation.CatmullRom)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(target, 'position', tween, { base: rest });
}

export function ping(target: PuaTarget, options: PingOptions = {}): void {
  const rest = takeRestScale(target);
  const alpha = takeRestAlpha(target);
  const duration = options.duration ?? 1200;
  target.visible = true;
  target.scale.copyFrom(rest);
  target.alpha = alpha;

  const expand = new Tween(target.scale)
    .to(scaleBy(rest, options.scale ?? 1.6), duration)
    .easing(Easing.Quadratic.Out)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(target, 'scale', expand, { base: rest });

  const fading = new Tween(target)
    .to({ alpha: 0 }, duration)
    .easing(Easing.Quadratic.In)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(target, 'alpha', fading, { base: { alpha } });
}
