// World state and simulation for Starlight Cartographer.
import { BEACON, HAZARDS, HOME, PLANETS, SHIP, UPGRADES, WORLD } from './config.js';

export const EVENT_DISCOVERY = 1;
export const EVENT_WIN = 2;
export const EVENT_LOSE = 4;
export const EVENT_WARNING = 8;

function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createWorld() {
  const state = {};
  function reset() {
    state.time = 0;
    state.ship = {
      x: HOME.x + 70, y: HOME.y, vx: 0, vy: 0, angle: 0,
      fuel: 100, maxFuel: 100, hull: 100, alloys: 0,
      thrust: 0, scanTarget: null, scanProgress: 0,
      waypoint: null, docked: false,
    };
    state.planets = PLANETS.map((p) => ({ ...p, charted: false, scanned: false }));
    state.log = [
      { t: 0, text: 'Departed Meridian Station. Chart 8 worlds, then reach the Far Beacon.' },
    ];
    state.charted = 0;
    state.over = false;
    state.won = false;
    state.loseReason = '';
    state.upgrades = { tank: 0, scanner: 0, engine: 0 };
    state.warned = false;
    state.particles = [];
    state.message = '';
    state.messageTime = 0;
  }
  reset();

  function log(text) {
    state.log.push({ t: state.time, text });
    if (state.log.length > 40) state.log.shift();
  }

  function scanRange() {
    return SHIP.scanRange + state.upgrades.scanner * 70;
  }

  function nearestPlanet(maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const p of state.planets) {
      const d = dist(state.ship.x, state.ship.y, p.x, p.y) - p.r;
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }

  function nearHome() {
    return dist(state.ship.x, state.ship.y, HOME.x, HOME.y) < SHIP.dockRange;
  }

  function buyUpgrade(id) {
    const up = UPGRADES.find((u) => u.id === id);
    if (!up || !nearHome() || state.ship.alloys < up.cost) return false;
    state.ship.alloys -= up.cost;
    state.upgrades[id] += 1;
    if (id === 'tank') { state.ship.maxFuel += 40; state.ship.fuel += 40; }
    log(`Installed ${up.name} (-${up.cost} alloys).`);
    state.message = `${up.name} installed`;
    state.messageTime = 2;
    return true;
  }

  function step(dt, input) {
    if (state.over) return 0;
    let events = 0;
    state.time += dt;
    if (state.messageTime > 0) state.messageTime -= dt;
    const s = state.ship;

    // Waypoint steering (mouse) or direct thrust (keyboard).
    let ax = 0;
    let ay = 0;
    s.thrust = 0;
    if (input.waypoint) s.waypoint = input.waypoint;
    if (input.thrustX !== 0 || input.thrustY !== 0) s.waypoint = null;
    if (s.waypoint) {
      const dx = s.waypoint.x - s.x;
      const dy = s.waypoint.y - s.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 24) s.waypoint = null;
      else {
        const want = Math.atan2(dy, dx);
        let turn = want - s.angle;
        while (turn > Math.PI) turn -= Math.PI * 2;
        while (turn < -Math.PI) turn += Math.PI * 2;
        s.angle += Math.max(-SHIP.turnRate * dt, Math.min(SHIP.turnRate * dt, turn));
        const brake = d < 160 ? d / 160 : 1;
        ax = Math.cos(s.angle) * brake;
        ay = Math.sin(s.angle) * brake;
      }
    } else if (input.thrustX !== 0 || input.thrustY !== 0) {
      const len = Math.sqrt(input.thrustX * input.thrustX + input.thrustY * input.thrustY);
      ax = input.thrustX / len;
      ay = input.thrustY / len;
      s.angle = Math.atan2(ay, ax);
    }

    const engineBoost = 1 + state.upgrades.engine * 0.35;
    const fuelFactor = 1 - state.upgrades.engine * 0.25;
    const thrusting = (ax !== 0 || ay !== 0) && s.fuel > 0;
    if (thrusting) {
      s.vx += ax * SHIP.accel * engineBoost * dt;
      s.vy += ay * SHIP.accel * engineBoost * dt;
      s.fuel = Math.max(0, s.fuel - SHIP.fuelUse * fuelFactor * dt);
      s.thrust = 1;
      if (Math.random() < 0.6) {
        state.particles.push({
          x: s.x - Math.cos(s.angle) * 16, y: s.y - Math.sin(s.angle) * 16,
          vx: -Math.cos(s.angle) * 60 + (Math.random() - 0.5) * 30,
          vy: -Math.sin(s.angle) * 60 + (Math.random() - 0.5) * 30,
          life: 0.5, max: 0.5,
        });
      }
    }
    const drag = Math.exp(-SHIP.drag * dt);
    s.vx *= drag;
    s.vy *= drag;
    const speed = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
    if (speed > SHIP.maxSpeed) {
      s.vx = (s.vx / speed) * SHIP.maxSpeed;
      s.vy = (s.vy / speed) * SHIP.maxSpeed;
    }
    s.x = Math.max(30, Math.min(WORLD.width - 30, s.x + s.vx * dt));
    s.y = Math.max(30, Math.min(WORLD.height - 30, s.y + s.vy * dt));

    // Hazards.
    for (const h of HAZARDS) {
      if (dist(s.x, s.y, h.x, h.y) < h.r) {
        if (h.type === 'asteroid') {
          s.hull = Math.max(0, s.hull - 6 * dt);
          s.vx *= Math.exp(-0.8 * dt);
          s.vy *= Math.exp(-0.8 * dt);
        } else {
          s.hull = Math.max(0, s.hull - 2.5 * dt);
          s.fuel = Math.max(0, s.fuel - 1.2 * dt);
        }
        if (!state.warned) { events |= EVENT_WARNING; state.warned = true; }
      }
    }
    if (s.fuel < 20 && !state.warned) { events |= EVENT_WARNING; state.warned = true; }
    if (s.fuel >= 25) state.warned = false;

    // Scanning / surveying.
    const target = nearestPlanet(scanRange());
    if (input.scan && target && !target.charted) {
      if (s.scanTarget !== target) { s.scanTarget = target; s.scanProgress = 0; }
      const scanTime = SHIP.scanTime * (1 - state.upgrades.scanner * 0.25);
      s.scanProgress += dt / scanTime;
      if (s.scanProgress >= 1) {
        target.charted = true;
        target.scanned = true;
        state.charted += 1;
        s.alloys += target.alloys;
        if (target.fuel > 0) s.fuel = Math.min(s.maxFuel, s.fuel + target.fuel);
        log(`Charted ${target.name} (${target.kind}): ${target.note}. +${target.alloys} alloys${target.fuel ? `, +${target.fuel} fuel` : ''}.`);
        state.message = `${target.name} charted (${state.charted}/8)`;
        state.messageTime = 2.5;
        s.scanProgress = 0;
        s.scanTarget = null;
        events |= EVENT_DISCOVERY;
      }
    } else {
      s.scanProgress = Math.max(0, s.scanProgress - dt * 0.5);
      if (!target) s.scanTarget = null;
    }

    // Docking at home: refuel + repair slowly.
    s.docked = nearHome();
    if (s.docked) {
      s.fuel = Math.min(s.maxFuel, s.fuel + 18 * dt);
      s.hull = Math.min(100, s.hull + 8 * dt);
    }

    // Particles.
    state.particles = state.particles.filter((p) => (p.life -= dt) > 0);
    for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; }

    // Win / lose.
    if (state.charted >= state.planets.length && dist(s.x, s.y, BEACON.x, BEACON.y) < 90) {
      state.over = true;
      state.won = true;
      log('Reached the Far Beacon. The sector is charted!');
      events |= EVENT_WIN;
    } else if (s.hull <= 0) {
      state.over = true;
      state.loseReason = 'Hull breached. The survey ship was lost.';
      events |= EVENT_LOSE;
    } else if (s.fuel <= 0 && speed < 6 && !s.docked) {
      const rescue = nearestPlanet(SHIP.dockRange);
      if (!rescue || rescue.fuel <= 0 || !rescue.charted) {
        state.over = true;
        state.loseReason = 'Out of fuel and drifting. Stranded in the dark.';
        events |= EVENT_LOSE;
      }
    }
    return events;
  }

  return { state, reset, step, buyUpgrade, nearestPlanet, nearHome, scanRange, log };
}
