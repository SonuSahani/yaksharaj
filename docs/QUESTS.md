# YAKSHARAJ — Quest Structure

> Sparse, environmental, choice-driven. Quests advance with **world-state flags**,
> not quest-log hand-holding. Most are missable; choices persist and can turn
> allies into bosses. A minimal in-game **Vow Journal** records cryptic hints.

---

## Main Path — "The Unfinished Vow"

| # | Beat | Location | Gate / Outcome |
|---|---|---|---|
| 0 | **Awaken** at the Shrine of First Breath | A | Tutorial: move, dodge, rest. |
| 1 | **Slay or pacify the Blind Tiger King** | A (grove) | Opens the path inland; first Temple Blessing. |
| 2 | **Awaken the Roots** (meet *Old Bark*, the Yaksha-Kin elder) | C | Unlocks root-tunnels → B, D. |
| 3 | **Gather 3 Seal-Key Fragments** | B, D/E, deep-A | Each from purifying a region's bound god. |
| 4 | **Descend to the City of Ashes** | F | Reality destabilizes; point of no return warning. |
| 5 | **Face the Keeper of Karma** | F | Mirror-fight scaled to your *Rta* valence. |
| 6 | **The Ashen Maharaja** | F (throne) | Tragic final battle. |
| 7 | **The Anla Throne — choose** | F | *Renewal* / *Release* / *Sovereign* ending. |

**Rta valence** (mercy/cruelty/vows) silently accumulates across all quests and
determines which endings unlock and how the Keeper fights.

---

## Branching NPC Questlines

### 1. *Vimala the Ash-Warden* — "The Last Rite"
- **Hook:** dying warden at the start shrine asks you to carry her bell to three
  unrest sites and ring the last rite.
- **Branch A (Mercy):** complete all three → she dies at peace; gifts *The Drowned
  Bell* relic (heal on perfect dodge) and opens a hidden underground shrine.
- **Branch B (Pragmatic):** loot the bell early → she curses you; her revenant
  hunts you as a recurring **mini-boss** ("The Bellless Warden").
- **Branch C (Neglect):** ignore her → she hollows; village B turns hostile.

### 2. *Niraya of the Drowned Circle* — "Re-Turn the Wheel"
- **Hook:** charismatic Tantric heretic insists the wheel must be restarted; asks
  you to bring him **Ojas-hearts** from three bosses.
- **Twist:** feeding him hearts empowers a ritual that, if completed, makes him
  **boss "Niraya, the Wheel-Wright"** in Region F and unlocks the *Renewal* path.
- **Counter-quest:** the Ash-Wardens ask you to **stop** him — killing Niraya early
  closes *Renewal* but unlocks a Warden relic and the *Release* path support.

### 3. *Old Bark* — "The Forest Remembers"
- **Hook:** the Yaksha-Kin elder (a living tree) tests you with three forest
  riddle-shrines.
- **Reward:** Path-of-Ash Discipline (curse-eating) + permanent root-tunnel travel.
- **Betrayal option:** burn the grove for a powerful relic → Old Bark becomes the
  **"Hundred-Eyed Banyan"** boss enraged; Region C grows hostile.

### 4. *The Vetala in the Well* — "A Bargain in Two Voices"
- **Hook:** a witty corpse-spirit trapped in a well offers lore and shortcuts for
  "favors" (fetching specific bones).
- **Escalation:** each favor lets it possess a stronger corpse; final favor either
  **frees it as an ally summon** or **releases it as the "Twin-Voiced Vetala"** boss.

### 5. *Princess Aruni of Agnipura* — "The Hollow Heir"
- **Hook:** a ghost-princess in F believes the kingdom still stands; she asks you
  to "deliver messages" to officials (all dead).
- **Branches:** humor her delusion (peaceful resolution, lore, cosmetic crown) or
  break it (she shatters into the **"Court of One"** boss). Tied to the *Sovereign*
  ending eligibility.

### 6. *The Merchant of Ash (Bhasma-vanik)* — services line
- Roaming vendor; appears at rested shrines. Sells crafting reagents, Anointings,
  and rumor-hints. His stock shifts with your *Rta* valence (cruel players get
  darker wares). Killable, but permanently removes crafting vendor access.

---

## Side Activities & Discovery Quests

- **Puzzle Shrines:** light-and-mirror, water-level, and bell-sequence puzzles
  reward Disciplines or Relics.
- **Ancient Libraries:** read *fictional* sutras to unlock Mantra/Yantra/Astra
  recipes and lore entries.
- **Lost Villages:** rescue or fail survivors → affects vendor prices & summons.
- **Sacred Rivers:** follow a river to its source for a hidden boss or blessing.
- **Murals:** "read" wall murals to play a brief vision of the Shattered Age.

---

## Quest-State Model (implementation note)

Quests are data-driven flags on a global `WorldState` object (extensible from the
event bus). Each quest node = `{ id, preconds[], onComplete[], valenceDelta }`.
NPC dialogue/fate is a function of current flags + valence, evaluated on each
shrine rest and area transition. See `ARCHITECTURE.md` for where this hooks in.
