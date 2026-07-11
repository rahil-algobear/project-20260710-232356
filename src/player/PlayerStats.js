// PlayerStats.js — health, stamina, score, kills, inventory / ammo reserves
export class PlayerStats {
  constructor() {
    this.reset();
  }

  reset() {
    this.maxHealth = 100;
    this.health = 100;
    this.maxStamina = 6; // seconds of sprint
    this.stamina = 6;
    this.score = 0;
    this.kills = 0;
    this.shadeGrenades = 3;
    // Weapons unlocked; shotgun unlocks via Level 2 pickup
    this.weapons = {
      pistol:  { owned: true,  reserve: Infinity },
      rifle:   { owned: true,  reserve: 120 },
      shotgun: { owned: false, reserve: 0 },
    };
  }

  addScore(n) { this.score += n; }
  addKill()   { this.kills += 1; this.score += 50; }

  heal(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount);
  }

  damage(amount) {
    this.health = Math.max(0, this.health - amount);
    return this.health <= 0;
  }

  addAmmo(weapon, amount) {
    const w = this.weapons[weapon];
    if (!w) return;
    if (w.reserve !== Infinity) w.reserve += amount;
  }

  unlockWeapon(weapon, reserve = 0) {
    const w = this.weapons[weapon];
    if (!w) return;
    w.owned = true;
    if (w.reserve !== Infinity) w.reserve += reserve;
  }
}
