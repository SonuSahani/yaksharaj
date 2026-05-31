# YAKSHARAJ — Boss Roster

> **27 original bosses** (target was 25+). Each is a tragedy as much as a fight.
> Template: **Region · Arena · Role · Phases · Signature attacks · The Lesson**
> (the specific combat skill the fight teaches). The vertical-slice implements
> **#3 The Blind Tiger King** (`src/entities/Boss.js`, `src/data/bosses.js`).

Legend — Role: **MAIN** (story-critical) · **AREA** (region gatekeeper) ·
**OPTIONAL** (hidden/missable) · **EVENT** (roaming/dynamic).

---

## Region A — The Drowned Temple Kingdom

### 1. The Warden of the First Gate — *tutorial boss* · AREA
- **Arena:** flooded entry plaza. **Phases:** 1.
- **Signature:** slow shield-bash, telegraphed overhead, guard-break grab.
- **Lesson:** dodge timing & punish windows. Forgiving but fatal if greedy.

### 2. Sahasrini, the Thousand-Armed Queen — MAIN
- **Arena:** drowned palace vault, rising water. **Phases:** 3.
- **P1:** paired relic-arms (sword/lotus/noose) with rhythmic combos.
- **P2:** floods the arena; adds water-tendrils; arms detach as homing relics.
- **P3:** fuses all arms into a mandala-storm; arena-wide sweeping beams with safe
  gaps. **Lesson:** target priority & reading multi-limb cadence.

### 3. The Blind Tiger King (Vyāghra-Rāj) — AREA  *(implemented)*
- **Arena:** cursed grove edge. **Phases:** 2.
- **P1 "The Stalking":** pounce gap-closer, two-hit rake, fear-roar.
- **P2 "The Blind Fury":** enraged (+28% speed), 3-hit rake combo, **Spirit Storm**
  AoE. **Lesson:** spacing vs. a fast aggressor; punish the recovery, not the swing.

### 4. The Sleeping Naga (Nagheśa) — OPTIONAL (deep route)
- **Arena:** cistern abyss on a spiral ledge. **Phases:** 2.
- **Signature:** arena-wide tail sweeps, venom-rain zones, a coil-constrict grab
  that you escape by mashing. **Lesson:** vertical awareness & zoning patience.

### 5. The Idol That Wept — OPTIONAL (puzzle boss)
- A Bhuta-stone colossus awakened by solving a tear-water puzzle. **Phases:** 1 (+
  weak-point gimmick: strike the wept-eye). **Lesson:** weak-point targeting.

---

## Region B — The Cursed Sundarbans

### 6. The Tide-Mother — AREA
- **Arena:** stilt-village over rising/falling tide. **Phases:** 2 (tide changes
  the floor mid-fight). **Signature:** wave-knockback, drowning grab, summon
  swamp-Pretas. **Lesson:** positioning against environmental hazards.

### 7. The Striped Procession (Tiger-Spirit Pack) — EVENT
- **Arena:** roaming mangrove paths. **Phases:** scaling adds. Three lean
  tiger-spirits that flank. **Lesson:** crowd control & lock-on cycling.

### 8. Niraya, the Wheel-Wright — MAIN (branch-dependent)
- Heretic empowered by Ojas-hearts. **Phases:** 2→3 (more phases if you fed him).
- **Signature:** karma-chains that root, debt-explosions, a self-sacrifice nuke.
- **Lesson:** punishing channeled casts; consequence of your earlier choices.

### 9. The Bellless Warden — OPTIONAL (Vimala betrayal revenant)
- Recurring duel; learns from your habits each encounter (stat-up per meeting).
- **Lesson:** mirror discipline; humility.

### 10. Matsya-Ghora, the Catfish Horror — OPTIONAL
- A bottom-feeder leviathan in a flooded shrine. **Phases:** 2. Gulp-grab,
  silt-blind cloud. **Lesson:** fighting with reduced visibility.

---

## Region C — The Black Forest of Yakshas

### 11. The Hundred-Eyed Banyan — AREA
- **Arena:** the living tree itself; roots are the floor. **Phases:** 3 (burn the
  eyes to advance). **Signature:** root-spears, eye-beams, spore-confusion.
- **Lesson:** managing a static "arena-as-boss" with adds.

### 12. Cursed Yaksha Champion, "Greenmaw" — AREA
- An elite of the standard Yaksha line. **Phases:** 2. Heavy club combos, leaping
  smash, curse-salt burst on stagger. **Lesson:** poise trading & guard-breaks.

### 13. The Will-Mother (Wisp Queen) — OPTIONAL
- Floats; spawns lure-wisps that mimic loot. **Phases:** 2. **Lesson:** discipline
  against bait; ranged option value.

