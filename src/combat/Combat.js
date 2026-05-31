import * as THREE from 'three';
import { bus } from '../core/Events.js';

const _toTarget = new THREE.Vector3();
const _fwd = new THREE.Vector3();

/**
 * Combat — stateless resolution of melee swings into damage events.
 *
 * A "swing" is { dmg, reach, arc, poise, sacred?, critMult?, backstabMult? }.
 * The attacker provides its world position, facing yaw and an `alreadyHit` set so
 * each target is struck at most once per swing.
 */
export const Combat = {
  /**
   * @param attacker  { position:Vector3, facingYaw:number, alreadyHit:Set, isPlayer:bool }
   * @param swing     swing descriptor
   * @param targets   array of entities with .position, .facingYaw, .stats, .alive
   */
  resolveSwing(attacker, swing, targets) {
    const hits = [];
    _fwd.set(Math.sin(attacker.facingYaw), 0, Math.cos(attacker.facingYaw));

    for (const t of targets) {
      if (!t.alive || attacker.alreadyHit.has(t)) continue;
      if (t.invulnerable) continue; // dodge i-frames

      _toTarget.copy(t.position).sub(attacker.position);
      _toTarget.y = 0;
      const dist = _toTarget.length();
      const radius = (t.radius || 0.6);
      if (dist > swing.reach + radius) continue;

      // Angle between facing and target (skip for AoE arc >= PI).
      if (swing.arc < Math.PI) {
        _toTarget.normalize();
        const dot = _fwd.dot(_toTarget);
        const ang = Math.acos(THREE.MathUtils.clamp(dot, -1, 1));
        if (ang > swing.arc) continue;
      }

      // Backstab / execution multiplier: attacker roughly behind target.
      let dmg = swing.dmg;
      let crit = false;
      if (swing.critMult || swing.backstabMult) {
        const tf = new THREE.Vector3(Math.sin(t.facingYaw), 0, Math.cos(t.facingYaw));
        const behind = tf.dot(_toTarget.clone().normalize()) > 0.55; // attacker behind target's facing
        if (behind) { dmg *= (swing.backstabMult || swing.critMult || 1); crit = true; }
        else if (swing.critMult && t.staggered) { dmg *= swing.critMult; crit = true; }
      }
      // Sacred weapons hit cursed enemies harder.
      if (swing.sacred && t.cursed) dmg *= 1.4;

      attacker.alreadyHit.add(t);
      const res = t.stats.damage(dmg, swing.poise || 0);
      hits.push({ target: t, dmg, crit, ...res });

      bus.emit('damage', {
        target: t, amount: Math.round(dmg), crit,
        staggered: res.staggered, killed: res.killed,
        bySource: attacker.isPlayer ? 'player' : 'enemy',
        position: t.position.clone(),
      });
      if (res.killed) bus.emit(attacker.isPlayer ? 'enemyKilled' : 'playerKilled', { target: t });
    }
    return hits;
  },
};
