// tests/robots.test.js — the robot fleet: body plans, behaviours and steering.
//
// Global context: robots are built from three.js primitives and animated on
// the CPU, so everything except the final drawing can run in Node. These tests
// check that every body plan builds and animates, that behaviours put robots
// where they claim to, and that the fleet respects the quality tiers.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { paletteFor } from '../src/core/color.js';
import { TIERS } from '../src/core/quality.js';
import { RING_RADIUS } from '../src/scene/cameraPath.js';
import { BEAM_SPEED } from '../src/scene/beams.js';
import { createConstruction } from '../src/scene/construction.js';
import { GRIP, MAGNET, MAGNETS, SEAM, SITE_SLOTS, carriedPoint, depotPlace, siteState, slotCentre, slotOfAngle, weldable, weldTask } from '../src/scene/sitePlan.js';
import { createFleet, MORPHOLOGIES, ROSTER } from '../src/robots/fleet.js';
import { BEHAVIOURS, patrol, surf, orbit, flock, escort, probe, probeStation, screenToWorld, carry, weld, weldPoint } from '../src/robots/behaviours.js';
import { allFinite, drawCalls, drawnTwiceForNothing, firstTime, magnetPositions } from './helpers.js';

/** A camera at the origin looking down -Z, described the way behaviours expect. */
const VIEW = {
  position: [0, 0, 0],
  right: [1, 0, 0],
  up: [0, 1, 0],
  forward: [0, 0, -1],
  tanHalfFov: Math.tan((55 * Math.PI) / 360),
  aspect: 16 / 9,
  ringAngle: 0.4,
  focus: null,
};

/** Project a world point back to normalised device coordinates for VIEW. */
function toNdc([x, y, z]) {
  const depth = -z;
  return [x / (depth * VIEW.tanHalfFov * VIEW.aspect), y / (depth * VIEW.tanHalfFov)];
}

describe('body plans', () => {
  it('has twelve different ones', () => {
    expect(Object.keys(MORPHOLOGIES)).toHaveLength(12);
  });

  it.each(Object.entries(MORPHOLOGIES))('%s builds a visible body and animates for 120 frames', (name, build) => {
    const robot = build(paletteFor(210));
    let drawables = 0;
    robot.group.traverse((child) => {
      if (child.isMesh || child.isLine || child.isSprite) drawables += 1;
    });
    expect(drawables).toBeGreaterThan(4); // more than the shared core's four meshes
    expect(robot.radius).toBeGreaterThan(0);
    expect(robot.core.eye).toBeInstanceOf(THREE.Object3D);
    for (let frame = 0; frame < 120; frame += 1) robot.update(frame / 60, 1 / 60);
    expect(allFinite(robot.group)).toBe(true);
  });

  it('the body plans differ in what they are made of', () => {
    // A signature per body plan: how many objects of each kind it contains.
    const signatures = Object.values(MORPHOLOGIES).map((build) => {
      const counts = {};
      build(paletteFor(0)).group.traverse((child) => {
        const key = `${child.type}:${child.geometry?.type ?? ''}`;
        counts[key] = (counts[key] ?? 0) + 1;
      });
      return JSON.stringify(Object.entries(counts).sort());
    });
    expect(new Set(signatures).size).toBe(12);
  });

  it('the tensegrity frame has 6 rods joined by 24 cables', () => {
    expect(MORPHOLOGIES.tensegrity(paletteFor(0)).cableCount).toBe(24);
  });
});

