# YAKSHARAJ — Enemy Roster (Bestiary)

> Standard (non-boss) enemies. Each is **telegraphed and learnable**; most were
> once people, guardians, or gods — fight them as tragedies. Stats for the
> implemented three live in `src/data/enemies.js`; the rest are design specs.

State machine for all: **Idle → Patrol → Chase → Windup → Active → Recover →
Stagger → Dead** (`src/entities/Enemy.js`).

---

## Tier 1 — Fodder / Pressure

### Preta (Starving Ghost) — *implemented*
- **Role:** swarm; weak but relentless; teaches crowd management.
- **Attacks:** lunging claw (single tell). **Poise:** very low (easy stagger).
- **Lore:** the unrested dead; pitiable. Killing them is mercy.

### Ash-Revenant
- **Role:** City-of-Ashes fodder; explodes into ash-cloud on death (vision DoT).
- **Attacks:** flailing double-swipe. **Gimmick:** death cloud blinds briefly.

### Bone-Picker
- **Role:** scavenger that flees and calls others; teaches "kill the caller first."
- **Attacks:** hit-and-run bite; whistle that aggros nearby packs.

---

## Tier 2 — Skirmishers

### Cursed Yaksha (Forest Spirit Warrior) — *implemented*
- **Role:** the backbone duelist; overhead + sweep with clear tells.
- **Attacks:** `overhead` (long windup, high poise) and `sweep` (wide arc).
- **Lesson:** dodge the overhead toward it; strafe the sweep. **Sacred-weak.**

### Vetala (Corpse-Possessing Demon) — *implemented*
- **Role:** fast, tricky; **lunge** gap-closer + 3-hit **flurry**.
- **Attacks:** `lunge` (gap-close 3.2u), `flurry` (combo of 3). Low poise, high
  aggression. **Lesson:** don't panic-roll the first hit of the flurry.

### Rakshasa Soldier (Corrupted Warlord's Footman)
- **Role:** disciplined heavy; blocks, then guard-break punish.
- **Attacks:** shield-check, two-hit cleave, occasional parry of *your* light
  attack. **Lesson:** mix heavies to break guard.

### Cult Acolyte (Nirjala-mandala)
- **Role:** support caster; buffs allies, throws karma-bolts.
- **Attacks:** ranged bolt, ally-haste chant. **Lesson:** prioritize casters.

---

## Tier 3 — Specialists

### Naga Guardian (Serpent Protector)
- **Role:** elite zoner near water/treasure; coils and spits venom.
- **Attacks:** tail-sweep (wide), venom-spit (ranged DoT), constrict if cornered.
- **Lesson:** maintain mid-range; respect the sweep arc.

### Shadow Sage (Insane Ancient Monk)
- **Role:** teleporting harasser; spawns one ink-clone.
- **Attacks:** blink-strike, silence-puff (briefly blocks Mantras). **Lesson:**
  bait the blink; punish reappearance.

### River Spirit (Water Monster)
- **Role:** ambusher from water; submerges to reposition.
- **Attacks:** geyser-burst (telegraphed ripple), grab-drag. **Lesson:** read the
  water ripple tell; stay off the shoreline edge.

### Bark-Golem
- **Role:** slow tank; super-armor on its big swing (can't stagger out of trade).
- **Attacks:** wind-up haymaker, root-stomp AoE. **Lesson:** never trade into
  super-armor; wait it out.

---

## Tier 4 — Heavies / Mini-bosses

### Temple Colossus (Living Stone Giant)
- **Role:** roaming heavy with a **weak-point core**; mini-boss density.
- **Attacks:** fist-quake, debris-throw (ranged), ground-slam shockwave.
- **Lesson:** circle to the back; strike the core; verticality.

### Vetala-Bound Brute
- **Role:** a Vetala puppeting a giant corpse; combines Vetala speed tells with
  heavy damage. **Lesson:** familiar tells, unfamiliar punishment scale.

### Prayer-Bell Acolyte-Golem (mini)
- **Role:** rhythmic AoE on a beat; foreshadows the Region E boss.
- **Lesson:** beat-timed dodging.

---

## Status Effects & Hazards (enemy-applied)

| Status | Source | Effect | Counter |
|---|---|---|---|
| **Curse-Salt (Ṛṇa)** | Cursed Yaksha, elites | Builds → max-HP shrink until cleansed | Cleanse at shrine / *Ash-Ward* Mantra |
| **Venom** | Naga, swamp foes | HP DoT | Anti-venom reagent / wait out |
| **Fear** | Tiger King roar, Pretas | Reduced stamina regen, screen desaturates | Distance / *Still-Mind* |
| **Silence** | Shadow Sage | Mantras/Astras disabled briefly | Reposition out of zone |
| **Drowning** | River Spirit, tides | Rapid HP loss off-footing | Reach high ground |

---

## AI Tuning Notes (implemented)

- **Aggro / de-aggro radii** per type (`enemies.js`): foes leash back to a home
  point and patrol when you disengage.
- **Telegraph** = anticipation pose + emissive flash + audio (`_windup`).
- **Gap-closers** (Vetala lunge, Tiger pounce) accelerate during the latter half
  of windup so the *commit* is readable.
- **Combos** (`combo` count) chain windup→active→recover with a brief link, and
  can be interrupted by staggering the enemy mid-chain.
- **Stagger → riposte:** depleting poise opens a critical window (katar/backstab
  multipliers in `combat/Combat.js`).
