import * as THREE from 'three';
import { Stats } from './Stats.js';
import { Combat } from '../combat/Combat.js';
import { WEAPONS, DEFAULT_WEAPON } from '../data/weapons.js';
import { bus } from '../core/Events.js';

const STATE = { IDLE: 'idle', MOVE: 'move', DODGE: 'dodge', ATTACK: 'attack', CHARGE: 'charge', MANTRA: 'mantra', STAGGER: 'stagger', DEAD: 'dead' };

const WALK_SPEED = 4.6;
const SPRINT_SPEED = 7.8;
const DODGE_SPEED = 11.5;
const DODGE_TIME = 0.42;
const IFRAME_START = 0.06, IFRAME_END = 0.34;
const DODGE_STAM = 22;
const SPRINT_STAM = 14;         // per second
const MANTRA_TIME = 1.15;
const MANTRA_HEAL = 60;
const MAX_CHARGE = 1.1;         // seconds to full charge

export class Player {
  constructor(scene) {
    this.scene = scene;
    this.position = new THREE.Vector3(0, 0, 8);
    this.velocity = new THREE.Vector3();
    this.facingYaw = Math.PI;
    this.radius = 0.55;
    this.height = 1.85;

    this.stats = new Stats({ hp: 120, stamina: 110, poiseMax: 60, mantras: 4 });
    this.karma = 0;
    this.weaponKey = DEFAULT_WEAPON;

    this.state = STATE.IDLE;
    this.stateTime = 0;
    this.alive = true;
    this.invulnerable = false;
    this.staggered = false;
    this.alreadyHit = new Set();
    this.isPlayer = true;

    this._currentSwing = null;
    this._comboQueued = false;
    this._comboIndex = 0;
    this._chargeFrac = 0;
    this._dodgeDir = new THREE.Vector3();

    this.group = new THREE.Group();
    this._build();
    scene.add(this.group);

    // React to incoming damage.
    bus.on('damage', (e) => {
      if (e.target !== this) return;
      this._onHurt(e);
    });
  }

  get weapon() { return WEAPONS[this.weaponKey]; }

