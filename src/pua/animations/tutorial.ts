import { Easing, Interpolation, Tween } from '@tweenjs/tween.js';
import { oscillation, resolveEasing, swelling } from '../core/easing.js';
import { play } from '../core/engine.js';
import { appear, fadeAway, fadeTo } from '../core/fade.js';
import { DEG_TO_RAD, DIRECTIONS, scaleBy } from '../core/geometry.js';
import { arc, loopPath, phases, swing, xyPath } from '../core/keyframes.js';
import type { Phase } from '../core/keyframes.js';
import { resolveEnd } from '../core/options.js';
import { takeRestAlpha, takeRestPosition, takeRestRotation, takeRestScale } from '../core/rest.js';
import type { XY } from '../core/rest.js';
import type { PuaEnd, PuaOptions, PuaTarget, SlideDirection } from '../types.js';

export interface TutorialTapOptions {
  interval?: number;
  duration?: number;
  depth?: number;
  delay?: number;
}

export interface TutorialSwipeOptions {
  interval?: number;
  duration?: number;
  delay?: number;
}

export interface TutorialDragOptions {
  interval?: number;
  duration?: number;
  depth?: number;
  delay?: number;
}

export interface TutorialPointOptions {
  duration?: number;
  distance?: number;
  direction?: SlideDirection;
  delay?: number;
}

function showDuring(
  hand: PuaTarget,
  gesture: number,
  interval: number,
  inShare: number,
  outShare: number,
  delay: number | undefined
): void {
  const alpha = takeRestAlpha(hand);
  hand.alpha = 0;

  const tween = new Tween(hand)
    .to({ alpha: [alpha, alpha, 0, 0] }, interval)
    .interpolation(
      phases([gesture * inShare], [gesture * (1 - inShare - outShare)], [gesture * outShare], [interval - gesture])
    )
    .delay(delay ?? 0)
    .repeat(Infinity);
  play(hand, 'alpha', tween, { base: { alpha } });
}

function pressDuring(
  hand: PuaTarget,
  depth: number,
  gesture: number,
  interval: number,
  down: number,
  up: number,
  delay: number | undefined
): void {
  const rest = takeRestScale(hand);
  const pressed = scaleBy(rest, depth);
  hand.scale.copyFrom(rest);

  const tween = new Tween(hand.scale)
    .to(xyPath(pressed, pressed, rest, rest), interval)
    .interpolation(
      phases(
        [gesture * down, Easing.Quadratic.Out],
        [gesture * (1 - down - up)],
        [gesture * up, Easing.Quadratic.Out],
        [interval - gesture]
      )
    )
    .delay(delay ?? 0)
    .repeat(Infinity);
  play(hand, 'scale', tween, { base: rest });
}

function offsetBy(rest: XY, direction: SlideDirection, distance: number): XY {
  const dir = DIRECTIONS[direction];
  return { x: rest.x + dir.x * distance, y: rest.y + dir.y * distance };
}

export function tutorialTap(hand: PuaTarget, options: TutorialTapOptions = {}): void {
  const rest = takeRestScale(hand);
  const interval = options.interval ?? 1100;
  const tap = Math.min(options.duration ?? 300, interval);
  hand.visible = true;
  hand.scale.copyFrom(rest);

  const tween = new Tween(hand.scale)
    .to(xyPath(scaleBy(rest, options.depth ?? 0.85), rest, rest), interval)
    .interpolation(phases(...arc(tap), [interval - tap]))
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'scale', tween, { base: rest });
}

export function tutorialSwipe(
  hand: PuaTarget,
  direction: SlideDirection,
  distance: number,
  options: TutorialSwipeOptions = {}
): void {
  const rest = takeRestPosition(hand);
  const interval = options.interval ?? 1400;
  const swipe = Math.min(options.duration ?? 700, interval);
  hand.visible = true;
  hand.position.copyFrom(rest);

  const tween = new Tween(hand.position)
    .to(xyPath(offsetBy(rest, direction, distance), rest, rest), interval)
    .interpolation(phases([swipe, Easing.Cubic.InOut], [0], [interval - swipe]))
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'position', tween, { base: rest });
  showDuring(hand, swipe, interval, 0.18, 0.18, options.delay);
}

