# YAKSHARAJ — Three.js Implementation Architecture

> How the code is organized, how data flows, and where to extend it. This
> describes the **actual implemented vertical slice** in `src/`, then maps out the
> extension path to the full game.

---

## 1. Runtime model — zero-build ES modules

- **No bundler, no `npm install`.** `index.html` declares an **import map** that
  resolves `three` (and `three/addons/`) from a CDN. The browser loads ES modules
  directly. To run: serve the folder over HTTP (`python3 -m http.server 8080`).
- **Why:** frictionless to run/deploy (GitHub Pages), trivial to read, and avoids a
  toolchain. A production build can later add Vite + a pinned local `three` and
  asset pipeline without changing module structure.

```
Browser ──loads──► index.html ──importmap──► three (CDN)
                      │
                      └──module──► src/main.js ──► new Game()
```

---

## 2. Module map

```
src/
├── main.js                  Bootstrap: construct Game, surface fatal errors.
├── core/
│   ├── Game.js              Orchestrator: renderer, scene, loop, entity wiring,
│   │                        lock-on/interact handling, reset/respawn, touch.
│   ├── Time.js              Delta clock, time-scale, hit-stop.
│   ├── Input.js             KB + mouse(pointer-lock) + gamepad + touch → actions.
│   └── Events.js            EventBus (pub/sub) + shared `bus` singleton.
├── camera/
│   └── ThirdPersonCamera.js Orbit-follow rig + lock-on framing + collision pull-in.
├── combat/
│   ├── Combat.js            Stateless swing→damage resolution (arc/reach/backstab).
│   └── LockOn.js            Target selection, cycling, validation, reticle point.
├── entities/
│   ├── Stats.js             HP/Stamina/Poise/Mantra/regen + damage/stagger.
│   ├── Player.js            Controller + FSM + melee moveset + procedural mesh.
│   ├── Enemy.js             AI FSM + telegraphs + billboard health bar + mesh.
│   └── Boss.js              Phase-gated AI + arena logic + boss-bar events + mesh.
├── world/
│   ├── World.js             Lights, bounds, shrines, spawn tables, ties it together.
│   ├── Environment.js       Procedural Drowned-Temple geometry + ambient anim.
│   └── DayNight.js          Sun/ambient/fog color & intensity cycle.
├── systems/
│   ├── Checkpoint.js        Shrine (rest = heal/refill/respawn/save point).
│   ├── Audio.js             WebAudio synthesized drone + SFX (no asset files).
│   └── FX.js                Sparks/rings/heal glow + trauma camera shake.
├── ui/
│   ├── Menu.js              Title / controls / loading / death overlays.
│   ├── HUD.js               Vitals, pills, reticle, prompt, toast, damage numbers.
│   └── BossBar.js           Boss health track lifecycle.
└── data/
    ├── weapons.js           Weapon archetypes & timings.
    ├── enemies.js           Standard enemy archetypes & attacks.
    └── bosses.js            Boss definitions with phases & weighted attack pools.
```

**Dependency direction:** `data → entities/combat → world/systems/ui → core/Game`.
`core/Events` is a leaf used everywhere; `three` is the only external dep.

---

## 3. Game loop

`Game._loop` runs on `requestAnimationFrame`:

```
each frame:
  dt = Time.tick()                  // clamped, time-scaled, hit-stop aware
  if (running && state==='play'):
     Input.beginFrame()             // poll gamepad, fold touch one-shots
     Game._update(dt):
        ├─ lock-on toggle/cycle/validate
        ├─ shrine prompt + interact
        ├─ Player.update(dt, ctx)   // ctx: input, camYaw, targets, lockTarget, world
        ├─ Enemy.update / Boss.update(dt, ctx)
        ├─ World.update / FX.update
        ├─ ThirdPersonCamera.update(...) + apply FX shake
        └─ HUD.update / reticle / death check
     Input.endFrame()               // snapshot prev state, clear one-shots
  Renderer.render(scene, camera)
```

Fixed-step physics is unnecessary here (kinematic, dt-clamped); combat timings are
in seconds and frame-rate independent.

---

## 4. Event bus (decoupling)

`core/Events.bus` lets gameplay emit, and UI/Audio/FX react, without hard refs.

