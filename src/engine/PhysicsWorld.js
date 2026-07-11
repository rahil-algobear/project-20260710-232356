// PhysicsWorld.js — cannon-es world setup and helpers
import * as CANNON from 'cannon-es';
import * as THREE from 'three';

export const GROUP_STATIC = 1;
export const GROUP_PLAYER = 2;
export const GROUP_ENEMY = 4;
export const GROUP_PICKUP = 8;

export class PhysicsWorld {
  constructor() {
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -19.6, 0), // 2x gravity for snappy game feel
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;

    this.defaultMaterial = new CANNON.Material('default');
    this.playerMaterial = new CANNON.Material('player');
    this.enemyMaterial = new CANNON.Material('enemy');

    this.world.addContactMaterial(new CANNON.ContactMaterial(
      this.defaultMaterial, this.playerMaterial,
      { friction: 0.0, restitution: 0.0 }
    ));
    this.world.addContactMaterial(new CANNON.ContactMaterial(
      this.defaultMaterial, this.enemyMaterial,
      { friction: 0.1, restitution: 0.0 }
    ));
    this.world.addContactMaterial(new CANNON.ContactMaterial(
      this.defaultMaterial, this.defaultMaterial,
      { friction: 0.4, restitution: 0.1 }
    ));

    this.fixedStep = 1 / 60;
    this._bodies = []; // { body, mesh } pairs for sync
  }

  step(dt) {
    this.world.step(this.fixedStep, dt, 3);
    for (const pair of this._bodies) {
      pair.mesh.position.copy(pair.body.position);
      pair.mesh.quaternion.copy(pair.body.quaternion);
    }
  }

  /** Register a dynamic body <-> mesh sync pair. */
  bind(body, mesh) {
    this._bodies.push({ body, mesh });
  }

  unbind(body) {
    this._bodies = this._bodies.filter((p) => p.body !== body);
  }

  addStaticBox(position, halfExtents, quaternion = null) {
    const body = new CANNON.Body({
      mass: 0,
      material: this.defaultMaterial,
      shape: new CANNON.Box(new CANNON.Vec3(halfExtents.x, halfExtents.y, halfExtents.z)),
      collisionFilterGroup: GROUP_STATIC,
    });
    body.position.set(position.x, position.y, position.z);
    if (quaternion) body.quaternion.copy(quaternion);
    this.world.addBody(body);
    return body;
  }

  addStaticCylinder(position, radius, height) {
    const body = new CANNON.Body({
      mass: 0,
      material: this.defaultMaterial,
      shape: new CANNON.Cylinder(radius, radius, height, 12),
      collisionFilterGroup: GROUP_STATIC,
    });
    body.position.set(position.x, position.y, position.z);
    this.world.addBody(body);
    return body;
  }

  addGroundPlane(y = 0) {
    const body = new CANNON.Body({
      mass: 0,
      material: this.defaultMaterial,
      shape: new CANNON.Plane(),
      collisionFilterGroup: GROUP_STATIC,
    });
    body.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    body.position.set(0, y, 0);
    this.world.addBody(body);
    return body;
  }

  /** Dynamic debris box (physics-driven prop). */
  addDynamicBox(position, halfExtents, mass = 5) {
    const body = new CANNON.Body({
      mass,
      material: this.defaultMaterial,
      shape: new CANNON.Box(new CANNON.Vec3(halfExtents.x, halfExtents.y, halfExtents.z)),
      collisionFilterGroup: GROUP_STATIC,
    });
    body.position.set(position.x, position.y, position.z);
    this.world.addBody(body);
    return body;
  }

  remove(body) {
    this.unbind(body);
    this.world.removeBody(body);
  }

  /** Raycast against static world. Returns hit info or null. */
  raycast(from, to) {
    const result = new CANNON.RaycastResult();
    this.world.raycastClosest(
      new CANNON.Vec3(from.x, from.y, from.z),
      new CANNON.Vec3(to.x, to.y, to.z),
      { collisionFilterMask: GROUP_STATIC, skipBackfaces: true },
      result
    );
    if (!result.hasHit) return null;
    return {
      point: new THREE.Vector3(result.hitPointWorld.x, result.hitPointWorld.y, result.hitPointWorld.z),
      normal: new THREE.Vector3(result.hitNormalWorld.x, result.hitNormalWorld.y, result.hitNormalWorld.z),
      distance: result.distance,
      body: result.body,
    };
  }

  /** Remove ALL bodies (level teardown). */
  clear() {
    const bodies = [...this.world.bodies];
    for (const b of bodies) this.world.removeBody(b);
    this._bodies.length = 0;
  }
}
