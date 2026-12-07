import { Easing, Tween } from '@tweenjs/tween.js';
import { resolveEasing } from '../core/easing.js';
import { play } from '../core/engine.js';
import { appear, fadeAway, fadeTo } from '../core/fade.js';
import { DEG_TO_RAD, offscreenOffset, scaleBy, visualSize } from '../core/geometry.js';
import { swing } from '../core/keyframes.js';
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
import type { EasingName, PuaCallback, PuaEasing, PuaEnd, PuaOptions, PuaTarget, SlideDirection } from '../types.js';
import { bounce, jelly, pop, pulse, tada } from './presets.js';

export interface PopupOptions extends PuaOptions {
  scale?: number;
}

export interface CtaParts {
  overlay?: PuaTarget;
  panel?: PuaTarget;
  title?: PuaTarget;
  button?: PuaTarget;
}

export interface CtaOptions extends PuaOptions {
  duration?: number;
  stagger?: number;
  pulseButton?: boolean;
  entrance?: CtaEntrance;
  exit?: CtaExit;
  overlayAlpha?: number;
  titleOffset?: number;
}

interface Step {
  length: number;
  begin: (delay: number, done: PuaCallback) => void;
}

const OVERLAY_ALPHA = 0.6;
const TITLE_RISE = 16;

export function popupIn(popup: PuaTarget, duration: number, end?: PuaEnd<PopupOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(popup);
  const alpha = appear(popup);
  popup.scale.copyFrom(scaleBy(rest, o.scale ?? 0.6));

  fadeTo(popup, alpha, duration * 0.6, o.delay);
  const tween = new Tween(popup.scale)
    .to(rest, duration)
    .easing(resolveEasing(o.easing, 'backOut'))
    .delay(o.delay ?? 0);
  play(popup, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function popupOut(popup: PuaTarget, duration: number, end?: PuaEnd<PopupOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(popup);

  fadeAway(popup, duration, o.delay, Easing.Cubic.In);
  const tween = new Tween(popup.scale)
    .to(scaleBy(rest, o.scale ?? 0.6), duration)
    .easing(resolveEasing(o.easing, 'backIn'))
    .delay(o.delay ?? 0);
  play(popup, 'scale', tween, {
    base: rest,
    onComplete: () => {
      keepRestScale(popup, rest);
      o.onComplete?.();
    }
  });
}

export function popupDrop(popup: PuaTarget, duration: number, end?: PuaEnd): void {
  slideOnto(popup, 'top', duration, resolveEnd(end), 'bounceOut');
}

export function popupSlideUp(popup: PuaTarget, duration: number, end?: PuaEnd): void {
  slideOnto(popup, 'bottom', duration, resolveEnd(end), 'backOut');
}

export function popupSlideIn(popup: PuaTarget, direction: SlideDirection, duration: number, end?: PuaEnd): void {
  slideOnto(popup, direction, duration, resolveEnd(end), 'backOut');
}

export function popupSlideDown(popup: PuaTarget, duration: number, end?: PuaEnd): void {
  slideOff(popup, 'bottom', duration, resolveEnd(end));
}

export function popupSlideOut(popup: PuaTarget, direction: SlideDirection, duration: number, end?: PuaEnd): void {
  slideOff(popup, direction, duration, resolveEnd(end));
}

function slideOnto(popup: PuaTarget, edge: SlideDirection, duration: number, o: PuaOptions, easing: EasingName): void {
  const rest = takeRestPosition(popup);
  popup.visible = true;
  popup.position.copyFrom(rest);
  const offset = offscreenOffset(popup, edge);
  popup.position.set(rest.x + offset.x, rest.y + offset.y);

  const tween = new Tween(popup.position)
    .to(rest, duration)
    .easing(resolveEasing(o.easing, easing))
    .delay(o.delay ?? 0);
  play(popup, 'position', tween, { base: rest, onComplete: o.onComplete });
}

function slideOff(popup: PuaTarget, edge: SlideDirection, duration: number, o: PuaOptions): void {
  const rest = takeRestPosition(popup);
  const offset = offscreenOffset(popup, edge);

  const tween = new Tween(popup.position)
    .to({ x: popup.x + offset.x, y: popup.y + offset.y }, duration)
    .easing(resolveEasing(o.easing, 'cubicIn'))
    .delay(o.delay ?? 0);
  play(popup, 'position', tween, {
    base: rest,
    onComplete: () => {
      keepRestPosition(popup, rest);
      popup.visible = false;
      o.onComplete?.();
    }
  });
}

export function popupFlipIn(popup: PuaTarget, duration: number, end?: PuaEnd): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(popup);
  const alpha = appear(popup);
  popup.scale.set(0, rest.y);

  fadeTo(popup, alpha, duration * 0.4, o.delay);
  growTo(popup, rest, duration, o, 'backOut');
}

export function popupBounceIn(popup: PuaTarget, duration: number, end?: PuaEnd): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(popup);
  const alpha = appear(popup);
  popup.scale.set(0);

  fadeTo(popup, alpha, duration * 0.3, o.delay);
  growTo(popup, rest, duration, o, 'bounceOut');
}

