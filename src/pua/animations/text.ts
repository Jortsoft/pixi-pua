import { Easing, Tween } from '@tweenjs/tween.js';
import { Color } from 'pixi.js';
import type { Text } from 'pixi.js';
import { arches, resolveEasing, timeWarp } from '../core/easing.js';
import { find, play } from '../core/engine.js';
import { appear, fadeAway, fadeTo } from '../core/fade.js';
import { scaleBy } from '../core/geometry.js';
import { phases, swing, xyPath } from '../core/keyframes.js';
import type { Phase } from '../core/keyframes.js';
import { resolveEnd } from '../core/options.js';
import { getStroke, restoreStroke, setStroke } from '../core/compat.js';
import { takeRestAlpha, takeRestScale } from '../core/rest.js';
import type { PuaEnd, PuaOptions } from '../types.js';

export interface TypewriterOptions extends PuaOptions {
  by?: 'char' | 'word';
  cursor?: string;
  cursorBlink?: number;
}

export interface ScrambleOptions extends PuaOptions {
  chars?: string;
}

export interface CountOptions extends PuaOptions {
  from?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  separator?: string;
}

export interface TrackOptions extends PuaOptions {
  spacing?: number;
}

const SCRAMBLE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&?';

export function typewriter(text: Text, duration: number, end?: PuaEnd<TypewriterOptions>): void {
  const o = resolveEnd(end);
  const full = text.text;
  const units = o.by === 'word' ? full.match(/\S+\s*/g) ?? [full] : Array.from(full);
  const cursor = o.cursor ?? '';
  const blink = Math.max(1, o.cursorBlink ?? 250);
  text.visible = true;
  text.text = cursor;

  const tween = new Tween({ typed: 0 })
    .to({ typed: units.length }, duration)
    .easing(resolveEasing(o.easing, 'linear'))
    .delay(o.delay ?? 0)
    .onUpdate(({ typed }, elapsed) => {
      const caret = cursor && Math.floor((elapsed * duration) / blink) % 2 === 0 ? cursor : '';
      const next = units.slice(0, Math.min(units.length, Math.floor(typed + 1e-6))).join('') + caret;
      if (next !== text.text) text.text = next;
    });
  play(text, 'text', tween, {
    onStop: () => {
      text.text = full;
    },
    onComplete: () => {
      text.text = full;
      o.onComplete?.();
    }
  });
}

export function backspace(text: Text, duration: number, end?: PuaEnd<BackspaceOptions>): void {
  const o = resolveEnd(end);
  const full = text.text;
  const units = o.by === 'word' ? full.match(/\S+\s*/g) ?? [full] : Array.from(full);

  const tween = new Tween({ erased: 0 })
    .to({ erased: units.length }, duration)
    .easing(resolveEasing(o.easing, 'linear'))
    .delay(o.delay ?? 0)
    .onUpdate(({ erased }) => {
      const next = units.slice(0, Math.max(0, units.length - Math.floor(erased + 1e-6))).join('');
      if (next !== text.text) text.text = next;
    });
  play(text, 'text', tween, {
    onStop: () => {
      text.text = full;
    },
    onComplete: () => {
      text.text = '';
      o.onComplete?.();
    }
  });
}

export function scramble(text: Text, duration: number, end?: PuaEnd<ScrambleOptions>): void {
  const o = resolveEnd(end);
  const full = Array.from(text.text);
  const chars = o.chars ?? SCRAMBLE_CHARS;
  const render = (resolved: number): void => {
    text.text = full
      .map((ch, i) => (i < resolved || ch.trim() === '' ? ch : chars[Math.floor(Math.random() * chars.length)]))
      .join('');
  };
  text.visible = true;
  render(0);

  const tween = new Tween({ resolved: 0 })
    .to({ resolved: full.length }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0)
    .onUpdate(({ resolved }) => render(Math.floor(resolved + 1e-6)));
  play(text, 'text', tween, {
    onStop: () => {
      text.text = full.join('');
    },
    onComplete: () => {
      text.text = full.join('');
      o.onComplete?.();
    }
  });
}

export function slotCount(text: Text, to: number, duration: number, end?: PuaEnd<SlotCountOptions>): void {
  const o = resolveEnd(end);
  let value = String(Math.abs(Math.round(to)));
  while (value.length < (o.digits ?? 0)) value = '0' + value;
  const reel = Array.from(value);
  const render = (locked: number): void => {
    text.text =
      (o.prefix ?? '') +
      reel.map((digit, i) => (i < locked ? digit : String(Math.floor(Math.random() * 10)))).join('') +
      (o.suffix ?? '');
  };
  text.visible = true;
  render(0);

  const tween = new Tween({ locked: 0 })
    .to({ locked: reel.length }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0)
    .onUpdate(({ locked }) => render(Math.floor(locked + 1e-6)));
  play(text, 'text', tween, {
    onStop: () => render(reel.length),
    onComplete: () => {
      render(reel.length);
      o.onComplete?.();
    }
  });
}