export function tutorialDrag(hand: PuaTarget, x: number, y: number, options: TutorialDragOptions = {}): void {
  const rest = takeRestPosition(hand);
  const interval = options.interval ?? 1800;
  const drag = Math.min(options.duration ?? 1000, interval);
  const to = { x, y };
  hand.visible = true;
  hand.position.copyFrom(rest);

  pressDuring(hand, options.depth ?? 0.85, drag, interval, 0.15, 0.2, options.delay);
  const tween = new Tween(hand.position)
    .to(xyPath(rest, to, to, rest, rest), interval)
    .interpolation(phases([drag * 0.15], [drag * 0.65, Easing.Cubic.InOut], [drag * 0.2], [0], [interval - drag]))
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'position', tween, { base: rest });
  showDuring(hand, drag, interval, 0.1, 0.1, options.delay);
}

export function tutorialPoint(hand: PuaTarget, options: TutorialPointOptions = {}): void {
  const rest = takeRestPosition(hand);
  hand.visible = true;
  hand.position.copyFrom(rest);

  const tween = new Tween(hand.position)
    .to(xyPath(offsetBy(rest, options.direction ?? 'bottom', options.distance ?? 14), rest), options.duration ?? 900)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'position', tween, { base: rest });
}

export interface TutorialDoubleTapOptions {
  interval?: number;
  duration?: number;
  gap?: number;
  depth?: number;
  delay?: number;
}

export interface TutorialHoldOptions {
  interval?: number;
  hold?: number;
  depth?: number;
  delay?: number;
  press?: number;
}

export interface TutorialCircleOptions {
  duration?: number;
  radius?: number;
  clockwise?: boolean;
  delay?: number;
}

export interface TutorialPathOptions {
  interval?: number;
  duration?: number;
  depth?: number;
  delay?: number;
}

export interface TutorialTapSequenceOptions {
  interval?: number;
  tapDuration?: number;
  moveDuration?: number;
  depth?: number;
  delay?: number;
}

export interface Point {
  x: number;
  y: number;
}

export function tutorialDoubleTap(hand: PuaTarget, options: TutorialDoubleTapOptions = {}): void {
  const rest = takeRestScale(hand);
  const interval = options.interval ?? 1400;
  const tap = options.duration ?? 160;
  const gap = options.gap ?? 120;
  const pressed = scaleBy(rest, options.depth ?? 0.85);
  hand.visible = true;
  hand.scale.copyFrom(rest);

  const tween = new Tween(hand.scale)
    .to(xyPath(pressed, rest, rest, pressed, rest, rest), interval)
    .interpolation(phases(...arc(tap), [gap], ...arc(tap), [interval - tap * 2 - gap]))
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'scale', tween, { base: rest });
}

export function tutorialHold(hand: PuaTarget, options: TutorialHoldOptions = {}): void {
  const press = options.press ?? 150;
  const gesture = press * 2 + (options.hold ?? 800);
  hand.visible = true;

  pressDuring(
    hand,
    options.depth ?? 0.85,
    gesture,
    Math.max(options.interval ?? 2000, gesture),
    press / gesture,
    press / gesture,
    options.delay
  );
}

export function tutorialCircle(hand: PuaTarget, options: TutorialCircleOptions = {}): void {
  const rest = takeRestPosition(hand);
  const radius = options.radius ?? 50;
  const turn = options.clockwise === false ? -Math.PI * 2 : Math.PI * 2;
  hand.visible = true;
  hand.position.copyFrom(rest);

  const tween = new Tween(hand.position)
    .to(
      {
        x: loopPath(8, (p) => rest.x + Math.sin(p * turn) * radius),
        y: loopPath(8, (p) => rest.y + (1 - Math.cos(p * turn)) * radius)
      },
      options.duration ?? 1600
    )
    .interpolation(Interpolation.CatmullRom)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'position', tween, { base: rest });
}

export function tutorialPath(hand: PuaTarget, points: Point[], options: TutorialPathOptions = {}): void {
  const rest = takeRestPosition(hand);
  const interval = options.interval ?? 2600;
  const gesture = Math.min(options.duration ?? 1800, interval);
  const route = [rest, ...points];
  const lengths = route.slice(1).map((point, i) => Math.hypot(point.x - route[i].x, point.y - route[i].y));
  const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
  hand.visible = true;
  hand.position.copyFrom(rest);

  pressDuring(hand, options.depth ?? 0.85, gesture, interval, 0.15, 0.15, options.delay);
  const tween = new Tween({ travelled: 0 })
    .to({ travelled: [0, total, total, 0, 0] }, interval)
    .interpolation(
      phases([gesture * 0.15], [gesture * 0.7, Easing.Sinusoidal.InOut], [gesture * 0.15], [0], [interval - gesture])
    )
    .delay(options.delay ?? 0)
    .repeat(Infinity)
    .onUpdate(({ travelled }) => hand.position.copyFrom(alongRoute(route, lengths, travelled)));
  play(hand, 'position', tween, { base: rest });
  showDuring(hand, gesture, interval, 0.1, 0.1, options.delay);
}