describe('behaviours', () => {
  const out = [0, 0, 0];

  it('screenToWorld inverts the perspective projection', () => {
    screenToWorld(out, VIEW, 0.5, -0.25, 20);
    const [x, y] = toNdc(out);
    expect(x).toBeCloseTo(0.5, 10);
    expect(y).toBeCloseTo(-0.25, 10);
    expect(out[2]).toBeCloseTo(-20, 10);
  });

  it('patrol stays within its spread of the ring', () => {
    const params = { ahead: 0.3, sway: 0.2, swaySpeed: 0.15, wind: 0.8, spread: 6, phase: 1 };
    for (let t = 0; t < 60; t += 0.7) {
      patrol(out, t, params, VIEW);
      const fromPipe = Math.hypot(Math.hypot(out[0], out[2]) - RING_RADIUS, out[1]);
      expect(fromPipe).toBeCloseTo(6, 6); // circles the pipe at exactly `spread`
    }
  });

  it('surf keeps pace with the beam', () => {
    const params = { lap: 0.1, direction: -1, height: 3 };
    surf(out, 10, params);
    const angleA = Math.atan2(out[2], out[0]);
    surf(out, 11, params);
    const angleB = Math.atan2(out[2], out[0]);
    // One second later it has moved BEAM_SPEED laps, in its beam's direction.
    expect((angleB - angleA) / (2 * Math.PI)).toBeCloseTo(-BEAM_SPEED, 6);
    expect(Math.hypot(out[0], out[2])).toBeCloseTo(RING_RADIUS, 6);
  });

  it('orbit circles the galaxy at its radius', () => {
    orbit(out, 33, { radius: 70, speed: 0.07, height: 16, phase: 2 });
    expect(Math.hypot(out[0], out[2])).toBeCloseTo(70, 6);
  });

  describe('flock', () => {
    /** One flock: every member has these parameters and its own slot (0 is the leader). */
    const FLOCK = { ahead: 0.42, sway: 0.2, swaySpeed: 0.11, weave: 0.23, reach: 12, height: 7, rise: 5, spacing: 5, phase: 2 };
    /** Target of the member in `slot` at time t, as a vector. */
    const member = (slot, t) => new THREE.Vector3(...flock(out, t, { ...FLOCK, slot }, VIEW));
    /** Times spread over several periods of the flock's path. */
    const times = Array.from({ length: 180 }, (_, i) => i * 1.7);

    it('keeps its members together, but never on top of each other', () => {
      for (const t of times) {
        const [a, b, c] = [0, 1, 2].map((slot) => member(slot, t));
        for (const distance of [a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)]) {
          expect(distance).toBeGreaterThan(FLOCK.spacing * 0.9); // separation
          expect(distance).toBeLessThan(FLOCK.spacing * 2); // cohesion
        }
      }
    });

    it('flies in a V: the leader in front, one wingman behind it on each side', () => {
      const up = new THREE.Vector3(0, 1, 0);
      for (const t of times) {
        const leader = member(0, t);
        // The direction of travel: where the leader is a moment later.
        const heading = member(0, t + 0.25).sub(leader).normalize();
        const sideways = new THREE.Vector3().crossVectors(heading, up);
        const [right, left] = [1, 2].map((slot) => member(slot, t).sub(leader));
        expect(right.dot(heading)).toBeLessThan(0); // behind the leader
        expect(left.dot(heading)).toBeLessThan(0);
        expect(right.dot(sideways)).toBeGreaterThan(0); // one on each side
        expect(left.dot(sideways)).toBeLessThan(0);
      }
    });

    it('roams the stretch of ring the camera is flying past', () => {
      let travelled = 0;
      let previous = member(0, 0);
      for (const t of times) {
        const leader = member(0, t);
        // Along the ring: within `sway` of the point `ahead` of the camera.
        const angle = Math.atan2(leader.z, leader.x);
        expect(Math.abs(angle - (VIEW.ringAngle + FLOCK.ahead))).toBeLessThanOrEqual(FLOCK.sway + 1e-9);
        // Across the ring: weaves to both sides of the pipe, no further than `reach`.
        expect(Math.abs(Math.hypot(leader.x, leader.z) - RING_RADIUS)).toBeLessThanOrEqual(FLOCK.reach + 1e-9);
        expect(Math.abs(leader.y - FLOCK.height)).toBeLessThanOrEqual(FLOCK.rise + 1e-9);
        travelled += leader.distanceTo(previous);
        previous = leader;
      }
      expect(travelled).toBeGreaterThan(100); // it keeps moving
    });
  });

  it('escort stays on screen, on its own side', () => {
    const params = { side: -1, x: 0.86, y: 0.3, depth: 20, phase: 3 };
    for (let t = 0; t < 200; t += 1.3) {
      const [x, y] = toNdc(escort(out, t, params, VIEW));
      expect(x).toBeLessThan(0);
      expect(Math.abs(x)).toBeLessThanOrEqual(1);
      expect(Math.abs(y)).toBeLessThanOrEqual(1);
    }
  });

  it('the probe hovers in the wider margin beside the platform in view', () => {
    // A platform that leaves more room on the right.
    const focus = { left: -0.9, right: 0.6, top: 0.7, bottom: -0.7 };
    const station = probeStation(focus, 5);
    expect(station.above).toBe(false);
    expect(station.x).toBeGreaterThan(focus.right);
    expect(station.x).toBeLessThan(1);
    expect(station.edgeX).toBe(focus.right);

    const [x] = toNdc(probe(out, 5, { side: 1, x: 0.8, y: 0, depth: 17, phase: 0 }, { ...VIEW, focus }));
    expect(x).toBeCloseTo(station.x, 10);
  });

  it('the probe hovers above a platform that fills the width (phones)', () => {
    const station = probeStation({ left: -0.95, right: 0.95, top: 0.5, bottom: -0.9 }, 5);
    expect(station.above).toBe(true);
    expect(station.y).toBeGreaterThan(0.5);
  });

  describe('building the collider', () => {
    const point = [0, 0, 0];
    /** How far a point is from the beam pipe. */
    const fromPipe = ([x, y, z]) => Math.hypot(Math.hypot(x, z) - RING_RADIUS, y);
    /** The first time at which the site works on magnet `index` in `stage`. */
    const stageStart = (index, stage) => firstTime((t) => siteState(t).index === index && siteState(t).stage === stage);
    /** A welder's parameters, as in the roster. */
    const WELDER = { tilt: 0.9, swing: 0.4, swingSpeed: 0.8, reach: 4.5, dwell: 9, phase: 1 };
    const ROAMER = { ...WELDER, roam: true, ahead: 0.25, span: 8 };

    it('carry holds the robot `drop` above the place the site plan gives its load', () => {
      for (const t of [0, 10, 40, 100, 300, 500]) {
        carry(out, t, { drop: 7 });
        carriedPoint(point, t);
        expect(out[0]).toBeCloseTo(point[0], 10);
        expect(out[1]).toBeCloseTo(point[1] + 7, 10);
        expect(out[2]).toBeCloseTo(point[2], 10);
      }
    });

    it('carry is at the depot when a magnet is due and over its slot while the magnet is lowered', () => {
      carry(out, stageStart(1, 'deliver'), { drop: 7 });
      depotPlace(point, 1);
      expect(Math.hypot(out[0] - point[0], out[2] - point[2])).toBeLessThan(0.5); // over the magnet's place in the rack

      carry(out, stageStart(1, 'lower') + 2, { drop: 7 });
      slotCentre(point, SITE_SLOTS[1]);
      expect(Math.hypot(out[0] - point[0], out[2] - point[2])).toBeCloseTo(0, 6); // straight above the slot
      expect(out[1]).toBeGreaterThan(7); // and the magnet has not arrived yet
    });

    it('weld hovers at a joint of the site, at its stand-off, above and outside the pipe', () => {
      for (let t = 0; t < 600; t += 2.3) {
        weld(out, t, WELDER, VIEW);
        expect(fromPipe(out)).toBeCloseTo(WELDER.reach, 6);
        const joint = slotOfAngle(Math.atan2(out[2], out[0]));
        expect(joint % 1).toBeCloseTo(0.5, 6); // half-way between two slots
        expect(joint).toBeGreaterThan(SITE_SLOTS[0] - 2); // it waits one joint before the slot being filled
        expect(joint).toBeLessThan(SITE_SLOTS.at(-1) + 1);
        expect(out[1]).toBeGreaterThan(0); // above the ring's plane
        expect(Math.hypot(out[0], out[2])).toBeGreaterThan(RING_RADIUS); // on the camera's side of the pipe
      }
    });

    it('the point being welded is on the magnets\' surface, at the same joint as the welder', () => {
      for (let t = 0; t < 600; t += 7.1) {
        weld(out, t, WELDER, VIEW);
        const task = weldPoint(point, t, WELDER, VIEW, MAGNET.collarRadius);
        expect(fromPipe(point)).toBeCloseTo(MAGNET.collarRadius, 6);
        expect(Math.atan2(point[2], point[0])).toBeCloseTo(Math.atan2(out[2], out[0]), 10);
        expect(task.on).toBe(weldTask({}, t, WELDER, VIEW).on);
      }
    });

    it('the site\'s welder lights its torch for every weld, and never at a magnet that is not in yet', () => {
      for (let t = 0; t < 600; t += 0.9) {
        const task = weldTask({}, t, WELDER, VIEW);
        const { stage, placed } = siteState(t);
        if (stage === 'weld') expect(task.on).toBe(true);
        if (stage === 'deliver' || stage === 'lower') expect(task.on).toBe(false);
        // One of the two magnets at a lit joint is a site magnet that is in its slot.
        if (task.on) expect(SITE_SLOTS.slice(0, placed).some((slot) => Math.abs(slot - task.joint) === 0.5)).toBe(true);
      }
    });

    it('a roaming welder works ahead of the camera, never at an open slot or inside a detector', () => {
      const joints = new Set();
      // Around the whole lap, including the stretch just before the site.
      for (let ringAngle = 0; ringAngle < Math.PI * 2; ringAngle += 0.11) {
        for (let t = 0; t < 600; t += 13.7) {
          const task = weldTask({}, t, ROAMER, { ...VIEW, ringAngle });
          expect(weldable(task.joint, siteState(t).placed)).toBe(true);
          const ahead = (task.joint - slotOfAngle(ringAngle) + MAGNETS) % MAGNETS;
          expect(ahead).toBeGreaterThan(slotOfAngle(ROAMER.ahead)); // beyond the start of its stretch
          expect(ahead).toBeLessThan(slotOfAngle(1.1)); // and within about a radian: in the camera's view
          joints.add(`${ringAngle}:${task.joint}`);
        }
      }
      expect(joints.size).toBeGreaterThan(200); // it does move from joint to joint
    });
  });
});