### 14. Old Bark Enraged — OPTIONAL (betrayal-only)
- If you burn the grove. A vengeful elder-tree. **Phases:** 2, fire-weakened.
- **Lesson:** exploiting elemental state you yourself created.

### 15. The Bark-Golem Triad — EVENT
- Three golems with shared health pool; killing one buffs the others.
- **Lesson:** sequencing kills & tempo.

---

## Region D — The Desert of Lost Kings

### 16. Maru-Devi, the Sand Widow — MAIN
- **Arena:** sinking tomb-court; sand drains the floor. **Phases:** 3.
- **Signature:** sand-funnels (DoT), time-stutter teleports, mummified add-summons,
  a "forgetting" debuff that hides your HUD briefly. **Lesson:** composure under
  information loss.

### 17. The Chariot of Bone — OPTIONAL
- A driverless war-chariot of fused skeletons. **Phases:** 2 (dismantle wheels).
- **Signature:** charge-runs, scythe-wheels, bone-volley. **Lesson:** dodging
  linear chargers; create openings by crippling parts.

### 18. Rakshasa Warlord Bhīmavarna — AREA
- Corrupted general. **Phases:** 2. Greataxe combos, war-cry buff, grab-slam.
- **Lesson:** stamina economy in a long, aggressive duel.

### 19. The Tomb-Colossus (Temple Colossus archetype) — AREA
- A Bhuta-stone giant. **Phases:** 2 (climb to strike the core). **Signature:**
  fist-quakes, debris throws, ground-slam shockwaves. **Lesson:** mobility around a
  huge slow foe; verticality.

### 20. The Sand-Wraith Choir — OPTIONAL
- Five wraiths singing a sandstorm; silence them in sequence. **Lesson:** prioritize
  by audio cue; environmental clear.

---

## Region E — The Himalayan Sky Monasteries

### 21. Asitamuni, the Shadow Sage — MAIN
- **Arena:** frozen library above the clouds. **Phases:** 3.
- **Signature:** ink-shadow clones, silence-zones (disables Mantras), a falling-star
  Astra. **Lesson:** fighting copies; resource denial; commit windows.

### 22. The Prayer-Bell Golem — AREA
- Animated by a thousand ringing bells. **Phases:** 2. Sound-shockwaves on a beat;
  dodge **to the rhythm**. **Lesson:** rhythm-reading & beat-timed dodges.

### 23. The Avalanche, "It Has No Face" — EVENT/gauntlet
- A chase-boss: outrun and survive a sentient avalanche across rope bridges.
- **Lesson:** movement mastery; no lock-on crutch.

### 24. The Twin Ascetics (Tapas & Tamas) — OPTIONAL (duo)
- Light/dark monk pair; one heals the other. **Phases:** 2. **Lesson:** split
  pressure & focus-fire under healing.

---

## Region F — The City of Ashes

### 25. The Keeper of Karma — MAIN (signature mirror-fight)
- **Arena:** the Wheel-Court; floor shows your deeds. **Phases:** adaptive.
- **Mechanic:** reads **Rta valence** and your recorded habits — copies your most-
  used weapon class and punishes your favorite approach; merciful players face a
  defensive Keeper, cruel players a savage one. **Lesson:** the game tests
  *everything* you leaned on.

### 26. Anla, the Ashen Maharaja — MAIN (penultimate, tragic)
- **Arena:** the glassed throne hall, gravity stutters. **Phases:** 3.
- **P1:** a broken king, slow and grieving (combos with hesitation tells).
- **P2:** the throne's power floods him — ash-storms, reality-tears as hazards.
- **P3:** he begs you to end it; attacks become self-destructive AoEs you must
  survive, not just dodge. **Lesson:** capstone of every discipline; emotional beat.

### 27. The Wheel Itself — OPTIONAL (true/secret final, *Sovereign* path)
- Only if you claim the throne. A fight against causality: telegraphs play *in
  reverse*, damage you deal is "remembered" and returned unless you break the loop.
- **Lesson:** subversion of everything learned — the ultimate skill check.

---

## Boss Design Rules (for all 27)

1. **Every attack is telegraphed** by anticipation pose, audio cue, and (for elite
   tells) a brief emissive flash — see the implemented telegraph in
   `Enemy/Boss._windup`.
2. **Punish windows are honest:** recovery frames are real and exploitable.
3. **Phase transitions are events** (roar, arena change, invulnerable beat) — see
   `Boss._checkPhase/_transition`.
4. **Each teaches one core lesson**; the region's mobs pre-teach it.
5. **Tragedy first:** the player should feel something other than triumph.
