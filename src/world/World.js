import * as THREE from 'three';
import { Environment } from './Environment.js';
import { DayNight } from './DayNight.js';
import { Shrine } from '../systems/Checkpoint.js';

/**
 * World — owns the scene's lights, the environment, the day-night cycle and the
 * shrines. Defines the playable bounds and provides collision helpers used by
 * the player, enemies and camera.
 */
export class World {
  constructor(scene) {
    this.scene = scene;
    this.bounds = 33;          // plaza radius the player can roam
    this.spawnPoints = [];
    this.shrines = [];

    scene.fog = new THREE.Fog(0x0a0e16, 18, 96);

    // Lights
    this.ambient = new THREE.AmbientLight(0x4a5060, 0.3);
    scene.add(this.ambient);
    this.hemi = new THREE.HemisphereLight(0x6a7a8a, 0x2a2018, 0.3);
    scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xd8b27a, 0.6);
    this.sun.position.set(40, 60, 30);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 160;
    const sc = this.sun.shadow.camera;
    sc.left = -50; sc.right = 50; sc.top = 50; sc.bottom = -50;
    this.sun.shadow.bias = -0.0004;
    scene.add(this.sun);
    scene.add(this.sun.target);

    this.environment = new Environment(scene);
    this.colliders = this.environment.colliders;
    this.dayNight = new DayNight(scene, this.sun, this.ambient, this.hemi);

    // Shrines (checkpoints)
    this.shrines.push(new Shrine(scene, new THREE.Vector3(0, 0, 12), 'Shrine of First Breath'));
    this.shrines[0].setActive(true); // starting shrine is lit

    // Enemy spawn definitions: { type, position }
    this.enemySpawns = [
      { type: 'cursedYaksha', pos: new THREE.Vector3(-8, 0, -2) },
      { type: 'cursedYaksha', pos: new THREE.Vector3(9, 0, 0) },
      { type: 'vetala', pos: new THREE.Vector3(2, 0, -8) },
      { type: 'preta', pos: new THREE.Vector3(-4, 0, 4) },
      { type: 'preta', pos: new THREE.Vector3(6, 0, 6) },
    ];
    // Boss arena beyond the statue plaza edge
    this.bossSpawn = { type: 'blindTigerKing', pos: new THREE.Vector3(0, 0, -16) };
  }

  /** Keep an entity within the circular plaza bounds. */
  clampToBounds(pos, radius = 0.5) {
    const r = this.bounds - radius;
    const flat = Math.hypot(pos.x, pos.z);
    if (flat > r) { const s = r / flat; pos.x *= s; pos.z *= s; }
  }

  nearestShrine(pos) {
    let best = null, bd = Infinity;
    for (const s of this.shrines) {
      const d = s.position.distanceTo(pos);
      if (d < bd) { bd = d; best = s; }
    }
    return best && best.inRange(pos) ? best : null;
  }

  update(dt, playerPos) {
    this.dayNight.update(dt);
    this.environment.update(dt);
    for (const s of this.shrines) s.update(dt, playerPos);
    // keep shadow frustum following the player
    this.sun.target.position.set(playerPos.x, 0, playerPos.z);
  }
}
