// Keyboard and mouse input for two players sharing one screen. Held keys steer and
// block; attack keys are one-shot presses queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice. The
// mouse starts and restarts the match, and clicking a side of the arena throws that
// side's jab, so the game is playable with keyboard and mouse as the bounty asks.
//
// Player 1 — Kira: A/D move, W jump, S block, F jab, G kick, H special.
// Player 2 — Sora: Arrow keys move/jump/block, Comma jab, Period kick, Slash special.

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;

export const P1_JAB = 1;
export const P1_KICK = 2;
export const P1_SPECIAL = 4;
export const P2_JAB = 8;
export const P2_KICK = 16;
export const P2_SPECIAL = 32;

const P1_LEFT = new Set(['KeyA']);
const P1_RIGHT = new Set(['KeyD']);
const P1_JUMP = new Set(['KeyW']);
const P1_BLOCK = new Set(['KeyS']);
const P1_ATTACKS = new Map([['KeyF', P1_JAB], ['KeyG', P1_KICK], ['KeyH', P1_SPECIAL]]);
const P2_LEFT = new Set(['ArrowLeft']);
const P2_RIGHT = new Set(['ArrowRight']);
const P2_JUMP = new Set(['ArrowUp']);
const P2_BLOCK = new Set(['ArrowDown']);
const P2_ATTACKS = new Map([['Comma', P2_JAB], ['Period', P2_KICK], ['Slash', P2_SPECIAL]]);
const CONFIRM = new Set(['Space', 'Enter']);
const RESTART = new Set(['KeyR']);

export function createInput(canvas, onUnlock) {
  const held = { p1Left: false, p1Right: false, p1Jump: false, p1Block: false, p2Left: false, p2Right: false, p2Jump: false, p2Block: false };
  let actions = 0;
  let attacks = 0;
  /** The last time (performance.now) each side pressed any key, for the AI takeover. */
  const lastHuman = { p1: 0, p2: 0 };

  function markHuman(side) {
    lastHuman[side] = performance.now();
  }

  window.addEventListener('keydown', (event) => {
    onUnlock();
    if (P1_LEFT.has(event.code)) { held.p1Left = true; markHuman('p1'); }
    else if (P1_RIGHT.has(event.code)) { held.p1Right = true; markHuman('p1'); }
    else if (P1_JUMP.has(event.code)) { held.p1Jump = true; markHuman('p1'); }
    else if (P1_BLOCK.has(event.code)) { held.p1Block = true; markHuman('p1'); }
    else if (P1_ATTACKS.has(event.code)) { if (!event.repeat) { attacks |= P1_ATTACKS.get(event.code); markHuman('p1'); } }
    else if (P2_LEFT.has(event.code)) { held.p2Left = true; markHuman('p2'); }
    else if (P2_RIGHT.has(event.code)) { held.p2Right = true; markHuman('p2'); }
    else if (P2_JUMP.has(event.code)) { held.p2Jump = true; markHuman('p2'); }
    else if (P2_BLOCK.has(event.code)) { held.p2Block = true; markHuman('p2'); }
    else if (P2_ATTACKS.has(event.code)) { if (!event.repeat) { attacks |= P2_ATTACKS.get(event.code); markHuman('p2'); } }
    else if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (RESTART.has(event.code)) { if (!event.repeat) actions |= ACTION_RESTART; }
    else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (P1_LEFT.has(event.code)) held.p1Left = false;
    else if (P1_RIGHT.has(event.code)) held.p1Right = false;
    else if (P1_JUMP.has(event.code)) held.p1Jump = false;
    else if (P1_BLOCK.has(event.code)) held.p1Block = false;
    else if (P2_LEFT.has(event.code)) held.p2Left = false;
    else if (P2_RIGHT.has(event.code)) held.p2Right = false;
    else if (P2_JUMP.has(event.code)) held.p2Jump = false;
    else if (P2_BLOCK.has(event.code)) held.p2Block = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything.
  window.addEventListener('blur', () => {
    for (const key of Object.keys(held)) held[key] = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    onUnlock();
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    // Clicking a side throws that side's jab; a click anywhere also confirms panels.
    if (x < 0.5) { attacks |= P1_JAB; markHuman('p1'); } else { attacks |= P2_JAB; markHuman('p2'); }
    actions |= ACTION_CONFIRM;
  });

  return {
    held,
    lastHuman,
    /** -1 left, 1 right, 0 still, per side. */
    direction(side) {
      if (side === 0) return (held.p1Right ? 1 : 0) - (held.p1Left ? 1 : 0);
      return (held.p2Right ? 1 : 0) - (held.p2Left ? 1 : 0);
    },
    jumpHeld(side) {
      return side === 0 ? held.p1Jump : held.p2Jump;
    },
    blockHeld(side) {
      return side === 0 ? held.p1Block : held.p2Block;
    },
    /** The attack presses since the last call, as P1_/P2_ flags. */
    takeAttacks() {
      const taken = attacks;
      attacks = 0;
      return taken;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
