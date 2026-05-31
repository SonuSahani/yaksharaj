import * as THREE from 'three';
import { bus } from '../core/Events.js';

/**
 * Shrine — a "rest" checkpoint (original analogue to a bonfire). Resting:
 *   - restores HP/stamina and refills Mantra charges
 *   - sets the respawn point
 *   - re-populates the world (enemies respawn)
 * Visually: a carved stone altar with a sacred diya (oil-flame) and a slow
 * golden glow that pulses when you're near.
 */
export class Shrine {
  constructor(scene, position, name = 'Wayside Shrine') {
    this.scene = scene;
    this.position = position.clone();
    this.name = name;
    this.interactRadius = 3.2;
    this.active = false;       // lit / discovered
    this._t = 0;
    this.group = new THREE.Group();
    this.group.position.copy(this.position);
    this._build();
    scene.add(this.group);
  }

  _build() {
    const stone = new THREE.MeshStandardMaterial({ color: 0x595042, roughness: 0.95 });
    const gold = new THREE.MeshStandardMaterial({ color: 0x6a531f, roughness: 0.5, metalness: 0.5 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 0.5, 8), stone);
    base.position.y = 0.25; base.castShadow = true; this.group.add(base);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1.0, 8), stone);
    column.position.y = 1.0; column.castShadow = true; this.group.add(column);
    // diya bowl
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.3, 0.25, 12), gold);
    bowl.position.y = 1.6; this.group.add(bowl);
    // flame (lit when active)
    this.flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    this.flame.position.y = 1.95; this.group.add(this.flame);
    this.light = new THREE.PointLight(0xffc04a, 0, 10, 2);
    this.light.position.y = 2.1; this.group.add(this.light);

    // glow ring on the ground
    this.ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.7, 24),
      new THREE.MeshBasicMaterial({ color: 0xd8a64a, transparent: true, opacity: 0, side: THREE.DoubleSide }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.04; this.group.add(this.ring);

    this.setActive(false);
  }

  setActive(on) {
    this.active = on;
    this.flame.visible = on;
    this.light.intensity = on ? 2.2 : 0;
  }

  inRange(pos) { return this.position.distanceTo(pos) <= this.interactRadius; }

  /** Perform a rest. */
  rest() {
    if (!this.active) this.setActive(true);
    bus.emit('shrineRest', { shrine: this });
  }

  update(dt, playerPos) {
    this._t += dt;
    const near = this.inRange(playerPos);
    this.ring.material.opacity = THREE.MathUtils.lerp(
      this.ring.material.opacity, near ? 0.5 + Math.sin(this._t * 4) * 0.15 : (this.active ? 0.12 : 0), Math.min(1, dt * 6)
    );
    if (this.active) {
      this.flame.scale.setScalar(0.85 + Math.sin(this._t * 9) * 0.18);
      this.light.intensity = 2.0 + Math.sin(this._t * 11) * 0.4;
    }
  }
}
