// The match itself, with no drawing and no browser in it: two fighters, their
// health and meter, rounds and the timer, blows and blocks, projectiles, hitstop
// and knockback. step() advances one fixed step and returns what happened as bit
// flags, so the caller can play sounds without the world knowing about audio.
// Nothing here allocates after createWorld returns: projectiles and particles live
// in fixed pools.

import { FIELD, FIGHTER, INTRO_TIME, KO_TIME, MOVES, PROJECTILE, ROUNDS_TO_WIN, ROUND_TIME } from './config.js';
import { fighterDef } from './fighters.js';

export const EVENT_HIT = 1;
export const EVENT_HEAVY_HIT = 2;
export const EVENT_BLOCK = 4;
export const EVENT_SPECIAL = 8;
export const EVENT_KO = 16;
export const EVENT_ROUND = 32;
export const EVENT_MATCH = 64;
export const EVENT_JUMP = 128;

const PROJECTILE_POOL = 4;
const PARTICLE_POOL = 96;

function makeFighter(def, x, facing) {
  return {
    def, x, y: FIELD.groundY, vx: 0, vy: 0, facing,
    state: 'idle', stateT: 0, attack: null, attackHasHit: false,
    health: FIGHTER.maxHealth, meter: 0, roundsWon: 0,
    onGround: true, flash: 0, walkPhase: 0,
  };
}

