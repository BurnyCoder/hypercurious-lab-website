// @vitest-environment jsdom
// tests/sketches.test.js — the 20 backdrop sketches, their registry and the runner.
//
// Global context: a sketch is a pure function draw(ctx, t, w, h, palette) that
// paints one frame on a Canvas 2D context. Tests cannot look at pixels (jsdom
// has no canvas), so they hand each sketch a recording stand-in for the
// context and check what a real canvas would have rejected or drawn wrongly:
// exceptions, numbers that are not finite, negative radii, colours containing
// "NaN", unbalanced save()/restore(), and state left switched on.
// The runner is tested with stand-ins for IntersectionObserver/ResizeObserver.
import { describe, it, expect, beforeEach } from 'vitest';
import { SKETCHES } from '../src/sketches/index.js';
import { sketchPalette, cycle, span, bump, ease, hash, along, stages } from '../src/sketches/kit.js';
import { createSketchRunner, safeBox } from '../src/sketches/runner.js';
import { projectMeta } from '../content/projects.js';

/** Methods that put something on the canvas. */
const PAINTING = new Set(['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText']);

/**
 * A stand-in for CanvasRenderingContext2D that records every call and every
 * property that is set, and notes anything a real canvas would choke on.
 * @returns {{ctx: object, calls: any[][], problems: string[], state: {depth:number, painted:number}}}
 */
function createRecordingContext() {
  const calls = [];
  const problems = [];
  const state = { depth: 0, painted: 0 };
  const properties = { globalAlpha: 1 };
  const describeCall = (name, args) => `${String(name)}(${args.map((arg) => JSON.stringify(arg)).join(', ')})`;
  const ctx = new Proxy(properties, {
    get(target, name) {
      if (name === 'measureText') return (text) => ({ width: String(text).length * 6 });
      if (name in target) return target[name];
      // Anything else is a method: record the call and check its numbers.
      return (...args) => {
        calls.push([name, ...args]);
        if (args.flat().some((arg) => typeof arg === 'number' && !Number.isFinite(arg))) problems.push(describeCall(name, args));
        // A real canvas throws for a negative radius.
        if (name === 'arc' && args[2] < 0) problems.push(describeCall(name, args));
        if (name === 'save') state.depth += 1;
        if (name === 'restore') state.depth -= 1;
        if (state.depth < 0) problems.push('restore() without save()');
        if (PAINTING.has(name)) state.painted += 1;
      };
    },
    set(target, name, value) {
      calls.push(['set', name, value]);
      if (typeof value === 'number' && !Number.isFinite(value)) problems.push(`${String(name)} = ${value}`);
      if (typeof value === 'string' && /NaN|undefined|Infinity/.test(value)) problems.push(`${String(name)} = ${value}`);
      target[name] = value;
      return true;
    },
  });
  return { ctx, calls, problems, state };
}

/** The two shapes a backdrop is drawn in: a tall desktop panel and a wide phone banner. */
const SIZES = [
  ['tall panel', 420, 520],
  ['wide banner', 340, 150],
];

describe('sketch registry', () => {
  it('has a draw function for the sketch of every project, and nothing else', () => {
    const wanted = projectMeta.map((project) => project.sketch);
    expect(wanted).toHaveLength(20);
    expect(new Set(wanted).size).toBe(20); // every project has its own backdrop
    expect(Object.keys(SKETCHES).sort()).toEqual([...wanted].sort());
    for (const id of wanted) expect(typeof SKETCHES[id]).toBe('function');
  });
});

describe.each(Object.entries(SKETCHES))('sketch %s', (id, draw) => {
  const palette = sketchPalette(200);

  it.each(SIZES)('draws 120 frames of a %s cleanly', (name, w, h) => {
    const { ctx, problems, state } = createRecordingContext();
    // 120 frames spread over 40 s: longer than any sketch's loop, so every phase is visited.
    for (let frame = 0; frame < 120; frame += 1) {
      const before = state.painted;
      draw(ctx, frame * (40 / 120), w, h, palette);
      expect(state.painted).toBeGreaterThan(before); // every frame paints something
      expect(state.depth).toBe(0); // save() and restore() are balanced
      expect(ctx.globalAlpha).toBe(1); // transparency is switched back off
    }
    expect(problems).toEqual([]);
  });

  it('draws the same frame for the same time (keeps no state between frames)', () => {
    const first = createRecordingContext();
    const second = createRecordingContext();
    draw(first.ctx, 7.3, 420, 520, palette);
    draw(second.ctx, 1.1, 420, 520, palette); // a different frame in between
    second.calls.length = 0;
    draw(second.ctx, 7.3, 420, 520, palette);
    expect(second.calls).toEqual(first.calls);
  });

  it('survives a drawing area of almost no size', () => {
    const { ctx, problems } = createRecordingContext();
    expect(() => draw(ctx, 3, 1, 1, palette)).not.toThrow();
    expect(problems).toEqual([]);
  });
});