  // --------------------------------------------------------------------------
  _build() {
    const g = this.group;
    const skin = new THREE.MeshStandardMaterial({ color: 0x6e4a32, roughness: 0.85 });
    const cloth = new THREE.MeshStandardMaterial({ color: 0xc9b079, roughness: 0.9 }); // ochre dhoti
    const wrap = new THREE.MeshStandardMaterial({ color: 0x7a2e26, roughness: 0.8 });  // sash
    const metal = new THREE.MeshStandardMaterial({ color: this.weapon.color, metalness: 0.6, roughness: 0.35 });

    // Torso
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.6, 6, 12), skin);
    torso.position.y = 1.25; torso.castShadow = true; g.add(torso);
    // Sash across chest
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 6, 16), wrap);
    sash.position.y = 1.3; sash.rotation.x = Math.PI / 2.2; sash.rotation.y = 0.5; g.add(sash);
    // Dhoti (lower garment)
    const dhoti = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.75, 12, 1, true), cloth);
    dhoti.position.y = 0.66; dhoti.castShadow = true; g.add(dhoti);
    // Legs
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.5, 4, 8), skin);
      leg.position.set(0.16 * s, 0.4, 0); leg.castShadow = true; g.add(leg);
    }
    // Head + topknot
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skin);
    head.position.y = 1.84; head.castShadow = true; g.add(head);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0x1c140e }));
    knot.position.set(0, 2.06, -0.02); g.add(knot);

    // Left arm (static-ish)
    const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.45, 4, 8), skin);
    lArm.position.set(-0.46, 1.32, 0); lArm.rotation.z = 0.25; lArm.castShadow = true; g.add(lArm);

    // Right arm pivot (animated) + weapon
    this.armPivot = new THREE.Group();
    this.armPivot.position.set(0.46, 1.5, 0);
    g.add(this.armPivot);
    const rArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.45, 4, 8), skin);
    rArm.position.set(0, -0.24, 0); rArm.castShadow = true; this.armPivot.add(rArm);

    this.weaponMesh = this._buildWeaponMesh(metal);
    this.weaponMesh.position.set(0, -0.5, 0.1);
    this.armPivot.add(this.weaponMesh);
    this._restArmPose();

    // Soft contact shadow blob
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.6, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 })
    );
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02; g.add(blob);
    this._shadowBlob = blob;
  }

  _buildWeaponMesh(metal) {
    const grp = new THREE.Group();
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8),
      new THREE.MeshStandardMaterial({ color: 0x2a1c12 }));
    grp.add(hilt);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.06), metal);
    guard.position.y = 0.13; grp.add(guard);
    // Curved blade (talwar-like) — slight bend via tapered box
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.95, 0.02), metal);
    blade.position.y = 0.62; blade.rotation.z = 0.12; grp.add(blade);
    return grp;
  }

  rebuildWeapon() {
    if (this.weaponMesh) this.armPivot.remove(this.weaponMesh);
    const metal = new THREE.MeshStandardMaterial({ color: this.weapon.color, metalness: 0.6, roughness: 0.35 });
    this.weaponMesh = this._buildWeaponMesh(metal);
    this.weaponMesh.position.set(0, -0.5, 0.1);
    this.armPivot.add(this.weaponMesh);
    this._restArmPose();
  }

  _restArmPose() { this.armPivot.rotation.set(-0.3, 0, 0.15); }

  // --------------------------------------------------------------------------
  respawnAt(pos) {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.stats.full();
    this.alive = true;
    this.state = STATE.IDLE; this.stateTime = 0;
    this.invulnerable = false; this.staggered = false;
  }

  canAct() {
    return this.alive && this.state !== STATE.STAGGER && this.state !== STATE.DEAD &&
           this.state !== STATE.DODGE && this.state !== STATE.MANTRA;
  }

  // --------------------------------------------------------------------------
  update(dt, ctx) {
    if (!this.alive) { this.state = STATE.DEAD; return; }
    this.stats.update(dt);
    this.stateTime += dt;
    this.staggered = this.state === STATE.STAGGER;

    const { input, camYaw, enemies, lockTarget } = ctx;
    this.invulnerable = false;

    // --- Intent ---
    const mv = input.move;
    const wantMove = (Math.abs(mv.x) + Math.abs(mv.y)) > 0.08;

    // Camera-relative movement vector.
    // Camera sits at target + (sin(yaw), , cos(yaw))*dist, so the horizontal view
    // forward is (-sin, -cos) and the camera-right is (cos, -sin). Input mv.y is
    // +1 for "back" (S) and -1 for "forward" (W); mv.x is +1 for "right" (D).
    const moveDir = new THREE.Vector3();
    if (wantMove) {
      const sin = Math.sin(camYaw), cos = Math.cos(camYaw);
      moveDir.x = mv.x * cos + mv.y * sin;
      moveDir.z = -mv.x * sin + mv.y * cos;
      moveDir.normalize();
    }

    // --- Action triggers (only if free to act) ---
    if (this.canAct()) {
      if (input.pressed('dodge')) { this._startDodge(moveDir, wantMove); }
      else if (input.pressed('mantra')) { this._startMantra(); }
      else if (input.pressed('light')) { this._startAttack('light'); }
      else if (input.pressed('heavy')) { this._startCharge(); }
    } else if (this.state === STATE.ATTACK) {
      // Buffer next light attack for combo chaining.
      if (input.pressed('light')) this._comboQueued = true;
    }

    // --- State machine ---
    switch (this.state) {
      case STATE.DODGE:  this._updateDodge(dt); break;
      case STATE.MANTRA: this._updateMantra(dt); break;
      case STATE.STAGGER: this._updateStagger(dt); break;
      case STATE.CHARGE: this._updateCharge(dt, input, lockTarget, moveDir); break;
      case STATE.ATTACK: this._updateAttack(dt, enemies); break;
      default: this._updateLocomotion(dt, moveDir, wantMove, input); break;
    }

    // --- Facing ---
    if (lockTarget && this.state !== STATE.DODGE) {
      const d = new THREE.Vector3().subVectors(lockTarget.position, this.position);
      this.facingYaw = Math.atan2(d.x, d.z);
    } else if (wantMove && (this.state === STATE.IDLE || this.state === STATE.MOVE)) {
      this.facingYaw = Math.atan2(moveDir.x, moveDir.z);
    }

    // --- Integrate ---
    this.position.addScaledVector(this.velocity, dt);
    if (ctx.world) ctx.world.clampToBounds(this.position, this.radius);
    this.position.y = 0;

    // --- Apply transform & animation ---
    this.group.position.copy(this.position);
    this.group.rotation.y = this.facingYaw;
    this._animate(dt, wantMove);
  }

  // --------------------------------------------------------------------------
  _updateLocomotion(dt, moveDir, wantMove, input) {
    const sprinting = input.down('sprint') && wantMove && this.stats.stam > 1;
    let speed = sprinting ? SPRINT_SPEED : WALK_SPEED;
    if (sprinting) this.stats.spendStamina(SPRINT_STAM * dt);

    const target = new THREE.Vector3();
    if (wantMove) target.copy(moveDir).multiplyScalar(speed);
    this.velocity.lerp(target, 1 - Math.pow(0.0009, dt));
    this.state = wantMove ? STATE.MOVE : STATE.IDLE;
  }

  _startDodge(moveDir, wantMove) {
    if (!this.stats.canSpend(DODGE_STAM)) return;
    this.stats.spendStamina(DODGE_STAM);
    this.state = STATE.DODGE; this.stateTime = 0;
    if (wantMove) this._dodgeDir.copy(moveDir);
    else this._dodgeDir.set(Math.sin(this.facingYaw + Math.PI), 0, Math.cos(this.facingYaw + Math.PI)); // backstep
    this.facingYaw = Math.atan2(this._dodgeDir.x, this._dodgeDir.z);
    bus.emit('sfx', { type: 'dodge' });
  }

  _updateDodge(dt) {
    const t = this.stateTime / DODGE_TIME;
    this.invulnerable = this.stateTime >= IFRAME_START && this.stateTime <= IFRAME_END;
    const speed = DODGE_SPEED * (1 - t * 0.7);
    this.velocity.copy(this._dodgeDir).multiplyScalar(speed);
    if (this.stateTime >= DODGE_TIME) { this.state = STATE.IDLE; this.velocity.multiplyScalar(0.3); }
  }

  _startMantra() {
    if (this.stats.mantras <= 0 || this.stats.hp >= this.stats.hpMax) return;
    this.stats.mantras--;
    this.state = STATE.MANTRA; this.stateTime = 0;
    this.velocity.set(0, 0, 0);
    bus.emit('sfx', { type: 'mantra' });
    bus.emit('hud', { mantras: this.stats.mantras });
  }

  _updateMantra(dt) {
    this.velocity.multiplyScalar(0.8);
    if (this.stateTime >= MANTRA_TIME) {
      this.stats.heal(MANTRA_HEAL);
      this.state = STATE.IDLE;
      bus.emit('fx', { type: 'heal', position: this.position.clone() });
    }
  }

  _startAttack(kind, chargeFrac = 0) {
    const w = this.weapon;
    const base = kind === 'light' ? w.light : w.heavy;
    if (!this.stats.canSpend(base.stam)) { bus.emit('sfx', { type: 'noStam' }); return; }
    this.stats.spendStamina(base.stam);

    this._attackKind = kind;
    this._chargeFrac = chargeFrac;
    const dmgMul = kind === 'heavy' && base.chargeBonus ? (1 + (base.chargeBonus - 1) * chargeFrac) : 1;
    this._currentSwing = {
      dmg: base.dmg * dmgMul, reach: base.reach, arc: base.arc, poise: base.poise,
      sacred: base.sacred, critMult: base.critMult,
      windup: base.windup, active: base.active, recovery: base.recovery,
    };
    this.alreadyHit = new Set();
    this._comboQueued = false;
    this.state = STATE.ATTACK; this.stateTime = 0;
    this._swingDealt = false;
    bus.emit('sfx', { type: kind === 'heavy' ? 'heavy' : 'light' });
  }

  _startCharge() {
    const w = this.weapon;
    if (!this.stats.canSpend(w.heavy.stam)) { bus.emit('sfx', { type: 'noStam' }); return; }
    this.state = STATE.CHARGE; this.stateTime = 0;
    this.velocity.set(0, 0, 0);
  }

  _updateCharge(dt, input, lockTarget, moveDir) {
    this.velocity.multiplyScalar(0.85);
    const frac = Math.min(1, this.stateTime / MAX_CHARGE);
    if (!input.down('heavy') || frac >= 1) {
      this._startAttack('heavy', frac);
    }
  }

  _updateAttack(dt, enemies) {
    const s = this._currentSwing;
    this.velocity.multiplyScalar(0.82);
    const inActive = this.stateTime >= s.windup && this.stateTime <= s.windup + s.active;
    if (inActive) {
      Combat.resolveSwing(this, s, enemies);
    }
    const total = s.windup + s.active + s.recovery;
    if (this.stateTime >= total) {
      if (this._comboQueued && this._attackKind === 'light') {
        this._comboIndex = (this._comboIndex + 1) % 3;
        this._startAttack('light');
      } else {
        this._comboIndex = 0;
        this.state = STATE.IDLE;
      }
    }
  }

  _onHurt(e) {
    bus.emit('sfx', { type: 'playerHit' });
    bus.emit('shake', { amount: 0.5 });
    if (e.killed) { this.alive = false; this.state = STATE.DEAD; bus.emit('playerDied'); return; }
    if (e.staggered) { this.state = STATE.STAGGER; this.stateTime = 0; this._currentSwing = null; }
  }

  _updateStagger(dt) {
    this.velocity.multiplyScalar(0.8);
    if (this.stateTime >= 0.5) this.state = STATE.IDLE;
  }

  // --------------------------------------------------------------------------
  _animate(dt, wantMove) {
    const t = performance.now() / 1000;
    // Locomotion bob
    if (this.state === STATE.MOVE) {
      this.group.position.y = Math.abs(Math.sin(t * 9)) * 0.06;
    } else {
      this.group.position.y = Math.sin(t * 2) * 0.015;
    }

    // Arm / weapon animation per state
    if (this.state === STATE.ATTACK && this._currentSwing) {
      const s = this._currentSwing;
      const total = s.windup + s.active + s.recovery;
      const p = this.stateTime / total;
      const wp = s.windup / total;
      let swing;
      if (p < wp) swing = -1.4 * (p / wp);                 // wind back
      else swing = -1.4 + 3.0 * ((p - wp) / (1 - wp));     // slash through
      this.armPivot.rotation.set(-0.3 + swing, 0, 0.15 + swing * 0.4);
    } else if (this.state === STATE.CHARGE) {
      this.armPivot.rotation.set(-1.6 - Math.sin(t * 18) * 0.05, 0, 0.5);
    } else if (this.state === STATE.MANTRA) {
      // bring weapon to chest, palm up
      this.armPivot.rotation.set(0.9, 0, -0.6);
    } else if (this.state === STATE.DODGE) {
      const roll = (this.stateTime / DODGE_TIME) * Math.PI * 2;
      this.group.rotation.x = -roll * 0.0; // keep upright but lean
      this.armPivot.rotation.set(-0.6, 0, 0.4);
    } else if (this.state === STATE.STAGGER) {
      this.armPivot.rotation.set(0.4, 0, -0.3);
    } else {
      // ease back to rest
      this.armPivot.rotation.x += (-0.3 - this.armPivot.rotation.x) * Math.min(1, dt * 12);
      this.armPivot.rotation.z += (0.15 - this.armPivot.rotation.z) * Math.min(1, dt * 12);
    }
  }

  addKarma(n) { this.karma += n; bus.emit('hud', { karma: this.karma }); }
  switchWeapon(key) { if (WEAPONS[key]) { this.weaponKey = key; this.rebuildWeapon(); bus.emit('hud', { weapon: this.weapon.name }); } }
}