export function createWorld(random) {
  const fighters = [makeFighter(fighterDef(0), 430, 1), makeFighter(fighterDef(1), 850, -1)];
  const projectiles = [];
  for (let i = 0; i < PROJECTILE_POOL; i += 1) {
    projectiles.push({ active: false, x: 0, y: 0, vx: 0, owner: 0, color: '#ffffff', damage: 0 });
  }
  const particles = [];
  for (let i = 0; i < PARTICLE_POOL; i += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, color: '#ffffff', size: 3, kind: 'spark' });
  }
  const state = {
    fighters, projectiles, particles,
    phase: 'intro', phaseT: 0, round: 1, timer: ROUND_TIME,
    banner: 'ROUND 1', hitstop: 0, shake: 0, elapsed: 0,
    winner: -1, roundWinner: -1, koReason: '',
  };

  function resetPositions() {
    fighters[0].x = 430;
    fighters[1].x = 850;
    for (const f of fighters) {
      f.y = FIELD.groundY;
      f.vx = 0;
      f.vy = 0;
      f.state = 'idle';
      f.stateT = 0;
      f.attack = null;
      f.health = FIGHTER.maxHealth;
      f.onGround = true;
      f.flash = 0;
    }
    fighters[0].facing = 1;
    fighters[1].facing = -1;
    for (const p of projectiles) p.active = false;
  }

  function reset() {
    for (const f of fighters) {
      f.roundsWon = 0;
      f.meter = 0;
    }
    for (const p of particles) p.active = false;
    state.round = 1;
    state.timer = ROUND_TIME;
    state.phase = 'intro';
    state.phaseT = 0;
    state.banner = 'ROUND 1';
    state.hitstop = 0;
    state.shake = 0;
    state.elapsed = 0;
    state.winner = -1;
    state.roundWinner = -1;
    state.koReason = '';
    resetPositions();
  }

  function freeParticle() {
    for (let i = 0; i < particles.length; i += 1) if (!particles[i].active) return particles[i];
    return particles[0];
  }

  function burst(x, y, color, count, speed, kind) {
    for (let i = 0; i < count; i += 1) {
      const p = freeParticle();
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v - 60;
      p.maxLife = 0.25 + random() * 0.35;
      p.life = p.maxLife;
      p.color = color;
      p.size = 3 + random() * 5;
      p.kind = kind;
    }
  }

  function dust(x, y) {
    for (let i = 0; i < 5; i += 1) {
      const p = freeParticle();
      p.active = true;
      p.x = x + (random() - 0.5) * 30;
      p.y = y - random() * 6;
      p.vx = (random() - 0.5) * 120;
      p.vy = -20 - random() * 60;
      p.maxLife = 0.4 + random() * 0.2;
      p.life = p.maxLife;
      p.color = '#c9a06a';
      p.size = 4 + random() * 4;
      p.kind = 'dust';
    }
  }

  function startAttack(me, name) {
    const move = MOVES[name];
    if (name === 'special' && me.meter < move.meterCost) return false;
    if (name === 'special') me.meter -= move.meterCost;
    me.state = 'attack';
    me.stateT = 0;
    me.attack = name;
    me.attackHasHit = false;
    return true;
  }

  /** Is `defender` facing the blow and holding block? */
  function isBlocking(defender, attacker) {
    return defender.state === 'block' && defender.facing === (attacker.x < defender.x ? -1 : 1);
  }

  function landBlow(attacker, defender, move, heavy) {
    let events = 0;
    const impactX = defender.x - attacker.facing * 20;
    const impactY = defender.y - 95;
    if (isBlocking(defender, attacker)) {
      defender.health = Math.max(0, defender.health - 1);
      defender.state = 'hit';
      defender.stateT = 0;
      defender.stunTime = move.blockstun;
      defender.attack = null;
      defender.vx = attacker.facing * 70;
      defender.meter = Math.min(FIGHTER.maxMeter, defender.meter + FIGHTER.meterOnBlock);
      burst(impactX, impactY, '#7fe8ff', 8, 220, 'spark');
      state.hitstop = 0.05;
      events |= EVENT_BLOCK;
      return events;
    }
    defender.health = Math.max(0, defender.health - move.damage);
    defender.state = 'hit';
    defender.stateT = 0;
    defender.stunTime = move.hitstun;
    defender.attack = null;
    defender.vx = attacker.facing * move.knockback;
    defender.flash = 0.12;
    attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + FIGHTER.meterOnHit);
    burst(impactX, impactY, attacker.def.glow, heavy ? 22 : 12, heavy ? 420 : 300, 'spark');
    burst(impactX, impactY, '#ffffff', 5, 180, 'spark');
    state.hitstop = heavy ? 0.11 : 0.06;
    state.shake = heavy ? 9 : 4;
    events |= heavy ? EVENT_HEAVY_HIT : EVENT_HIT;
    if (defender.health <= 0) {
      defender.state = 'ko';
      defender.stateT = 0;
      events |= EVENT_KO;
    }
    return events;
  }

  /** The active frames of a blow: does the strike reach the opponent right now? */
  function tryHit(attacker, defender, move) {
    const reach = attacker.x + attacker.facing * move.range;
    const front = defender.x + (attacker.facing > 0 ? -FIGHTER.width / 2 : FIGHTER.width / 2);
    const inReach = attacker.facing > 0 ? front <= reach && front >= attacker.x - 10 : front >= reach && front <= attacker.x + 10;
    const vertical = Math.abs(attacker.y - defender.y) < 170;
    if (inReach && vertical) return landBlow(attacker, defender, move, move === MOVES.kick || move === MOVES.special);
    return 0;
  }

  function fireProjectile(me, move) {
    for (const p of projectiles) {
      if (p.active) continue;
      p.active = true;
      p.x = me.x + me.facing * 55;
      p.y = me.y - 100;
      p.vx = me.facing * PROJECTILE.speed;
      p.owner = fighters.indexOf(me);
      p.color = me.def.projectileColor;
      p.damage = move.damage;
      return;
    }
  }

  function endRound(winnerIndex, reason) {
    state.roundWinner = winnerIndex;
    state.koReason = reason;
    state.phase = 'roundEnd';
    state.phaseT = 0;
    state.banner = reason === 'time' ? 'TIME UP!' : 'K.O.!';
    state.shake = 10;
    if (winnerIndex >= 0) fighters[winnerIndex].roundsWon += 1;
    if (winnerIndex >= 0 && fighters[winnerIndex].roundsWon >= ROUNDS_TO_WIN) {
      state.winner = winnerIndex;
      fighters[winnerIndex].state = 'win';
      fighters[winnerIndex].stateT = 0;
    } else if (winnerIndex >= 0) {
      fighters[winnerIndex].state = 'win';
      fighters[winnerIndex].stateT = 0;
    }
    return EVENT_ROUND | (state.winner >= 0 ? EVENT_MATCH : 0);
  }

  function updateFighter(me, foe, input, dt) {
    const move = me.attack ? MOVES[me.attack] : null;
    if (me.flash > 0) me.flash = Math.max(0, me.flash - dt);
    if (me.state === 'ko' || me.state === 'win') {
      me.stateT += dt;
      me.vx *= 0.9;
      me.x += me.vx * dt;
      return 0;
    }
    let events = 0;
    me.stateT += dt;

    if (me.state === 'hit') {
      // Hitstun lasts 0.34 s for a jab, 0.5 s for a kick or special — the blow that
      // landed stored its stun time on the defender in landBlow.
      const stunTime = me.stunTime || 0.34;
      if (me.stateT >= stunTime) {
        me.state = 'idle';
        me.stateT = 0;
      }
      me.x += me.vx * dt;
      me.vx *= 0.86;
      return events;
    }
    if (me.state === 'attack') {
      const total = move.startup + move.active + move.recover;
      if (!me.attackHasHit && me.stateT >= move.startup) {
        if (me.attack === 'special') {
          fireProjectile(me, move);
          me.attackHasHit = true;
          events |= EVENT_SPECIAL;
        } else {
          events |= tryHit(me, foe, move);
          me.attackHasHit = true;
        }
      }
      if (me.stateT >= total) {
        me.state = 'idle';
        me.stateT = 0;
        me.attack = null;
      }
      me.x += me.vx * dt;
      me.vx *= 0.8;
      return events;
    }
    if (me.state === 'down') {
      if (me.stateT >= FIGHTER.downTime) {
        me.state = 'idle';
        me.stateT = 0;
      }
      return events;
    }

    // Idle / walk / jump / block: face the foe, steer, jump, block, strike.
    me.facing = foe.x >= me.x ? 1 : -1;
    const wantBlock = input.block && me.onGround;
    if (wantBlock) {
      if (me.state !== 'block') { me.state = 'block'; me.stateT = 0; }
    } else if (me.state === 'block') {
      me.state = 'idle';
      me.stateT = 0;
    }
    if (me.state === 'block') {
      me.vx = 0;
      return events;
    }
    if (input.attack) {
      if (startAttack(me, input.attack)) {
        events |= 0;
        return events;
      }
    }
    if (input.jump && me.onGround) {
      me.vy = -FIGHTER.jumpSpeed;
      me.onGround = false;
      me.state = 'jump';
      me.stateT = 0;
      dust(me.x, me.y);
      events |= EVENT_JUMP;
    }
    if (input.direction !== 0) {
      me.vx = input.direction * FIGHTER.walkSpeed;
      if (me.onGround && me.state !== 'jump') me.state = 'walk';
      me.walkPhase += dt * 11;
    } else {
      me.vx = 0;
      if (me.onGround) me.state = 'idle';
    }
    me.x += me.vx * dt;
    return events;
  }

  function applyGravity(me, dt) {
    if (me.onGround) return;
    me.vy += FIGHTER.gravity * dt;
    me.y += me.vy * dt;
    if (me.y >= FIELD.groundY) {
      me.y = FIELD.groundY;
      me.vy = 0;
      me.onGround = true;
      if (me.state === 'jump') me.state = 'idle';
      dust(me.x, me.y);
    }
  }

  function clampArena(me) {
    me.x = Math.min(FIELD.width - 50, Math.max(50, me.x));
  }

  function separateFighters() {
    const a = fighters[0];
    const b = fighters[1];
    const minGap = FIGHTER.width * 0.9;
    const gap = b.x - a.x;
    if (Math.abs(gap) < minGap && Math.abs(a.y - b.y) < 150) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      a.x -= dir * push;
      b.x += dir * push;
      clampArena(a);
      clampArena(b);
    }
  }

  function updateProjectiles(dt) {
    let events = 0;
    for (const p of projectiles) {
      if (!p.active) continue;
      p.x += p.vx * dt;
      const foe = fighters[1 - p.owner];
      const hitX = Math.abs(p.x - foe.x) < FIGHTER.width / 2 + PROJECTILE.width / 2;
      const hitY = Math.abs(p.y - (foe.y - 90)) < 110;
      if (hitX && hitY && foe.state !== 'ko' && foe.state !== 'down') {
        p.active = false;
        const move = MOVES.special;
        events |= landBlow(fighters[p.owner], foe, { ...move, damage: p.damage }, true);
        continue;
      }
      if (p.x < 20 || p.x > FIELD.width - 20) {
        burst(p.x, p.y, p.color, 8, 200, 'spark');
        p.active = false;
      }
    }
    return events;
  }

  function updateParticles(dt) {
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.kind === 'dust' ? -40 * dt : 500 * dt;
      p.vx *= 0.96;
    }
  }

  /**
   * Advance only the clock and the particles: the title screen's living
   * backdrop. The timer never runs and nobody can be hit here.
   */
  function idle(dt) {
    state.elapsed += dt;
    updateParticles(dt);
  }

  /**
   * One fixed step. `inputs` is [{direction, jump, block, attack}, ...] per side,
   * attack being 'jab' | 'kick' | 'special' | null. Returns EVENT_* flags.
   */
  function step(dt, inputs) {
    let events = 0;
    state.elapsed += dt;
    updateParticles(dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 30);

    if (state.phase === 'intro') {
      state.phaseT += dt;
      if (state.phaseT >= INTRO_TIME) {
        state.phase = 'fight';
        state.phaseT = 0;
        state.banner = 'FIGHT!';
      }
      return events;
    }
    if (state.phase === 'roundEnd') {
      state.phaseT += dt;
      for (const f of fighters) {
        if (f.state === 'ko') { f.stateT += dt; continue; }
        f.stateT += dt;
      }
      if (state.phaseT >= KO_TIME) {
        if (state.winner >= 0) {
          state.phase = 'matchEnd';
          state.phaseT = 0;
          state.banner = `${fighters[state.winner].def.name} WINS!`;
          events |= EVENT_MATCH;
        } else {
          state.round += 1;
          state.timer = ROUND_TIME;
          state.phase = 'intro';
          state.phaseT = 0;
          state.banner = `ROUND ${state.round}`;
          resetPositions();
          events |= EVENT_ROUND;
        }
      }
      return events;
    }
    if (state.phase === 'matchEnd') {
      state.phaseT += dt;
      for (const f of fighters) f.stateT += dt;
      return events;
    }

    // Fight phase.
    if (state.hitstop > 0) {
      state.hitstop -= dt;
      return events;
    }
    state.timer -= dt;
    for (const f of fighters) f.meter = Math.min(FIGHTER.maxMeter, f.meter + FIGHTER.meterPerSecond * dt);

    for (let i = 0; i < 2; i += 1) {
      const me = fighters[i];
      const foe = fighters[1 - i];
      events |= updateFighter(me, foe, inputs[i], dt);
      applyGravity(me, dt);
      clampArena(me);
    }
    separateFighters();
    events |= updateProjectiles(dt);

    // A fighter who just got hit hard enough drops; the KO check lives in landBlow,
    // here we only watch the timer and the KO flag it sets.
    for (let i = 0; i < 2; i += 1) {
      if (fighters[i].state === 'ko' && state.phase === 'fight') {
        events |= endRound(1 - i, 'ko');
        events |= EVENT_KO;
        break;
      }
    }
    if (state.phase === 'fight' && state.timer <= 0) {
      state.timer = 0;
      const [a, b] = fighters;
      const winner = a.health === b.health ? -1 : a.health > b.health ? 0 : 1;
      if (winner < 0) {
        // A drawn round is replayed: nobody scores, the banner says so.
        state.phase = 'roundEnd';
        state.phaseT = 0;
        state.banner = 'DRAW!';
        state.roundWinner = -1;
        state.koReason = 'time';
        events |= EVENT_ROUND;
      } else {
        events |= endRound(winner, 'time');
      }
    }
    // Show the FIGHT! banner briefly, then clear it.
    if (state.banner === 'FIGHT!' && state.phaseT > 0.7) state.banner = '';
    if (state.phase === 'fight') state.phaseT += dt;
    return events;
  }

  reset();
  return { state, reset, step, idle };
}
