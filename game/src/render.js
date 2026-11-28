// The renderer: everything the game shows is drawn with canvas shapes —
// the turkey, Farmer Gus, Biscuit the dog, the farm, the barn, the
// kitchen, the oven and the carving knives, plus the title, pause and end
// screens. No image files, no network.
import { FIELD, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_WON = 'won';

const GROUNDS = {
  farm: [PALETTE.groundFarm, PALETTE.groundFarmDark],
  barn: [PALETTE.groundBarn, PALETTE.groundBarnDark],
  kitchen: [PALETTE.groundKitchen, PALETTE.groundKitchenDark],
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCone(ctx, watcher, range, halfAngle, hot) {
  ctx.save();
  ctx.fillStyle = hot ? PALETTE.coneHot : PALETTE.cone;
  ctx.beginPath();
  ctx.moveTo(watcher.x, watcher.y);
  ctx.arc(watcher.x, watcher.y, range, watcher.angle - halfAngle, watcher.angle + halfAngle);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTurkey(ctx, x, y, angle, invulnerable, hidden, time) {
  ctx.save();
  ctx.translate(x, y);
  if (invulnerable > 0 && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.35;
  if (hidden) ctx.globalAlpha = 0.55;
  ctx.rotate(angle);
  const bob = Math.sin(time * 10) * 1.5;
  // Tail feathers, fanned.
  for (let i = -2; i <= 2; i += 1) {
    ctx.fillStyle = PALETTE.turkeyTail[i + 2];
    ctx.save();
    ctx.rotate(Math.PI + i * 0.42);
    ctx.beginPath();
    ctx.ellipse(-16, 0, 13, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(0, bob * 0.3, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = '#6b3d20';
  ctx.beginPath();
  ctx.ellipse(-2, 2, 7, 4.5, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head and beak.
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(13, -3 + bob * 0.3, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.moveTo(18, -4);
  ctx.lineTo(25, -1);
  ctx.lineTo(18, 1);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = PALETTE.wattle;
  ctx.beginPath();
  ctx.arc(16, 3, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.arc(15, -5, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmer(ctx, x, y, angle, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const step = Math.sin(time * 8) * 2;
  // Legs.
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(-6, -8 + step, 12, 5);
  ctx.fillRect(-6, 3 - step, 12, 5);
  // Body: shirt and overalls.
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.beginPath();
  ctx.arc(4, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  // Head, nose and straw hat.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(13, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(19, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(12, -1, 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8932e';
  ctx.beginPath();
  ctx.arc(12, -1, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDog(ctx, x, y, angle, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const wag = Math.sin(time * 12) * 3;
  ctx.fillStyle = PALETTE.dog;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(12, 0, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f2a17';
  ctx.beginPath();
  ctx.arc(16, -1, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.dog;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.quadraticCurveTo(-17, -4 + wag, -19, -8 + wag);
  ctx.stroke();
  ctx.restore();
}

function drawCorn(ctx, x, y, golden, time) {
  const pulse = golden ? 1 + Math.sin(time * 4) * 0.12 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = golden ? PALETTE.goldenCorn : PALETTE.corn;
  ctx.beginPath();
  ctx.ellipse(0, 0, 6, 10, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = golden ? '#b8860b' : '#b8932e';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-3, -6);
  ctx.lineTo(3, 6);
  ctx.moveTo(3, -6);
  ctx.lineTo(-3, 6);
  ctx.stroke();
  ctx.fillStyle = '#4d7c0f';
  ctx.beginPath();
  ctx.ellipse(-4, 8, 5, 2.5, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHaystack(ctx, x, y, r, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = PALETTE.hay;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hayDark;
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * Math.PI * 2 + time * 0.05;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35);
    ctx.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
    ctx.stroke();
  }
  ctx.fillStyle = PALETTE.hayDark;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKnife(ctx, blade, time) {
  ctx.save();
  if (blade.r !== undefined) {
    ctx.translate(blade.x1, blade.y1);
    ctx.rotate(Math.sin(time * 6) * 0.4);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-blade.r, -7);
    ctx.lineTo(blade.r * 0.7, -7);
    ctx.lineTo(blade.r, 0);
    ctx.lineTo(blade.r * 0.7, 7);
    ctx.lineTo(-blade.r, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-blade.r - 10, -5, 10, 10);
  } else {
    const dx = blade.x2 - blade.x1;
    const dy = blade.y2 - blade.y1;
    const angle = Math.atan2(dy, dx);
    const len = Math.hypot(dx, dy);
    ctx.translate(blade.x1, blade.y1);
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(len * 0.85, -6);
    ctx.lineTo(len, 0);
    ctx.lineTo(len * 0.85, 6);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    roundRect(ctx, -14, -5, 14, 10, 3);
    ctx.fill();
    ctx.fillStyle = '#3f3f46';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function panel(ctx, title, lines, accent) {
  const height = 118 + lines.length * 30;
  const top = 130;
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
  roundRect(ctx, FIELD.width / 2 - 320, top, 640, height, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText(title, FIELD.width / 2, top + 68);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `400 19px ${FONT}`;
  lines.forEach((line, i) => {
    ctx.fillText(line, FIELD.width / 2, top + 116 + i * 30);
  });
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;

  function drawWorld(world, time) {
    const s = world.state;
    const [ground, dark] = GROUNDS[s.def.ground];
    ctx.fillStyle = ground;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = dark;
    for (let gy = 0; gy < FIELD.height; gy += 60) {
      for (let gx = (gy / 60) % 2 === 0 ? 0 : 30; gx < FIELD.width; gx += 60) {
        ctx.fillRect(gx, gy, 28, 28);
      }
    }

    // Oven glow.
    const oven = s.def.oven;
    if (oven) {
      const glow = 0.55 + Math.sin(time * 5) * 0.2;
      ctx.fillStyle = `rgba(249, 115, 22, ${glow})`;
      ctx.fillRect(oven.x - 8, oven.y - 8, oven.w + 16, oven.h + 16);
      ctx.fillStyle = PALETTE.oven;
      roundRect(ctx, oven.x, oven.y, oven.w, oven.h, 8);
      ctx.fill();
      ctx.fillStyle = '#18181b';
      ctx.fillRect(oven.x + 14, oven.y + 16, oven.w - 28, oven.h - 40);
      ctx.fillStyle = PALETTE.ovenGlow;
      ctx.font = `800 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('OVEN — HOT!', oven.x + oven.w / 2, oven.y + oven.h - 8);
      if (s.ovenHeat > 0) {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(oven.x, oven.y - 12, oven.w * (s.ovenHeat / 1.1), 6);
      }
    }

    // Gate.
    const gate = s.gate;
    const unlocked = s.goldenCorn.taken;
    ctx.fillStyle = unlocked ? PALETTE.gate : PALETTE.gateLocked;
    roundRect(ctx, gate.x, gate.y, gate.w, gate.h, 6);
    ctx.fill();
    ctx.fillStyle = '#052e16';
    ctx.font = `800 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(unlocked ? 'ESCAPE!' : 'LOCKED', gate.x + gate.w / 2, gate.y + gate.h / 2 + 4);

    // Haystacks (hide spots) under everything else.
    for (const h of s.haystacks) drawHaystack(ctx, h.x, h.y, h.r, time);

    // Corn.
    for (const c of s.corn) {
      if (!c.taken) drawCorn(ctx, c.x, c.y, false, time);
    }
    if (!s.goldenCorn.taken) drawCorn(ctx, s.goldenCorn.x, s.goldenCorn.y, true, time);

    // Vision cones, then the farmer and the dog.
    const f = s.farmer;
    drawCone(ctx, f, f.mode === 'chase' ? 210 : 185, 0.62, f.mode === 'chase');
    if (s.dog) drawCone(ctx, s.dog, 135, 0.7, false);
    drawFarmer(ctx, f.x, f.y, f.angle, time);
    if (s.dog) drawDog(ctx, s.dog.x, s.dog.y, s.dog.angle, time);

    // Carving knives.
    for (const blade of world.knifeBlades()) drawKnife(ctx, blade, time);

    // The turkey, on top.
    const t = s.turkey;
    drawTurkey(ctx, t.x, t.y, t.angle, world.invulnerable, world.hidden, time);

    // Walls on top of the field, with a lighter cap.
    for (const w of s.walls) {
      ctx.fillStyle = PALETTE.wall;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = PALETTE.wallTop;
      ctx.fillRect(w.x, w.y, w.w, 6);
    }

    // Stage label.
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    roundRect(ctx, 12, 12, 250, 30, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${world.levelIndex + 1}. ${world.stageName()}`, 24, 32);
  }

  function draw(world, screen, best, toast, time) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    if (screen === SCREEN_TITLE) {
      drawWorld(world, time);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      panel(ctx, 'GOBBLE DASH', [
        'Thanksgiving is coming — and YOU are the turkey.',
        'Outrun Farmer Gus, dodge the oven and the carving knife,',
        'grab the golden corn and escape through the green gate.',
        '',
        'Move: WASD / arrows or click  •  Sneak: Shift  •  Dash: Space',
        'Gobble decoy: G  •  Hide in haystacks  •  3 lives',
        '',
        'Press Enter or click to start the escape',
      ], '#f59e0b');
      return;
    }
    drawWorld(world, time);
    if (toast) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      roundRect(ctx, FIELD.width / 2 - 200, 56, 400, 34, 8);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.font = `700 17px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(toast, FIELD.width / 2, 79);
    }
    if (screen === SCREEN_PAUSED) {
      panel(ctx, 'PAUSED', ['Take a breath, turkey.', '', 'Press P or Enter to keep running'], '#94a3b8');
    } else if (screen === SCREEN_CAUGHT) {
      panel(ctx, 'CAUGHT!', [
        `Farmer Gus got you. Score ${world.score} — best ${best}.`,
        `You ran ${Math.round(world.distanceMeters)} m and reached ${world.stageName()}.`,
        '',
        'Thanksgiving dinner is served… unless you try again.',
        '',
        'Press Enter or click to run again',
      ], '#ef4444');
    } else if (screen === SCREEN_WON) {
      panel(ctx, 'ESCAPED!', [
        `You made it out of the farm! Score ${world.score} — best ${best}.`,
        `Distance ${Math.round(world.distanceMeters)} m in ${Math.round(world.totalTime)} s.`,
        '',
        'The turkey lives to gobble another day.',
        '',
        'Press Enter or click to run again',
      ], '#22c55e');
    }
  }

  return { draw };
}
