# YAKSHARAJ — *Ashes of the Shattered Age*

> A hardcore, brutal-but-fair **Soulslike Action RPG** set in a dark mythological
> Indian world — drowned temple-kingdoms, cursed forests, forgotten gods, and the
> long memory of karma. An **original IP**. No Dark Souls / Elden Ring / Sekiro /
> Wukong assets, lore, or copied systems.

Built with **[Three.js](https://threejs.org/)** as a **zero-build** web game: pure
ES modules + an import map, no bundler, no `npm install` required.

---

## ▶ Run it

You only need a static file server (the browser fetches Three.js from a CDN via the
import map in `index.html`).

```bash
# Option A — Python (always available)
python3 -m http.server 8080
#   then open http://localhost:8080

# Option B — Node
npx serve .

# Option C — VS Code "Live Server" extension, or any static host
```

> A plain `file://` open will **not** work because ES modules require HTTP(S).

### Deploy free on GitHub Pages
Push this repo and enable **Settings → Pages → Deploy from branch → root**. The game
is fully static and will run as-is.

---

## 🎮 Controls

| Action | Keyboard / Mouse | Gamepad |
|---|---|---|
| Move | `W A S D` | Left stick |
| Camera | Mouse | Right stick |
| Sprint (hold) | `Shift` | L3 |
| Dodge roll (i-frames) | `Space` | A / Cross |
| Light attack | Left click | X / Square |
| Heavy / charged attack | Right click (hold to charge) | Y / Triangle |
| Lock-on toggle | `F` / Middle mouse | R3 |
| Switch target | `Q` / scroll | bumpers |
| Recite Mantra (heal) | `R` | B / Circle |
| Interact / Rest at shrine | `E` | — |

Touch controls appear automatically on mobile/tablet.

---

## 🧭 What's in this build (vertical slice)

This repository contains the **full design corpus** plus a **playable vertical slice**
of the first region, *The Drowned Temple Kingdom*:

- Third-person camera + **Soulslike lock-on**
- Weighty melee combat: light/heavy/charged attacks, **stamina**, **dodge roll i-frames**, poise/stagger, backstab/execution
- **Karma** progression hook + **Mantra** heal charges (Estus-like but original)
- Enemy AI state machine (**Cursed Yaksha**, **Vetala**) with telegraphed attacks
- A multi-phase mini-boss, **The Blind Tiger King**
- **Shrine** checkpoints (rest = heal, refill mantras, set respawn, reset world)
- Atmospheric environment: fog, day-night tint, sacred reservoir water, ruined temple props, statue of a forgotten deity
- WebAudio ambience + synthesized SFX (temple bell, hits) — no external audio files

---

## 📚 Design documentation

See [`docs/`](./docs):

| File | Contents |
|---|---|
| [`GAME_DESIGN_DOCUMENT.md`](docs/GAME_DESIGN_DOCUMENT.md) | Pillars, systems, combat, progression, economy |
| [`LORE_BIBLE.md`](docs/LORE_BIBLE.md) | Cosmology, The Shattered Age, factions, gods |
| [`WORLD_MAP.md`](docs/WORLD_MAP.md) | Six regions, interconnections, shortcuts |
| [`QUESTS.md`](docs/QUESTS.md) | Main path + branching NPC questlines |
| [`BOSS_ROSTER.md`](docs/BOSS_ROSTER.md) | 25+ original bosses with phases & movesets |
| [`ENEMY_ROSTER.md`](docs/ENEMY_ROSTER.md) | Standard enemy bestiary |
| [`UI_FLOW.md`](docs/UI_FLOW.md) | Screens, HUD, menus, state transitions |
| [`ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Three.js engine architecture & module map |

---

## 🗂 Project structure

```
yaksharaj/
├── index.html            # entry + import map (Three.js from CDN)
├── styles/ui.css
├── src/
│   ├── main.js           # bootstrap
│   ├── core/             # Game loop, Input, Time, EventBus
│   ├── camera/           # ThirdPersonCamera
│   ├── combat/           # Combat resolution, LockOn
│   ├── entities/         # Player, Enemy, Boss, Stats
│   ├── world/            # World, Environment, DayNight
│   ├── systems/          # Checkpoint, Audio
│   ├── ui/               # HUD, Menu, BossBar
│   └── data/             # weapons, enemies, bosses definitions
└── docs/                 # design corpus
```

## License
MIT — original work. Indian mythological *motifs* are public cultural heritage; all
names, creatures, gods, and lore in this game are **original fictional creations**
inspired by, not copied from, that heritage.
