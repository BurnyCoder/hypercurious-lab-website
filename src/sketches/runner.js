// src/sketches/runner.js — runs the backdrop sketches of the platforms in view.
//
// Global context: there are 20 sketch canvases on the page but only one or two
// are visible at a time. The runner gives a canvas its pixel buffer only while
// it is near the viewport, draws it once per frame from the page's single
// animation loop, and releases the buffer again when the visitor has scrolled
// far past it.
//
// Local explanation:
//   - Visibility comes from IntersectionObserver (no scroll listeners).
//     Source: https://developer.mozilla.org/en-US/docs/Web/API/Intersection_Observer_API
//   - A canvas's memory is width x height x 4 bytes; setting its width to 0
//     frees it. Source: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/canvas#maximum_canvas_size
//   - On wide screens the canvas is wider than its column: the extra part
//     slides under the text and is faded out by a CSS mask (platform.css).
//     The runner therefore tells each sketch to draw in the "safe box", the
//     part of the canvas that is fully visible.
import { sketchPalette } from './kit.js';

/** Padding inside the safe box, in CSS pixels. */
const PADDING = 14;

/**
 * The part of a canvas a sketch should draw in, in CSS pixels.
 * @param {object} size
 * @param {number} size.width - canvas width
 * @param {number} size.height - canvas height
 * @param {number} size.columnWidth - width of the column the canvas sits in
 * @param {'left'|'right'} size.textSide - which side the platform's text is on
 * @returns {{x:number, y:number, w:number, h:number}}
 */
export function safeBox({ width, height, columnWidth, textSide }) {
  const overhang = width - columnWidth; // how much of the canvas lies under the text
  if (overhang > 2) {
    // Wide layout: the overhang is on the text's side.
    const x = textSide === 'left' ? overhang + PADDING : PADDING;
    return { x, y: PADDING, w: Math.max(1, columnWidth - PADDING * 2), h: Math.max(1, height - PADDING * 2) };
  }
  // Narrow layout: a banner above the text whose lower part fades out.
  return { x: PADDING, y: PADDING, w: Math.max(1, width - PADDING * 2), h: Math.max(1, height * 0.74 - PADDING) };
}

/**
 * @param {object} options
 * @param {{canvas:HTMLCanvasElement, sketch:string, hue:number, textSide:'left'|'right'}[]} options.items
 * @param {Record<string, Function>} options.registry - sketch id -> draw(ctx, t, w, h, palette)
 * @param {number} [options.pixelRatio=1] - buffer pixels per CSS pixel
 * @returns {{update:(dt:number, time:number)=>void, activeCount:number}}
 */
export function createSketchRunner({ items, registry, pixelRatio = 1 }) {
  const states = items.map((item, index) => ({
    ...item,
    draw: registry[item.sketch],
    palette: sketchPalette(item.hue),
    offset: index * 3.7, // each sketch starts at a different point of its loop
    active: false, // near the viewport: has a buffer and is drawn
    stale: true, // needs measuring before the next draw
    dirty: true, // needs at least one draw (even while paused)
    ctx: null,
    box: null,
  }));
  const byCanvas = new Map(states.map((state) => [state.canvas, state]));

  /** Give the canvas a pixel buffer matching its CSS size and work out the safe box. */
  function measure(state) {
    const { canvas } = state;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    state.stale = false;
    if (!width || !height) return false;
    // Changing width/height reallocates and clears the buffer, so only when needed.
    const bufferWidth = Math.round(width * pixelRatio);
    const bufferHeight = Math.round(height * pixelRatio);
    if (canvas.width !== bufferWidth) canvas.width = bufferWidth;
    if (canvas.height !== bufferHeight) canvas.height = bufferHeight;
    state.ctx = canvas.getContext('2d');
    state.box = safeBox({ width, height, columnWidth: canvas.parentElement.clientWidth, textSide: state.textSide });
    state.dirty = true;
    return true;
  }

  /** Free the canvas's memory. */
  function release(state) {
    state.active = false;
    state.ctx = null;
    state.canvas.width = 0;
    state.canvas.height = 0;
  }

  const visibility = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const state = byCanvas.get(entry.target);
        if (entry.isIntersecting) {
          state.active = true;
          state.stale = true;
        } else if (state.active) {
          release(state);
        }
      }
    },
    // Start a little before the canvas scrolls in, so it is never seen empty.
    { rootMargin: '30% 0px 30% 0px' },
  );
  // Layout changes (window resize, fonts arriving) change the canvas's CSS size.
  const resizing = new ResizeObserver((entries) => {
    for (const entry of entries) byCanvas.get(entry.target).stale = true;
  });
  for (const state of states) {
    if (!state.draw) continue; // unknown sketch id: leave the canvas empty
    visibility.observe(state.canvas);
    resizing.observe(state.canvas);
  }

  return {
    /** How many sketches currently hold a buffer. */
    get activeCount() {
      return states.filter((state) => state.active).length;
    },
    /**
     * Draw one frame of every sketch near the viewport.
     * @param {number} dt - animation seconds since the last frame (0 while paused)
     * @param {number} time - animation time in seconds
     */
    update(dt, time) {
      for (const state of states) {
        if (!state.active) continue;
        if (state.stale && !measure(state)) continue;
        if (!state.ctx) continue;
        // Paused: keep the frame already on the canvas.
        if (dt === 0 && !state.dirty) continue;
        state.dirty = false;

        const { ctx, box } = state;
        // Draw in CSS pixels whatever the buffer's resolution.
        ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        ctx.clearRect(0, 0, state.canvas.clientWidth, state.canvas.clientHeight);
        ctx.save();
        ctx.translate(box.x, box.y);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        state.draw(ctx, time + state.offset, box.w, box.h, state.palette);
        ctx.restore();
      }
    },
  };
}
