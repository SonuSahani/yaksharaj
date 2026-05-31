/**
 * Stats — vitals shared by player and enemies. Stamina gates all actions,
 * poise governs stagger, and (for the player) mantra charges drive healing.
 */
export class Stats {
  constructor({ hp = 100, stamina = 100, poiseMax = 50, mantras = 3 } = {}) {
    this.hpMax = hp; this.hp = hp;
    this.stamMax = stamina; this.stam = stamina;
    this.poiseMax = poiseMax; this.poise = poiseMax;
    this.mantrasMax = mantras; this.mantras = mantras;

    this.stamRegen = 32;        // per second
    this.stamRegenDelay = 0.6;  // pause after spending
    this._stamCooldown = 0;
    this.poiseRegen = 18;       // per second when not recently hit
    this._poiseCooldown = 0;
    this.dead = false;
  }

  get hpFrac() { return this.hp / this.hpMax; }
  get stamFrac() { return this.stam / this.stamMax; }

  canSpend(stam) { return this.stam >= stam || this.stam >= this.stamMax * 0.12; }

  spendStamina(amount) {
    this.stam = Math.max(0, this.stam - amount);
    this._stamCooldown = this.stamRegenDelay;
  }

  /** Apply damage; returns { staggered, killed }. */
  damage(amount, poiseDmg = 0) {
    if (this.dead) return { staggered: false, killed: false };
    this.hp = Math.max(0, this.hp - amount);
    this.poise = Math.max(0, this.poise - poiseDmg);
    this._poiseCooldown = 1.4;
    let staggered = false;
    if (this.poise <= 0) { staggered = true; this.poise = this.poiseMax; }
    const killed = this.hp <= 0;
    if (killed) this.dead = true;
    return { staggered, killed };
  }

  heal(amount) { this.hp = Math.min(this.hpMax, this.hp + amount); }
  full() { this.hp = this.hpMax; this.stam = this.stamMax; this.poise = this.poiseMax; this.mantras = this.mantrasMax; this.dead = false; }

  update(dt) {
    if (this._stamCooldown > 0) this._stamCooldown -= dt;
    else if (this.stam < this.stamMax) this.stam = Math.min(this.stamMax, this.stam + this.stamRegen * dt);

    if (this._poiseCooldown > 0) this._poiseCooldown -= dt;
    else if (this.poise < this.poiseMax) this.poise = Math.min(this.poiseMax, this.poise + this.poiseRegen * dt);
  }
}