export function popupElasticIn(popup: PuaTarget, duration: number, end?: PuaEnd): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(popup);
  const alpha = appear(popup);
  popup.scale.set(0);

  fadeTo(popup, alpha, duration * 0.2, o.delay);
  growTo(popup, rest, duration, o, 'elasticOut');
}

export function popupUnfoldIn(popup: PuaTarget, duration: number, end?: PuaEnd): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(popup);
  const alpha = appear(popup);
  popup.scale.set(rest.x, 0);

  fadeTo(popup, alpha, duration * 0.4, o.delay);
  growTo(popup, rest, duration, o, 'backOut');
}

function growTo(
  popup: PuaTarget,
  rest: { x: number; y: number },
  duration: number,
  o: PuaOptions,
  easing: EasingName
): void {
  const tween = new Tween(popup.scale)
    .to(rest, duration)
    .easing(resolveEasing(o.easing, easing))
    .delay(o.delay ?? 0);
  play(popup, 'scale', tween, { base: rest, onComplete: o.onComplete });
}

export function popupSwingIn(popup: PuaTarget, duration: number, end?: PuaEnd<SwingInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(popup);
  const rotation = takeRestRotation(popup);
  const alpha = appear(popup);
  popup.rotation = rotation - (o.angle ?? 12) * DEG_TO_RAD;
  popup.scale.copyFrom(scaleBy(rest, o.scale ?? 0.8));

  fadeTo(popup, alpha, duration * 0.5, o.delay);
  const swingBack = new Tween(popup)
    .to({ rotation }, duration)
    .easing(resolveEasing(o.easing, 'backOut'))
    .delay(o.delay ?? 0);
  play(popup, 'rotation', swingBack, { base: { rotation } });
  growTo(popup, rest, duration, o, 'backOut');
}

export function popupSpinIn(popup: PuaTarget, duration: number, end?: PuaEnd<SpinInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(popup);
  const rotation = takeRestRotation(popup);
  const alpha = appear(popup);
  popup.rotation = rotation - (o.turns ?? 1) * Math.PI * 2;
  popup.scale.set(0);

  fadeTo(popup, alpha, duration * 0.5, o.delay);
  const unwind = new Tween(popup)
    .to({ rotation }, duration)
    .easing(resolveEasing(o.easing, 'cubicOut'))
    .delay(o.delay ?? 0);
  play(popup, 'rotation', unwind, { base: { rotation } });
  growTo(popup, rest, duration, o, 'cubicOut');
}

export function popupZoomOut(popup: PuaTarget, duration: number, end?: PuaEnd<PopupOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(popup);

  fadeAway(popup, duration, o.delay, Easing.Cubic.In);
  shrinkTo(popup, rest, scaleBy(rest, o.scale ?? 1.4), duration, o, 'cubicIn');
}

export function popupFlipOut(popup: PuaTarget, duration: number, end?: PuaEnd): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(popup);

  fadeAway(popup, duration, o.delay, Easing.Cubic.In);
  shrinkTo(popup, rest, { x: 0, y: rest.y }, duration, o, 'backIn');
}