export function tutorialTapSequence(hand: PuaTarget, points: Point[], options: TutorialTapSequenceOptions = {}): void {
  const rest = takeRestPosition(hand);
  const restScale = takeRestScale(hand);
  const alpha = takeRestAlpha(hand);
  const tap = options.tapDuration ?? 300;
  const move = options.moveDuration ?? 350;
  const pressed = scaleBy(restScale, options.depth ?? 0.85);
  const stops = [rest, ...points];
  const length = stops.length * (tap + move);
  const interval = Math.max(options.interval ?? length + 600, length);
  const pause = interval - length;
  const fade = Math.min(300, pause);
  hand.visible = true;
  hand.position.copyFrom(rest);
  hand.scale.copyFrom(restScale);
  hand.alpha = alpha;

  const travel = new Tween(hand.position)
    .to(xyPath(...stops.flatMap((stop, i) => [stop, stops[i + 1] ?? stop]), rest, rest), interval)
    .interpolation(phases(...stops.flatMap((): Phase[] => [[tap], [move, Easing.Sinusoidal.InOut]]), [0], [pause]))
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'position', travel, { base: rest });

  const tapping = new Tween(hand.scale)
    .to(xyPath(...stops.flatMap(() => [pressed, restScale, restScale]), restScale), interval)
    .interpolation(phases(...stops.flatMap(() => [...arc(tap), [move] as Phase]), [pause]))
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'scale', tapping, { base: restScale });

  const hidden = pause > 0 ? 0 : alpha;
  const fading = new Tween(hand)
    .to({ alpha: [alpha, hidden, hidden] }, interval)
    .interpolation(phases([length], [fade], [pause - fade]))
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'alpha', fading, { base: { alpha } });
}

function alongRoute(route: Point[], lengths: number[], distance: number): Point {
  let remaining = distance;
  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= lengths[i] || i === lengths.length - 1) {
      const k = lengths[i] === 0 ? 1 : Math.min(1, remaining / lengths[i]);
      return { x: route[i].x + (route[i + 1].x - route[i].x) * k, y: route[i].y + (route[i + 1].y - route[i].y) * k };
    }
    remaining -= lengths[i];
  }
  return route[route.length - 1];
}

export interface TutorialScrubOptions {
  duration?: number;
  depth?: number;
  delay?: number;
}

export interface TutorialFlickOptions {
  interval?: number;
  duration?: number;
  depth?: number;
  delay?: number;
}

export interface TutorialArcOptions {
  interval?: number;
  duration?: number;
  height?: number;
  depth?: number;
  delay?: number;
}

export interface TutorialWaveOptions {
  interval?: number;
  angle?: number;
  waves?: number;
  delay?: number;
  duration?: number;
}

export interface TutorialFigureEightOptions {
  duration?: number;
  width?: number;
  height?: number;
  delay?: number;
}

export interface TutorialInOptions extends PuaOptions {
  duration?: number;
  direction?: SlideDirection;
  distance?: number;
}

const WAVE_LENGTH = 900;

export function tutorialScrub(
  hand: PuaTarget,
  direction: SlideDirection,
  distance: number,
  options: TutorialScrubOptions = {}
): void {
  const rest = takeRestPosition(hand);
  const restScale = takeRestScale(hand);
  const pressed = scaleBy(restScale, options.depth ?? 0.85);
  const duration = options.duration ?? 900;
  hand.visible = true;
  hand.position.copyFrom(rest);
  hand.scale.copyFrom(pressed);

  const hold = new Tween(hand.scale).to(pressed, duration).repeat(Infinity);
  play(hand, 'scale', hold, { base: restScale });

  const rub = new Tween(hand.position)
    .to(xyPath(offsetBy(rest, direction, distance), rest), duration)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'position', rub, { base: rest });
}