describe('fleet', () => {
  /** A camera like the scene's, looking at the origin from a distance. */
  function createCamera() {
    const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.5, 4000);
    camera.position.set(0, 60, 220);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    return camera;
  }

  it('lists every body plan in the first twelve roster places', () => {
    const firstTwelve = new Set(ROSTER.slice(0, 12).map((entry) => entry.body));
    expect(firstTwelve.size).toBe(12);
    for (const entry of ROSTER) expect(MORPHOLOGIES[entry.body]).toBeTypeOf('function');
  });

  it('gives every behaviour to at least one robot', () => {
    expect(new Set(ROSTER.map((entry) => entry.behaviour))).toEqual(new Set(Object.keys(BEHAVIOURS)));
  });

  it('the high tier flies a flock of three: one shared path, a slot each', () => {
    const members = createFleet({ count: TIERS.high.robots }).robots.filter((robot) => robot.holder.visible && robot.behaviourName === 'flock');
    expect(members).toHaveLength(3);
    // The same phase puts every member on the same path (the fleet gives other robots a phase each).
    expect(new Set(members.map((robot) => robot.params.phase)).size).toBe(1);
    expect(members.map((robot) => robot.params.slot).sort()).toEqual([0, 1, 2]);
  });

  it.each(Object.entries(TIERS))('the %s tier never flies a wingman without its leader', (name, tier) => {
    const members = ROSTER.slice(0, tier.robots).filter((entry) => entry.behaviour === 'flock');
    if (members.length) expect(members.some((entry) => entry.params.slot === 0)).toBe(true);
  });

  it('flock members end up flying side by side, not scattered', () => {
    const fleet = createFleet();
    const frame = { camera: createCamera(), progress: 4, pointer: { x: 0, y: 0 } };
    for (let i = 0; i < 600; i += 1) fleet.update(1 / 60, i / 60, frame); // ten seconds
    const members = fleet.robots.filter((robot) => robot.behaviourName === 'flock');
    for (const a of members) {
      for (const b of members) {
        if (a === b) continue;
        const distance = a.holder.position.distanceTo(b.holder.position);
        expect(distance).toBeGreaterThan(a.params.spacing * 0.5);
        expect(distance).toBeLessThan(a.params.spacing * 2.5);
      }
    }
  });

  it.each(Object.entries(TIERS))('flies as many robots as the %s tier allows', (name, tier) => {
    const fleet = createFleet({ count: tier.robots });
    expect(fleet.robots.filter((robot) => robot.holder.visible)).toHaveLength(tier.robots);
    expect(fleet.count).toBe(tier.robots);
  });

  it('the high tier shows all twelve body plans', () => {
    const fleet = createFleet({ count: TIERS.high.robots });
    const bodies = new Set(fleet.robots.filter((robot) => robot.holder.visible).map((robot) => robot.body));
    expect(bodies.size).toBe(12);
  });

  // What the fleet of each tier cost in draw calls before four robots got
  // building jobs and the ring got its construction site (counted with
  // drawCalls on the fleet of commit 5a9ffd1). The building is paid for out of
  // this budget, so that it adds no draw calls to any tier; the first version
  // drew 14 more on the low tier. Fewer draw calls are what three.js itself
  // recommends for rendering speed
  // (https://threejs.org/docs/#api/en/objects/InstancedMesh). The frame counts
  // before and after the trim could not tell the two apart, so the budget is a
  // guard that is cheap to keep, not a measured gain
  // (reports/reviews/2026-12-20-robots-build-the-collider.md, "What it costs").
  const DRAWS_BEFORE_THE_BUILDING = { high: 152, medium: 97, low: 53 };

  it.each(Object.entries(TIERS))('robots and construction site of the %s tier cost no more draw calls than the robots alone did before', (name, tier) => {
    const fleet = createFleet({ count: tier.robots });
    const site = createConstruction({ pixelRatio: 1 });
    expect(drawCalls(fleet.object) + drawCalls(site.object)).toBeLessThanOrEqual(DRAWS_BEFORE_THE_BUILDING[name]);
  });

  it('draws its glowing see-through parts in one pass', () => {
    expect(drawnTwiceForNothing(createFleet({ count: TIERS.high.robots }).object)).toEqual([]);
  });

  it('flies for 120 frames without producing invalid transforms', () => {
    const fleet = createFleet();
    const frame = { camera: createCamera(), progress: 3.2, pointer: { x: 0.2, y: -0.1 } };
    fleet.setFocus({ left: -0.7, right: 0.5, top: 0.6, bottom: -0.6 });
    for (let i = 0; i < 120; i += 1) fleet.update(1 / 60, i / 60, frame);
    expect(allFinite(fleet.object)).toBe(true);
    // Every robot has moved off the origin to its own place.
    for (const robot of fleet.robots) expect(robot.holder.position.length()).toBeGreaterThan(1);
  });

  it('parks robots exactly on their targets while time is stopped', () => {
    const fleet = createFleet();
    const frame = { camera: createCamera(), progress: 5, pointer: { x: 0, y: 0 } };
    fleet.update(0, 12, frame);
    const before = fleet.robots.map((robot) => robot.holder.position.clone());
    fleet.update(0, 12, frame);
    fleet.robots.forEach((robot, i) => expect(robot.holder.position.distanceTo(before[i])).toBe(0));
  });

  it('picks the robot under the pointer and rolls it once', () => {
    const fleet = createFleet();
    const camera = createCamera();
    const frame = { camera, progress: 5, pointer: { x: 0, y: 0 } };
    fleet.update(0, 0, frame);

    // Aim at one robot, the manta that circles the galaxy: project its position to the screen.
    const index = fleet.robots.findIndex((robot) => robot.body === 'manta');
    const screen = fleet.robots[index].holder.position.clone().project(camera);
    expect(fleet.pick(screen.x, screen.y, camera)).toBe(index);

    fleet.barrelRoll(index);
    expect(fleet.robots[index].rolling).toBeGreaterThan(0);
    for (let i = 0; i < 120; i += 1) fleet.update(1 / 60, i / 60, frame); // two seconds
    expect(fleet.robots[index].rolling).toBe(0); // the roll finished
    // Clicking empty space rolls nothing.
    expect(() => fleet.barrelRoll(-1)).not.toThrow();
  });

  it('can shrink when the quality tier drops', () => {
    const fleet = createFleet({ count: 14 });
    fleet.setCount(6);
    expect(fleet.robots.filter((robot) => robot.holder.visible)).toHaveLength(6);
  });

  describe('building the collider', () => {
    /** The fleet and the construction site as the scene joins them: the fleet reports into the site's `crew`. */
    function createCrewAndSite(count) {
      const site = createConstruction({ pixelRatio: 1 });
      const fleet = createFleet({ count });
      // Progress 20: the last platform, where the camera is beside the site.
      const frame = { camera: createCamera(), progress: 20, pointer: { x: 0, y: 0 }, crew: site.crew };
      return { site, fleet, frame };
    }
    const stageStart = (index, stage) => firstTime((t) => siteState(t).index === index && siteState(t).stage === stage);
    const point = [0, 0, 0];

    it.each(Object.entries(TIERS))('the %s tier flies the site crew and a robot hauling a magnet', (name, tier) => {
      const flying = ROSTER.slice(0, tier.robots);
      expect(flying.filter((entry) => entry.behaviour === 'carry')).toHaveLength(1);
      expect(flying.some((entry) => entry.behaviour === 'weld' && !entry.params.roam)).toBe(true);
      expect(flying.some((entry) => entry.cargo)).toBe(true);
    });

    it('the blimp has a hook under its claw, for the magnets it carries', () => {
      const robot = MORPHOLOGIES.blimp(paletteFor(40));
      robot.group.updateMatrixWorld(true);
      // At rest the hook hangs `hookDrop` straight below the robot's middle.
      const hook = robot.hook.getWorldPosition(new THREE.Vector3());
      expect(hook.y).toBeCloseTo(-robot.hookDrop, 6);
      expect(Math.hypot(hook.x, hook.z)).toBeCloseTo(0, 6);
    });

    it('reports its claw, its hauled load and its torches to the site', () => {
      const { site, fleet, frame } = createCrewAndSite();
      fleet.update(0, 0, frame);
      // The claw holds the magnet where the plan has it, give or take the swing of the cable.
      carriedPoint(point, 0);
      expect(site.crew.hook.distanceTo(new THREE.Vector3(point[0], point[1] + GRIP, point[2]))).toBeLessThan(1.6);
      expect(site.crew.hauls).toHaveLength(ROSTER.filter((entry) => entry.cargo).length);
      expect(site.crew.torches).toHaveLength(ROSTER.filter((entry) => entry.behaviour === 'weld').length);
      for (const torch of site.crew.torches) {
        // What a torch points at is the seam: just outside the collars that meet at a joint,
        // so that the glow of the weld is not drawn inside them.
        const fromBeam = Math.hypot(Math.hypot(torch.to.x, torch.to.z) - RING_RADIUS, torch.to.y);
        expect(fromBeam).toBeCloseTo(SEAM, 5);
        expect(fromBeam).toBeGreaterThan(MAGNET.collarRadius + MAGNET.collarTube);
        expect(fromBeam).toBeLessThan(MAGNET.collarRadius + MAGNET.collarTube + 0.2);
      }
    });

    it('reports nothing for robots that the quality tier leaves out', () => {
      const { site, fleet, frame } = createCrewAndSite(TIERS.low.robots);
      fleet.update(0, 0, frame);
      const flying = ROSTER.slice(0, TIERS.low.robots);
      expect(site.crew.torches).toHaveLength(flying.filter((entry) => entry.behaviour === 'weld').length);
      fleet.setCount(1); // only the probe is left
      fleet.update(0, 0, frame);
      expect(site.crew.hook).toBeNull();
      expect(site.crew.hauls).toHaveLength(0);
      expect(site.crew.torches).toHaveLength(0);
    });

    it('a torch is lit only once its welder has reached the joint, and only while the plan says so', () => {
      const { site, fleet, frame } = createCrewAndSite();
      const welder = fleet.robots.find((robot) => robot.behaviourName === 'weld' && !robot.params.roam);
      const start = stageStart(0, 'weld');
      let lit = 0;
      for (let t = start - 4; t < start + 12; t += 1 / 30) {
        fleet.update(1 / 30, t, frame);
        const torch = site.crew.torches[0]; // torches are in roster order: the site's welder first
        if (!torch.on) continue;
        lit += 1;
        expect(siteState(t).stage).toBe('weld');
        expect(torch.from.distanceTo(welder.holder.position)).toBe(0);
        // It stands off from the point it welds by about its reach, not somewhere on its way there.
        expect(torch.from.distanceTo(torch.to)).toBeLessThan(welder.params.reach + 1);
      }
      expect(lit).toBeGreaterThan(100); // most of the twelve seconds
    });

    it('with the site, flies a magnet from the depot into its slot', () => {
      const { site, fleet, frame } = createCrewAndSite();
      const end = stageStart(1, 'weld');
      let carried = 0;
      for (let t = stageStart(1, 'deliver') - 3; t < end + 1; t += 1 / 30) {
        fleet.update(1 / 30, t, frame);
        site.update(1 / 30, t);
        const state = siteState(t);
        if (state.index === 1 && state.stage === 'deliver' && state.progress > 0.2) {
          // In flight the magnet hangs from the carrier's claw.
          const hang = site.crew.hook.clone();
          hang.y -= GRIP;
          expect(magnetPositions(site.magnets)[1].distanceTo(hang)).toBeLessThan(1e-3);
          carried += 1;
        }
      }
      expect(carried).toBeGreaterThan(300);
      // Set down exactly on its slot, whatever the carrier's cable was doing.
      expect(magnetPositions(site.magnets)[1].distanceTo(new THREE.Vector3(...slotCentre(point, SITE_SLOTS[1])))).toBeLessThan(1e-3);
      expect(allFinite(site.object)).toBe(true);
      expect(allFinite(fleet.object)).toBe(true);
    });
  });
});
