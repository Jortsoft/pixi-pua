import { Easing, Tween } from '@tweenjs/tween.js';
import { oscillation, overshootOut, resolveEasing, swelling, timeWarp } from '../core/easing.js';
import { play } from '../core/engine.js';
import { appear, fadeAway, fadeTo } from '../core/fade.js';
import { DEG_TO_RAD, scaleBy } from '../core/geometry.js';
import { arc, arcs, phases, swing, xyPath } from '../core/keyframes.js';
import { resolveEnd } from '../core/options.js';
import { keepRestScale, takeRestAlpha, takeRestPosition, takeRestRotation, takeRestScale } from '../core/rest.js';
import type { PuaEnd, PuaOptions, PuaTarget } from '../types.js';

export interface ButtonPressOptions extends PuaOptions {
  duration?: number;
  depth?: number;
  overshoot?: number;
}

export interface ButtonIdleOptions {
  duration?: number;
  strength?: number;
  tilt?: number;
  delay?: number;
}

export interface ButtonHopOptions {
  interval?: number;
  height?: number;
  delay?: number;
  duration?: number;
}

const HOP_LENGTH = 600;
const releaseEase = overshootOut(0.08);

export function buttonPress(button: PuaTarget, end?: PuaEnd<ButtonPressOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(button);
  const release = o.overshoot === undefined ? releaseEase : overshootOut(o.overshoot);
  button.scale.copyFrom(rest);

  const tween = new Tween(button.scale)
    .to(xyPath(scaleBy(rest, o.depth ?? 0.9), rest), o.duration ?? 180)
    .interpolation(phases([0.4, Easing.Quadratic.Out], [0.6, release]))
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(button, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function buttonIdle(button: PuaTarget, options: ButtonIdleOptions = {}): void {
  const restScale = takeRestScale(button);
  const restRotation = takeRestRotation(button);
  const duration = options.duration ?? 1200;
  const tilt = (options.tilt ?? 2) * DEG_TO_RAD;
  button.scale.copyFrom(restScale);

  const breathing = new Tween(button.scale)
    .to(xyPath(scaleBy(restScale, 1 + (options.strength ?? 0.06)), restScale), duration)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(button, 'scale', breathing, { base: restScale });

  if (tilt === 0) return;
  button.rotation = restRotation;

  const tilting = new Tween(button)
    .to({ rotation: [restRotation + tilt, restRotation, restRotation - tilt, restRotation] }, duration)
    .interpolation(arcs)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(button, 'rotation', tilting, { base: { rotation: restRotation } });
}

export function buttonHop(button: PuaTarget, options: ButtonHopOptions = {}): void {
  const rest = takeRestPosition(button);
  const interval = options.interval ?? 1800;
  const hop = Math.min(options.duration ?? HOP_LENGTH, interval);
  button.position.copyFrom(rest);

  const tween = new Tween(button.position)
    .to({ y: [rest.y - (options.height ?? 14), rest.y, rest.y] }, interval)
    .interpolation(phases([hop * 0.35, Easing.Quadratic.Out], [hop * 0.65, Easing.Bounce.Out], [interval - hop]))
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(button, 'position', tween, { base: rest });
}

export interface ButtonDownOptions extends PuaOptions {
  duration?: number;
  depth?: number;
}

export interface ButtonUpOptions extends PuaOptions {
  duration?: number;
  overshoot?: number;
}

export interface ButtonWiggleOptions {
  interval?: number;
  angle?: number;
  wiggles?: number;
  delay?: number;
  duration?: number;
}

export interface ButtonSqueezeOptions {
  interval?: number;
  strength?: number;
  delay?: number;
  duration?: number;
}

const WIGGLE_LENGTH = 600;
const SQUEEZE_LENGTH = 450;

export function buttonDown(button: PuaTarget, end?: PuaEnd<ButtonDownOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(button);

  const tween = new Tween(button.scale)
    .to(scaleBy(rest, o.depth ?? 0.9), o.duration ?? 120)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  play(button, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function buttonUp(button: PuaTarget, end?: PuaEnd<ButtonUpOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(button);
  const release = o.overshoot === undefined ? releaseEase : overshootOut(o.overshoot);
  const pace = timeWarp(o.easing);

  const tween = new Tween(button.scale)
    .to(rest, o.duration ?? 220)
    .easing((t) => release(pace(t)))
    .delay(o.delay ?? 0);
  play(button, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function buttonWiggle(button: PuaTarget, options: ButtonWiggleOptions = {}): void {
  const rest = takeRestRotation(button);
  const interval = options.interval ?? 2000;
  const length = Math.min(options.duration ?? WIGGLE_LENGTH, interval);
  const delay = options.delay ?? 0;
  button.rotation = rest;

  const tween = new Tween(button)
    .to({ rotation: rest + (options.angle ?? 6) * DEG_TO_RAD }, length)
    .easing(oscillation(options.wiggles ?? 3))
    .delay(delay)
    .repeat(Infinity)
    .repeatDelay(interval - length + delay);
  play(button, 'rotation', tween, { base: { rotation: rest } });
}

export function buttonSqueeze(button: PuaTarget, options: ButtonSqueezeOptions = {}): void {
  const rest = takeRestScale(button);
  const interval = options.interval ?? 2000;
  const length = Math.min(options.duration ?? SQUEEZE_LENGTH, interval);
  const strength = options.strength ?? 0.12;
  const delay = options.delay ?? 0;
  button.scale.copyFrom(rest);

  const tween = new Tween(button.scale)
    .to(scaleBy(rest, 1 + strength, 1 - strength), length)
    .easing(oscillation(2))
    .delay(delay)
    .repeat(Infinity)
    .repeatDelay(interval - length + delay);
  play(button, 'scale', tween, { base: rest });
}

export interface ButtonInOptions extends PuaOptions {
  duration?: number;
  lift?: number;
  scale?: number;
}

export interface ButtonOutOptions extends PuaOptions {
  duration?: number;
}

export interface ButtonPopOptions extends PuaOptions {
  duration?: number;
  strength?: number;
}

export interface ButtonShakeOptions extends PuaOptions {
  duration?: number;
  amplitude?: number;
  shakes?: number;
}

export interface ButtonPulseOptions {
  interval?: number;
  strength?: number;
  delay?: number;
  duration?: number;
}

export interface ButtonFloatOptions {
  duration?: number;
  height?: number;
  delay?: number;
}

export interface ButtonTadaOptions {
  interval?: number;
  strength?: number;
  angle?: number;
  delay?: number;
  duration?: number;
  wiggles?: number;
}

export interface ButtonBlinkOptions {
  duration?: number;
  alpha?: number;
  delay?: number;
}

const PULSE_LENGTH = 520;
const TADA_LENGTH = 700;
const enterEase = overshootOut(0.2);
const popEase = overshootOut(0.15);

export function buttonIn(button: PuaTarget, end?: PuaEnd<ButtonInOptions>): void {
  const o = resolveEnd(end);
  const restScale = takeRestScale(button);
  const restPosition = takeRestPosition(button);
  const alpha = appear(button);
  const duration = o.duration ?? 450;
  button.scale.copyFrom(scaleBy(restScale, o.scale ?? 0.6));
  button.position.set(restPosition.x, restPosition.y + (o.lift ?? 24));

  fadeTo(button, alpha, duration * 0.5, o.delay);
  const rise = new Tween(button.position)
    .to(restPosition, duration)
    .easing(resolveEasing(o.easing, 'cubicOut'))
    .delay(o.delay ?? 0);
  play(button, 'position', rise, { base: restPosition });

  const grow = new Tween(button.scale)
    .to(restScale, duration)
    .easing(o.easing === undefined ? enterEase : resolveEasing(o.easing, 'backOut'))
    .delay(o.delay ?? 0);
  play(button, 'scale', grow, { base: restScale, onComplete: o.onComplete });
}

export function buttonOut(button: PuaTarget, end?: PuaEnd<ButtonOutOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(button);
  const duration = o.duration ?? 280;

  fadeAway(button, duration, o.delay);
  const tween = new Tween(button.scale)
    .to({ x: 0, y: 0 }, duration)
    .easing(resolveEasing(o.easing, 'backIn'))
    .delay(o.delay ?? 0);
  play(button, 'scale', tween, {
    base: rest,
    onComplete: () => {
      keepRestScale(button, rest);
      button.visible = false;
      o.onComplete?.();
    }
  });
}

export function buttonPop(button: PuaTarget, end?: PuaEnd<ButtonPopOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(button);
  button.scale.copyFrom(rest);

  const tween = new Tween(button.scale)
    .to(xyPath(scaleBy(rest, 1 + (o.strength ?? 0.15)), rest), o.duration ?? 300)
    .interpolation(phases([0.3, Easing.Quadratic.Out], [0.7, popEase]))
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0);
  play(button, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function buttonShake(button: PuaTarget, end?: PuaEnd<ButtonShakeOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(button);
  button.position.copyFrom(rest);

  const tween = new Tween(button.position)
    .to({ x: rest.x + (o.amplitude ?? 8) }, o.duration ?? 400)
    .easing(oscillation(o.shakes ?? 6, o.easing))
    .delay(o.delay ?? 0);
  play(button, 'position', tween, { base: rest, onComplete: o.onComplete });
}

export function buttonPulse(button: PuaTarget, options: ButtonPulseOptions = {}): void {
  const rest = takeRestScale(button);
  const interval = options.interval ?? 1600;
  const length = Math.min(options.duration ?? PULSE_LENGTH, interval);
  const strength = options.strength ?? 0.1;
  button.scale.copyFrom(rest);

  const tween = new Tween(button.scale)
    .to(xyPath(scaleBy(rest, 1 + strength), rest, rest, scaleBy(rest, 1 + strength * 0.7), rest, rest), interval)
    .interpolation(phases(...arc(length * 0.45), [length * 0.05], ...arc(length * 0.5), [interval - length]))
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(button, 'scale', tween, { base: rest });
}

export function buttonFloat(button: PuaTarget, options: ButtonFloatOptions = {}): void {
  const rest = takeRestPosition(button);
  button.position.copyFrom(rest);

  const tween = new Tween(button.position)
    .to({ y: [rest.y - (options.height ?? 6), rest.y] }, options.duration ?? 1800)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(button, 'position', tween, { base: rest });
}

export function buttonTada(button: PuaTarget, options: ButtonTadaOptions = {}): void {
  const restScale = takeRestScale(button);
  const restRotation = takeRestRotation(button);
  const interval = options.interval ?? 2400;
  const length = Math.min(options.duration ?? TADA_LENGTH, interval);
  const angle = (options.angle ?? 5) * DEG_TO_RAD;
  const delay = options.delay ?? 0;
  button.scale.copyFrom(restScale);
  button.rotation = restRotation;

  const grow = new Tween(button.scale)
    .to(xyPath(scaleBy(restScale, 1 + (options.strength ?? 0.1)), restScale, restScale), interval)
    .interpolation(phases(...arc(length), [interval - length]))
    .delay(delay)
    .repeat(Infinity);
  play(button, 'scale', grow, { base: restScale });

  const wiggle = new Tween(button)
    .to({ rotation: restRotation + angle }, length)
    .easing(oscillation(options.wiggles ?? 5, undefined, swelling))
    .delay(delay)
    .repeat(Infinity)
    .repeatDelay(interval - length + delay);
  play(button, 'rotation', wiggle, { base: { rotation: restRotation } });
}

export function buttonBlink(button: PuaTarget, options: ButtonBlinkOptions = {}): void {
  const alpha = takeRestAlpha(button);
  button.visible = true;
  button.alpha = alpha;

  const tween = new Tween(button)
    .to({ alpha: [alpha * (options.alpha ?? 0.4), alpha] }, options.duration ?? 1200)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(button, 'alpha', tween, { base: { alpha } });
}
