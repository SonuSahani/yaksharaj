# YAKSHARAJ — UI / UX Flow

> Diegetic-leaning, minimal HUD. The screen is mostly the world; UI appears when
> it earns its place. Implemented screens live in `index.html` + `styles/ui.css`
> and are driven by `src/ui/` (`Menu`, `HUD`, `BossBar`) over the event bus.

---

## 1. Screen State Machine

```
            ┌─────────┐   asset graph ready
            │ LOADING │ ───────────────────────┐
            └─────────┘                         ▼
                                          ┌───────────┐  "Awaken"
                                          │   TITLE    │ ──────────┐
                                          │  (MENU)    │           │
                                          └─────┬─────┘            ▼
                                  "Controls"    │            ┌───────────┐
                                  toggles panel │            │   PLAY     │◄─────────┐
                                                │            │ (HUD on)   │          │
                                                │            └─────┬─────┘          │
                                                │     HP→0         │  rest at shrine │
                                                │                  ▼                │
                                                │            ┌───────────┐          │
                                                │            │   DEATH    │          │
                                                │            │ overlay    │          │
                                                │            └─────┬─────┘          │
                                                │      "Rise"      │  respawn        │
                                                └──────────────────┴────────────────┘
```

Implemented transitions:
- `LOADING → TITLE`: `Menu.hideLoading()` after `Game` constructs.
- `TITLE → PLAY`: `btn-start` → `Game.start()` (audio init + pointer lock + HUD show).
- `PLAY → DEATH`: `playerDied` event → `Menu.showDeath()`.
- `DEATH → PLAY`: `btn-respawn` → `Game.respawn()` (reset to last shrine).
- Pause/quit-to-menu and Settings are **design-specified** extensions (below).

---

## 2. HUD Layout (in-play)

```
┌──────────────────────────────────────────────────────────────────────┐
│  [toast: region name / phase / VICTORY]                                │
│                                                                        │
│                          · lock-on reticle ·                           │
│                                                                        │
│                                                                        │
│                         [E] Rest at Shrine                             │
│                                                                        │
│ ▆▆▆▆▆▆▆▆▆▆▆ HEALTH 96/120                                              │
│ ▆▆▆▆▆▆▆ STAMINA                                                        │
│ [ॐ 4] [Karma 0] [Talwar]        ┌── BOSS NAME — Title ──┐              │
│                                  ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆               │
└──────────────────────────────────────────────────────────────────────┘
```

| Element | Where | Source | Behavior |
|---|---|---|---|
| **Health bar** | bottom-left | `HUD.update` | scaleX to HP frac; brightens < 25%. |
| **Stamina bar** | under health | `HUD.update` | scaleX to stamina frac; drains/refills live. |
| **Mantra pill (ॐ N)** | meta row | `hud`/`update` | charges remaining. |
| **Karma pill** | meta row | `hud`/`karma` | running total. |
| **Weapon pill** | meta row | `hud` weapon | active weapon name. |
| **Lock-on reticle** | over target | `HUD.setReticle` | gold ring; tracks target in screen space. |
| **Interact prompt** | center-low | `HUD.setPrompt` | `[E] Rest at {Shrine}` when in range. |
| **Boss bar** | bottom-center | `BossBar` | appears on `bossEngaged`; fades on victory. |
| **Toast** | upper-center | `toast` event | region names, phase titles, "VICTORY". |
| **Damage numbers** | world-anchored | `HUD._onDamage` | gold = crit, white = enemy dmg, red = player dmg. |

**Design ethos:** no minimap, no quest markers, no floating waypoints. Direction
comes from world architecture and the (optional) Vow Journal.

---

## 3. Menus (design spec for full game)

```
TITLE
 ├─ Awaken (New / Continue)
 ├─ Controls            (implemented panel: KB/M + Gamepad)
 ├─ Settings
 │   ├─ Display (resolution scale, shadows, fog, motion-blur off by default)
 │   ├─ Audio   (master / music / sfx, mute = M)
 │   ├─ Controls (full remap, sensitivity, invert-Y, gamepad deadzone)
 │   └─ Accessibility (UI scale, telegraph emphasis, perfect-dodge assist,
 │                     colorblind palettes, reduce-camera-shake)
 └─ Credits

PAUSE (Esc, design)
 ├─ Resume
 ├─ Equipment / Inventory / Crafting (tabbed)
 ├─ Disciplines (Karma Wheel spend)
 ├─ Vow Journal (cryptic quest hints)
 ├─ Settings
 └─ Abandon to Shrine / Quit to Title
```

### Inventory / Equipment / Crafting (design)
- **Equipment:** 2 weapon slots (swap mid-combat), off-hand (staff/shield/chakram),
  4 relic slots, Anointing per weapon, armor weight affects dodge/poise.
- **Crafting:** combine reagents (swamp herbs, ash, relic-dust) into Mantras,
  Anointings, anti-venom, and Ojas-tonics at any shrine.
- **Disciplines (Karma Wheel):** radial spend UI; nodes unlock verbs/relics.

---

## 4. Shrine (Rest) Flow — implemented

```
Approach shrine ─► prompt "[E] Rest" ─► press E
        │
        ▼
  Bell rings (audio) · screen breath · world reset
        ├─ heal HP + stamina to full
        ├─ refill Mantra charges
        ├─ set respawn point
        ├─ respawn standard enemies (+ reset un-killed boss)
        └─ (design) open Karma Wheel / vendor / craft
```

---

## 5. Input & Feedback Map (implemented)

| Intent | KB/M | Gamepad | Touch |
|---|---|---|---|
| Move | WASD | L-stick | virtual stick |
| Camera | mouse (pointer-lock) | R-stick | right-half drag |
| Sprint | Shift | L3 | (held move) |
| Dodge | Space | A/✕ | Dodge btn |
| Light | LMB | X/□ | Slash btn |
| Heavy/charge | RMB (hold) | Y/△ | Heavy btn (hold) |
| Lock-on | F / MMB | R3 | Lock btn |
| Cycle target | Q / scroll | LB/RB | — |
| Mantra heal | R | B/○ | Mantra btn |
| Interact | E | — | Use btn |
| Swap weapon | 1–5 | (d-pad, design) | (menu) |
| Mute | M | — | — |

**Feedback channels:** hit-stop on impact, camera trauma-shake, emissive enemy
telegraph flash, particle sparks, floating damage numbers, low-HP bar brightening,
and audio cues for windup/swing/aggro/death.

---

## 6. Accessibility & Mobile

- **Auto touch UI** on coarse-pointer devices (`Game._setupTouch`): virtual stick,
  action buttons, right-half camera drag.
- Scalable HUD via CSS variables; high-contrast palette option (design).
- All telegraphs are **multi-channel** (pose + flash + sound) so no single sense
  is required to read an attack.