export function countTo(text: Text, to: number, duration: number, end?: PuaEnd<CountOptions>): void {
  const o = resolveEnd(end);
  const format = (value: number): string =>
    (o.prefix ?? '') + withSeparator(value.toFixed(o.decimals ?? 0), o.separator) + (o.suffix ?? '');
  const show = (value: number): void => {
    const next = format(value);
    if (next !== text.text) text.text = next;
  };

  const tween = new Tween({ value: o.from ?? parseNumber(text.text) })
    .to({ value: to }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0)
    .onUpdate(({ value }) => show(value));
  play(text, 'text', tween, {
    onComplete: () => {
      show(to);
      o.onComplete?.();
    }
  });
}

export function textTimer(text: Text, seconds: number, end?: PuaEnd<TextTimerOptions>): void {
  const o = resolveEnd(end);
  const to = o.to ?? 0;
  const show = (left: number): void => {
    const whole = Math.max(0, Math.ceil(left - 1e-6));
    const rest = whole % 60;
    const next = o.format === 'ss' ? String(whole) : Math.floor(whole / 60) + ':' + (rest < 10 ? '0' : '') + rest;
    if (next !== text.text) text.text = next;
  };
  text.visible = true;
  show(seconds);

  const tween = new Tween({ left: seconds })
    .to({ left: to }, Math.abs(seconds - to) * 1000)
    .easing(timeWarp(o.easing))
    .delay(o.delay ?? 0)
    .onUpdate(({ left }) => show(left));
  play(text, 'text', tween, {
    onComplete: () => {
      show(to);
      o.onComplete?.();
    }
  });
}

export function trackIn(text: Text, duration: number, end?: PuaEnd<TrackOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestSpacing(text);
  const alpha = appear(text);
  text.style.letterSpacing = rest + (o.spacing ?? 24);

  fadeTo(text, alpha, duration, o.delay);
  const tween = new Tween(text.style)
    .to({ letterSpacing: rest }, duration)
    .easing(resolveEasing(o.easing, 'cubicOut'))
    .delay(o.delay ?? 0);
  play(text, 'spacing', tween, { base: { spacing: rest }, onComplete: o.onComplete });
}

export function trackOut(text: Text, duration: number, end?: PuaEnd<TrackOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestSpacing(text);
  text.style.letterSpacing = rest;

  fadeAway(text, duration, o.delay);
  const tween = new Tween(text.style)
    .to({ letterSpacing: rest + (o.spacing ?? 24) }, duration)
    .easing(resolveEasing(o.easing, 'cubicIn'))
    .delay(o.delay ?? 0);
  play(text, 'spacing', tween, {
    base: { spacing: rest },
    onComplete: () => {
      text.style.letterSpacing = rest;
      o.onComplete?.();
    }
  });
}

export function trackPulse(text: Text, options: TrackPulseOptions = {}): void {
  const rest = takeRestSpacing(text);
  text.style.letterSpacing = rest;

  const tween = new Tween(text.style)
    .to({ letterSpacing: [rest + (options.spacing ?? 8), rest] }, options.duration ?? 1600)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity);
  play(text, 'spacing', tween, {
    base: { spacing: rest },
    onStop: () => {
      text.style.letterSpacing = rest;
    }
  });
}

export function textColor(text: Text, color: number, duration: number, end?: PuaEnd): void {
  const o = resolveEnd(end);
  const from = fillToHex(text.style.fill);

  const tween = new Tween({ mix: 0 })
    .to({ mix: 1 }, duration)
    .easing(resolveEasing(o.easing, 'quadOut'))
    .delay(o.delay ?? 0)
    .onUpdate(({ mix }) => {
      text.style.fill = lerpColor(from, color, mix);
    });
  play(text, 'color', tween, {
    onComplete: () => {
      text.style.fill = color;
      o.onComplete?.();
    }
  });
}

export function textColorPulse(text: Text, color: number, options: TextColorPulseOptions = {}): void {
  const from = fillToHex(text.style.fill);

  const tween = new Tween({ mix: 0 })
    .to({ mix: [1, 0] }, options.duration ?? 1000)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity)
    .onUpdate(({ mix }) => {
      text.style.fill = lerpColor(from, color, mix);
    });
  play(text, 'color', tween, {
    onStop: () => {
      text.style.fill = from;
    }
  });
}

