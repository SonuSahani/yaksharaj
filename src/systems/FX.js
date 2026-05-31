import * as THREE from 'three';
import { bus } from '../core/Events.js';

/**
 * FX — short-lived 3D effects (hit sparks, heal glow, AoE shockwave rings) plus a
 * trauma-based camera shake. Driven entirely by the event bus.
 */
export class FX {
  constructor(scene) {
    this.scene = scene;
    this.effects = [];
    this.trauma = 0;
    this._shakeOffset = new THREE.Vector3();

    bus.on('fx', (e) => this.spawn(e));
    bus.on('shake', (e) => { this.trauma = Math.min(1, this.trauma + (e.amount || 0.4)); });
  }

  spawn(e) {
    switch (e.type) {
      case 'hitSpark': this._sparks(e.position, 0xffd27a, 10); break;
      case 'heal':     this._heal(e.position); break;
      case 'shock':    this._ring(e.position, e.radius || 6, 0xff6a3a); break;
    }
  }

  _sparks(pos, color, n) {
    const geo = new THREE.BufferGeometry();
    const arr = new Float32Array(n * 3);
    const vel = [];
    for (let i = 0; i < n; i++) {
      arr[i * 3] = pos.x; arr[i * 3 + 1] = pos.y + 1.2; arr[i * 3 + 2] = pos.z;
      const a = Math.random() * Math.PI * 2, up = Math.random() * 3 + 1;
      vel.push(new THREE.Vector3(Math.cos(a) * 3, up, Math.sin(a) * 3));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const mat = new THREE.PointsMaterial({ color, size: 0.16, transparent: true, opacity: 1, depthWrite: false });
    const pts = new THREE.Points(geo, mat);
    this.scene.add(pts);
    this.effects.push({ obj: pts, life: 0, max: 0.5, update: (dt, t) => {
      const p = geo.attributes.position;
      for (let i = 0; i < n; i++) {
        vel[i].y -= 9 * dt;
        p.setX(i, p.getX(i) + vel[i].x * dt);
        p.setY(i, p.getY(i) + vel[i].y * dt);
        p.setZ(i, p.getZ(i) + vel[i].z * dt);
      }
      p.needsUpdate = true;
      mat.opacity = 1 - t;
    }});
  }

  _heal(pos) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.6, 24),
      new THREE.MeshBasicMaterial({ color: 0x8affc0, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.copy(pos); ring.position.y = 0.1;
    this.scene.add(ring);
    this.effects.push({ obj: ring, life: 0, max: 0.9, update: (dt, t) => {
      const s = 1 + t * 3; ring.scale.set(s, s, s);
      ring.position.y = 0.1 + t * 1.6;
      ring.material.opacity = 0.9 * (1 - t);
    }});
  }

  _ring(pos, radius, color) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 1.0, 40),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.copy(pos); ring.position.y = 0.12;
    this.scene.add(ring);
    this.effects.push({ obj: ring, life: 0, max: 0.6, update: (dt, t) => {
      const s = 0.5 + t * radius; ring.scale.set(s, s, s);
      ring.material.opacity = 0.8 * (1 - t);
    }});
  }

  /** Returns a small positional offset for the camera; decays trauma. */
  getShake(dt) {
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    const m = this.trauma * this.trauma * 0.6;
    this._shakeOffset.set(
      (Math.random() * 2 - 1) * m,
      (Math.random() * 2 - 1) * m,
      (Math.random() * 2 - 1) * m
    );
    return this._shakeOffset;
  }

  update(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      e.life += dt;
      const t = e.life / e.max;
      e.update(dt, Math.min(1, t));
      if (e.life >= e.max) {
        this.scene.remove(e.obj);
        e.obj.geometry?.dispose?.(); e.obj.material?.dispose?.();
        this.effects.splice(i, 1);
      }
    }
  }
}