describe('sketch kit', () => {
  it('cycle() runs from 0 to 1 and repeats, also for negative time', () => {
    expect(cycle(0, 4)).toBe(0);
    expect(cycle(1, 4)).toBeCloseTo(0.25);
    expect(cycle(5, 4)).toBeCloseTo(0.25);
    expect(cycle(-1, 4)).toBeCloseTo(0.75);
  });

  it('span(), ease() and bump() stay within 0..1 and hit their end points', () => {
    expect(span(0.1, 0.2, 0.6)).toBe(0);
    expect(span(0.4, 0.2, 0.6)).toBeCloseTo(0.5);
    expect(span(0.9, 0.2, 0.6)).toBe(1);
    expect(ease(0)).toBe(0);
    expect(ease(0.5)).toBeCloseTo(0.5);
    expect(ease(1)).toBe(1);
    expect(bump(0.2, 0.2, 0.6)).toBeCloseTo(0);
    expect(bump(0.4, 0.2, 0.6)).toBeCloseTo(1);
    expect(bump(0.6, 0.2, 0.6)).toBeCloseTo(0);
  });

  it('hash() is deterministic and stays within 0..1', () => {
    for (let n = 0; n < 200; n += 1) {
      const value = hash(n * 1.37);
      expect(value).toBe(hash(n * 1.37));
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('along() starts and ends on the end points whatever the bend, and bows by `bend` in the middle', () => {
    expect(along(0, 0, 10, 0, 0, 5)).toEqual([0, 0]);
    expect(along(0, 0, 10, 0, 1, 5)).toEqual([10, 0]);
    const [x, y] = along(0, 0, 10, 0, 0.5, 5);
    expect(x).toBeCloseTo(5);
    expect(y).toBeCloseTo(5);
  });

  it('stages() spreads stages along the longer side', () => {
    const wide = stages(300, 100, 3);
    expect(wide.horizontal).toBe(true);
    expect(wide.at(0)).toEqual([50, 50]);
    expect(wide.at(2)).toEqual([250, 50]);
    const tall = stages(100, 300, 3);
    expect(tall.horizontal).toBe(false);
    expect(tall.at(1)).toEqual([50, 150]);
  });

  it('sketchPalette() adds a contrasting second hue', () => {
    const palette = sketchPalette(300);
    expect(palette.hue).toBe(300);
    expect(palette.alt.hue).toBe(90); // (300 + 150) mod 360
    expect(palette.css('accent', 0.5)).toMatch(/^(rgb|oklch)\(/);
  });
});

describe('safeBox', () => {
  it('keeps the drawing out from under the text on a wide layout', () => {
    // Canvas 600 wide in a 400 wide column: 200 px of it lie under the text.
    const textLeft = safeBox({ width: 600, height: 500, columnWidth: 400, textSide: 'left' });
    expect(textLeft).toEqual({ x: 214, y: 14, w: 372, h: 472 });
    const textRight = safeBox({ width: 600, height: 500, columnWidth: 400, textSide: 'right' });
    expect(textRight).toEqual({ x: 14, y: 14, w: 372, h: 472 });
  });

  it('uses the upper part of a banner on a narrow layout', () => {
    const box = safeBox({ width: 360, height: 200, columnWidth: 360, textSide: 'left' });
    expect(box.x).toBe(14);
    expect(box.w).toBe(332);
    expect(box.h).toBeCloseTo(134); // 74 % of the height, less the padding
  });

  it('never returns an empty box', () => {
    const box = safeBox({ width: 10, height: 10, columnWidth: 10, textSide: 'right' });
    expect(box.w).toBeGreaterThanOrEqual(1);
    expect(box.h).toBeGreaterThanOrEqual(1);
  });
});

describe('sketch runner', () => {
  /** Fires the runner's IntersectionObserver callback. */
  let intersect;
  /** Fires the runner's ResizeObserver callback. */
  let resize;
  /** Contexts handed out by the canvas stand-in, by canvas. */
  let contexts;

  beforeEach(() => {
    contexts = new Map();
    globalThis.IntersectionObserver = class {
      constructor(callback) {
        intersect = (target, isIntersecting) => callback([{ target, isIntersecting }]);
      }
      observe() {}
    };
    globalThis.ResizeObserver = class {
      constructor(callback) {
        resize = (target) => callback([{ target }]);
      }
      observe() {}
    };
  });

  /** A canvas of a given CSS size inside a column of a given width. */
  function makeCanvas(width = 600, height = 500, columnWidth = 400) {
    const column = document.createElement('div');
    const canvas = document.createElement('canvas');
    column.append(canvas);
    // jsdom has no layout, so the sizes the runner reads are set by hand.
    Object.defineProperty(column, 'clientWidth', { value: columnWidth, configurable: true });
    Object.defineProperty(canvas, 'clientWidth', { value: width, configurable: true });
    Object.defineProperty(canvas, 'clientHeight', { value: height, configurable: true });
    canvas.getContext = () => {
      if (!contexts.has(canvas)) contexts.set(canvas, createRecordingContext());
      return contexts.get(canvas).ctx;
    };
    return canvas;
  }

  /** A runner with one canvas and a registry holding one counting sketch. */
  function makeRunner(options = {}) {
    const canvas = makeCanvas();
    const frames = [];
    const runner = createSketchRunner({
      items: [{ canvas, sketch: 'test', hue: 200, textSide: 'left' }],
      registry: { test: (ctx, t, w, h, palette) => frames.push({ t, w, h, palette }) },
      ...options,
    });
    return { canvas, frames, runner };
  }

  it('draws nothing until the canvas is near the viewport', () => {
    const { canvas, frames, runner } = makeRunner();
    runner.update(0.016, 1);
    expect(frames).toHaveLength(0);
    expect(runner.activeCount).toBe(0);

    intersect(canvas, true);
    runner.update(0.016, 1);
    expect(runner.activeCount).toBe(1);
    expect(frames).toHaveLength(1);
    // The sketch is told the size of the safe box, not of the whole canvas.
    expect(frames[0]).toMatchObject({ w: 372, h: 472 });
    expect(frames[0].palette.hue).toBe(200);
    // The buffer matches the CSS size at pixel ratio 1.
    expect(canvas.width).toBe(600);
    expect(canvas.height).toBe(500);
  });

  it('moves the drawing into the safe box', () => {
    const { canvas, runner } = makeRunner();
    intersect(canvas, true);
    runner.update(0.016, 1);
    const { calls } = contexts.get(canvas);
    expect(calls).toContainEqual(['translate', 214, 14]);
    expect(calls).toContainEqual(['clearRect', 0, 0, 600, 500]);
  });

  it('allocates a larger buffer for a higher pixel ratio but draws in CSS pixels', () => {
    const { canvas, runner } = makeRunner({ pixelRatio: 1.5 });
    intersect(canvas, true);
    runner.update(0.016, 1);
    expect(canvas.width).toBe(900);
    expect(canvas.height).toBe(750);
    expect(contexts.get(canvas).calls).toContainEqual(['setTransform', 1.5, 0, 0, 1.5, 0, 0]);
  });

  it('frees the buffer when the canvas is far from the viewport', () => {
    const { canvas, frames, runner } = makeRunner();
    intersect(canvas, true);
    runner.update(0.016, 1);
    intersect(canvas, false);
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
    expect(runner.activeCount).toBe(0);
    runner.update(0.016, 2);
    expect(frames).toHaveLength(1);
  });

  it('while paused draws one frame and then keeps it', () => {
    const { canvas, frames, runner } = makeRunner();
    intersect(canvas, true);
    runner.update(0, 5); // paused: dt is 0
    runner.update(0, 5);
    runner.update(0, 5);
    expect(frames).toHaveLength(1);
    // A resize needs a fresh frame even while paused.
    resize(canvas);
    runner.update(0, 5);
    expect(frames).toHaveLength(2);
  });

  it('gives each sketch its own starting point in time', () => {
    const first = makeCanvas();
    const second = makeCanvas();
    const times = [];
    const runner = createSketchRunner({
      items: [
        { canvas: first, sketch: 'test', hue: 10, textSide: 'left' },
        { canvas: second, sketch: 'test', hue: 20, textSide: 'right' },
      ],
      registry: { test: (ctx, t) => times.push(t) },
    });
    // Both canvases share one observer; the last-created callback serves both.
    intersect(first, true);
    intersect(second, true);
    runner.update(0.016, 1);
    expect(times).toHaveLength(2);
    expect(times[0]).not.toBe(times[1]);
  });

  it('leaves a canvas alone when its sketch id is unknown', () => {
    const canvas = makeCanvas();
    const runner = createSketchRunner({ items: [{ canvas, sketch: 'missing', hue: 0, textSide: 'left' }], registry: {} });
    expect(() => runner.update(0.016, 1)).not.toThrow();
    expect(runner.activeCount).toBe(0);
  });

  it('skips a canvas that has no size yet', () => {
    const canvas = makeCanvas(0, 0, 0);
    const frames = [];
    const runner = createSketchRunner({
      items: [{ canvas, sketch: 'test', hue: 0, textSide: 'left' }],
      registry: { test: () => frames.push(1) },
    });
    intersect(canvas, true);
    expect(() => runner.update(0.016, 1)).not.toThrow();
    expect(frames).toHaveLength(0);
  });
});