| Event | Emitted by | Consumed by | Payload |
|---|---|---|---|
| `damage` | `Combat.resolveSwing` | Player/Enemy/Boss (`_onHurt`), HUD (numbers) | `{target,amount,crit,staggered,killed,bySource,position}` |
| `enemyKilled` / `playerKilled` | Combat | Game | `{target}` |
| `karma` | Enemy/Boss death | Game → `player.addKarma` | `{amount}` |
| `hud` | Player/various | HUD | `{mantras?,karma?,weapon?}` |
| `sfx` | everywhere | Audio | `{type}` |
| `fx` | combat/entities | FX | `{type,position,radius?}` |
| `shake` | impacts/phases | FX | `{amount}` |
| `bossEngaged`/`bossHp`/`bossDefeated` | Boss | BossBar | name/title/frac |
| `toast` | many | HUD | `{text}` |
| `shrineRest` | Shrine | Audio (bell), Game (`_onRest`) | `{shrine}` |
| `playerDied` | Player | Menu | — |

Subscriptions that belong to disposable entities (Enemy/Boss) **unsubscribe on
`dispose()`** to prevent leaks across resets.

---

## 5. Combat resolution

`Combat.resolveSwing(attacker, swing, targets)` is **stateless**:
- `attacker` provides `position`, `facingYaw`, `alreadyHit` (Set), `isPlayer`.
- For each target: distance ≤ `reach + radius`, and (if `arc < π`) within the
  facing cone; one hit per swing via `alreadyHit`.
- **Backstab/crit:** if attacker is behind the target's facing (or target is
  staggered), apply `backstabMult`/`critMult`. **Sacred** weapons ×1.4 vs `cursed`.
- Applies `Stats.damage(dmg, poise)`, emits `damage` (+`enemyKilled`/`playerKilled`).

Player active-frame windows and enemy/boss `_active` states both call this with
the appropriate target list (`Game._combatTargets()` = live enemies + live boss).

---

## 6. Entity FSMs

- **Player:** `idle/move/dodge/attack/charge/mantra/stagger/dead`. Dodge has an
  i-frame window (`invulnerable`), attacks have windup/active/recovery with combo
  buffering, heavy supports hold-to-charge.
- **Enemy:** `idle/patrol/chase/windup/active/recover/stagger/dead` with aggro
  leashing, telegraphed/gap-closing attacks, combos, dissolve-on-death.
- **Boss:** adds `dormant/transition`, **HP-fraction phase gating** with weighted
  attack pools, arena clamping, and boss-bar events. Auto-engages when the player
  enters the arena.

Meshes are **procedural** (no external models): capsules/cones/boxes assembled into
stylized figures with an animated weapon-arm pivot and glowing eyes for telegraphs.

---

## 7. Rendering & atmosphere

- `WebGLRenderer` with PCFSoft shadows, ACES tone-mapping, sRGB output, capped
  pixel ratio. One shadow-casting `DirectionalLight` (sun) whose target follows the
  player; ambient + hemisphere fill; flickering `PointLight` torches.
- `Scene.fog` + background tinted by `DayNight` across a ~6-minute cycle.
- Atmosphere: water ring with shimmer, drifting spirit-mote `Points`, mist decals,
  contact-shadow blobs under entities.

---

## 8. Persistence & save (design hook)

The slice keeps run-state in memory and uses the shrine as respawn anchor. Full
game: serialize to `localStorage` (and optional cloud) a `SaveState`:
```
{ region, shrineId, karma, valence(Rta), disciplines[], inventory[], equipment,
  relics[], blessings[], worldFlags{}, questNodes{}, daytime }
```
Saved on shrine rest and area transition. `Game._onRest` is the natural call site.

---

## 9. Extension roadmap

| Want to add… | Touch these |
|---|---|
| New weapon | `data/weapons.js` (+ optional mesh in `Player._buildWeaponMesh`) |
| New enemy | `data/enemies.js`, spawn in `World.enemySpawns` |
| New boss | `data/bosses.js` (phases/pools); reuse `entities/Boss.js` |
| New region | new `world/<Region>.js` builder; region manager + streaming |
| Spiritual Powers | `systems/Powers.js` + Ojas in `Stats` + input verbs |
| Quests/NPCs | `systems/WorldState.js` flags + `entities/NPC.js` + dialogue UI |
| Inventory/Craft | `systems/Inventory.js` + pause-menu tabs in `ui/` |
| glTF art pass | swap procedural meshes for `GLTFLoader` (already CDN-available) |
| Multiplayer | `net/` layer (WebRTC/WS); entity state sync + summon beacons |

---

## 10. Performance notes

- Procedural meshes are cheap; main cost is shadows + transparency. Budget: 60 fps
  desktop / 30 fps mobile.
- For the full game: instance repeated props, add LODs, frustum-cull aggressively,
  bake static lighting, stream regions, and pool FX/particles (FX already pools by
  lifetime). Lower `renderer.setPixelRatio` and shadow map size on mobile.