export function textFlash(text: Text, color: number, end?: PuaEnd<TextFlashOptions>): void {
  const o = resolveEnd(end);
  const from = fillToHex(text.style.fill);
  const restore = (): void => {
    text.style.fill = from;
  };

  const tween = new Tween({ mix: 0 })
    .to({ mix: 1 }, o.duration ?? 500)
    .easing(arches(o.flashes ?? 2, o.easing))
    .delay(o.delay ?? 0)
    .onUpdate(({ mix }) => {
      text.style.fill = lerpColor(from, color, mix);
    });
  play(text, 'color', tween, {
    onStop: restore,
    onComplete: () => {
      restore();
      o.onComplete?.();
    }
  });
}

export function textRainbow(text: Text, options: TextRainbowOptions = {}): void {
  const from = text.style.fill;
  const saturation = options.saturation ?? 0.9;
  const lightness = options.lightness ?? 0.6;

  const tween = new Tween({ hue: 0 })
    .to({ hue: 1 }, options.duration ?? 2400)
    .delay(options.delay ?? 0)
    .repeat(Infinity)
    .onUpdate(({ hue }) => {
      text.style.fill = hslToHex(hue, saturation, lightness);
    });
  play(text, 'color', tween, {
    onStop: () => {
      text.style.fill = from;
    }
  });
}

export function textStrokePulse(text: Text, options: TextStrokePulseOptions = {}): void {
  const rest = getStroke(text);
  const color = options.color ?? rest.color;

  const tween = new Tween({ width: rest.width })
    .to({ width: [options.thickness ?? rest.width + 6, rest.width] }, options.duration ?? 1000)
    .interpolation(swing)
    .delay(options.delay ?? 0)
    .repeat(Infinity)
    .onUpdate(({ width }) => setStroke(text, color, width));
  play(text, 'stroke', tween, { onStop: () => restoreStroke(text, rest) });
}

export function textCycle(text: Text, words: string[], options: TextCycleOptions = {}): void {
  const original = text.text;
  const alpha = takeRestAlpha(text);
  const list = words.length > 0 ? words : [original];
  const interval = options.interval ?? 1500;
  const fade = Math.min(options.duration ?? 300, interval / 2);
  const word: Phase[] = [[fade, Easing.Quadratic.Out], [interval - fade * 2], [fade, Easing.Quadratic.In]];
  text.visible = true;
  text.alpha = 0;

  const tween = new Tween(text)
    .to({ alpha: list.flatMap(() => [alpha, alpha, 0]) }, interval * list.length)
    .interpolation(phases(...list.flatMap(() => word)))
    .delay(options.delay ?? 0)
    .repeat(Infinity)
    .onUpdate((_, elapsed) => {
      const next = list[Math.min(list.length - 1, Math.floor(elapsed * list.length))];
      if (next !== text.text) text.text = next;
    });
  play(text, 'text', tween, {
    onStop: () => {
      text.text = original;
      text.alpha = alpha;
    }
  });
}

export function countdown(text: Text, end?: PuaEnd<CountdownOptions>): void {
  const o = resolveEnd(end);
  const from = Math.max(1, Math.round(o.from ?? 3));
  const finale = o.end ?? 'GO!';
  const rest = takeRestScale(text);
  const punched = scaleBy(rest, 1 + (o.punch ?? 0.3));
  const steps = Array.from({ length: from + 1 }, (_, i) => (i < from ? String(from - i) : finale));
  const pace = timeWarp(o.easing);
  const settle = (): void => {
    text.scale.copyFrom(rest);
  };
  text.visible = true;
  settle();

  const tween = new Tween(text.scale)
    .to(xyPath(...steps.flatMap(() => [punched, rest, rest])), (o.interval ?? 800) * steps.length)
    .interpolation(phases(...steps.flatMap((): Phase[] => [[0], [1, Easing.Quadratic.Out], [1]])))
    .easing(pace)
    .delay(o.delay ?? 0)
    .onUpdate((_, elapsed) => {
      const next = steps[Math.min(steps.length - 1, Math.floor(pace(elapsed) * steps.length))];
      if (next !== text.text) text.text = next;
    });
  play(text, 'text', tween, {
    onStop: settle,
    onComplete: () => {
      settle();
      o.onComplete?.();
    }
  });
}

export function textSwap(text: Text, value: string, end?: PuaEnd<TextSwapOptions>): void {
  const o = resolveEnd(end);
  const rest = takeRestScale(text);
  const pace = timeWarp(o.easing);
  const settle = (): void => {
    text.text = value;
    text.scale.copyFrom(rest);
  };
  text.visible = true;
  text.scale.copyFrom(rest);

  const tween = new Tween(text.scale)
    .to(xyPath({ x: 0, y: 0 }, rest), o.duration ?? 320)
    .interpolation(phases([1, Easing.Quadratic.In], [1, Easing.Back.Out]))
    .easing(pace)
    .delay(o.delay ?? 0)
    .onUpdate((_, elapsed) => {
      if (pace(elapsed) >= 0.5 && text.text !== value) text.text = value;
    });
  play(text, 'text', tween, {
    onStop: settle,
    onComplete: () => {
      settle();
      o.onComplete?.();
    }
  });
}

