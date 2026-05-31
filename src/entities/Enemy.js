import * as THREE from 'three';
import { Stats } from './Stats.js';
import { Combat } from '../combat/Combat.js';
import { bus } from '../core/Events.js';

const S = { IDLE: 'idle', PATROL: 'patrol', CHASE: 'chase', WINDUP: 'windup', ACTIVE: 'active', RECOVER: 'recover', STAGGER: 'stagger', DEAD: 'dead' };

export class Enemy {
  constructor(scene, def, spawnPos) {
    this.scene = scene;
    this.def = def;
    this.position = spawnPos.clone();
    this.home = spawnPos.clone();
    this.velocity = new THREE.Vector3();
    this.facingYaw = 0;
    this.radius = 0.6;
    this.height = def.height || 2;

    this.stats = new Stats({ hp: def.hp, stamina: 100, poiseMax: def.poiseMax });
    this.alive = true;
    this.cursed = true;
    this.isPlayer = false;
    this.invulnerable = false;
    this.staggered = false;
    this.alreadyHit = new Set();

    this.state = S.IDLE;
    this.stateTime = 0;
    this._attack = null;
    this._comboLeft = 0;
    this._wanderTarget = null;
    this._telegraph = 0;

    this.group = new THREE.Group();
    this._build();
    this.group.position.copy(this.position);
    scene.add(this.group);

    this._unsub = bus.on('damage', (e) => { if (e.target === this) this._onHurt(e); });
  }

