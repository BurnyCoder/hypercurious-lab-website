// tests/cameraPath.test.js — the camera's flight around the collider is continuous and laps the ring once.
//
// Global context: scroll progress k means "platform k is in front of you", and
// the camera must then be at station k of the ring. These tests pin down that
// mapping and guard against jumps where the path's three segments meet.
import { describe, it, expect } from 'vitest';
import { cameraPose, stationAngle, ringPoint, ringTangent, RING_RADIUS, GALAXY_RADIUS, STATIONS, START_ANGLE } from '../src/scene/cameraPath.js';

/** Euclidean distance between two 3-vectors. */
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Angle of a point around the Y axis. */
const angleOf = (p) => Math.atan2(p[2], p[0]);

describe('ring geometry', () => {
  it('puts the ring outside the galaxy', () => {
    expect(RING_RADIUS).toBeGreaterThan(GALAXY_RADIUS);
  });

  it('spaces stations evenly: N stations make one full turn', () => {
    expect(stationAngle(1)).toBe(START_ANGLE);
    expect(stationAngle(STATIONS + 1) - stationAngle(1)).toBeCloseTo(2 * Math.PI, 10);
    expect(stationAngle(8) - stationAngle(7)).toBeCloseTo((2 * Math.PI) / STATIONS, 10);
  });

  it('gives points on the ring and unit tangents perpendicular to the radius', () => {
    for (const angle of [0, 1, 2.5, 4]) {
      const p = ringPoint(angle);
      const t = ringTangent(angle);
      expect(Math.hypot(p[0], p[2])).toBeCloseTo(RING_RADIUS, 10);
      expect(Math.hypot(...t)).toBeCloseTo(1, 10);
      expect(p[0] * t[0] + p[2] * t[2]).toBeCloseTo(0, 8); // radius . tangent = 0
    }
  });
});

describe('cameraPose()', () => {
  it('starts high above and outside the ring, looking at the galaxy', () => {
    const { position, target } = cameraPose(0);
    expect(position[1]).toBeGreaterThan(80); // well above the plane
    expect(Math.hypot(position[0], position[2])).toBeGreaterThan(RING_RADIUS);
    expect(Math.hypot(target[0], target[2])).toBeLessThan(GALAXY_RADIUS * 0.3);
  });

  it('is at station k when progress is k, just outside and above the beam pipe', () => {
    for (const k of [1, 2, 7, 13, 20]) {
      const { position } = cameraPose(k);
      const radius = Math.hypot(position[0], position[2]);
      expect(radius).toBeGreaterThan(RING_RADIUS);
      expect(radius).toBeLessThan(RING_RADIUS + 40);
      expect(position[1]).toBeGreaterThan(0);
      // Same direction from the centre as the station itself.
      const delta = angleOf(position) - stationAngle(k);
      expect(Math.cos(delta)).toBeCloseTo(1, 6);
    }
  });

  it('looks ahead along the direction of travel', () => {
    const { position, target } = cameraPose(5);
    const forward = ringTangent(stationAngle(5));
    const gaze = [target[0] - position[0], target[1] - position[1], target[2] - position[2]];
    expect(gaze[0] * forward[0] + gaze[2] * forward[2]).toBeGreaterThan(0);
  });

  it('has no jumps anywhere, including where the segments join', () => {
    const step = 0.001;
    for (let f = 0; f < STATIONS + 1; f += step) {
      const a = cameraPose(f);
      const b = cameraPose(f + step);
      // A thousandth of a station must move the camera by a small distance.
      expect(distance(a.position, b.position)).toBeLessThan(0.6);
      expect(distance(a.target, b.target)).toBeLessThan(0.6);
    }
  });

  it('ends above the galaxy looking straight at its centre', () => {
    const { position, target } = cameraPose(STATIONS + 1);
    expect(position[1]).toBeGreaterThan(200);
    expect(target).toEqual([0, 0, 0]);
  });

  it('backs away on tall narrow screens so the ring still fits', () => {
    const wide = cameraPose(0, { aspect: 16 / 9 }).position;
    const tall = cameraPose(0, { aspect: 9 / 19 }).position;
    expect(Math.hypot(...tall)).toBeGreaterThan(Math.hypot(...wide));
  });

  it('returns finite numbers for any progress', () => {
    for (const f of [-1, 0, 0.5, 1, 10.25, 20, 20.5, 21, 99]) {
      const { position, target } = cameraPose(f);
      [...position, ...target].forEach((v) => expect(Number.isFinite(v)).toBe(true));
    }
  });
});
