import * as THREE from 'three';
import { Stats } from './Stats.js';
import { Combat } from '../combat/Combat.js';
import { bus } from '../core/Events.js';

const S = { DORMANT: 'dormant', IDLE: 'idle', CHASE: 'chase', WINDUP: 'windup', ACTIVE: 'active', RECOVER: 'recover', STAGGER: 'stagger', TRANSITION: 'transition', DEAD: 'dead' };

/**
 * Boss — phase-gated fight. Phases are chosen by HP fraction; each phase has a
 * weighted attack pool. Drives the on-screen boss bar via the event bus.
 */
export class Boss {
  constructor(scene, def, spawnPos) {
    this.scene = scene;
    this.def = def;
    this.position = spawnPos.clone();
    this.arenaCenter = spawnPos.clone();
    this.velocity = new THREE.Vector3();
    this.facingYaw = Math.PI;
    this.radius = 1.4;
    this.height = def.height;

    this.stats = new Stats({ hp: def.hp, stamina: 100, poiseMax: def.poiseMax });
    this.alive = true;
    this.cursed = true;
    this.isPlayer = false;
    this.invulnerable = false;
    this.staggered = false;
    this.alreadyHit = new Set();

    this.state = S.DORMANT;
    this.stateTime = 0;
    this.phaseIndex = 0;
    this._attack = null;
    this._comboLeft = 0;
    this._cooldown = 0;
    this._telegraph = 0;
    this._engaged = false;

    this.group = new THREE.Group();
    this._build();
    this.group.position.copy(this.position);
    scene.add(this.group);

    this._unsub = bus.on('damage', (e) => { if (e.target === this) this._onHurt(e); });
  }

  get phase() { return this.def.phases[this.phaseIndex]; }

