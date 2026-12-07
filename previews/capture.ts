import '../src/index.css';

import { Container, Renderer, Ticker } from 'pixi.js';
import { animationCatalog, AnimationEntry, defaultValues } from '../src/site/catalog';
import { createScene } from '../src/site/pixi/scenes';

type Scheme = 'light' | 'dark';

const WIDTH = 600;
const HEIGHT = 200;
const REFERENCE_HEIGHT = 300;
const STAGE_HEIGHT = 140;
const DOT_GAP = 22;
const DOT_RADIUS = 1.45;
const STEP = 30;
const REPLAY_INTERVAL = 2200;
const LOOP_SCAN = 200;
const LOOP_MIN = 15;
const LOOP_MAX = 150;
const LOOP_FALLBACK = 100;
const LOOP_EXACT = 0.04;
const LOOP_MATCH = 0.2;
const SIGNATURE_WIDTH = 150;
const SIGNATURE_HEIGHT = 50;
const SCHEMES: Scheme[] = ['light', 'dark'];

const log = document.getElementById('log') as HTMLElement;
const renderer = new Renderer({ width: WIDTH, height: HEIGHT, backgroundAlpha: 0, antialias: true, resolution: 1 });
const view = renderer.view as HTMLCanvasElement;
const stage = new Container();
const content = new Container();
content.position.set(WIDTH / 2, HEIGHT / 2);
content.scale.set(HEIGHT / REFERENCE_HEIGHT);
stage.addChild(content);

const frame = canvas(WIDTH, HEIGHT);
const signature = canvas(SIGNATURE_WIDTH, SIGNATURE_HEIGHT);
let now = 1000;

function canvas(width: number, height: number): CanvasRenderingContext2D {
  const el = document.createElement('canvas');
  el.width = width;
  el.height = height;
  return el.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
}

function backdrop(scheme: Scheme): HTMLCanvasElement {
  document.documentElement.dataset.theme = scheme;
  const style = getComputedStyle(document.documentElement);
  const ctx = canvas(WIDTH, HEIGHT);
  const zoom = HEIGHT / STAGE_HEIGHT;
  const gap = DOT_GAP * zoom;

  ctx.fillStyle = style.getPropertyValue('--stage-bg').trim();
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = style.getPropertyValue('--stage-dot').trim();
  for (let x = (WIDTH / 2) % gap; x < WIDTH; x += gap) {
    for (let y = (HEIGHT / 2) % gap; y < HEIGHT; y += gap) {
      ctx.beginPath();
      ctx.arc(x, y, DOT_RADIUS * zoom, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return ctx.canvas;
}

function distance(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i]);
  return sum / a.length;
}

function loopLength(signatures: Uint8ClampedArray[]): number {
  const scores: number[] = [];
  for (let length = LOOP_MIN; length <= LOOP_MAX; length++) {
    const span = signatures.length - length;
    let sum = 0;
    for (let k = 0; k < span; k++) sum += distance(signatures[k], signatures[k + length]);
    scores.push(sum / span);
  }

  const typical = [...scores].sort((a, b) => a - b)[Math.floor(scores.length / 2)];
  if (typical <= 0) return LOOP_FALLBACK;
  const exact = scores.findIndex((score) => score <= typical * LOOP_EXACT);
  if (exact >= 0) return LOOP_MIN + exact;
  const closest = scores.indexOf(Math.min(...scores));
  return scores[closest] <= typical * LOOP_MATCH ? LOOP_MIN + closest : LOOP_FALLBACK;
}

async function capture(entry: AnimationEntry, backdrops: Record<Scheme, HTMLCanvasElement>): Promise<number> {
  const scene = createScene(entry.demo);
  const values = defaultValues(entry.params);
  const total = entry.continuous ? LOOP_SCAN : Math.round((entry.replayInterval ?? REPLAY_INTERVAL) / STEP);
  const frames: Record<Scheme, Uint8ClampedArray[]> = { light: [], dark: [] };
  const signatures: Uint8ClampedArray[] = [];

  content.addChild(scene);
  scene.reset();
  scene.applyValues(values);
  entry.run(scene, values);

  for (let i = 0; i < total; i++) {
    renderer.render(stage);
    for (const scheme of SCHEMES) {
      frame.drawImage(backdrops[scheme], 0, 0);
      frame.drawImage(view, 0, 0);
      frames[scheme].push(frame.getImageData(0, 0, WIDTH, HEIGHT).data);
    }
    signature.clearRect(0, 0, SIGNATURE_WIDTH, SIGNATURE_HEIGHT);
    signature.drawImage(view, 0, 0, SIGNATURE_WIDTH, SIGNATURE_HEIGHT);
    signatures.push(signature.getImageData(0, 0, SIGNATURE_WIDTH, SIGNATURE_HEIGHT).data);
    now += STEP;
    Ticker.shared.update(now);
  }

  scene.reset();
  content.removeChild(scene);
  scene.destroy({ children: true });

  const length = entry.continuous ? loopLength(signatures) : total;
  for (const scheme of SCHEMES) {
    const body = new Blob(frames[scheme].slice(0, length) as BlobPart[]);
    const response = await fetch(`/__gif?id=${entry.id}&scheme=${scheme}&width=${WIDTH}&height=${HEIGHT}`, {
      method: 'POST',
      body
    });
    if (!response.ok) throw new Error(await response.text());
  }
  return length;
}

async function main(): Promise<void> {
  await document.fonts.load('400 24px "Lilita One"');
  Object.defineProperty(window, 'innerWidth', { value: WIDTH });
  Object.defineProperty(window, 'innerHeight', { value: HEIGHT });
  Ticker.shared.autoStart = false;
  Ticker.shared.stop();
  Ticker.shared.update(now);

  const backdrops = { light: backdrop('light'), dark: backdrop('dark') };
  const only = new URLSearchParams(window.location.search).get('only')?.split(',');
  const entries = animationCatalog.filter((entry) => !only || only.includes(entry.id));
  const report: string[] = [];

  for (const [i, entry] of entries.entries()) {
    document.title = `${i}/${entries.length} ${entry.id}`;
    try {
      const length = await capture(entry, backdrops);
      report.push(`${entry.id} ${length * STEP}ms`);
    } catch (error) {
      report.push(`${entry.id} FAILED ${(error as Error).message}`);
    }
    log.textContent = report.join('\n');
  }
  document.title = `done ${entries.length}`;
}

void main();
