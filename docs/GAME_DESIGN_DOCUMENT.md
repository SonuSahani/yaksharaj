# YAKSHARAJ — Game Design Document

> *Ashes of the Shattered Age* — a hardcore, brutal-but-fair Soulslike Action RPG
> set in a dark mythological Indian world. **Original IP.** This document defines
> the pillars, systems, and tuning philosophy. Lore lives in `LORE_BIBLE.md`;
> the world in `WORLD_MAP.md`; combat encounters in `BOSS_ROSTER.md` /
> `ENEMY_ROSTER.md`.

---

## 1. High Concept

You are the **Aśmayātri** — the "Ash-Pilgrim" — one of the namarahita ("the
name-forgotten"), revived by an unfinished vow after centuries of death. You walk
a fallen subcontinent where a cosmic war shattered reality, gods became prisoners,
and karma curdled into a tangible, physical force. Every kingdom is a ruin; every
ruin is a wound; every wound remembers.

This is **not** a power fantasy. It is a pilgrimage through grief, where survival
is earned through patience, spacing, and the reading of an enemy's intent.

### Genre & comparison frame (for internal alignment only)
Third-person, stamina-gated, lock-on melee action with deliberate combat, dense
interconnected level design, sparse cryptic storytelling, and meaningful death.
We borrow the *feel* of the genre but invent every name, creature, mechanic
identity, and narrative beat.

---

## 2. Design Pillars

1. **Weight over flash.** Every swing commits you. Every dodge spends something.
   Hits land with audible, tactile impact. No cancel-everything spam.
2. **Fair brutality.** Deaths are the player's fault and the player knows why.
   Telegraphs are readable; punishes are learnable; the game never lies.
3. **Sacred dread.** The tone is melancholic and reverent, not gory-for-shock.
   Horror comes from scale, silence, and the wrongness of holy things defiled.
4. **Karma is physics.** Moral and mechanical weight are the same currency. What
   you do *is* what you become — there are no abstract XP points.
5. **Distinctly Indian, wholly original.** Architecture, flora, instruments,
   cosmology, and creatures are rooted in the subcontinent's heritage, recombined
   into a new fictional mythos. No copied deities, no real scripture as canon.

### Anti-slop guardrails (hard "do not")
Neon/cyberpunk, sci-fi, holograms, anime-school settings, modern weapons, guns,
robots, spaceships, European castles, generic elves/dwarves. Visual reference is
mural, terracotta, and stone — never glossy fantasy-kitsch.

---

## 3. Core Gameplay Loop

```
Explore  ──►  Encounter  ──►  Read & Fight  ──►  Risk vs. Reward
   ▲                                                   │
   │                                                   ▼
 Rest at Shrine  ◄──  Spend Karma / Equip  ◄──  Recover Karma on corpse
```

- **Explore** a hand-authored, interconnected region; find shortcuts back to shrines.
- **Encounter** enemies with distinct tells; choose to fight, sneak, or bypass.
- **Fight** using stamina-gated, committed melee; manage poise and spacing.
- **Die**, dropping your unspent **Karma** where you fell.
- **Recover** it on return — or lose it forever if you die again first.
- **Rest** at a **Shrine** to heal, refill Mantras, allocate Karma, and reset foes.

---

## 4. Combat System

### 4.1 Vitals
| Vital | Role | Notes |
|---|---|---|
| **Vitality (HP)** | Life | Death at 0. No auto-regen. |
| **Stamina (Prāṇa)** | Action fuel | Gates attacks, dodge, sprint, block. Regens after a short delay. |
| **Poise (Sthira)** | Stagger resistance | Depletes from hits; at 0 you're staggered & open to a riposte. |
| **Mantra charges** | Healing | Limited "estus-like" heals; refilled only at shrines. |
| **Karma** | Progression currency | Earned by killing; spent at shrines. Dropped on death. |

### 4.2 Actions & costs (implemented tuning — see `src/entities/Player.js`)
| Action | Stamina | Notes |
|---|---|---|
| Light attack | 12 (talwar) | Combo chain up to 3; fast recovery. |
| Heavy attack | 26 (talwar) | Slow, high poise damage. |
| Charged heavy | 26 | Hold to charge up to ~1.1s; up to +80% damage. |
| Dodge roll | 22 | **i-frames 0.06s–0.34s** of a 0.42s roll. Backstep if no input. |
| Sprint | 14 / s | Drains while held + moving. |
| Mantra (heal) | — (1 charge) | ~1.15s vulnerable cast; heals 60. |

### 4.3 Defensive options
- **Dodge roll** with i-frames (primary defense).
- **Perfect dodge** (design): dodging within the active window of an incoming
  attack briefly slows time and refunds stamina (juice + reward for precision).
- **Parry / Guard break** (design): timed parry opens enemies for a **Riposte**
  (critical). Heavy attacks can **guard-break** turtling foes.
- **Backstab / Execution**: striking an unaware or staggered enemy from behind
  applies a large critical multiplier (implemented in `combat/Combat.js`).

### 4.4 Lock-on
Soulslike target lock selects the best on-screen foe; cycle targets via flick /
scroll / bumpers; auto-drops on death or when the target leaves range
(`combat/LockOn.js`).

### 4.5 Hit-stop & feedback
On meaningful impacts the simulation briefly freezes (`core/Time.js#hitStop`),
sparks emit (`systems/FX.js`), the camera shakes (trauma model), and a damage
number floats. Crits read in gold; player-damage in red.

---

## 5. Weapons

Eight archetypes; each has its own moveset identity, reach, arc, and weapon art.
Implemented set in `src/data/weapons.js`; full design intent below.

| Weapon | Class | Identity | Weapon Art (design) |
|---|---|---|---|
| **Talwar** | Sabre | Fast, balanced, forgiving | *Crescent Step* — dash-slash with i-frames |
| **Khanda** | Greatsword | Slow, crushing, high poise | *Temple-Faller* — leaping overhead quake |
| **Katar** | Punch-dagger | Short reach, lethal crits | *Thousand Cuts* — rapid riposte flurry |
| **Bhala** | Spear | Spacing & pokes, long reach | *River-Length* — long thrust + sweep |
| **Trishul** | Sacred trident | +damage vs. cursed | *Tripura* — three radial spirit-spears |
| **Chakram** | Throwing ring | Ranged + close arcs | *Wheel of Return* — boomerang volley |
| **Dhanush** | Bow | Pure ranged, ammo-managed | *Marma Shot* — charged piercing arrow |
| **Tantric Staff** | Caster focus | Channels Spiritual Powers | *Mandala Burst* — yantra detonation |

**Infusions (design):** weapons accept *Anointings* (fire/ash, frost/sky,
poison/swamp, sacred/gold) that change scaling and add status.

---

## 6. Spiritual Powers (original "magic" replacement)

Powers are cast from the **Tantric Staff** or as off-hand techniques, fueled by a
secondary resource, **Ojas** (spirit-charge built by combat / meditation).

| Type | Function | Examples (original) |
|---|---|---|
| **Mantras** | Temporary self-buffs | *Vajra-Skin* (poise up), *Still-Mind* (stamina regen), *Ash-Ward* (curse resist) |
| **Yantras** | Deployable ground glyphs | *Snare-Mandala* (root), *Pyre-Sigil* (fire zone), *Echo-Stone* (lures enemies) |
| **Astras** | Powerful divine attacks | *Agni-Astra* (firestorm), *Vāyu-Astra* (gale knockback), *Naga-Astra* (homing serpents) |
| **Karma Arts** | Risk/reward verbs | *Debt-Strike* (spend HP for huge damage), *Atonement* (heal by sparing a foe) |

> Powers are deliberately scarce and tactical, not a spell-spam build. Astras
> especially are "one big moment" tools with long charge or rare reagents.

---

## 7. Progression — the Karma System

There are **no traditional levels or stat XP.** Growth is the **Karma Wheel**:

- **Earn Karma** by defeating foes; **lose it** on death (recoverable once).
- At a shrine, **invest Karma** into **Disciplines** (combat schools) rather than
  raw numbers — unlocking verbs, not just bigger bars.
- Karma also tracks a **moral valence** (the *Rta* meter): mercy, cruelty, and
  vows shift it. Valence gates certain Disciplines, NPC fates, and the ending.

### 7.1 Spiritual Mastery (Disciplines)
Trees unlocked by Karma + valence + found relics:
- **Path of the Blade** (melee depth: new combos, parry windows, weapon arts).
- **Path of Breath** (stamina, dodge tech, perfect-dodge rewards).
- **Path of the Mandala** (Mantras/Yantras/Astras capacity & potency).
- **Path of Ash** (curse-eating: turn afflictions into power; high risk).

### 7.2 Relics & Temple Blessings
- **Relics** are equippable artifacts with strong, build-defining passives
  (e.g., *The Drowned Bell* — heals on perfect dodge; * Vetala Fang* — lifesteal
  on backstab). Implemented data hook in `src/data/` (extendable).
- **Temple Blessings** are *permanent* upgrades earned by purifying a region's
  cursed shrine (e.g., +1 Mantra charge, +Ojas cap). These are the milestone
  rewards for clearing major areas.

---

## 8. Enemies, Bosses & AI

- **Standard enemies** use a state machine: Idle → Patrol → Chase → Windup →
  Active → Recover → Stagger → Dead, with telegraphed, learnable attacks
  (`src/entities/Enemy.js`; bestiary in `ENEMY_ROSTER.md`).
- **Bosses** are HP-fraction phase-gated, with weighted attack pools and
  on-enter phase events (`src/entities/Boss.js`; 25+ in `BOSS_ROSTER.md`).
- **The Keeper of Karma** (signature boss) reads the player's *Rta* valence and
  recorded play patterns to bias its moveset — a "mirror" fight.

---

## 9. Exploration & Level Design

- **Semi-open, interconnected** regions that fold back on themselves; unlocking a
  shortcut (lowered drawbridge of bone, drained cistern, kicked-down idol) is the
  core dopamine beat.
- **Reward curiosity:** secret temples, underground cities, ancient libraries
  (lore + Disciplines), puzzle shrines, lost villages, sacred rivers.
- **Verticality** via cliff monasteries and sunken multi-level temples.
- **Environmental storytelling** over cutscenes: posture of corpses, half-finished
  rituals, murals that animate the past when read.

---

## 10. NPCs, Quests & Choice

- NPCs have **multi-stage questlines** that advance as the world state changes.
- **Choices matter and persist:** an NPC may die, betray you, ally, or **return as
  a boss**. Sparing vs. slaying shifts your *Rta* and others' trust.
- Quest design detailed in `QUESTS.md`.

---

## 11. Multiplayer (optional, asynchronous-first)

- **Summon allies** via *Vow-Beacons* for co-op through an area up to its boss.
- **Shared boss fights** scale HP/aggro for the party.
- **World events**: roaming cursed processions that any nearby players can join.
- **Messages**: leave carved *stone-glyphs* (curated phrase system) for others.
- PvP is opt-in only (*Duel of Debts*), never forced.

---

## 12. Economy & Difficulty Curve

- Single currency (**Karma**) doubles as XP and money → every kill is a meaningful
  decision (spend on power vs. hoard vs. risk losing it).
- Difficulty is **knowledge-gated, not stat-gated**: a skilled player can clear an
  area "under-invested." Bosses test specific lessons taught by the area's mobs.
- **No difficulty selector.** Accessibility is served via generous remapping,
  scalable UI, perfect-dodge assists toggles, and clear telegraph options.

---

## 13. Technical Targets

Engine: **Three.js / WebGL2**, zero-build ES modules (see `ARCHITECTURE.md`).
- Third-person camera + lock-on; advanced enemy AI; dynamic weather & day-night;
  checkpoint save & respawn; boss arenas; quest/inventory/equipment/crafting
  systems; controller + KB/M + touch.
- Performance budget: 60 fps desktop, 30 fps mobile; aggressive instancing and
  LODs; baked lighting where static; one main directional shadow.

---

## 14. Vertical Slice (this repository)

The shipped build proves the core loop in **The Drowned Temple Kingdom**:
third-person + lock-on, full melee moveset, stamina/poise, dodge i-frames,
Mantra heal, Karma gain, telegraphed enemy AI (Cursed Yaksha, Vetala, Preta), a
two-phase boss (**The Blind Tiger King**), shrine rest/respawn, atmospheric
environment, and synthesized audio. See `README.md` to run.