  _build() {
    const d = this.def;
    const body = new THREE.MeshStandardMaterial({ color: d.bodyColor, roughness: 0.8 });
    const accent = new THREE.MeshStandardMaterial({ color: d.accentColor, roughness: 0.6, metalness: 0.2 });
    this._eyeMat = new THREE.MeshStandardMaterial({ color: d.eyeColor, emissive: d.eyeColor, emissiveIntensity: 1.4 });
    this._bodyMat = body;

    const h = this.height;
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, h * 0.42, 6, 12), body);
    torso.position.y = h * 0.55; torso.castShadow = true; this.group.add(torso);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 14), body);
    head.position.y = h * 0.92; head.castShadow = true; this.group.add(head);

    // Glowing eyes
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), this._eyeMat);
      eye.position.set(0.1 * s, h * 0.94, 0.26); this.group.add(eye);
    }
    // Horns / accents
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.4, 6), accent);
      horn.position.set(0.16 * s, h * 1.06, 0); horn.rotation.z = 0.3 * s; this.group.add(horn);
      const shoulder = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.3, 6), accent);
      shoulder.position.set(0.5 * s, h * 0.7, 0); shoulder.rotation.z = 0.9 * s; this.group.add(shoulder);
    }
    // Legs
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, h * 0.35, 4, 8), body);
      leg.position.set(0.18 * s, h * 0.2, 0); leg.castShadow = true; this.group.add(leg);
    }
    // Right arm pivot + weapon (club)
    this.armPivot = new THREE.Group();
    this.armPivot.position.set(0.5, h * 0.66, 0);
    this.group.add(this.armPivot);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, h * 0.34, 4, 8), body);
    arm.position.y = -h * 0.18; this.armPivot.add(arm);
    const club = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.1, 8), accent);
    club.position.y = -h * 0.4; this.armPivot.add(club);
    this.armPivot.rotation.set(-0.2, 0, 0.2);

    // Health bar billboard
    this._bar = this._makeBar();
    this._bar.position.y = h * 1.3;
    this._bar.visible = false;
    this.group.add(this._bar);

    // contact shadow
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.7, 18),
      new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35 }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; this.group.add(blob);
  }

  _makeBar() {
    const g = new THREE.Group();
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.6, depthTest: false }));
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.09),
      new THREE.MeshBasicMaterial({ color: 0xc8453a, depthTest: false }));
    fill.position.z = 0.01;
    fill.renderOrder = 999; bg.renderOrder = 998;
    g.add(bg); g.add(fill);
    this._barFill = fill;
    return g;
  }

  // --------------------------------------------------------------------------
  update(dt, ctx) {
    if (!this.alive) return;
    this.stats.update(dt);
    this.stateTime += dt;
    this.staggered = this.state === S.STAGGER;
    const player = ctx.player;
    const toPlayer = new THREE.Vector3().subVectors(player.position, this.position);
    const dist = toPlayer.length();
    const flat = toPlayer.clone().setY(0);

    // Health bar visibility + facing camera
    const engaged = this.state !== S.IDLE && this.state !== S.PATROL;
    this._bar.visible = (engaged || dist < this.def.aggroRadius) && this.stats.hpFrac < 1;
    if (this._bar.visible && ctx.camera) {
      this._bar.scale.x = 1; // ensure
      this._bar.quaternion.copy(ctx.camera.quaternion);
      this._barFill.scale.x = Math.max(0.001, this.stats.hpFrac);
      this._barFill.position.x = -(1 - this.stats.hpFrac) * 0.59;
    }

    switch (this.state) {
      case S.IDLE:   this._idle(dt, dist); break;
      case S.PATROL: this._patrol(dt, dist); break;
      case S.CHASE:  this._chase(dt, dist, flat); break;
      case S.WINDUP: this._windup(dt, flat); break;
      case S.ACTIVE: this._active(dt, player); break;
      case S.RECOVER: this._recover(dt); break;
      case S.STAGGER: this._stagger(dt); break;
    }

    // face player when engaged
    if (engaged && this.state !== S.STAGGER) {
      this.facingYaw = Math.atan2(flat.x, flat.z);
    }

    this.position.addScaledVector(this.velocity, dt);
    if (ctx.world) ctx.world.clampToBounds(this.position, this.radius);
    this.position.y = 0;
    this.group.position.copy(this.position);
    this.group.rotation.y = this.facingYaw;

    this._animate(dt);
  }

  _idle(dt, dist) {
    this.velocity.multiplyScalar(0.85);
    if (dist < this.def.aggroRadius) { this.state = S.CHASE; this.stateTime = 0; bus.emit('sfx', { type: 'aggro' }); }
  }

  _patrol(dt, dist) {
    if (dist < this.def.aggroRadius) { this.state = S.CHASE; return; }
    if (!this._wanderTarget || this.position.distanceTo(this._wanderTarget) < 0.6) {
      const a = Math.random() * Math.PI * 2, r = 2 + Math.random() * 4;
      this._wanderTarget = this.home.clone().add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
    }
    const dir = new THREE.Vector3().subVectors(this._wanderTarget, this.position).setY(0).normalize();
    this.velocity.lerp(dir.multiplyScalar(this.def.speed * 0.4), 1 - Math.pow(0.001, dt));
    this.facingYaw = Math.atan2(dir.x, dir.z);
  }

  _chase(dt, dist, flat) {
    if (dist > this.def.deAggroRadius) { this.state = S.PATROL; return; }
    const chosen = this._chooseAttack(dist);
    if (chosen) { this._beginWindup(chosen); return; }

    // Move toward player; keep a slight preferred spacing.
    const dir = flat.clone().normalize();
    const stop = this.radius + 1.4;
    if (dist > stop) {
      const speed = this.def.speed * (this.speedMul || 1);
      this.velocity.lerp(dir.multiplyScalar(speed), 1 - Math.pow(0.002, dt));
    } else {
      this.velocity.multiplyScalar(0.8);
    }
  }

  _chooseAttack(dist) {
    if (this._attackCooldown > 0) return null;
    const inRange = this.def.attacks.filter((a) => dist <= a.range + this.radius);
    if (!inRange.length) return null;
    return inRange[Math.floor(Math.random() * inRange.length)];
  }

  _beginWindup(atk) {
    this._attack = atk;
    this._comboLeft = atk.combo ? atk.combo - 1 : 0;
    this.state = S.WINDUP; this.stateTime = 0;
    this.velocity.multiplyScalar(0.3);
    this._telegraph = 1;
    bus.emit('sfx', { type: 'enemyWindup' });
  }

  _windup(dt, flat) {
    this.velocity.multiplyScalar(0.85);
    this._telegraph = 1;
    // gap-close lunge builds toward the end of windup
    if (this._attack.gapClose && this.stateTime > this._attack.windup * 0.6) {
      const dir = flat.clone().normalize();
      this.velocity.copy(dir.multiplyScalar(this._attack.gapClose));
    }
    if (this.stateTime >= this._attack.windup) {
      this.state = S.ACTIVE; this.stateTime = 0; this.alreadyHit = new Set();
      bus.emit('sfx', { type: 'enemySwing' });
    }
  }

  _active(dt, player) {
    this._telegraph = 0;
    if (this._attack.gapClose) this.velocity.multiplyScalar(0.7);
    else this.velocity.multiplyScalar(0.6);
    Combat.resolveSwing(this, {
      dmg: this._attack.dmg, reach: this._attack.reach, arc: this._attack.arc, poise: this._attack.poise,
    }, [player]);
    if (this.stateTime >= this._attack.active) { this.state = S.RECOVER; this.stateTime = 0; }
  }

  _recover(dt) {
    this.velocity.multiplyScalar(0.85);
    if (this.stateTime >= this._attack.recovery) {
      if (this._comboLeft > 0) { this._comboLeft--; this.state = S.WINDUP; this.stateTime = 0; this._telegraph = 1; }
      else { this._attackCooldown = 0.5 + Math.random() * 0.8; this.state = S.CHASE; this.stateTime = 0; }
    }
  }

  _stagger(dt) {
    this.velocity.multiplyScalar(0.8);
    if (this.stateTime >= 0.6) { this.state = S.CHASE; this.stateTime = 0; }
  }

  _onHurt(e) {
    bus.emit('fx', { type: 'hitSpark', position: e.position });
    bus.emit('sfx', { type: 'enemyHit' });
    if (e.killed) {
      this.alive = false; this.state = S.DEAD;
      bus.emit('sfx', { type: 'enemyDie' });
      this._die();
      return;
    }
    if (e.staggered) { this.state = S.STAGGER; this.stateTime = 0; this._telegraph = 0; }
  }

  _die() {
    // sink + fade out
    this._dying = 0;
    bus.emit('karma', { amount: this.def.karma });
  }

  _animate(dt) {
    // telegraph flash on eyes/body
    if (this._telegraph > 0) {
      this._eyeMat.emissiveIntensity = 2.5 + Math.sin(performance.now() / 60) * 1.0;
      this._bodyMat.emissive = new THREE.Color(0x551111);
      this._bodyMat.emissiveIntensity = 0.5 + Math.sin(performance.now() / 70) * 0.3;
    } else {
      this._eyeMat.emissiveIntensity += (1.4 - this._eyeMat.emissiveIntensity) * Math.min(1, dt * 8);
      this._bodyMat.emissiveIntensity = (this._bodyMat.emissiveIntensity || 0) * 0.9;
    }
    if (this._attackCooldown > 0) this._attackCooldown -= dt;

    // arm animation
    if (this.state === S.WINDUP) {
      this.armPivot.rotation.x += (-2.0 - this.armPivot.rotation.x) * Math.min(1, dt * 6);
    } else if (this.state === S.ACTIVE) {
      this.armPivot.rotation.x += (1.4 - this.armPivot.rotation.x) * Math.min(1, dt * 22);
    } else {
      this.armPivot.rotation.x += (-0.2 - this.armPivot.rotation.x) * Math.min(1, dt * 8);
    }
    if (this.state === S.CHASE || this.state === S.PATROL) {
      this.group.position.y = Math.abs(Math.sin(performance.now() / 1000 * 8)) * 0.05;
    }

    // dying dissolve
    if (this.state === S.DEAD && this._dying != null) {
      this._dying += dt;
      this.group.position.y = -this._dying * 1.2;
      this.group.rotation.z = this._dying * 0.6;
      if (this._dying > 1.4) this.dispose();
    }
  }

  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this._unsub && this._unsub();
    this.scene.remove(this.group);
    this.group.traverse((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
  }
}