export function popupSwingOut(popup: PuaTarget, duration: number, end?: PuaEnd<SwingInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(popup);
  const rotation = takeRestRotation(popup);

  fadeAway(popup, duration, o.delay, Easing.Cubic.In);
  const swingAway = new Tween(popup)
    .to({ rotation: rotation + (o.angle ?? 12) * DEG_TO_RAD }, duration)
    .easing(resolveEasing(o.easing, 'backIn'))
    .delay(o.delay ?? 0);
  play(popup, 'rotation', swingAway, { base: { rotation } });
  shrinkTo(popup, rest, scaleBy(rest, o.scale ?? 0.8), duration, o, 'backIn', () => {
    popup.rotation = rotation;
  });
}

function shrinkTo(
  popup: PuaTarget,
  rest: { x: number; y: number },
  to: { x: number; y: number },
  duration: number,
  o: PuaOptions,
  easing: EasingName,
  reset?: PuaCallback
): void {
  const tween = new Tween(popup.scale)
    .to(to, duration)
    .easing(resolveEasing(o.easing, easing))
    .delay(o.delay ?? 0);
  play(popup, 'scale', tween, {
    base: rest,
    onComplete: () => {
      keepRestScale(popup, rest);
      reset?.();
      popup.visible = false;
      o.onComplete?.();
    }
  });
}

export function popupFallOut(popup: PuaTarget, duration: number, end?: PuaEnd<PopupFallOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(popup);
  const rotation = takeRestRotation(popup);
  const offset = offscreenOffset(popup, 'bottom');

  const tilt = new Tween(popup)
    .to({ rotation: rotation + (o.angle ?? 10) * DEG_TO_RAD }, duration * 0.5)
    .easing(Easing.Quadratic.Out)
    .delay(o.delay ?? 0);
  play(popup, 'rotation', tilt, { base: { rotation } });

  const fall = new Tween(popup.position)
    .to({ x: popup.x + offset.x, y: popup.y + offset.y }, duration)
    .easing(resolveEasing(o.easing, 'cubicIn'))
    .delay(o.delay ?? 0);
  play(popup, 'position', fall, {
    base: rest,
    onComplete: () => {
      keepRestPosition(popup, rest);
      popup.rotation = rotation;
      popup.visible = false;
      o.onComplete?.();
    }
  });
}

