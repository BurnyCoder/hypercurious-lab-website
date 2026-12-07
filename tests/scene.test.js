// tests/scene.test.js — smoke tests for the WebGL scene's building blocks.
//
// Global context: the scene modules only build three.js objects (geometry,
// materials, groups); nothing here needs a GPU, so they can be constructed and
// stepped in Node. Rendering itself is checked by eye in the browser.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createBeams, BEAM_SPEED } from '../src/scene/beams.js';
import { createCollisions } from '../src/scene/collisions.js';
import { createCollider, DETECTOR_STATIONS } from '../src/scene/collider.js';
import { stationAngle, RING_RADIUS } from '../src/scene/cameraPath.js';
import { drawnTwiceForNothing } from './helpers.js';

describe('beams', () => {
  it('builds one Points object holding both beams', () => {
    const beams = createBeams({ pixelRatio: 1 });
    expect(beams.object).toBeInstanceOf(THREE.Points);
    const dir = beams.object.geometry.getAttribute('aDir');
    const directions = new Set(dir.array);
    expect([...directions].sort()).toEqual([-1, 1]); // two counter-rotating beams
    // Both beams have the same number of points.
    expect(dir.array.filter((d) => d > 0).length).toBe(dir.count / 2);
  });

  it('advances by time only and scales point sizes with the pixel ratio', () => {
    const beams = createBeams({ pixelRatio: 1 });
    const { uniforms } = beams.object.material;
    beams.update(0.016, 12.5);
    expect(uniforms.uTime.value).toBe(12.5);
    expect(uniforms.uSpeed.value).toBe(BEAM_SPEED);
    const sizeAt1 = uniforms.uSize.value;
    beams.setPixelRatio(2);
    expect(uniforms.uSize.value).toBe(sizeAt1 * 2);
  });
});

describe('collisions', () => {
  it('spawns an event at the ring with finite track vertices', () => {
    const tracks = 12;
    const collisions = createCollisions({ tracks, pixelRatio: 1 });
    const [lines] = collisions.object.children;
    const positions = lines.geometry.getAttribute('position').array;
    const births = lines.geometry.getAttribute('aBirth').array;
    expect(births.every((b) => b === -1)).toBe(true); // nothing alive yet

    collisions.spawn(0.7, 200, 3);
    expect(collisions.count).toBe(1);
    const perEvent = positions.length / 3 / 8; // pool of 8 events
    for (let v = 0; v < perEvent; v += 1) {
      expect(births[v]).toBe(3);
      const x = positions[v * 3];
      const y = positions[v * 3 + 1];
      const z = positions[v * 3 + 2];
      expect(Number.isFinite(x + y + z)).toBe(true);
      // Every vertex stays near the collision point on the ring.
      const fromRing = Math.hypot(Math.hypot(x, z) - RING_RADIUS, y);
      expect(fromRing).toBeLessThan(40);
    }
    // The rest of the pool is untouched.
    expect(births[perEvent]).toBe(-1);
  });

  it('reuses pool slots instead of growing', () => {
    const collisions = createCollisions({ tracks: 6, pixelRatio: 1 });
    const [lines] = collisions.object.children;
    const size = lines.geometry.getAttribute('position').array.length;
    for (let i = 0; i < 20; i += 1) collisions.spawn(i, i * 18, i);
    collisions.update(0.016, 20);
    expect(collisions.count).toBe(20);
    expect(lines.geometry.getAttribute('position').array.length).toBe(size);
    // Slot 0 was last written by spawn number 16 (0-based), at time 16.
    expect(lines.geometry.getAttribute('aBirth').array[0]).toBe(16);
  });
});

describe('collider', () => {
  it('places four detectors at their stations, a quarter turn apart', () => {
    const collider = createCollider({ stations: 20 });
    expect(collider.detectors).toHaveLength(4);
    collider.detectors.forEach((detector, i) => {
      expect(detector.angle).toBeCloseTo(stationAngle(DETECTOR_STATIONS[i], 20), 10);
    });
    const step = Math.abs(collider.detectors[1].angle - collider.detectors[0].angle);
    expect(step).toBeCloseTo(Math.PI / 2, 10);
    expect(() => collider.update(5)).not.toThrow();
  });

  it('draws its glowing see-through shells in one pass', () => {
    expect(drawnTwiceForNothing(createCollider({ stations: 20 }).object)).toEqual([]);
  });
});
