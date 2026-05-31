/**
 * Weapon archetypes. Timings are in seconds; phases: windup -> active -> recovery.
 * `reach` is the hitbox forward distance, `arc` the half-angle (radians) of the swing.
 * `poise` is how much stagger this hit inflicts. All original tuning.
 */
export const WEAPONS = {
  talwar: {
    name: 'Talwar',
    desc: 'A curved single-edged sabre. Fast, balanced, forgiving — the seeker\'s first companion.',
    color: 0xcdd3da,
    light: { dmg: 16, stam: 12, windup: 0.12, active: 0.12, recovery: 0.28, reach: 2.2, arc: 1.0, poise: 12 },
    heavy: { dmg: 34, stam: 26, windup: 0.34, active: 0.14, recovery: 0.5, reach: 2.6, arc: 1.2, poise: 28, chargeBonus: 1.8 },
  },
  khanda: {
    name: 'Khanda',
    desc: 'A broad, heavy double-edged blade. Slow, devastating, demands commitment.',
    color: 0xb9bcc4,
    light: { dmg: 28, stam: 20, windup: 0.26, active: 0.16, recovery: 0.42, reach: 2.6, arc: 1.3, poise: 26 },
    heavy: { dmg: 58, stam: 40, windup: 0.5, active: 0.2, recovery: 0.66, reach: 3.0, arc: 1.5, poise: 55, chargeBonus: 2.0 },
  },
  katar: {
    name: 'Katar',
    desc: 'A push-dagger that punches through guard. Short reach, lethal criticals.',
    color: 0xd8c79a,
    light: { dmg: 13, stam: 9, windup: 0.08, active: 0.1, recovery: 0.2, reach: 1.6, arc: 0.8, poise: 8, critMult: 3.0 },
    heavy: { dmg: 26, stam: 18, windup: 0.2, active: 0.1, recovery: 0.32, reach: 1.8, arc: 0.9, poise: 18, critMult: 3.5 },
  },
  bhala: {
    name: 'Bhala',
    desc: 'A long war-spear. Strikes from beyond reach; thrives on spacing.',
    color: 0xa9926a,
    light: { dmg: 18, stam: 13, windup: 0.16, active: 0.1, recovery: 0.3, reach: 3.4, arc: 0.5, poise: 14 },
    heavy: { dmg: 36, stam: 28, windup: 0.32, active: 0.12, recovery: 0.5, reach: 4.0, arc: 0.6, poise: 30, chargeBonus: 1.6 },
  },
  trishul: {
    name: 'Trishul',
    desc: 'A sacred trident humming with divine charge. Hits hardest against the cursed.',
    color: 0xe8c887,
    light: { dmg: 22, stam: 16, windup: 0.18, active: 0.12, recovery: 0.32, reach: 2.8, arc: 0.9, poise: 20, sacred: true },
    heavy: { dmg: 48, stam: 34, windup: 0.4, active: 0.16, recovery: 0.56, reach: 3.2, arc: 1.0, poise: 44, chargeBonus: 1.9, sacred: true },
  },
};

export const DEFAULT_WEAPON = 'talwar';