export function ellipsis(text: Text, options: EllipsisOptions = {}): void {
  const original = text.text;
  const count = Math.max(1, Math.round(options.count ?? 3));
  const dot = options.dot ?? '.';
  text.visible = true;

  const tween = new Tween({ dots: 0 })
    .to({ dots: count + 1 }, (options.interval ?? 350) * (count + 1))
    .delay(options.delay ?? 0)
    .repeat(Infinity)
    .onUpdate(({ dots }) => {
      const next = original + dot.repeat(Math.min(count, Math.floor(dots)));
      if (next !== text.text) text.text = next;
    });
  play(text, 'text', tween, {
    onStop: () => {
      text.text = original;
    }
  });
}

export function typeCycle(text: Text, words: string[], options: TypeCycleOptions = {}): void {
  const original = text.text;
  const list = (words.length > 0 ? words : [original]).map((word) => Array.from(word));
  const speed = options.speed ?? 70;
  const hold = options.hold ?? 900;
  const erase = Math.max(1, options.deleteSpeed ?? speed / 2);
  const cursor = options.cursor ?? '';
  const spans = list.map((letters) => letters.length * (speed + erase) + hold);
  const total = spans.reduce((sum, span) => sum + span, 0);
  text.visible = true;

  const tween = new Tween({ time: 0 })
    .to({ time: total }, total)
    .delay(options.delay ?? 0)
    .repeat(Infinity)
    .onUpdate(({ time }) => {
      let i = 0;
      while (i < list.length - 1 && time >= spans[i]) time -= spans[i++];
      const letters = list[i];
      const typing = letters.length * speed;
      let count = letters.length;
      if (time < typing) count = Math.floor(time / speed);
      else if (time >= typing + hold) count = Math.max(0, letters.length - Math.floor((time - typing - hold) / erase));
      const next = letters.slice(0, count).join('') + cursor;
      if (next !== text.text) text.text = next;
    });
  play(text, 'text', tween, {
    onStop: () => {
      text.text = original;
    }
  });
}

function takeRestSpacing(text: Text): number {
  return find(text, 'spacing')?.base?.spacing ?? text.style.letterSpacing;
}

function parseNumber(value: string): number {
  const parsed = parseFloat(value.replace(/[^\d.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

function withSeparator(value: string, separator?: string): string {
  if (!separator) return value;
  const [whole, fraction] = value.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, separator);
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

function fillToHex(fill: unknown): number {
  let value = Array.isArray(fill) ? fill[0] : fill;
  if (value !== null && typeof value === 'object' && 'color' in value) value = value.color;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return new Color(value).toNumber();
  return 0xffffff;
}

function lerpColor(from: number, to: number, t: number): number {
  const channel = (shift: number): number => {
    const a = (from >> shift) & 255;
    const b = (to >> shift) & 255;
    return Math.round(a + (b - a) * t);
  };
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

export interface BackspaceOptions extends PuaOptions {
  by?: 'char' | 'word';
}

export interface TextCycleOptions {
  interval?: number;
  duration?: number;
  delay?: number;
}

export interface CountdownOptions extends PuaOptions {
  from?: number;
  interval?: number;
  end?: string;
  punch?: number;
}

export interface TextColorPulseOptions {
  duration?: number;
  delay?: number;
}

export interface TextStrokePulseOptions {
  duration?: number;
  thickness?: number;
  color?: number;
  delay?: number;
}

export interface TextSwapOptions extends PuaOptions {
  duration?: number;
}

export interface TextTimerOptions extends PuaOptions {
  to?: number;
  format?: 'mm:ss' | 'ss';
}

export interface EllipsisOptions {
  interval?: number;
  count?: number;
  dot?: string;
  delay?: number;
}

export interface TypeCycleOptions {
  speed?: number;
  hold?: number;
  cursor?: string;
  delay?: number;
  deleteSpeed?: number;
}

export interface TextRainbowOptions {
  duration?: number;
  saturation?: number;
  lightness?: number;
  delay?: number;
}

export interface TextFlashOptions extends PuaOptions {
  duration?: number;
  flashes?: number;
}

export interface SlotCountOptions extends PuaOptions {
  digits?: number;
  prefix?: string;
  suffix?: string;
}

export interface TrackPulseOptions {
  duration?: number;
  spacing?: number;
  delay?: number;
}

function hslToHex(h: number, s: number, l: number): number {
  const a = s * Math.min(l, 1 - l);
  const part = (n: number): number => {
    const k = (n + h * 12) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return (part(0) << 16) | (part(8) << 8) | part(4);
}
