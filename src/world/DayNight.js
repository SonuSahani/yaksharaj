import * as THREE from 'three';

/**
 * DayNight — slow ambient cycle that tints the sun, sky/fog and ambient light.
 * Tuned dark and melancholic: long dusk, brief grey dawn, deep blue night.
 */
export class DayNight {
  constructor(scene, sun, ambient, hemi) {
    this.scene = scene;
    this.sun = sun;
    this.ambient = ambient;
    this.hemi = hemi;
    this.time = 0.28;        // 0..1 (0 = midnight)
    this.speed = 1 / 360;    // full cycle ~6 minutes
    this.paused = false;

    this._keys = [
      // t,    sky/fog,    sun,        sunInt, ambInt
      { t: 0.0,  fog: 0x0a0e16, sun: 0x223047, si: 0.15, ai: 0.18 }, // deep night
      { t: 0.22, fog: 0x3a3340, sun: 0x9a7a6a, si: 0.5,  ai: 0.35 }, // grey dawn
      { t: 0.5,  fog: 0x6b6354, sun: 0xd8b27a, si: 0.95, ai: 0.55 }, // overcast noon
      { t: 0.74, fog: 0x5a3526, sun: 0xd86b3a, si: 0.8,  ai: 0.4 },  // blood dusk
      { t: 1.0,  fog: 0x0a0e16, sun: 0x223047, si: 0.15, ai: 0.18 },
    ];
    this._c1 = new THREE.Color(); this._c2 = new THREE.Color(); this._out = new THREE.Color();
  }

  setTime(t) { this.time = t % 1; }

  update(dt) {
    if (!this.paused) this.time = (this.time + this.speed * dt) % 1;
    const t = this.time;
    let a = this._keys[0], b = this._keys[this._keys.length - 1];
    for (let i = 0; i < this._keys.length - 1; i++) {
      if (t >= this._keys[i].t && t <= this._keys[i + 1].t) { a = this._keys[i]; b = this._keys[i + 1]; break; }
    }
    const span = (b.t - a.t) || 1;
    const f = THREE.MathUtils.clamp((t - a.t) / span, 0, 1);

    const fog = this._lerpColor(a.fog, b.fog, f);
    if (this.scene.fog) this.scene.fog.color.copy(fog);
    this.scene.background = fog;

    this.sun.color.copy(this._lerpColor(a.sun, b.sun, f));
    this.sun.intensity = THREE.MathUtils.lerp(a.si, b.si, f);
    this.ambient.intensity = THREE.MathUtils.lerp(a.ai, b.ai, f);

    // Move the sun across the sky.
    const ang = (t * Math.PI * 2) - Math.PI / 2;
    this.sun.position.set(Math.cos(ang) * 60, Math.max(6, Math.sin(ang) * 70 + 20), 30);
    if (this.hemi) this.hemi.intensity = THREE.MathUtils.lerp(0.15, 0.4, f) * (this.sun.intensity);
  }

  _lerpColor(hexA, hexB, f) {
    this._c1.setHex(hexA); this._c2.setHex(hexB);
    return this._out.copy(this._c1).lerp(this._c2, f);
  }
}
