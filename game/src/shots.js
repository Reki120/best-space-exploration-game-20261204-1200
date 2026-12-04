// Deterministic screenshot scenes behind ?shot=cover|title|survey|win.
import { BEACON, HOME } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function chart(world, name, t) {
  const p = world.state.planets.find((pl) => pl.name === name);
  if (!p || p.charted) return;
  p.charted = true;
  p.scanned = true;
  world.state.charted += 1;
  world.state.ship.alloys += p.alloys;
  world.state.log.push({ t, text: `Charted ${p.name} (${p.kind}): ${p.note}. +${p.alloys} alloys${p.fuel ? `, +${p.fuel} fuel` : ''}.` });
}

export function stageShot(name, world) {
  world.reset();
  const s = world.state.ship;
  if (name === 'title') {
    return { screen: SCREEN_TITLE };
  }
  if (name === 'survey') {
    chart(world, 'Cinder', 62);
    chart(world, 'Vesper', 148);
    const thorn = world.state.planets.find((p) => p.name === 'Thorn');
    s.x = thorn.x - 150;
    s.y = thorn.y + 60;
    s.angle = Math.atan2(thorn.y - s.y, thorn.x - s.x);
    s.vx = 40;
    s.vy = -12;
    s.fuel = 74;
    s.alloys = 10;
    s.scanTarget = thorn;
    s.scanProgress = 0.62;
    world.state.time = 214;
    world.state.message = '';
    return { screen: SCREEN_PLAY };
  }
  if (name === 'win') {
    for (const p of world.state.planets) chart(world, p.name, 120 + world.state.charted * 40);
    s.x = BEACON.x - 40;
    s.y = BEACON.y + 20;
    s.angle = -0.4;
    s.fuel = 41;
    world.state.time = 486;
    world.state.over = true;
    world.state.won = true;
    world.state.log.push({ t: 486, text: 'Reached the Far Beacon. The sector is charted!' });
    return { screen: SCREEN_OVER };
  }
  // cover: mid-flight between charted worlds, log populated.
  chart(world, 'Cinder', 58);
  chart(world, 'Vesper', 141);
  chart(world, 'Thorn', 226);
  const giant = world.state.planets.find((p) => p.name === 'Pale Giant');
  s.x = giant.x - 260;
  s.y = giant.y - 130;
  s.angle = Math.atan2(giant.y - s.y, giant.x - s.x);
  s.vx = 120;
  s.vy = 55;
  s.thrust = 1;
  s.fuel = 68;
  s.alloys = 18;
  s.waypoint = { x: giant.x, y: giant.y };
  world.state.time = 297;
  world.state.message = 'Thorn charted (3/8)';
  world.state.messageTime = 2.5;
  return { screen: SCREEN_PLAY };
}