export function overlayIn(overlay: PuaTarget, duration: number, end?: PuaEnd<OverlayOptions>): void {
  const o = resolveEnd(end);
  const alpha = o.alpha ?? takeRestAlpha(overlay, OVERLAY_ALPHA);
  overlay.visible = true;
  overlay.alpha = 0;

  const tween = new Tween(overlay)
    .to({ alpha }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  play(overlay, 'alpha', tween, { base: { alpha }, onComplete: o.onComplete });
}

export function overlayOut(overlay: PuaTarget, duration: number, end?: PuaEnd): void {
  const o = resolveEnd(end);
  const alpha = takeRestAlpha(overlay, OVERLAY_ALPHA);

  const tween = new Tween(overlay)
    .to({ alpha: 0 }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0);
  play(overlay, 'alpha', tween, {
    base: { alpha },
    onComplete: () => {
      keepRestAlpha(overlay, alpha);
      overlay.visible = false;
      o.onComplete?.();
    }
  });
}

export function overlayPulse(overlay: PuaTarget, options: OverlayPulseOptions = {}): void {
  const alpha = takeRestAlpha(overlay, OVERLAY_ALPHA);
  overlay.visible = true;
  overlay.alpha = alpha;

  const tween = new Tween(overlay)
    .to({ alpha: [alpha * (1 - (options.strength ?? 0.35)), alpha] }, options.duration ?? 1600)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(overlay, 'alpha', tween, { base: { alpha } });
}

export function ctaShow(parts: CtaParts, end?: PuaEnd<CtaOptions>): void {
  const o = resolveEnd(end);
  const duration = o.duration ?? 350;
  const steps: Step[] = [];

  if (parts.overlay) {
    const overlay = parts.overlay;
    steps.push({
      length: duration,
      begin: (delay, done) => overlayIn(overlay, duration, { alpha: o.overlayAlpha, delay, onComplete: done })
    });
  }

  if (parts.panel) {
    const panel = parts.panel;
    const entrance = o.entrance ?? 'pop';
    steps.push({
      length: duration * ENTRANCE_LENGTH[entrance],
      begin: (delay, done) => enter(panel, entrance, duration, { delay, easing: o.easing, onComplete: done })
    });
  }

  if (parts.title) {
    const title = parts.title;
    steps.push({
      length: duration,
      begin: (delay, done) => rise(title, duration, delay, o.titleOffset ?? TITLE_RISE, done)
    });
  }

  if (parts.button) {
    const button = parts.button;
    steps.push({
      length: 420,
      begin: (delay, done) =>
        pop(button, {
          delay,
          onComplete: () => {
            if (o.pulseButton !== false) pulse(button);
            done();
          }
        })
    });
  }

  schedule(steps, o.delay ?? 0, o.stagger ?? 120, o.onComplete);
}

export function ctaHide(parts: CtaParts, end?: PuaEnd<CtaOptions>): void {
  const o = resolveEnd(end);
  const duration = o.duration ?? 250;
  const steps: Step[] = [];

  if (parts.button) {
    const button = parts.button;
    steps.push({
      length: duration,
      begin: (delay, done) => shrink(button, duration, delay, o.easing, () => hide(button, done))
    });
  }

  if (parts.title) {
    const title = parts.title;
    steps.push({ length: duration, begin: (delay, done) => dimTitle(title, duration, delay, () => hide(title, done)) });
  }

  if (parts.panel) {
    const panel = parts.panel;
    const kind = o.exit ?? 'shrink';
    steps.push({
      length: duration * EXIT_LENGTH[kind],
      begin: (delay, done) => exit(panel, kind, duration, { delay, easing: o.easing, onComplete: () => hide(panel, done) })
    });
  }

  if (parts.overlay) {
    const overlay = parts.overlay;
    steps.push({ length: duration, begin: (delay, done) => overlayOut(overlay, duration, { delay, onComplete: done }) });
  }

  schedule(steps, o.delay ?? 0, o.stagger ?? 80, o.onComplete);
}

function rise(title: PuaTarget, duration: number, delay: number, offset: number, done: PuaCallback): void {
  const rest = takeRestPosition(title);
  const alpha = takeRestAlpha(title);
  title.visible = true;
  title.alpha = 0;
  title.position.set(rest.x, rest.y - offset);

  fadeTo(title, alpha, duration, delay);
  const tween = new Tween(title.position).to(rest, duration).easing(Easing.Cubic.Out).delay(delay);
  play(title, 'position', tween, { base: rest, onComplete: done });
}

function dimTitle(title: PuaTarget, duration: number, delay: number, done: PuaCallback): void {
  const alpha = takeRestAlpha(title);

  const tween = new Tween(title).to({ alpha: 0 }, duration).easing(Easing.Quadratic.Out).delay(delay);
  play(title, 'alpha', tween, { base: { alpha }, onComplete: done });
}

function shrink(target: PuaTarget, duration: number, delay: number, easing: PuaEasing | undefined, done: PuaCallback): void {
  const rest = takeRestScale(target);

  const tween = new Tween(target.scale).to({ x: 0, y: 0 }, duration).easing(resolveEasing(easing, 'backIn')).delay(delay);
  play(target, 'scale', tween, {
    base: rest,
    onComplete: () => {
      keepRestScale(target, rest);
      done();
    }
  });
}

function hide(target: PuaTarget, done: PuaCallback): void {
  target.visible = false;
  done();
}

function schedule(steps: Step[], start: number, stagger: number, onComplete?: PuaCallback): void {
  let last = -1;
  let lastEnd = -Infinity;

  steps.forEach((step, i) => {
    const end = start + i * stagger + step.length;
    if (end > lastEnd) {
      lastEnd = end;
      last = i;
    }
  });

  steps.forEach((step, i) => step.begin(start + i * stagger, i === last ? () => onComplete?.() : noop));
}

function noop(): void {}

export type CtaEntrance = 'pop' | 'drop' | 'slide' | 'flip' | 'bounce' | 'swing' | 'elastic' | 'unfold' | 'whirl';
export type CtaExit = 'shrink' | 'slide' | 'zoom' | 'flip' | 'swing' | 'fall';

export interface OverlayOptions extends PuaOptions {
  alpha?: number;
}

export interface SwingInOptions extends PuaOptions {
  angle?: number;
  scale?: number;
}

export interface CelebrateOptions extends PuaOptions {
  duration?: number;
  strength?: number;
}

const ENTRANCE_LENGTH: Record<CtaEntrance, number> = {
  pop: 1,
  drop: 2,
  slide: 1.5,
  flip: 1,
  bounce: 2,
  swing: 1,
  elastic: 2.5,
  unfold: 1,
  whirl: 1.5
};
const EXIT_LENGTH: Record<CtaExit, number> = { shrink: 1, slide: 1.5, zoom: 1, flip: 1, swing: 1, fall: 1.5 };

export function ctaCelebrate(parts: CtaParts, end?: PuaEnd<CelebrateOptions>): void {
  const o = resolveEnd(end);
  const duration = o.duration ?? 900;
  const strength = o.strength ?? 1;
  let pending = 0;
  const done = (): void => {
    pending--;
    if (pending === 0) o.onComplete?.();
  };

  if (parts.panel) {
    pending++;
    jelly(parts.panel, { duration, strength: 0.08 * strength, delay: o.delay, easing: o.easing, onComplete: done });
  }
  if (parts.title) {
    pending++;
    tada(parts.title, {
      duration,
      strength: 0.1 * strength,
      angle: 4 * strength,
      delay: o.delay,
      easing: o.easing,
      onComplete: done
    });
  }
  if (parts.button) {
    pending++;
    bounce(parts.button, {
      duration,
      height: Math.max(16, visualSize(parts.button).height * 0.35) * strength,
      delay: o.delay,
      easing: o.easing,
      onComplete: done
    });
  }
  if (pending === 0) o.onComplete?.();
}

function enter(panel: PuaTarget, entrance: CtaEntrance, duration: number, end: PopupOptions): void {
  if (entrance === 'drop') popupDrop(panel, duration * ENTRANCE_LENGTH.drop, end);
  else if (entrance === 'slide') popupSlideUp(panel, duration * ENTRANCE_LENGTH.slide, end);
  else if (entrance === 'flip') popupFlipIn(panel, duration, end);
  else if (entrance === 'bounce') popupBounceIn(panel, duration * ENTRANCE_LENGTH.bounce, end);
  else if (entrance === 'swing') popupSwingIn(panel, duration, end);
  else if (entrance === 'elastic') popupElasticIn(panel, duration * ENTRANCE_LENGTH.elastic, end);
  else if (entrance === 'unfold') popupUnfoldIn(panel, duration, end);
  else if (entrance === 'whirl') popupSpinIn(panel, duration * ENTRANCE_LENGTH.whirl, end);
  else popupIn(panel, duration, end);
}

function exit(panel: PuaTarget, kind: CtaExit, duration: number, end: PopupOptions): void {
  if (kind === 'slide') popupSlideDown(panel, duration * EXIT_LENGTH.slide, end);
  else if (kind === 'zoom') popupZoomOut(panel, duration, end);
  else if (kind === 'flip') popupFlipOut(panel, duration, end);
  else if (kind === 'swing') popupSwingOut(panel, duration, end);
  else if (kind === 'fall') popupFallOut(panel, duration * EXIT_LENGTH.fall, end);
  else popupOut(panel, duration, end);
}

export interface SpinInOptions extends PuaOptions {
  turns?: number;
}

export interface PopupFallOptions extends PuaOptions {
  angle?: number;
}

export interface OverlayPulseOptions {
  duration?: number;
  strength?: number;
  delay?: number;
}
