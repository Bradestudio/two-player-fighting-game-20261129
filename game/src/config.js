// Ember Clash: every tuning number and colour in one place. The arena is a fixed
// 1280x720 logical stage; the renderer scales it to the window, so no rule below
// depends on the screen size. All art is drawn in code — no image or font files.

export const FIELD = { width: 1280, height: 720, groundY: 612 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A round lasts this long; the healthier fighter wins when it runs out. */
export const ROUND_TIME = 60;
/** Rounds a fighter must win to take the match (best of 3). */
export const ROUNDS_TO_WIN = 2;
/** Seconds the "ROUND 1 / FIGHT!" banner shows before blows can land. */
export const INTRO_TIME = 1.6;
/** Seconds the "K.O.!" banner lingers before the next round or the winner panel. */
export const KO_TIME = 2.4;

export const FIGHTER = {
  width: 64,
  height: 150,
  walkSpeed: 300,
  jumpSpeed: 780,
  gravity: 2200,
  maxHealth: 100,
  maxMeter: 100,
  /** Meter gained when your blow lands, when you block one, and per second of fighting. */
  meterOnHit: 14,
  meterOnBlock: 6,
  meterPerSecond: 2,
  /** Seconds of mercy after a knockdown before the loser can be hit again. */
  downTime: 1.1,
};

/** Move data: reach in pixels from the fighter's chest, damage, startup / active /
// recovery in seconds, hitstun, blockstun and knockback. Jab is quick and short,
// the kick reaches further and hurts more but recovers slowly, the special fires a
// projectile across the whole stage and costs half a meter bar. */
export const MOVES = {
  jab: { name: 'Ember Jab', range: 92, damage: 5, startup: 0.08, active: 0.06, recover: 0.16, hitstun: 0.34, blockstun: 0.2, knockback: 60, meterCost: 0 },
  kick: { name: 'Tail Sweep', range: 138, damage: 9, startup: 0.16, active: 0.08, recover: 0.3, hitstun: 0.5, blockstun: 0.3, knockback: 170, meterCost: 0 },
  special: { name: 'Foxfire Bolt', range: 9999, damage: 12, startup: 0.22, active: 0.05, recover: 0.42, hitstun: 0.55, blockstun: 0.32, knockback: 220, meterCost: 50 },
};

export const PROJECTILE = { speed: 640, width: 44, height: 30, life: 1.4 };

export const PALETTE = {
  skyTop: '#2b1b4d',
  skyMid: '#7a2d5e',
  skyLow: '#e2703a',
  sun: '#ffd97a',
  sunGlow: '#ff9d45',
  mountainFar: '#4a2a63',
  mountainNear: '#33204e',
  cloud: '#f7c9a8',
  platformTop: '#8a6b4f',
  platformSide: '#5d4128',
  platformEdge: '#c9a06a',
  pillar: '#6e5236',
  bannerRed: '#c23b2e',
  bannerTeal: '#1f8a8a',
  torchFlame: '#ffb347',
  text: '#fff6e8',
  muted: '#d8c3a5',
  panel: '#241a33',
  panelEdge: '#ffb347',
  ko: '#ff5340',
  gold: '#ffd24a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the match wins are kept between visits (this browser only). */
export const BEST_KEY = 'ember-clash.wins';