  _build() {
    const d = this.def;
    const body = new THREE.MeshStandardMaterial({ color: d.bodyColor, roughness: 0.7 });
    const stripe = new THREE.MeshStandardMaterial({ color: d.accentColor, roughness: 0.6 });
    this._eyeMat = new THREE.MeshStandardMaterial({ color: d.eyeColor, emissive: d.eyeColor, emissiveIntensity: 2.0 });
    this._bodyMat = body;
    const h = this.height;

    // Quadrupedal tiger-spirit silhouette: long body + big head + tail.
    const core = new THREE.Mesh(new THREE.CapsuleGeometry(0.9, h * 0.9, 8, 14), body);
    core.rotation.z = Math.PI / 2; core.position.y = h * 0.5; core.castShadow = true; this.group.add(core);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 16), body);
    head.position.set(0, h * 0.62, h * 0.85); head.castShadow = true; this.group.add(head);
    // jaw
    const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.7, 10), body);
    jaw.position.set(0, h * 0.45, h * 1.2); jaw.rotation.x = Math.PI / 2; this.group.add(jaw);

    // blind eyes (pale, glowing slits)
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), this._eyeMat);
      eye.position.set(0.32 * s, h * 0.72, h * 1.18); this.group.add(eye);
    }
    // stripes
    for (let i = 0; i < 6; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.4, 0.9), stripe);
      st.position.set(-h * 0.4 + i * 0.45, h * 0.55, 0); st.rotation.x = 0.1; this.group.add(st);
    }
    // legs
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, h * 0.5, 6, 10), body);
      leg.position.set(0.7 * sx, h * 0.28, 0.7 * sz); leg.castShadow = true; this.group.add(leg);
    }
    // tail
    this.tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, h * 0.9, 6, 10), body);
    this.tail.position.set(0, h * 0.6, -h * 0.9); this.tail.rotation.x = -0.6; this.group.add(this.tail);

    // claw arm pivot for swipe visuals
    this.armPivot = new THREE.Group();
    this.armPivot.position.set(0.6, h * 0.45, h * 0.7);
    this.group.add(this.armPivot);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 10), body);
    paw.position.y = -0.4; this.armPivot.add(paw);
    for (let i = 0; i < 3; i++) {
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.5, 6), stripe);
      claw.position.set((i - 1) * 0.15, -0.7, 0.2); this.armPivot.add(claw);
    }

    const blob = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24),
      new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.4 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; this.group.add(blob);
  }

  engage() {
    if (this._engaged) return;
    this._engaged = true;
    this.state = S.IDLE; this.stateTime = 0;
    bus.emit('bossEngaged', { name: this.def.name, title: this.def.title });
    bus.emit('sfx', { type: 'bossRoar' });
  }

  // --------------------------------------------------------------------------
  update(dt, ctx) {
    if (!this.alive) { this._animate(dt); return; }
    this.stats.update(dt);
    this.stateTime += dt;
    this.staggered = this.state === S.STAGGER;
    if (this._cooldown > 0) this._cooldown -= dt;

    const player = ctx.player;
    const toPlayer = new THREE.Vector3().subVectors(player.position, this.position);
    const dist = toPlayer.length();
    const flat = toPlayer.clone().setY(0);

    // Auto-engage when player enters the arena.
    if (!this._engaged && dist < this.def.arenaRadius * 0.7) this.engage();

    // Phase transition check
    this._checkPhase();

    if (this._engaged) {
      switch (this.state) {
        case S.IDLE:   this._idle(dt, dist); break;
        case S.CHASE:  this._chase(dt, dist, flat); break;
        case S.WINDUP: this._windup(dt, flat); break;
        case S.ACTIVE: this._active(dt, player); break;
        case S.RECOVER: this._recover(dt); break;
        case S.STAGGER: this._staggerState(dt); break;
        case S.TRANSITION: this._transition(dt); break;
      }
      if (this.state !== S.STAGGER && this.state !== S.TRANSITION) {
        this.facingYaw = Math.atan2(flat.x, flat.z);
      }
    }

    this.position.addScaledVector(this.velocity, dt);
    // keep boss in arena
    const fromCenter = this.position.clone().sub(this.arenaCenter); fromCenter.y = 0;
    if (fromCenter.length() > this.def.arenaRadius) {
      fromCenter.setLength(this.def.arenaRadius);
      this.position.copy(this.arenaCenter).add(fromCenter);
    }
    this.position.y = 0;
    this.group.position.copy(this.position);
    this.group.rotation.y = this.facingYaw;

    if (this._engaged) bus.emit('bossHp', { frac: this.stats.hpFrac });
    this._animate(dt);
  }

  _checkPhase() {
    const next = this.phaseIndex + 1;
    if (next < this.def.phases.length && this.stats.hpFrac <= this.def.phases[next].from) {
      this.phaseIndex = next;
      this.state = S.TRANSITION; this.stateTime = 0;
      this.velocity.set(0, 0, 0);
      this.invulnerable = true;
      bus.emit('sfx', { type: 'bossRoar' });
      bus.emit('toast', { text: this.phase.name });
      bus.emit('shake', { amount: 1.6 });
    }
  }

  _transition(dt) {
    this.velocity.multiplyScalar(0.7);
    if (this.stateTime >= 1.4) { this.invulnerable = false; this.state = S.CHASE; this.stateTime = 0; }
  }

  _idle(dt, dist) {
    this.velocity.multiplyScalar(0.85);
    if (this.stateTime > 0.4) this.state = S.CHASE;
  }

  _chase(dt, dist, flat) {
    if (this._cooldown <= 0) {
      const atk = this._chooseAttack(dist);
      if (atk) { this._beginWindup(atk); return; }
    }
    const dir = flat.clone().normalize();
    const stop = this.radius + 2.4;
    const speed = this.def.speed * (this.phase.speedMul || 1);
    if (dist > stop) this.velocity.lerp(dir.multiplyScalar(speed), 1 - Math.pow(0.002, dt));
    else {
      // circle-strafe a little
      const tangent = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(speed * 0.5 * this._strafeSign());
      this.velocity.lerp(tangent, 1 - Math.pow(0.01, dt));
    }
  }

  _strafeSign() { if (this.__ss == null || Math.random() < 0.01) this.__ss = Math.random() < 0.5 ? -1 : 1; return this.__ss; }

  _chooseAttack(dist) {
    const pool = this.phase.attacks.filter((a) => dist <= a.range + this.radius || a.aoe);
    if (!pool.length) return null;
    const total = pool.reduce((s, a) => s + a.weight, 0);
    let r = Math.random() * total;
    for (const a of pool) { r -= a.weight; if (r <= 0) return a; }
    return pool[0];
  }

  _beginWindup(atk) {
    this._attack = atk;
    this._comboLeft = atk.combo ? atk.combo - 1 : 0;
    this.state = S.WINDUP; this.stateTime = 0;
    this._telegraph = 1;
    this.velocity.multiplyScalar(0.4);
    bus.emit('sfx', { type: 'enemyWindup' });
    if (atk.name === 'roar' || atk.debuff === 'fear') bus.emit('toast', { text: '' });
  }

  _windup(dt, flat) {
    this._telegraph = 1;
    this.velocity.multiplyScalar(0.86);
    if (this._attack.gapClose && this.stateTime > this._attack.windup * 0.55) {
      const dir = flat.clone().normalize();
      this.velocity.copy(dir.multiplyScalar(this._attack.gapClose));
    }
    if (this.stateTime >= this._attack.windup) {
      this.state = S.ACTIVE; this.stateTime = 0; this.alreadyHit = new Set();
      if (this._attack.aoe) bus.emit('fx', { type: 'shock', position: this.position.clone(), radius: this._attack.reach });
      bus.emit('shake', { amount: this._attack.aoe ? 1.0 : 0.4 });
    }
  }

  _active(dt, player) {
    this._telegraph = 0;
    this.velocity.multiplyScalar(this._attack.gapClose ? 0.8 : 0.6);
    if (this._attack.dmg > 0) {
      Combat.resolveSwing(this, {
        dmg: this._attack.dmg, reach: this._attack.reach, arc: this._attack.arc, poise: this._attack.poise,
      }, [player]);
    }
    if (this.stateTime >= this._attack.active) { this.state = S.RECOVER; this.stateTime = 0; }
  }

  _recover(dt) {
    this.velocity.multiplyScalar(0.86);
    if (this.stateTime >= this._attack.recovery) {
      if (this._comboLeft > 0) { this._comboLeft--; this.state = S.WINDUP; this.stateTime = 0; }
      else { this._cooldown = 0.6 + Math.random() * 0.7; this.state = S.CHASE; this.stateTime = 0; }
    }
  }

  _staggerState(dt) {
    this.velocity.multiplyScalar(0.8);
    if (this.stateTime >= 0.8) this.state = S.CHASE;
  }

  _onHurt(e) {
    bus.emit('fx', { type: 'hitSpark', position: e.position });
    bus.emit('sfx', { type: 'enemyHit' });
    if (e.killed) { this.alive = false; this.state = S.DEAD; this._deathT = 0; this._onDeath(); return; }
    if (e.staggered && this.state !== S.TRANSITION) { this.state = S.STAGGER; this.stateTime = 0; this._telegraph = 0; }
  }

  _onDeath() {
    bus.emit('bossDefeated', { name: this.def.name });
    bus.emit('karma', { amount: this.def.karma });
    bus.emit('sfx', { type: 'bossDie' });
    bus.emit('shake', { amount: 2.2 });
  }

  _animate(dt) {
    const t = performance.now() / 1000;
    if (this.tail) this.tail.rotation.y = Math.sin(t * 2) * 0.4;
    if (this._telegraph > 0) {
      this._eyeMat.emissiveIntensity = 3.5 + Math.sin(t * 30) * 1.5;
    } else {
      this._eyeMat.emissiveIntensity += (2.0 - this._eyeMat.emissiveIntensity) * Math.min(1, dt * 6);
    }
    // claw swipe
    if (this.state === S.WINDUP) this.armPivot.rotation.x += (-1.6 - this.armPivot.rotation.x) * Math.min(1, dt * 7);
    else if (this.state === S.ACTIVE) this.armPivot.rotation.x += (1.2 - this.armPivot.rotation.x) * Math.min(1, dt * 24);
    else this.armPivot.rotation.x += (0 - this.armPivot.rotation.x) * Math.min(1, dt * 8);

    if (this.state === S.DEAD) {
      this._deathT += dt;
      this.group.rotation.z = Math.min(Math.PI / 2, this._deathT * 0.8);
      this.group.position.y = Math.max(-1.2, -this._deathT * 0.5);
      this._eyeMat.emissiveIntensity *= 0.94;
    }
  }

  dispose() {
    this._unsub && this._unsub();
    this.scene.remove(this.group);
    this.group.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
  }
}
