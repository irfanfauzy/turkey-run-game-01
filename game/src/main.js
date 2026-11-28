// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between five screens: title, play, paused, caught and won.
//
// ?shot=start|play|chase|win stages that scene instead of running the loop,
// paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import {
  createWorld, EVENT_CAUGHT, EVENT_DASH, EVENT_GOBBLE, EVENT_HURT,
  EVENT_PICKUP, EVENT_SPOTTED, EVENT_STAGE_CLEAR, EVENT_WIN,
} from './world.js';
import {
  ACTION_CONFIRM, ACTION_DASH, ACTION_GOBBLE, ACTION_PAUSE, createInput,
} from './input.js';
import { createRenderer, SCREEN_CAUGHT, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WON } from './render.js';
import {
  alarmSound, caughtSound, dashSound, gobbleSound, hurtSound,
  pickupSound, stageSound, unlockAudio, winSound,
} from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
const TOAST_SECONDS = 2.5;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const alarmFill = document.getElementById('alarm-fill');
const alarmValue = document.getElementById('alarm-value');
const scoreValue = document.getElementById('score-value');
const livesValue = document.getElementById('lives-value');
const cornValue = document.getElementById('corn-value');
const gobbleValue = document.getElementById('gobble-value');
const stageValue = document.getElementById('stage-value');
const distanceValue = document.getElementById('distance-value');
const staminaFill = document.getElementById('stamina-fill');
const spottedBadge = document.getElementById('spotted-badge');
const world = createWorld();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit.
  }
}

function updateHud() {
  const alarm = Math.round(world.alarm);
  alarmFill.style.width = `${alarm}%`;
  alarmFill.style.background = alarm < 40 ? '#22c55e' : alarm < 70 ? '#f59e0b' : '#ef4444';
  alarmValue.textContent = `${alarm}%`;
  scoreValue.textContent = String(world.score);
  livesValue.textContent = '♥'.repeat(Math.max(0, world.lives)) + '♡'.repeat(Math.max(0, 3 - world.lives));
  const totalCorn = world.state.corn.length + 1;
  const takenCorn = world.state.corn.filter((c) => c.taken).length + (world.state.goldenCorn.taken ? 1 : 0);
  cornValue.textContent = `${takenCorn} / ${totalCorn}`;
  gobbleValue.textContent = String(world.gobbles);
  stageValue.textContent = `${world.levelIndex + 1} / 3 · ${world.stageName()}`;
  distanceValue.textContent = `${Math.round(world.distanceMeters)} m`;
  staminaFill.style.width = `${Math.round(world.stamina)}%`;
  spottedBadge.style.visibility = world.spotted ? 'visible' : 'hidden';
  spottedBadge.classList.toggle('hot', world.alarm > 70);
}

function runShot(name) {
  const scene = stageShot(name, world);
  updateHud();
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best, scene.toast, scene.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let toast = '';
  let toastTimer = 0;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    input.clearClickTarget();
    accumulator = 0;
    toast = '';
    screen = SCREEN_PLAY;
    announce('Playing. Grab the golden corn, then reach the green gate.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WON : SCREEN_CAUGHT;
    if (world.score > best) {
      best = world.score;
      saveBest(best);
    }
    announce(won ? `Escaped! Score ${world.score}.` : `Caught. Score ${world.score}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_PICKUP) pickupSound();
    if (events & EVENT_SPOTTED) alarmSound();
    if (events & EVENT_HURT) hurtSound();
    if (events & EVENT_GOBBLE) gobbleSound();
    if (events & EVENT_DASH) dashSound();
    if (events & EVENT_STAGE_CLEAR) {
      stageSound();
      toast = `Stage cleared! +${world.stageClearBonus} points`;
      toastTimer = TOAST_SECONDS;
    }
    if (events & EVENT_CAUGHT) {
      caughtSound();
      endGame(false);
    } else if (events & EVENT_WIN) {
      winSound();
      endGame(true);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      unlockAudio();
      if (screen === SCREEN_TITLE || screen === SCREEN_CAUGHT || screen === SCREEN_WON) startGame();
      else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_DASH) handleEvents(world.tryDash());
      if (actions & ACTION_GOBBLE) handleEvents(world.useGobble());
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        const move = input.direction(world.state.turkey);
        handleEvents(world.step(STEP, move, input.sneaking()));
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    if (toastTimer > 0) {
      toastTimer -= 1 / 60;
      if (toastTimer <= 0) toast = '';
    }
    world.sneaking = screen === SCREEN_PLAY && input.sneaking();
    updateHud();
    renderer.draw(world, screen, best, toast, now / 1000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
