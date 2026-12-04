// Starlight Cartographer — main loop.
import { STEP, UPGRADES, VIEW, WORLD } from './config.js';
import { createInput } from './input.js';
import { draw, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, EVENT_DISCOVERY, EVENT_LOSE, EVENT_WARNING, EVENT_WIN } from './world.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const world = createWorld();
const input = createInput(canvas, VIEW);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let screen = SCREEN_TITLE;
if (shot) {
  screen = stageShot(shot, world).screen;
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function startGame() {
  world.reset();
  screen = SCREEN_PLAY;
  ensureAudio();
  sfx.click();
  statusEl.textContent = 'Mission started. Chart eight worlds, then reach the Far Beacon.';
}

let last = performance.now();
let acc = 0;
let elapsed = 0;
let scanPing = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  elapsed += dt;

  const pressed = input.consumePressed();
  const click = input.consumeClick();

  if (screen === SCREEN_TITLE) {
    if (pressed.has('enter') || pressed.has(' ') || click) startGame();
  } else if (screen === SCREEN_OVER) {
    if (pressed.has('r') || pressed.has('enter') || click) startGame();
  } else {
    if (click) {
      ensureAudio();
      const s = world.state.ship;
      const camX = Math.max(0, Math.min(WORLD.width - VIEW.width, s.x - VIEW.width / 2));
      const camY = Math.max(0, Math.min(WORLD.height - VIEW.height, s.y - VIEW.height / 2));
      input.state.waypoint = { x: click.x + camX, y: click.y + camY };
    }
    for (const u of UPGRADES) {
      if (pressed.has(u.key) && world.buyUpgrade(u.id)) sfx.upgrade();
    }
    acc += dt;
    while (acc >= STEP) {
      acc -= STEP;
      const events = world.step(STEP, input.state);
      if (events & EVENT_DISCOVERY) { sfx.discovery(); statusEl.textContent = world.state.message; }
      if (events & EVENT_WARNING) sfx.warning();
      if (events & EVENT_WIN) { sfx.win(); screen = SCREEN_OVER; }
      if (events & EVENT_LOSE) { sfx.lose(); screen = SCREEN_OVER; }
    }
    if (world.state.ship.scanProgress > 0) {
      scanPing -= dt;
      if (scanPing <= 0) { sfx.scan(); scanPing = 0.35; }
    }
  }

  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW.width * scale) / 2, (canvas.height - VIEW.height * scale) / 2);
  draw(ctx, world, screen, elapsed);
}
requestAnimationFrame(frame);
