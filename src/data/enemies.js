/**
 * Standard enemy archetypes for the vertical slice. Each has stats and a small
 * set of telegraphed attacks. Colors are used by the procedural meshes.
 */
export const ENEMIES = {
  cursedYaksha: {
    id: 'cursedYaksha',
    name: 'Cursed Yaksha',
    hp: 90,
    poiseMax: 40,
    speed: 3.0,
    aggroRadius: 16,
    deAggroRadius: 26,
    karma: 18,
    height: 2.1,
    bodyColor: 0x3c5a44,
    accentColor: 0x6fae7a,
    eyeColor: 0xb6ff8a,
    attacks: [
      { name: 'overhead', dmg: 18, windup: 0.66, active: 0.16, recovery: 0.7, reach: 2.6, arc: 0.9, range: 2.4, poise: 22 },
      { name: 'sweep',    dmg: 14, windup: 0.5,  active: 0.2,  recovery: 0.55, reach: 2.8, arc: 1.6, range: 2.6, poise: 16 },
    ],
  },
  vetala: {
    id: 'vetala',
    name: 'Vetala',
    hp: 70,
    poiseMax: 26,
    speed: 4.2,
    aggroRadius: 18,
    deAggroRadius: 30,
    karma: 22,
    height: 1.9,
    bodyColor: 0x4a3a52,
    accentColor: 0x9a6fae,
    eyeColor: 0xff6a8a,
    attacks: [
      { name: 'lunge',  dmg: 16, windup: 0.4,  active: 0.16, recovery: 0.46, reach: 2.4, arc: 0.7, range: 3.6, poise: 14, gapClose: 3.2 },
      { name: 'flurry', dmg: 9,  windup: 0.3,  active: 0.1,  recovery: 0.3, reach: 2.0, arc: 0.8, range: 2.0, poise: 8, combo: 3 },
    ],
  },
  preta: {
    id: 'preta',
    name: 'Preta',
    hp: 40,
    poiseMax: 14,
    speed: 2.4,
    aggroRadius: 12,
    deAggroRadius: 20,
    karma: 8,
    height: 1.7,
    bodyColor: 0x6b6258,
    accentColor: 0x2a2622,
    eyeColor: 0xffe08a,
    attacks: [
      { name: 'claw', dmg: 10, windup: 0.34, active: 0.14, recovery: 0.4, reach: 1.8, arc: 1.0, range: 1.8, poise: 8 },
    ],
  },
};
