// Boot and the one loop: input is read every frame, the match advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: title, play, paused
// and match over. A side whose human has not touched a key for a while is driven
// by the autopilot, so the game is always alive with one player or two.
//
// ?seed=N fixes the match. ?shot=title|fight|special|ko (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOCK, EVENT_HEAVY_HIT, EVENT_HIT, EVENT_JUMP, EVENT_KO, EVENT_MATCH, EVENT_ROUND, EVENT_SPECIAL } from './world.js';
import { ACTION_CONFIRM, ACTION_RESTART, createInput, P1_JAB, P1_KICK, P1_SPECIAL, P2_JAB, P2_KICK, P2_SPECIAL } from './input.js';
import { autopilot } from './ai.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** Seconds of keyboard silence before the autopilot takes a side over. */
const AI_TAKEOVER_SECONDS = 6;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);
const audio = createAudio();

function readWins() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveWins(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the wins then last this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world, random);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.wins);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, () => audio.unlock());
  let screen = SCREEN_TITLE;
  let wins = readWins();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and each blow.
  function announce(message) {
    status.textContent = message;
  }

  /** Build one side's step input: the human's keys, or the autopilot when idle.
   * `attacks` is the frame's one-shot presses, taken once by the caller. */
  function sideInput(side, now, attacks) {
    const idleFor = (now - input.lastHuman[side === 0 ? 'p1' : 'p2']) / 1000;
    const me = world.state.fighters[side];
    const foe = world.state.fighters[1 - side];
    if (idleFor > AI_TAKEOVER_SECONDS || input.lastHuman[side === 0 ? 'p1' : 'p2'] === 0) {
      return autopilot(me, foe, random);
    }
    const bit = side === 0 ? { jab: P1_JAB, kick: P1_KICK, special: P1_SPECIAL } : { jab: P2_JAB, kick: P2_KICK, special: P2_SPECIAL };
    let attack = null;
    if (attacks & bit.jab) attack = 'jab';
    else if (attacks & bit.kick) attack = 'kick';
    else if (attacks & bit.special) attack = 'special';
    return {
      direction: input.direction(side),
      jump: input.jumpHeld(side),
      block: input.blockHeld(side),
      attack,
    };
  }

  function startMatch() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Fight! Kira the Ember Fox against Sora the Storm Heron.');
  }

  function endMatch() {
    screen = SCREEN_OVER;
    if (world.state.winner >= 0) {
      wins += world.state.winner === 0 ? 1 : 0;
      saveWins(wins);
    }
    const winner = world.state.winner >= 0 ? world.state.fighters[world.state.winner].def.name : 'Nobody';
    announce(`${winner} wins the match. Press R or click to fight again.`);
  }

  function handleActions(now) {
    const actions = input.takeActions();
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER)) {
      startMatch();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) startMatch();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_OVER) startMatch();
    else if (actions & ACTION_CONFIRM && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
  }

  function playSounds(events) {
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_HEAVY_HIT) audio.heavyHit();
    if (events & EVENT_BLOCK) audio.block();
    if (events & EVENT_SPECIAL) audio.special();
    if (events & EVENT_JUMP) audio.jump();
    if (events & EVENT_KO) audio.ko();
    if (events & EVENT_ROUND) audio.round();
    if (events & EVENT_MATCH) audio.win();
  }

  function step(now) {
    if (screen === SCREEN_TITLE) {
      // The title is a living backdrop, not a match: clouds drift and torches
      // flicker, but the timer never runs and nobody can be hit.
      world.idle(STEP);
      return;
    }
    const attacks = input.takeAttacks();
    const inputs = [sideInput(0, now, attacks), sideInput(1, now, attacks)];
    const events = world.step(STEP, inputs);
    playSounds(events);
    if (events & EVENT_KO) announce('K.O.! One fighter is down.');
    if (world.state.phase === 'matchEnd' && screen === SCREEN_PLAY) endMatch();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions(now);
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(now);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, wins);
  }

  // Leaving the tab pauses a running match rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });
  // P pauses; Space/Enter starts. The loop's handleActions covers confirm/restart.
  window.addEventListener('keydown', (event) => {
    if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
  });

  announce('Ember Clash. Press Space or click to fight.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