export function tutorialFlick(
  hand: PuaTarget,
  direction: SlideDirection,
  distance: number,
  options: TutorialFlickOptions = {}
): void {
  const rest = takeRestPosition(hand);
  const interval = options.interval ?? 1500;
  const flick = Math.min(options.duration ?? 550, interval);
  hand.visible = true;
  hand.position.copyFrom(rest);

  pressDuring(hand, options.depth ?? 0.85, flick, interval, 0.3, 0.7, options.delay);
  const tween = new Tween(hand.position)
    .to(xyPath(rest, offsetBy(rest, direction, distance), rest, rest), interval)
    .interpolation(phases([flick * 0.3], [flick * 0.7, Easing.Cubic.Out], [0], [interval - flick]))
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'position', tween, { base: rest });
  showDuring(hand, flick, interval, 0.15, 0.4, options.delay);
}

export function tutorialArc(hand: PuaTarget, x: number, y: number, options: TutorialArcOptions = {}): void {
  const rest = takeRestPosition(hand);
  const interval = options.interval ?? 1800;
  const gesture = Math.min(options.duration ?? 1000, interval);
  const height = options.height ?? 60;
  hand.visible = true;
  hand.position.copyFrom(rest);

  pressDuring(hand, options.depth ?? 0.85, gesture, interval, 0.15, 0.2, options.delay);
  const tween = new Tween({ flight: 0 })
    .to({ flight: [0, 1, 1, 0, 0] }, interval)
    .interpolation(
      phases([gesture * 0.15], [gesture * 0.65, Easing.Sinusoidal.InOut], [gesture * 0.2], [0], [interval - gesture])
    )
    .delay(options.delay ?? 0)
    .repeat(Infinity)
    .onUpdate(({ flight }) => {
      hand.position.set(
        rest.x + (x - rest.x) * flight,
        rest.y + (y - rest.y) * flight - height * Math.sin(flight * Math.PI)
      );
    });
  play(hand, 'position', tween, { base: rest });
  showDuring(hand, gesture, interval, 0.1, 0.1, options.delay);
}

export function tutorialWave(hand: PuaTarget, options: TutorialWaveOptions = {}): void {
  const rest = takeRestRotation(hand);
  const interval = options.interval ?? 1800;
  const length = Math.min(options.duration ?? WAVE_LENGTH, interval);
  const angle = (options.angle ?? 14) * DEG_TO_RAD;
  const delay = options.delay ?? 0;
  hand.visible = true;
  hand.rotation = rest;

  const tween = new Tween(hand)
    .to({ rotation: rest + angle }, length)
    .easing(oscillation((options.waves ?? 2) * 2, undefined, swelling))
    .delay(delay)
    .repeat(Infinity)
    .repeatDelay(interval - length + delay);
  play(hand, 'rotation', tween, { base: { rotation: rest } });
}

export function tutorialFigureEight(hand: PuaTarget, options: TutorialFigureEightOptions = {}): void {
  const rest = takeRestPosition(hand);
  const width = options.width ?? 120;
  const height = options.height ?? 50;
  hand.visible = true;
  hand.position.copyFrom(rest);

  const tween = new Tween(hand.position)
    .to(
      {
        x: loopPath(16, (p) => rest.x + Math.sin(p * Math.PI * 2) * width * 0.5),
        y: loopPath(16, (p) => rest.y + Math.sin(p * Math.PI * 4) * height * 0.5)
      },
      options.duration ?? 2200
    )
    .interpolation(Interpolation.CatmullRom)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(hand, 'position', tween, { base: rest });
}

export function tutorialIn(hand: PuaTarget, end?: PuaEnd<TutorialInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(hand);
  const alpha = appear(hand);
  const duration = o.duration ?? 350;
  hand.position.copyFrom(offsetBy(rest, o.direction ?? 'bottom', o.distance ?? 40));

  fadeTo(hand, alpha, duration, o.delay);
  const tween = new Tween(hand.position)
    .to(rest, duration)
    .easing(resolveEasing(o.easing, 'cubicOut'))
    .delay(o.delay ?? 0);
  play(hand, 'position', tween, { base: rest, onComplete: o.onComplete });
}

export function tutorialOut(hand: PuaTarget, end?: PuaEnd<TutorialInOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestPosition(hand);
  const duration = o.duration ?? 300;

  fadeAway(hand, duration, o.delay);
  const tween = new Tween(hand.position)
    .to(offsetBy(rest, o.direction ?? 'bottom', o.distance ?? 40), duration)
    .easing(resolveEasing(o.easing, 'cubicIn'))
    .delay(o.delay ?? 0);
  play(hand, 'position', tween, {
    base: rest,
    onComplete: () => {
      hand.visible = false;
      hand.position.copyFrom(rest);
      o.onComplete?.();
    }
  });
}
