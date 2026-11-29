// The autopilot: a simple fighting-game CPU that steers a fighter when no human is
// driving that side. It walks into range, throws the jab and kick when close, fires
// the special when the meter is full, blocks sometimes when the opponent winds up,
// and jumps now and then. The screenshot scenes use it for both fighters, so a
// staged frame is what a real match looks like; in a live match it takes over a
// side only after that side's human has been idle for a while.

import { MOVES } from './config.js';

/**
 * Decide one step of input for `me` against `foe`. Returns { direction, jump,
 * block, attack } where attack is 'jab' | 'kick' | 'special' | null. `random` is
 * the match's seeded generator, so the same seed plays the same match.
 */
export function autopilot(me, foe, random) {
  const out = { direction: 0, jump: false, block: false, attack: null };
  if (me.state === 'ko' || me.state === 'down' || me.state === 'hit' || me.state === 'attack') return out;
  const gap = foe.x - me.x;
  const distance = Math.abs(gap);
  const toward = gap > 0 ? 1 : -1;

  // Block a telegraphed blow: the foe is winding up an attack within reach.
  if (foe.state === 'attack' && foe.stateT < 0.2 && distance < 220 && random() < 0.55) {
    out.block = true;
    return out;
  }
  // Step back out of a projectile's path now and then.
  if (foe.state === 'attack' && foe.attack === 'special' && random() < 0.3) {
    out.direction = -toward;
    return out;
  }
  if (distance > MOVES.kick.range) {
    out.direction = toward;
    // A hop to close the gap, rarely.
    if (random() < 0.012) out.jump = true;
    // Fire the special from afar when the meter is full.
    if (me.meter >= MOVES.special.meterCost && distance > 320 && random() < 0.06) out.attack = 'special';
    return out;
  }
  // In range: strike, mixing the quick jab and the heavier kick, and the special
  // the moment the meter allows it.
  if (me.meter >= MOVES.special.meterCost && random() < 0.25) {
    out.attack = 'special';
    return out;
  }
  const roll = random();
  if (roll < 0.45) out.attack = 'jab';
  else if (roll < 0.7) out.attack = 'kick';
  else if (roll < 0.78) out.jump = true;
  else if (roll < 0.84) out.block = true;
  else out.direction = -toward;
  return out;
}
