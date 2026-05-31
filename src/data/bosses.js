/**
 * Boss definitions. Each boss has phases gated by HP fraction; each phase has a
 * weighted attack pool. The full 25-boss roster lives in docs/BOSS_ROSTER.md —
 * this file implements the vertical-slice fight, The Blind Tiger King.
 */
export const BOSSES = {
  blindTigerKing: {
    id: 'blindTigerKing',
    name: 'The Blind Tiger King',
    title: 'Spirit-Ruler of the Drowned Groves',
    hp: 640,
    poiseMax: 120,
    speed: 4.6,
    height: 3.2,
    bodyColor: 0x9a5a2c,
    accentColor: 0x2a1810,
    eyeColor: 0xffd24a,
    karma: 320,
    arenaRadius: 26,
    phases: [
      {
        from: 1.0, // 100% -> 55%
        name: 'The Stalking',
        speedMul: 1.0,
        attacks: [
          { name: 'pounce',   weight: 3, dmg: 30, windup: 0.5, active: 0.18, recovery: 0.7, reach: 3.4, arc: 0.9, range: 9, gapClose: 8, poise: 40 },
          { name: 'rake',     weight: 4, dmg: 22, windup: 0.4, active: 0.16, recovery: 0.5, reach: 3.2, arc: 1.3, range: 3.4, poise: 30, combo: 2 },
          { name: 'roar',     weight: 1, dmg: 0,  windup: 0.7, active: 0.2, recovery: 0.9, reach: 0, arc: 0, range: 6, poise: 0, debuff: 'fear' },
        ],
      },
      {
        from: 0.55, // 55% -> 0%, enraged
        name: 'The Blind Fury',
        speedMul: 1.28,
        onEnter: 'roar',
        attacks: [
          { name: 'pounce',     weight: 3, dmg: 36, windup: 0.42, active: 0.18, recovery: 0.6, reach: 3.6, arc: 0.9, range: 11, gapClose: 10, poise: 46 },
          { name: 'rake',       weight: 4, dmg: 26, windup: 0.34, active: 0.16, recovery: 0.42, reach: 3.4, arc: 1.4, range: 3.6, poise: 34, combo: 3 },
          { name: 'spiritStorm',weight: 2, dmg: 18, windup: 0.8, active: 0.5, recovery: 1.0, reach: 7, arc: 3.14, range: 7, poise: 50, aoe: true },
        ],
      },
    ],
  },
};
