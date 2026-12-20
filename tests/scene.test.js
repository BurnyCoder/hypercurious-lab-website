// tests/scene.test.js — smoke tests for the WebGL scene's building blocks.
//
// Global context: the scene modules only build three.js objects (geometry,
// materials, groups); nothing here needs a GPU, so they can be constructed and
// stepped in Node. Rendering itself is checked by eye in the browser.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createBeams, BEAM_SPEED } from '../src/scene/beams.js';
import { createCollisions } from '../src/scene/collisions.js';
import { createCollider } from '../src/scene/collider.js';
import { createConstruction } from '../src/scene/construction.js';
import { CYCLE, DETECTOR_STATIONS, MAGNET, MAGNETS, SITE_SLOTS, carriedPoint, depotPlace, siteState, slotCentre, slotOfAngle } from '../src/scene/sitePlan.js';
import { stationAngle, RING_RADIUS } from '../src/scene/cameraPath.js';
import { allFinite, copyPositions, drawnTwiceForNothing, firstTime, magnetPositions } from './helpers.js';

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

describe('construction site', () => {
  /** Seconds after which the last magnet has had its last weld, with a margin. */
  const WHOLE_BUILD = SITE_SLOTS.length * CYCLE + 30;
  const STAGES = ['deliver', 'lower', 'weld', 'done'];
  const point = [0, 0, 0];
  /** A point of the site plan as a vector. */
  const vector = (write, ...args) => new THREE.Vector3(...write(point, ...args));
  /** The slot whose middle a point is, or -1 if it is not the middle of a slot. */
  const slotAt = (position) => {
    const slot = Math.round(slotOfAngle(Math.atan2(position.z, position.x))) % MAGNETS;
    return position.distanceTo(vector(slotCentre, slot)) < 1e-3 ? slot : -1;
  };

  describe('plan', () => {
    it('leaves a few slots open between the last and the first station, clear of the detectors', () => {
      expect(SITE_SLOTS.length).toBeGreaterThanOrEqual(4);
      for (const slot of SITE_SLOTS) {
        // The lap runs from station 1 to station 20 and never flies through this stretch.
        expect(slot).toBeGreaterThan(slotOfAngle(stationAngle(20, 20)));
        expect(slot).toBeLessThan(slotOfAngle(stationAngle(1, 20)));
        // A detector reaches 4.9 units along the beam from its station; a magnet 1.8 from its middle.
        for (const station of DETECTOR_STATIONS) {
          const alongRing = (Math.abs(slot - slotOfAngle(stationAngle(station, 20))) / MAGNETS) * Math.PI * 2 * RING_RADIUS;
          expect(alongRing).toBeGreaterThan(4.9 + MAGNET.collarAt + MAGNET.collarTube);
        }
      }
    });

    it('only ever adds magnets, one slot after the other, until the ring is closed', () => {
      let previous = { ...siteState(0) };
      expect(previous.placed).toBe(0);
      for (let t = 0; t <= WHOLE_BUILD; t += 0.5) {
        const state = siteState(t);
        expect(state.placed - previous.placed).toBeGreaterThanOrEqual(0); // none is taken out again
        expect(state.placed - previous.placed).toBeLessThanOrEqual(1); // one at a time
        expect(state.index).toBeGreaterThanOrEqual(previous.index);
        // While one magnet is worked on, its stages follow each other in order.
        if (state.index === previous.index) expect(STAGES.indexOf(state.stage)).toBeGreaterThanOrEqual(STAGES.indexOf(previous.stage));
        expect(state.progress).toBeGreaterThanOrEqual(0);
        expect(state.progress).toBeLessThanOrEqual(1);
        previous = { ...state };
      }
      expect(previous).toMatchObject({ stage: 'done', placed: SITE_SLOTS.length });
      expect(siteState(1e6)).toMatchObject({ stage: 'done', placed: SITE_SLOTS.length }); // and it stays closed
    });

    it('shows work in progress the moment the page opens: the first magnet is about to be lowered', () => {
      expect(siteState(0)).toMatchObject({ index: 0, stage: 'lower', progress: 0 });
    });

    it('carries each magnet from its place in the rack into its slot, without a jump', () => {
      SITE_SLOTS.forEach((slot, index) => {
        // The first magnet is already over its slot when the page opens.
        if (index > 0) {
          const due = firstTime((t) => siteState(t).index === index);
          expect(vector(carriedPoint, due).distanceTo(vector(depotPlace, index))).toBeLessThan(0.1);
        }
        const lowered = firstTime((t) => siteState(t).index === index && siteState(t).stage === 'weld');
        expect(vector(carriedPoint, lowered - 0.05).distanceTo(vector(slotCentre, slot))).toBeLessThan(0.01);
      });
      // No jump anywhere: the load never moves faster than a blimp could fly.
      let previous = vector(carriedPoint, 0);
      for (let t = 0.1; t <= WHOLE_BUILD; t += 0.1) {
        const now = vector(carriedPoint, t);
        expect(now.distanceTo(previous) / 0.1).toBeLessThan(5); // world units per second
        previous = now;
      }
    });
  });

  it('with the ring, draws every one of the 168 slots exactly once when it is done', () => {
    const collider = createCollider({ stations: 20 });
    const site = createConstruction({ pixelRatio: 1 });
    expect(magnetPositions(collider.magnets).filter(Boolean)).toHaveLength(MAGNETS - SITE_SLOTS.length);
    site.update(0, WHOLE_BUILD);
    const slots = [...magnetPositions(collider.magnets), ...magnetPositions(site.magnets)].filter(Boolean).map(slotAt);
    expect(slots.sort((a, b) => a - b)).toEqual([...Array(MAGNETS).keys()]);
  });

  it('never loses a magnet: each is in the rack, in flight or exactly in its slot', () => {
    const site = createConstruction({ pixelRatio: 1 });
    for (let t = 0; t <= WHOLE_BUILD; t += 3.7) {
      site.update(1 / 60, t);
      const { index, placed } = siteState(t);
      const positions = magnetPositions(site.magnets);
      SITE_SLOTS.forEach((slot, i) => {
        expect(positions[i]).toBeDefined(); // drawn somewhere
        if (i < placed) expect(slotAt(positions[i])).toBe(slot);
        else if (i > index) expect(positions[i].distanceTo(vector(depotPlace, i))).toBeLessThan(1e-3);
      });
      // Without a fleet nobody hauls a magnet along: the copies kept for that are hidden.
      expect(positions.slice(SITE_SLOTS.length).filter(Boolean)).toEqual([]);
    }
  });

  it('takes the scaffold away from a slot once its magnet is welded in', () => {
    const site = createConstruction({ pixelRatio: 1 });
    /** How many of the scaffold's hoops are drawn. */
    const hoops = () => copyPositions(site.scaffold).filter(Boolean).length;
    site.update(0, 0);
    const perSlot = hoops() / SITE_SLOTS.length;
    expect(perSlot).toBeGreaterThanOrEqual(1);
    site.update(0, firstTime((t) => siteState(t).index === 2));
    expect(hoops()).toBe(perSlot * (SITE_SLOTS.length - 2));
    site.update(0, WHOLE_BUILD);
    expect(hoops()).toBe(0);
  });

  it('stays finite over the whole build', () => {
    const site = createConstruction({ pixelRatio: 1 });
    for (let t = 0; t <= WHOLE_BUILD; t += 0.5) {
      site.update(0.5, t);
      expect(allFinite(site.object)).toBe(true);
    }
  });

  it('is a still picture while time is stopped', () => {
    const site = createConstruction({ pixelRatio: 1 });
    site.crew.torches.push({ on: true, from: new THREE.Vector3(126, 4, 0), to: new THREE.Vector3(121, 1, 0) });
    for (let i = 0; i < 30; i += 1) site.update(1 / 60, 100 + i / 60);
    /** Everything the site rewrites while it runs. */
    const picture = () => {
      const buffers = [];
      site.object.traverse((child) => {
        if (child.isInstancedMesh) buffers.push([...child.instanceMatrix.array]);
        for (const attribute of Object.values(child.geometry?.attributes ?? {})) {
          if (attribute.usage === THREE.DynamicDrawUsage) buffers.push([...attribute.array]);
        }
        for (const uniform of Object.values(child.material?.uniforms ?? {})) buffers.push(uniform.value);
      });
      return buffers;
    };
    site.update(0, 100.5);
    const before = picture();
    site.update(0, 100.5);
    expect(picture()).toEqual(before);
  });

  it('throws sparks only where a torch is lit, and none while time is stopped', () => {
    const site = createConstruction({ pixelRatio: 1 });
    const births = site.sparks.geometry.getAttribute('aBirth').array;
    const origins = site.sparks.geometry.getAttribute('position').array;
    const torch = { on: false, from: new THREE.Vector3(126, 4, 0), to: new THREE.Vector3(121, 1, 0) };
    site.crew.torches.push(torch);
    for (let i = 0; i < 60; i += 1) site.update(1 / 60, 200 + i / 60);
    expect(births.every((birth) => birth === -1)).toBe(true); // the torch is out: no spark

    torch.on = true;
    for (let i = 0; i < 60; i += 1) site.update(1 / 60, 201 + i / 60);
    const born = [...births.keys()].filter((spark) => births[spark] >= 201);
    expect(born.length).toBeGreaterThan(10);
    // Every spark starts at the point being welded.
    for (const spark of born) {
      expect(new THREE.Vector3().fromArray(origins, spark * 3).distanceTo(torch.to)).toBeLessThan(1e-3);
    }

    const before = [...births];
    site.update(0, 202); // time stopped: the sparks hang where they are, and no new one is thrown
    expect([...births]).toEqual(before);
  });

  it('draws its glowing see-through parts in one pass', () => {
    expect(drawnTwiceForNothing(createConstruction({ pixelRatio: 1 }).object)).toEqual([]);
  });
});
