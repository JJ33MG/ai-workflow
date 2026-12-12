// Hunger, thirst and health, all 0..100. Rates are per second of play.
export const RATES = { hunger: 0.16, thirst: 0.22, starve: 1.2, regen: 0.6 };

export const newStats = () => ({ health: 100, hunger: 85, thirst: 80 });

export function tick(stats, dt, { sleeping = false } = {}) {
  const f = sleeping ? 0.5 : 1;
  stats.hunger = Math.max(0, stats.hunger - RATES.hunger * dt * f);
  stats.thirst = Math.max(0, stats.thirst - RATES.thirst * dt * f);
  const empty = (stats.hunger === 0) + (stats.thirst === 0);
  if (empty) stats.health = Math.max(0, stats.health - RATES.starve * empty * dt);
  else if (stats.health > 0 && stats.hunger > 50 && stats.thirst > 50) stats.health = Math.min(100, stats.health + RATES.regen * dt);
  return stats;
}

export function consume(stats, item) {
  if (item.food) stats.hunger = clamp(stats.hunger + item.food);
  if (item.drink) stats.thirst = clamp(stats.thirst + item.drink);
  return stats;
}
export const clamp = (v) => Math.max(0, Math.min(100, v));
