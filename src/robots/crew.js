// src/robots/crew.js — what the robots that build the collider report to the construction site.
//
// Global context: the construction site (src/scene/construction.js) draws the
// magnets, the slings they hang from, the welders' beams and the sparks. It
// does not know the robots; it reads a small report, `crew`, that the fleet
// (src/robots/fleet.js) fills in every frame after it has flown the robots:
// where the carrier's claw is, where each robot that hauls a magnet has its
// hook, and where each welder is, what it welds and whether its torch is lit.
// So a magnet hangs from the claw as it really is in that frame, cable swing
// and all, and a torch lights only when its robot has actually arrived.
//
// Local explanation: positions are THREE.Vector3 objects owned here and
// reused every frame; robots that the quality tier leaves out are not reported.
import * as THREE from 'three';
import { SEAM } from '../scene/sitePlan.js';
import { weldPoint } from './behaviours.js';

/** A welder lights its torch once it is this close to where it should hover (world units). */
const ARRIVED = 2.5;

// Scratch objects (nothing is allocated per frame).
const scratch = [0, 0, 0];
const target = new THREE.Vector3();

/**
 * @param {object[]} robots - the fleet's robots (see createFleet)
 * @returns {{report:(crew:object, time:number, view:object)=>void}}
 */
export function createCrew(robots) {
  const carrier = robots.find((robot) => robot.behaviourName === 'carry');
  const claw = new THREE.Vector3();
  const haulers = robots.filter((robot) => robot.cargo).map((robot) => ({ robot, hook: new THREE.Vector3() }));
  const welders = robots
    .filter((robot) => robot.behaviourName === 'weld')
    // `from` is the robot's own position object, so it is always current.
    .map((robot) => ({ robot, torch: { on: false, from: robot.holder.position, to: new THREE.Vector3() } }));

  return {
    /**
     * Write this frame's report.
     * @param {{hook:null|THREE.Vector3, hauls:THREE.Vector3[], torches:object[]}} crew - see createConstruction
     * @param {number} time - animation time in seconds
     * @param {object} view - the camera as the behaviours see it (src/robots/behaviours.js)
     */
    report(crew, time, view) {
      // The claw: where the hook of the carrier's swinging cable is in the world.
      // Source: https://threejs.org/docs/#api/en/core/Object3D.getWorldPosition
      crew.hook = carrier?.holder.visible ? carrier.model.hook.getWorldPosition(claw) : null;

      crew.hauls.length = 0;
      for (const { robot, hook } of haulers) {
        if (!robot.holder.visible) continue;
        // A hauled magnet is slung from just under the robot's body.
        hook.copy(robot.holder.position);
        hook.y -= robot.model.radius * robot.scale;
        crew.hauls.push(hook);
      }

      crew.torches.length = 0;
      for (const { robot, torch } of welders) {
        if (!robot.holder.visible) continue;
        // Lit only when the plan says so and the robot has reached its place at the joint.
        const { on } = weldPoint(scratch, time, robot.params, view, robot.params.reach);
        torch.on = on && robot.holder.position.distanceToSquared(target.fromArray(scratch)) < ARRIVED ** 2;
        // What it welds: the seam of that joint, on the side the robot is on.
        weldPoint(scratch, time, robot.params, view, SEAM);
        torch.to.fromArray(scratch);
        crew.torches.push(torch);
      }
    },
  };
}
