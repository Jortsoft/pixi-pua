import { Group, Tween } from '@tweenjs/tween.js';
import { Ticker } from 'pixi.js';
import type { Channel, PuaCallback, PuaTarget } from '../types.js';

export interface PlayConfig {
  base?: Record<string, number>;
  onComplete?: PuaCallback;
  onStop?: PuaCallback;
}

export interface Active {
  tween: Tween;
  base?: Record<string, number>;
  onStop?: PuaCallback;
}

type Channels = Partial<Record<Channel, Active>>;

const tweens = new Group();
const registry = new WeakMap<PuaTarget, Channels>();
let clock = 0;
let startClock = 0;
let ticking = false;

export function play(target: PuaTarget, channel: Channel, tween: Tween, config: PlayConfig = {}): void {
  stopChannel(target, channel);

  const active: Active = { tween, base: config.base, onStop: config.onStop };
  tween.onComplete(() => {
    tweens.remove(tween);
    release(target, channel, active);
    config.onComplete?.();
  });

  const channels = registry.get(target) ?? {};
  channels[channel] = active;
  registry.set(target, channels);

  tweens.add(tween);
  tween.start(startClock);
  tween.update(startClock);
  attach();
}

export function find(target: PuaTarget, channel: Channel): Active | undefined {
  return registry.get(target)?.[channel];
}

export function stopChannel(target: PuaTarget, channel: Channel): void {
  const channels = registry.get(target);
  const active = channels?.[channel];
  if (!channels || !active) return;
  delete channels[channel];
  halt(active);
}

export function stop(target: PuaTarget): void {
  const channels = registry.get(target);
  if (!channels) return;
  registry.delete(target);
  for (const active of Object.values(channels)) {
    if (active) halt(active);
  }
}

function halt(active: Active): void {
  tweens.remove(active.tween);
  active.tween.stop();
  active.onStop?.();
}

function release(target: PuaTarget, channel: Channel, active: Active): void {
  const channels = registry.get(target);
  if (channels?.[channel] === active) delete channels[channel];
}

function attach(): void {
  if (ticking) return;
  ticking = true;
  Ticker.shared.add(tick);
}

function detach(): void {
  if (!ticking) return;
  ticking = false;
  Ticker.shared.remove(tick);
}

function tick(): void {
  if (tweens.getAll().length === 0) {
    detach();
    return;
  }

  startClock = clock;
  clock += Ticker.shared.deltaMS;
  tweens.update(clock);
  startClock = clock;
}
