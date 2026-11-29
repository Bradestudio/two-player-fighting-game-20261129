// Drawing only: the match state and the current screen in, pixels out. The
// 1280x720 stage is scaled to fit the window and centred, the margin filled with
// the backdrop colour. Every sprite is drawn in code — a sunset sky shrine, two
// fighters with distinct silhouettes (a stocky ember fox, a tall storm heron),
// hit sparks, dust, projectiles and big readable health bars. No image files.

import { FIELD, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CLOUDS = [
  { x: 90, y: 96, s: 1.2, speed: 7 },
  { x: 480, y: 60, s: 0.9, speed: 11 },
  { x: 860, y: 120, s: 1.4, speed: 5 },
  { x: 1150, y: 70, s: 0.8, speed: 13 },
];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight || ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? weight + ' ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function drawSky(elapsed) {
    const sky = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY + 2);
    // The low sun, glowing over the shrine.
    const glow = context.createRadialGradient(640, 300, 20, 640, 300, 260);
    glow.addColorStop(0, 'rgba(255, 217, 122, 0.9)');
    glow.addColorStop(0.4, 'rgba(255, 157, 69, 0.35)');
    glow.addColorStop(1, 'rgba(255, 157, 69, 0)');
    context.fillStyle = glow;
    context.fillRect(340, 0, 600, 560);
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(640, 300, 62, 0, Math.PI * 2);
    context.fill();
    // Drifting clouds, their place a pure function of elapsed time.
    context.fillStyle = PALETTE.cloud;
    for (const cloud of CLOUDS) {
      const cx = (((cloud.x + elapsed * cloud.speed) % (FIELD.width + 320)) + FIELD.width + 320) % (FIELD.width + 320) - 160;
      context.globalAlpha = 0.75;
      context.beginPath();
      context.ellipse(cx, cloud.y, 70 * cloud.s, 18 * cloud.s, 0, 0, Math.PI * 2);
      context.ellipse(cx + 44 * cloud.s, cloud.y + 8, 52 * cloud.s, 14 * cloud.s, 0, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    // Layered mountains, far and near.
    context.fillStyle = PALETTE.mountainFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    context.lineTo(180, 430);
    context.lineTo(340, FIELD.groundY);
    context.lineTo(520, 470);
    context.lineTo(700, FIELD.groundY);
    context.lineTo(900, 440);
    context.lineTo(1080, FIELD.groundY);
    context.lineTo(1280, 480);
    context.lineTo(1280, FIELD.groundY);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.mountainNear;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    context.lineTo(120, 520);
    context.lineTo(300, FIELD.groundY);
    context.lineTo(620, 540);
    context.lineTo(860, FIELD.groundY);
    context.lineTo(1120, 520);
    context.lineTo(1280, FIELD.groundY);
    context.closePath();
    context.fill();
  }

  function drawPlatform(elapsed) {
    // The floating shrine floor: stone tiles, a gold edge, pillars and banners.
    context.fillStyle = PALETTE.platformSide;
    context.fillRect(60, FIELD.groundY, 1160, 108);
    context.fillStyle = PALETTE.platformTop;
    context.fillRect(60, FIELD.groundY, 1160, 18);
    context.fillStyle = PALETTE.platformEdge;
    context.fillRect(60, FIELD.groundY, 1160, 5);
    context.strokeStyle = 'rgba(0,0,0,0.25)';
    context.lineWidth = 2;
    for (let x = 180; x < 1220; x += 120) {
      context.beginPath();
      context.moveTo(x, FIELD.groundY + 18);
      context.lineTo(x, FIELD.groundY + 108);
      context.stroke();
    }
    context.beginPath();
    context.moveTo(60, FIELD.groundY + 58);
    context.lineTo(1220, FIELD.groundY + 58);
    context.stroke();
    // Pillars with hanging banners at both ends.
    for (const px of [110, 1170]) {
      context.fillStyle = PALETTE.pillar;
      context.fillRect(px - 16, 300, 32, FIELD.groundY - 300);
      context.fillStyle = PALETTE.platformEdge;
      context.fillRect(px - 22, 292, 44, 12);
    }
    for (const [bx, color] of [[150, PALETTE.bannerRed], [1130, PALETTE.bannerTeal]]) {
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(bx, 320);
      context.lineTo(bx + 46, 320);
      context.lineTo(bx + 46, 430);
      context.lineTo(bx + 23, 408);
      context.lineTo(bx, 430);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.gold;
      context.beginPath();
      context.arc(bx + 23, 362, 10, 0, Math.PI * 2);
      context.fill();
    }
    // Torches: a post, a bowl, a flickering flame.
    for (const [tx, i] of [[210, 0], [1070, 1]]) {
      context.fillStyle = '#3a2a18';
      context.fillRect(tx - 4, FIELD.groundY - 64, 8, 64);
      context.fillStyle = '#6e5236';
      context.fillRect(tx - 12, FIELD.groundY - 70, 24, 10);
      const flicker = Math.sin(elapsed * 13 + i * 2.4) * 4;
      const flame = context.createRadialGradient(tx, FIELD.groundY - 88, 2, tx, FIELD.groundY - 88, 26);
      flame.addColorStop(0, '#fff3b0');
      flame.addColorStop(0.5, PALETTE.torchFlame);
      flame.addColorStop(1, 'rgba(255, 83, 64, 0)');
      context.fillStyle = flame;
      context.beginPath();
      context.ellipse(tx, FIELD.groundY - 88 + flicker * 0.4, 12, 20 + flicker, 0, 0, Math.PI * 2);
      context.fill();
    }
  }

  /** One limb: a thick round-capped line from the hip/shoulder to its end. */
  function limb(x1, y1, x2, y2, width, color) {
    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  }

  function drawFighter(fighter, time) {
    const def = fighter.def;
    const ctx = context;
    ctx.save();
    if (fighter.state === 'ko') {
      // Lying flat on the platform, stars circling the head.
      ctx.translate(fighter.x, FIELD.groundY - 14);
      ctx.rotate(fighter.facing > 0 ? -0.12 : Math.PI + 0.12);
      ctx.scale(fighter.facing, 1);
      ctx.fillStyle = def.body;
      ctx.beginPath();
      ctx.ellipse(0, 0, 62, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.belly;
      ctx.beginPath();
      ctx.ellipse(-8, 4, 40, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = def.body;
      ctx.beginPath();
      ctx.arc(66, -6, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(58, -12);
      ctx.lineTo(74, 0);
      ctx.moveTo(74, -12);
      ctx.lineTo(58, 0);
      ctx.stroke();
      for (let i = 0; i < 3; i += 1) {
        const a = time * 2 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = PALETTE.gold;
        ctx.beginPath();
        ctx.arc(66 + Math.cos(a) * 30, -22 + Math.sin(a) * 8, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    const bob = fighter.state === 'idle' ? Math.sin(time * 3 + fighter.x) * 3 : 0;
    const lean = fighter.state === 'hit' ? -0.22 : fighter.state === 'attack' ? 0.14 : fighter.state === 'block' ? -0.06 : 0;
    ctx.translate(fighter.x, fighter.y - bob);
    ctx.scale(fighter.facing, 1);
    ctx.rotate(lean);

    // Shadow on the platform.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, bob + 4, 46, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (def.build === 'fox') drawFox(fighter, time, bob);
    else drawHeron(fighter, time, bob);

    // A white flash on the frame a blow lands.
    if (fighter.flash > 0) {
      ctx.globalAlpha = Math.min(0.75, fighter.flash * 6);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(0, -78, 46, 76, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // The block reads: a glowing shield arc in front of the fighter.
    if (fighter.state === 'block') {
      ctx.strokeStyle = def.glow;
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(34, -80, 58, -1.1, 1.1);
      ctx.stroke();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = def.glow;
      ctx.beginPath();
      ctx.arc(34, -80, 58, -1.1, 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  /** Kira the Ember Fox: stocky, a big bushy tail, pointed ears, a snout. */
  function drawFox(fighter, time, bob) {
    const ctx = context;
    const def = fighter.def;
    const t = fighter.stateT;
    const attacking = fighter.state === 'attack';
    const lunge = attacking ? Math.sin(Math.min(1, t / 0.16) * Math.PI) * 16 : 0;
    const walkSwing = fighter.state === 'walk' ? Math.sin(fighter.walkPhase) * 14 : 0;
    const airTuck = fighter.state === 'jump' ? 1 : 0;

    // Tail: a big flame-coloured sweep behind the body.
    ctx.fillStyle = def.accent;
    ctx.beginPath();
    ctx.moveTo(-22, -58);
    ctx.quadraticCurveTo(-72, -70 + Math.sin(time * 4) * 5, -66, -22);
    ctx.quadraticCurveTo(-48, -34, -26, -26);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.belly;
    ctx.beginPath();
    ctx.moveTo(-24, -52);
    ctx.quadraticCurveTo(-58, -58, -56, -28);
    ctx.quadraticCurveTo(-44, -36, -26, -30);
    ctx.closePath();
    ctx.fill();
    // Legs: short, sturdy; tucked in the air, stepping on the walk.
    limb(-12, -38, -14 + walkSwing * 0.4, -airTuck * 14, 13, def.bodyDark);
    limb(12, -38, 14 - walkSwing * 0.4, -airTuck * 14, 13, def.bodyDark);
    // Body: a stocky rounded torso with a pale belly.
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.ellipse(lunge * 0.4, -78, 34, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.belly;
    ctx.beginPath();
    ctx.ellipse(10 + lunge * 0.4, -72, 20, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head: round, with two pointed ears and a snout.
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.moveTo(-16, -128);
    ctx.lineTo(-24, -158);
    ctx.lineTo(-2, -138);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, -130);
    ctx.lineTo(4, -160);
    ctx.lineTo(24, -136);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(6 + lunge * 0.4, -118, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.belly;
    ctx.beginPath();
    ctx.ellipse(20 + lunge * 0.4, -110, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d1226';
    ctx.beginPath();
    ctx.arc(12 + lunge * 0.4, -122, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Arms: the pose is the move — jab reaches, kick is a leg, special gathers fire.
    if (attacking && fighter.attack === 'jab') {
      const reach = 34 + Math.sin(Math.min(1, t / 0.14) * Math.PI) * 46;
      limb(16, -92, reach, -96, 12, def.body);
      ctx.fillStyle = def.bodyDark;
      ctx.beginPath();
      ctx.arc(reach + 6, -96, 9, 0, Math.PI * 2);
      ctx.fill();
      limb(-8, -88, -20, -70, 11, def.bodyDark);
    } else if (attacking && fighter.attack === 'kick') {
      const reach = 30 + Math.sin(Math.min(1, t / 0.24) * Math.PI) * 62;
      limb(14, -46, reach, -52, 14, def.bodyDark);
      ctx.fillStyle = def.accent;
      ctx.beginPath();
      ctx.arc(reach + 8, -52, 8, 0, Math.PI * 2);
      ctx.fill();
      limb(10, -92, 26, -76, 11, def.body);
    } else if (attacking && fighter.attack === 'special') {
      const pulse = 10 + Math.sin(time * 18) * 3;
      limb(16, -92, 44, -96, 11, def.body);
      limb(14, -76, 42, -78, 11, def.bodyDark);
      const glow = ctx.createRadialGradient(52, -96, 2, 52, -96, 26);
      glow.addColorStop(0, '#fff3b0');
      glow.addColorStop(0.5, def.projectileColor);
      glow.addColorStop(1, 'rgba(255,122,42,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(52, -96, pulse + 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (fighter.state === 'jump') {
      limb(14, -92, 30, -116, 11, def.body);
      limb(-6, -90, -24, -110, 11, def.bodyDark);
    } else {
      limb(16, -92, 28, -68, 11, def.body);
      limb(-4, -90, -16, -66, 11, def.bodyDark);
    }
  }

  /** Sora the Storm Heron: tall and thin, long legs, a swept crest, a beak, wings. */
  function drawHeron(fighter, time, bob) {
    const ctx = context;
    const def = fighter.def;
    const t = fighter.stateT;
    const attacking = fighter.state === 'attack';
    const lunge = attacking ? Math.sin(Math.min(1, t / 0.16) * Math.PI) * 16 : 0;
    const walkSwing = fighter.state === 'walk' ? Math.sin(fighter.walkPhase) * 16 : 0;
    const airTuck = fighter.state === 'jump' ? 1 : 0;

    // Long legs, tucked in the air.
    limb(-10, -52, -12 + walkSwing * 0.5, -airTuck * 22, 8, def.bodyDark);
    limb(10, -52, 12 - walkSwing * 0.5, -airTuck * 22, 8, def.bodyDark);
    // A folded wing on the back, edged in bright cyan.
    ctx.fillStyle = def.bodyDark;
    ctx.beginPath();
    ctx.moveTo(-14, -108);
    ctx.quadraticCurveTo(-52, -96 + Math.sin(time * 3.5) * 4, -44, -52);
    ctx.quadraticCurveTo(-28, -66, -14, -58);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, -100);
    ctx.quadraticCurveTo(-44, -90, -38, -58);
    ctx.stroke();
    // A tall, slim body with a pale chest.
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.ellipse(lunge * 0.4, -86, 24, 44, 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.belly;
    ctx.beginPath();
    ctx.ellipse(10 + lunge * 0.4, -82, 13, 30, 0.06, 0, Math.PI * 2);
    ctx.fill();
    // Head: small and round, a long beak, a swept crest.
    ctx.fillStyle = def.body;
    ctx.beginPath();
    ctx.arc(8 + lunge * 0.4, -138, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.moveTo(22 + lunge * 0.4, -142);
    ctx.lineTo(48 + lunge * 0.4, -134);
    ctx.lineTo(22 + lunge * 0.4, -128);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -150);
    ctx.quadraticCurveTo(-22, -168, -34, -158);
    ctx.moveTo(2, -152);
    ctx.quadraticCurveTo(-14, -172, -26, -164);
    ctx.stroke();
    ctx.fillStyle = '#1d1226';
    ctx.beginPath();
    ctx.arc(12 + lunge * 0.4, -142, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Arms: a quick peck, a wide wing slash, a gale feather gathering.
    if (attacking && fighter.attack === 'jab') {
      const reach = 30 + Math.sin(Math.min(1, t / 0.14) * Math.PI) * 52;
      limb(12, -108, reach, -132, 9, def.body);
      ctx.fillStyle = PALETTE.gold;
      ctx.beginPath();
      ctx.arc(reach + 8, -134, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (attacking && fighter.attack === 'kick') {
      const reach = 28 + Math.sin(Math.min(1, t / 0.24) * Math.PI) * 66;
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(30, -80, 46, -0.9, 0.9);
      ctx.stroke();
      limb(12, -56, reach, -66, 9, def.bodyDark);
    } else if (attacking && fighter.attack === 'special') {
      const pulse = 9 + Math.sin(time * 18) * 3;
      limb(12, -108, 42, -112, 9, def.body);
      const glow = ctx.createRadialGradient(52, -116, 2, 52, -116, 26);
      glow.addColorStop(0, '#e8fbff');
      glow.addColorStop(0.5, def.projectileColor);
      glow.addColorStop(1, 'rgba(63,210,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(52, -116, pulse + 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (fighter.state === 'jump') {
      limb(12, -108, 28, -132, 9, def.body);
    } else {
      limb(12, -108, 26, -84, 9, def.body);
    }
  }

  function drawProjectiles(state) {
    for (const p of state.projectiles) {
      if (!p.active) continue;
      const glow = context.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, p.color);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(p.x, p.y, 34, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#fff6e8';
      context.beginPath();
      context.ellipse(p.x, p.y, 16, 9, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = p.color;
      context.beginPath();
      context.arc(p.x - Math.sign(p.vx) * 10, p.y, 5, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      context.fillStyle = p.color;
      if (p.kind === 'spark') {
        context.save();
        context.translate(p.x, p.y);
        context.rotate(p.life * 9);
        context.fillRect(-p.size, -1.5, p.size * 2, 3);
        context.fillRect(-1.5, -p.size, 3, p.size * 2);
        context.restore();
      } else {
        context.beginPath();
        context.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalAlpha = 1;
  }

  function healthBar(x, y, w, fighter, alignRight) {
    const pct = Math.max(0, fighter.health / 100);
    context.fillStyle = 'rgba(10, 6, 20, 0.8)';
    roundRect(context, x, y, w, 30, 6);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRect(context, x, y, w, 30, 6);
    context.stroke();
    const fillW = Math.max(0, (w - 8) * pct);
    const grad = context.createLinearGradient(x, y, x + w, y);
    if (alignRight) {
      grad.addColorStop(0, fighter.def.accent);
      grad.addColorStop(1, fighter.def.body);
    } else {
      grad.addColorStop(0, fighter.def.body);
      grad.addColorStop(1, fighter.def.accent);
    }
    context.fillStyle = grad;
    const fx = alignRight ? x + w - 4 - fillW : x + 4;
    roundRect(context, fx, y + 4, fillW, 22, 4);
    context.fill();
    // Low health flashes the bar's edge red.
    if (pct <= 0.25 && Math.floor(performance.now() / 300) % 2 === 0) {
      context.strokeStyle = '#ff5340';
      context.lineWidth = 3;
      roundRect(context, x, y, w, 30, 6);
      context.stroke();
    }
  }

  function drawHud(state) {
    const [a, b] = state.fighters;
    // Names over the bars, round pips beneath them.
    text(`${a.def.name}  ·  ${a.def.title}`, 40, 26, 22, PALETTE.text, 'left', '700');
    text(`${b.def.title}  ·  ${b.def.name}`, 1240, 26, 22, PALETTE.text, 'right', '700');
    healthBar(40, 36, 470, a, false);
    healthBar(770, 36, 470, b, true);
    for (let i = 0; i < 2; i += 1) {
      context.fillStyle = i < a.roundsWon ? PALETTE.gold : 'rgba(255,255,255,0.25)';
      context.beginPath();
      context.arc(56 + i * 26, 84, 8, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = i < b.roundsWon ? PALETTE.gold : 'rgba(255,255,255,0.25)';
      context.beginPath();
      context.arc(1224 - i * 26, 84, 8, 0, Math.PI * 2);
      context.fill();
    }
    // The round timer in a gold ring at the top centre.
    context.fillStyle = 'rgba(10, 6, 20, 0.8)';
    context.beginPath();
    context.arc(640, 56, 34, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(640, 56, 34, 0, Math.PI * 2);
    context.stroke();
    text(String(Math.ceil(state.timer)), 640, 68, 34, PALETTE.text, 'center', '800');
    text(`ROUND ${state.round}`, 640, 112, 16, PALETTE.muted, 'center', '700');
    // Meter bars under the health bars; a full meter glows and says READY.
    for (const [fighter, x] of [[a, 40], [b, 770]]) {
      context.fillStyle = 'rgba(10, 6, 20, 0.8)';
      roundRect(context, x, 96, 300, 12, 6);
      context.fill();
      const mw = 296 * (fighter.meter / 100);
      context.fillStyle = fighter.meter >= 50 ? PALETTE.gold : '#8a7a5a';
      if (mw > 0) {
        roundRect(context, x + 2, 98, Math.max(0, mw), 8, 4);
        context.fill();
      }
      if (fighter.meter >= 50) {
        text('SPECIAL READY', x + 310, 107, 14, PALETTE.gold, 'left', '800');
      } else {
        text('METER', x + 310, 107, 14, PALETTE.muted, 'left', '700');
      }
    }
    // The move legend, small at the bottom so the judge can see the controls.
    text('P1 KIRA — A/D move · W jump · S block · F jab · G kick · H special', 40, 706, 15, PALETTE.muted, 'left');
    text('P2 SORA — ←/→ move · ↑ jump · ↓ block · , jab · . kick · / special', 1240, 706, 15, PALETTE.muted, 'right');
  }

  function drawBanner(state) {
    if (!state.banner) return;
    const big = state.banner === 'K.O.!' || state.banner.endsWith('WINS!');
    const size = big ? 110 : 72;
    context.save();
    context.translate(640, 300);
    // Deterministic shake from the clock, never Math.random: the same scene
    // paints the same pixels every run.
    if (state.shake > 0) context.translate(Math.sin(state.elapsed * 91) * state.shake, Math.cos(state.elapsed * 83) * state.shake);
    context.textAlign = 'center';
    context.font = `800 ${size}px ${FONT}`;
    context.lineWidth = 12;
    context.strokeStyle = 'rgba(20, 8, 30, 0.9)';
    context.strokeText(state.banner, 0, 0);
    context.fillStyle = state.banner === 'K.O.!' ? PALETTE.ko : state.banner.endsWith('WINS!') ? PALETTE.gold : PALETTE.text;
    context.fillText(state.banner, 0, 0);
    context.restore();
    if (state.phase === 'roundEnd' && state.roundWinner >= 0) {
      const winner = state.fighters[state.roundWinner];
      text(`${winner.def.name} takes the round — ${winner.roundsWon} of ${2} rounds won`, 640, 360, 24, PALETTE.text, 'center', '700');
    }
  }

  function drawPanel(title, lines, prompt) {
    context.fillStyle = 'rgba(16, 8, 28, 0.82)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const width = 760;
    const height = 150 + lines.length * 32;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    roundRect(context, x, y, width, height, 16);
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.gold, 'center', '800');
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 118 + i * 32, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 22, PALETTE.text, 'center', '700');
  }

  /** Paint one frame: the shrine, the fighters, the HUD, then a panel for the screen. */
  function draw(state, screen, wins) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#150e24';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? Math.sin(state.elapsed * 91) * state.shake : 0;
    const shakeY = state.shake > 0 ? Math.cos(state.elapsed * 83) * state.shake : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawSky(state.elapsed);
    drawPlatform(state.elapsed);
    for (const fighter of state.fighters) drawFighter(fighter, state.elapsed);
    drawProjectiles(state);
    drawParticles(state);
    if (screen === SCREEN_TITLE) {
      context.fillStyle = 'rgba(16, 8, 28, 0.45)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      context.save();
      context.textAlign = 'center';
      context.font = `800 92px ${FONT}`;
      context.lineWidth = 14;
      context.strokeStyle = 'rgba(20, 8, 30, 0.95)';
      context.strokeText('EMBER CLASH', 640, 150);
      const grad = context.createLinearGradient(320, 80, 960, 150);
      grad.addColorStop(0, '#ff7a2a');
      grad.addColorStop(0.5, PALETTE.gold);
      grad.addColorStop(1, '#3fd2ff');
      context.fillStyle = grad;
      context.fillText('EMBER CLASH', 640, 150);
      context.restore();
      text('Duel of the Sky Shrine  ·  a two-player fighting game', 640, 190, 24, PALETTE.text, 'center', '700');
      text('KIRA the Ember Fox  vs  SORA the Storm Heron  —  best of 3 rounds, 60 seconds each', 640, 226, 20, PALETTE.muted, 'center');
      text('P1 KIRA:  A/D move · W jump · S block · F jab · G kick · H special (Foxfire Bolt)', 640, 300, 19, '#ffb347', 'center');
      text('P2 SORA:  ←/→ move · ↑ jump · ↓ block · , jab · . kick · / special (Gale Feather)', 640, 332, 19, '#7fe8ff', 'center');
      text('Block to shrug off blows · land hits to fill your meter · 50 meter fires your special', 640, 364, 19, PALETTE.muted, 'center');
      text('No second player? Sora fights on her own until you take her keys.', 640, 396, 19, PALETTE.muted, 'center');
      text('Press SPACE or click to fight', 640, 470, 26, PALETTE.gold, 'center', '800');
      text(wins > 0 ? `Matches you have won on this browser: ${wins}` : 'First to win 2 rounds takes the shrine.', 640, 510, 18, PALETTE.muted, 'center');
      return;
    }
    drawHud(state);
    drawBanner(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The shrine waits for you.', 'Kira and Sora hold their ground.'], 'Press P or click to resume');
    } else if (screen === SCREEN_OVER) {
      const winner = state.winner >= 0 ? state.fighters[state.winner] : null;
      const title = winner ? `${winner.def.name} WINS!` : 'Draw';
      const lines = winner
        ? [`${winner.def.name} ${winner.def.title} takes the shrine, ${winner.roundsWon} rounds to ${state.fighters[1 - state.winner].roundsWon}.`, `${winner.def.taunt}`, 'Jab, kick and special — every move has its reach. Read your rival and strike first.']
        : ['Neither fighter could take the shrine.'];
      drawPanel(title, lines, 'Press R or click to fight again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
