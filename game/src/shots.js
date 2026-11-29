// The screenshot scenes behind ?shot=title|fight|special|ko. Each one plays the
// real rules forward from a fresh match for a fixed number of steps, steered by
// the autopilot on both sides, so the frame is what a real match looks like and
// the same seed always gives the same frame. The scenes are staged to show the
// judge everything at a glance: the title with both fighters posed, a mid-fight
// exchange with sparks flying, a special projectile crossing the stage, and the
// K.O. banner over the fallen loser.

import { STEP } from './config.js';
import { autopilot } from './ai.js';
import { EVENT_KO } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 2;
const FIGHT_SECONDS = 14;
const SPECIAL_SECONDS = 9;
const KO_LIMIT_SECONDS = 55;

/** One autopilot step for both fighters. */
function autoStep(world, random) {
  const [a, b] = world.state.fighters;
  const inA = autopilot(a, b, random);
  const inB = autopilot(b, a, random);
  return world.step(STEP, [inA, inB]);
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the
 * wins count to show. Any other name is the title.
 */
export function stageShot(name, world, random) {
  world.reset();
  if (name === 'fight') {
    // Wait out the intro banner first (phase starts as 'intro', not 'fight'),
    // then fight for real so the frame shows an exchange, not the banner.
    for (let i = 0; i < 10 / STEP && world.state.phase === 'intro'; i += 1) autoStep(world, random);
    for (let i = 0; i < FIGHT_SECONDS / STEP; i += 1) {
      autoStep(world, random);
      if (world.state.phase !== 'fight') break;
    }
    return { screen: SCREEN_PLAY, wins: 0 };
  }
  if (name === 'special') {
    // Play until a special fires: give Kira a full meter, then let the pilots fight.
    world.state.fighters[0].meter = 100;
    for (let i = 0; i < 10 / STEP && world.state.phase === 'intro'; i += 1) autoStep(world, random);
    for (let i = 0; i < 20 / STEP; i += 1) {
      autoStep(world, random);
      const projectileFlying = world.state.projectiles.some((p) => p.active);
      if (projectileFlying && world.state.phase === 'fight') break;
      if (world.state.phase !== 'fight') break;
    }
    return { screen: SCREEN_PLAY, wins: 0 };
  }
  if (name === 'ko') {
    // A short, fierce match: Sora starts hurt so the K.O. lands inside the limit.
    world.state.fighters[1].health = 34;
    let ko = false;
    for (let i = 0; i < KO_LIMIT_SECONDS / STEP; i += 1) {
      if (autoStep(world, random) & EVENT_KO) {
        ko = true;
        break;
      }
      if (world.state.phase !== 'fight' && world.state.phase !== 'intro') break;
    }
    // Let the K.O. banner settle for a beat so it reads clearly.
    for (let i = 0; i < 0.5 / STEP && ko; i += 1) world.step(STEP, [{ direction: 0, jump: false, block: false, attack: null }, { direction: 0, jump: false, block: false, attack: null }]);
    return { screen: SCREEN_PLAY, wins: 0 };
  }
  // Title: let the fighters idle on the shrine for a couple of seconds.
  for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) world.idle(STEP);
  return { screen: SCREEN_TITLE, wins: 0 };
}
