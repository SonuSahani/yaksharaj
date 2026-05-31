import * as THREE from 'three';
import { Time } from './Time.js';
import { Input } from './Input.js';
import { bus } from './Events.js';
import { World } from '../world/World.js';
import { Player } from '../entities/Player.js';
import { Enemy } from '../entities/Enemy.js';
import { Boss } from '../entities/Boss.js';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera.js';
import { LockOn } from '../combat/LockOn.js';
import { HUD } from '../ui/HUD.js';
import { BossBar } from '../ui/BossBar.js';
import { Menu } from '../ui/Menu.js';
import { AudioEngine } from '../systems/Audio.js';
import { FX } from '../systems/FX.js';
import { ENEMIES } from '../data/enemies.js';
import { BOSSES } from '../data/bosses.js';

const WEAPON_HOTKEYS = { Digit1: 'talwar', Digit2: 'khanda', Digit3: 'katar', Digit4: 'bhala', Digit5: 'trishul' };

export class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.running = false;
    this.state = 'menu';

    this._initRenderer();
    this.time = new Time();
    this.input = new Input(this.canvas);

    this.world = new World(this.scene);
    this.player = new Player(this.scene);
    this.player.position.copy(this.world.shrines[0].position).add(new THREE.Vector3(0, 0, 3));
    this.respawnPoint = this.player.position.clone();

    this.enemies = [];
    this.boss = null;
    this.bossDefeated = false;

    this.camRig = new ThirdPersonCamera(this.camera, this.world);
    this.lockOn = new LockOn(this.camera);

    this.fx = new FX(this.scene);
    this.audio = new AudioEngine();
    this.hud = new HUD();
    this.bossBar = new BossBar();
    this.hud.project = (v) => this._project(v);

    this.menu = new Menu({
      onStart: () => this.start(),
      onRespawn: () => this.respawn(),
    });

    this._wireEvents();
    this._spawnAll();
    this._setupTouch();
    this._setupHotkeys();

    addEventListener('resize', () => this._resize());
    this.menu.hideLoading();

    // Render the scene once behind the menu so it isn't a black void.
    this._render();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
  }

  // --------------------------------------------------------------------------
  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 400);
    this.camera.position.set(0, 6, 18);
  }

  _resize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
  }

  // --------------------------------------------------------------------------
  _wireEvents() {
    bus.on('karma', (d) => this.player.addKarma(d.amount));
    bus.on('enemyKilled', () => {});
    bus.on('bossDefeated', () => { this.bossDefeated = true; });
    bus.on('shrineRest', (d) => this._onRest(d));
  }

  _spawnAll() {
    for (const s of this.world.enemySpawns) {
      this.enemies.push(new Enemy(this.scene, ENEMIES[s.type], s.pos));
    }
    if (!this.bossDefeated) {
      this.boss = new Boss(this.scene, BOSSES[this.world.bossSpawn.type], this.world.bossSpawn.pos);
    }
  }

  _resetEnemies() {
    for (const e of this.enemies) e.dispose();
    this.enemies = [];
    for (const s of this.world.enemySpawns) {
      this.enemies.push(new Enemy(this.scene, ENEMIES[s.type], s.pos));
    }
    // Reset the boss too (unless already defeated).
    if (this.boss) { this.boss.dispose(); this.boss = null; }
    this.bossBar.hide();
    if (!this.bossDefeated) {
      this.boss = new Boss(this.scene, BOSSES[this.world.bossSpawn.type], this.world.bossSpawn.pos);
    }
    this.lockOn.clear();
  }

  _combatTargets() {
    const t = this.enemies.filter((e) => e.alive);
    if (this.boss && this.boss.alive) t.push(this.boss);
    return t;
  }

  // --------------------------------------------------------------------------
  start() {
    this.audio.init();
    this.input.requestPointerLock();
    this.hud.show();
    this.running = true;
    this.state = 'play';
    bus.emit('toast', { text: 'The Drowned Temple Kingdom' });
  }

  respawn() {
    this.player.respawnAt(this.respawnPoint);
    this._resetEnemies();
    this.state = 'play';
    this.running = true;
    this.input.requestPointerLock();
  }

  _onRest(d) {
    const shrine = (d && d.shrine) || this.world.shrines[0];
    this.respawnPoint = shrine.position.clone().add(new THREE.Vector3(0, 0, 3));
    this.player.stats.full();
    this._resetEnemies();
    bus.emit('toast', { text: 'Rested' });
    bus.emit('hud', { mantras: this.player.stats.mantras });
  }

  // --------------------------------------------------------------------------
  _loop() {
    requestAnimationFrame(this._loop);
    const dt = this.time.tick();

    if (this.running && this.state === 'play') {
      this.input.beginFrame();
      this._update(dt);
      this.input.endFrame();
    }
    this._render();
  }

  _update(dt) {
    const input = this.input;

    // Lock-on toggle & cycling
    if (input.pressed('lockon')) this.lockOn.toggle(this.player.position, this._combatTargets());
    const wheel = input.wheel;
    if (input.pressed('nextTarget') || wheel > 0) this.lockOn.cycle(1, this.player.position, this._combatTargets());
    if (input.pressed('prevTarget') || wheel < 0) this.lockOn.cycle(-1, this.player.position, this._combatTargets());
    this.lockOn.validate(this.player.position);

    // Interact (rest at shrine)
    const shrine = this.world.nearestShrine(this.player.position);
    this.hud.setPrompt(shrine ? `Rest at ${shrine.name}` : null);
    if (shrine && input.pressed('interact')) shrine.rest();

    const lockTarget = this.lockOn.target;

    // Player
    this.player.update(dt, {
      input,
      camYaw: this.camRig.getYaw(),
      enemies: this._combatTargets(),
      lockTarget,
      world: this.world,
    });

    // Enemies & boss
    for (const e of this.enemies) e.update(dt, { player: this.player, world: this.world, camera: this.camera });
    if (this.boss) this.boss.update(dt, { player: this.player, world: this.world, camera: this.camera });

    // World, FX
    this.world.update(dt, this.player.position);
    this.fx.update(dt);

    // Camera
    const look = input.look;
    this.camRig.update(this.player.position, dt, look, lockTarget ? lockTarget.position : null);
    const shake = this.fx.getShake(dt);
    this.camera.position.add(shake);

    // HUD
    this.hud.update(this.player);
    this.hud.tick(dt);
    this.hud.setReticle(lockTarget ? this.lockOn.screenPoint(innerWidth, innerHeight) : null);

    if (!this.player.alive && this.state === 'play') {
      this.state = 'dead';
      this.running = false;
      if (document.pointerLockElement) document.exitPointerLock();
    }
  }

  _render() { this.renderer.render(this.scene, this.camera); }

  _project(v) {
    const p = v.clone().project(this.camera);
    if (p.z > 1) return null;
    return { x: (p.x * 0.5 + 0.5) * innerWidth, y: (-p.y * 0.5 + 0.5) * innerHeight };
  }

  // --------------------------------------------------------------------------
  _setupHotkeys() {
    addEventListener('keydown', (e) => {
      const w = WEAPON_HOTKEYS[e.code];
      if (w && this.state === 'play') this.player.switchWeapon(w);
      if (e.code === 'KeyM') this.audio.setMuted(!this.audio.muted);
      if (e.code === 'Escape' && document.pointerLockElement) document.exitPointerLock();
    });
    // re-acquire pointer lock on click during play
    this.canvas.addEventListener('click', () => {
      if (this.state === 'play' && !document.pointerLockElement) this.input.requestPointerLock();
    });
  }

  _setupTouch() {
    const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    if (!isTouch) return;
    const tc = document.getElementById('touch-controls');
    tc.classList.remove('hidden');

    const stick = document.getElementById('touch-stick');
    const knob = document.getElementById('touch-knob');
    let active = false, cx = 0, cy = 0;
    const radius = 55;
    const setFrom = (t) => {
      let dx = t.clientX - cx, dy = t.clientY - cy;
      const len = Math.hypot(dx, dy);
      if (len > radius) { dx *= radius / len; dy *= radius / len; }
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
      this.input.setVirtualMove(dx / radius, dy / radius);
    };
    stick.addEventListener('touchstart', (e) => {
      const r = stick.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
      active = true; setFrom(e.touches[0]); e.preventDefault();
    }, { passive: false });
    stick.addEventListener('touchmove', (e) => { if (active) { setFrom(e.touches[0]); e.preventDefault(); } }, { passive: false });
    stick.addEventListener('touchend', () => { active = false; knob.style.transform = ''; this.input.setVirtualMove(0, 0); });

    const map = { dodge: 'dodge', light: 'light', heavy: 'heavy', lock: 'lockon', mantra: 'mantra', interact: 'interact' };
    document.querySelectorAll('.tbtn').forEach((btn) => {
      btn.addEventListener('touchstart', (e) => {
        const act = map[btn.dataset.act];
        if (act === 'heavy') this.input.setVirtualHeld('heavy', true);
        else this.input.triggerVirtual(act);
        e.preventDefault();
      }, { passive: false });
      btn.addEventListener('touchend', (e) => {
        if (btn.dataset.act === 'heavy') this.input.setVirtualHeld('heavy', false);
        e.preventDefault();
      }, { passive: false });
    });

    // Camera drag on the right half of the screen
    let lookId = null, lx = 0, ly = 0;
    addEventListener('touchstart', (e) => {
      for (const t of e.changedTouches) {
        if (t.clientX > innerWidth / 2 && lookId === null && !t.target.classList.contains('tbtn')) {
          lookId = t.identifier; lx = t.clientX; ly = t.clientY;
        }
      }
    }, { passive: true });
    addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === lookId) {
          this.input._look.x += (t.clientX - lx) * 0.006;
          this.input._look.y += (t.clientY - ly) * 0.006;
          lx = t.clientX; ly = t.clientY;
        }
      }
    }, { passive: true });
    addEventListener('touchend', (e) => {
      for (const t of e.changedTouches) if (t.identifier === lookId) lookId = null;
    });
  }
}
