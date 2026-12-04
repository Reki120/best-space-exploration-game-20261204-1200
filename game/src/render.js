// Canvas rendering for Starlight Cartographer.
import { BEACON, HAZARDS, HOME, UPGRADES, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_OVER = 2;

function seededStars(count, seed) {
  const stars = [];
  let s = seed;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  for (let i = 0; i < count; i++) {
    stars.push({ x: rand() * WORLD.width, y: rand() * WORLD.height, r: 0.6 + rand() * 1.8, tw: rand() * Math.PI * 2 });
  }
  return stars;
}
const STARS_FAR = seededStars(260, 12345);
const STARS_NEAR = seededStars(140, 67890);
const NEBULAE = [
  { x: 900, y: 500, r: 420, color: 'rgba(90,60,180,0.16)' },
  { x: 1800, y: 1200, r: 520, color: 'rgba(20,120,160,0.14)' },
  { x: 500, y: 1400, r: 380, color: 'rgba(180,60,120,0.10)' },
];

function fmtTime(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,14,28,0.82)';
  ctx.strokeStyle = 'rgba(120,180,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, 9);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, 9);
}

export function draw(ctx, world, screen, time) {
  const state = world.state;
  const s = state.ship;
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const camX = Math.max(0, Math.min(WORLD.width - VIEW.width, s.x - VIEW.width / 2));
  const camY = Math.max(0, Math.min(WORLD.height - VIEW.height, s.y - VIEW.height / 2));
  const toX = (x) => x - camX;
  const toY = (y) => y - camY;

  // Nebulae + parallax stars.
  for (const n of NEBULAE) {
    const g = ctx.createRadialGradient(toX(n.x), toY(n.y), 0, toX(n.x), toY(n.y), n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(toX(n.x) - n.r, toY(n.y) - n.r, n.r * 2, n.r * 2);
  }
  for (const layer of [{ stars: STARS_FAR, par: 0.4, alpha: 0.5 }, { stars: STARS_NEAR, par: 0.7, alpha: 0.9 }]) {
    ctx.fillStyle = `rgba(220,235,255,${layer.alpha})`;
    for (const st of layer.stars) {
      const x = ((st.x - camX * layer.par) % VIEW.width + VIEW.width) % VIEW.width;
      const y = ((st.y - camY * layer.par) % VIEW.height + VIEW.height) % VIEW.height;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 2 + st.tw);
      ctx.fillRect(x, y, st.r, st.r);
    }
    ctx.globalAlpha = 1;
  }

  // Orbit rings around the home star.
  ctx.strokeStyle = 'rgba(140,170,255,0.10)';
  ctx.lineWidth = 1;
  for (const r of [320, 560, 860, 1200, 1560]) {
    ctx.beginPath();
    ctx.arc(toX(HOME.x), toY(HOME.y), r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Hazards.
  for (const h of HAZARDS) {
    const x = toX(h.x);
    const y = toY(h.y);
    if (x < -h.r || y < -h.r || x > VIEW.width + h.r || y > VIEW.height + h.r) continue;
    ctx.fillStyle = h.type === 'asteroid' ? 'rgba(200,160,110,0.10)' : 'rgba(190,90,255,0.10)';
    ctx.beginPath();
    ctx.arc(x, y, h.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = h.type === 'asteroid' ? 'rgba(220,180,120,0.4)' : 'rgba(200,120,255,0.4)';
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (h.type === 'asteroid') {
      ctx.fillStyle = 'rgba(190,165,130,0.85)';
      let seed = h.x;
      for (let i = 0; i < 26; i++) {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        const a = (seed / 2147483648) * Math.PI * 2;
        seed = (seed * 1103515245 + 12345) % 2147483648;
        const d = (seed / 2147483648) * h.r * 0.9;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 3 + (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(230,220,255,0.75)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(h.name, x, y - h.r - 8);
  }

  // Home station.
  {
    const x = toX(HOME.x);
    const y = toY(HOME.y);
    ctx.strokeStyle = 'rgba(120,255,190,0.35)';
    ctx.beginPath();
    ctx.arc(x, y, 120, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#9fd8ff';
    ctx.fillRect(x - 18, y - 6, 36, 12);
    ctx.fillRect(x - 4, y - 18, 8, 36);
    ctx.fillStyle = '#dff2ff';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(HOME.name, x, y - 30);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(190,230,255,0.8)';
    ctx.fillText('refuel · repair · upgrades', x, y + 34);
  }

  // Planets.
  for (const p of state.planets) {
    const x = toX(p.x);
    const y = toY(p.y);
    if (x < -160 || y < -160 || x > VIEW.width + 160 || y > VIEW.height + 160) continue;
    const g = ctx.createRadialGradient(x - p.r * 0.35, y - p.r * 0.35, p.r * 0.15, x, y, p.r);
    g.addColorStop(0, p.c1);
    g.addColorStop(1, p.c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.arc(x + p.r * 0.25, y + p.r * 0.2, p.r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - p.r * 0.3, y + p.r * 0.35, p.r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    if (p.ring) {
      ctx.strokeStyle = 'rgba(242,213,160,0.65)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(x, y, p.r * 1.55, p.r * 0.42, -0.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 1;
    }
    ctx.fillStyle = p.charted ? '#8dffb0' : '#ffffff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.charted ? `${p.name} ✓` : p.name, x, y - p.r - 12);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(210,230,255,0.75)';
    ctx.fillText(p.charted ? p.kind : 'uncharted — scan (Space)', x, y + p.r + 18);
  }

  // Far Beacon.
  {
    const x = toX(BEACON.x);
    const y = toY(BEACON.y);
    const pulse = 26 + Math.sin(time * 3) * 6;
    ctx.strokeStyle = state.charted >= 8 ? 'rgba(255,220,120,0.9)' : 'rgba(255,220,120,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd873';
    ctx.beginPath();
    ctx.moveTo(x, y - 16);
    ctx.lineTo(x + 10, y + 10);
    ctx.lineTo(x - 10, y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(BEACON.name, x, y - 30);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,235,190,0.8)';
    ctx.fillText(state.charted >= 8 ? 'reach it to finish' : 'chart all 8 worlds first', x, y + 30);
  }

  // Waypoint.
  if (s.waypoint) {
    const x = toX(s.waypoint.x);
    const y = toY(s.waypoint.y);
    ctx.strokeStyle = 'rgba(140,220,255,0.8)';
    ctx.beginPath();
    ctx.arc(x, y, 10 + Math.sin(time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.lineTo(x + 14, y);
    ctx.moveTo(x, y - 14);
    ctx.lineTo(x, y + 14);
    ctx.stroke();
  }

  // Particles + ship.
  for (const p of state.particles) {
    ctx.fillStyle = `rgba(255,180,90,${(p.life / p.max) * 0.8})`;
    ctx.fillRect(toX(p.x) - 2, toY(p.y) - 2, 4, 4);
  }
  {
    const x = toX(s.x);
    const y = toY(s.y);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(s.angle);
    if (s.thrust > 0) {
      ctx.fillStyle = 'rgba(255,160,60,0.9)';
      ctx.beginPath();
      ctx.moveTo(-14, -5);
      ctx.lineTo(-26 - Math.random() * 8, 0);
      ctx.lineTo(-14, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#e8f2ff';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, -10);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3f8cff';
    ctx.beginPath();
    ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(230,242,255,0.9)';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SV Cartographer', x, y - 24);
  }

  // Scan ring.
  if (s.scanTarget && s.scanProgress > 0) {
    const x = toX(s.scanTarget.x);
    const y = toY(s.scanTarget.y);
    ctx.strokeStyle = 'rgba(120,255,190,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, s.scanTarget.r + 16, -Math.PI / 2, -Math.PI / 2 + s.scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.fillStyle = '#b8ffd8';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Scanning ${s.scanTarget.name}… ${Math.round(s.scanProgress * 100)}%`, x, y + s.scanTarget.r + 36);
  }

  drawHud(ctx, world, screen);
  if (screen === SCREEN_TITLE) drawTitle(ctx, time);
  if (screen === SCREEN_OVER) drawOver(ctx, world);
}

function drawHud(ctx, world, screen) {
  const state = world.state;
  const s = state.ship;
  panel(ctx, 12, 12, 560, 64);
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#dff0ff';
  ctx.fillText('STARLIGHT CARTOGRAPHER', 24, 34);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = s.fuel < 20 ? '#ff9a8a' : '#bfe3ff';
  ctx.fillText(`Fuel ${Math.round(s.fuel)}/${s.maxFuel}`, 24, 56);
  bar(ctx, 110, 47, 120, s.fuel / s.maxFuel, s.fuel < 20 ? '#ff7a5c' : '#ffc44d');
  ctx.fillStyle = s.hull < 30 ? '#ff9a8a' : '#bfe3ff';
  ctx.fillText(`Hull ${Math.round(s.hull)}`, 244, 56);
  bar(ctx, 300, 47, 90, s.hull / 100, '#6ee7a0');
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`Alloys ${s.alloys}`, 404, 56);
  ctx.fillStyle = '#bfe3ff';
  ctx.fillText(`Charted ${state.charted}/8`, 470, 56);
  ctx.fillText(`Time ${fmtTime(state.time)}`, 470, 34);

  // Objective.
  panel(ctx, 12, 84, 560, 30);
  ctx.fillStyle = '#cfe8ff';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(state.charted >= 8 ? 'Objective: reach the Far Beacon (gold, top-right)' : `Objective: scan ${8 - state.charted} more world${8 - state.charted === 1 ? '' : 's'} — fly close and hold Space`, 24, 103);

  // Discovery log.
  panel(ctx, VIEW.width - 372, 12, 360, 300);
  ctx.fillStyle = '#dff0ff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', VIEW.width - 356, 36);
  ctx.font = '11.5px system-ui, sans-serif';
  const lines = state.log.slice(-9);
  lines.forEach((entry, i) => {
    const y = 60 + i * 27;
    ctx.fillStyle = '#7fa8d8';
    ctx.fillText(fmtTime(entry.t), VIEW.width - 356, y);
    ctx.fillStyle = '#d6e9ff';
    wrapText(ctx, entry.text, VIEW.width - 306, y, 290, 13, 2);
  });

  // Minimap.
  panel(ctx, 12, VIEW.height - 162, 250, 150);
  const mx = 22;
  const my = VIEW.height - 152;
  const mw = 230;
  const mh = 130;
  ctx.fillStyle = 'rgba(20,40,80,0.5)';
  ctx.fillRect(mx, my, mw, mh);
  const px = (x) => mx + (x / WORLD.width) * mw;
  const py = (y) => my + (y / WORLD.height) * mh;
  for (const h of HAZARDS) {
    ctx.fillStyle = 'rgba(255,170,110,0.35)';
    ctx.beginPath();
    ctx.arc(px(h.x), py(h.y), (h.r / WORLD.width) * mw, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of state.planets) {
    ctx.fillStyle = p.charted ? '#8dffb0' : p.c1;
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#9fd8ff';
  ctx.fillRect(px(HOME.x) - 3, py(HOME.y) - 3, 6, 6);
  ctx.fillStyle = '#ffd873';
  ctx.beginPath();
  ctx.arc(px(BEACON.x), py(BEACON.y), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px(s.x), py(s.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#9fc4e8';
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillText('SECTOR MAP', mx, my - 4 + 0);

  // Controls hint + message + shop.
  ctx.fillStyle = 'rgba(200,225,255,0.75)';
  ctx.font = '11.5px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD/arrows thrust · click sets course · hold Space to scan · dock at Meridian to refuel', VIEW.width / 2, VIEW.height - 14);
  ctx.textAlign = 'left';
  if (state.messageTime > 0 && screen === SCREEN_PLAY) {
    ctx.fillStyle = 'rgba(190,255,215,0.95)';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW.width / 2, 150);
    ctx.textAlign = 'left';
  }
  if (s.docked && screen === SCREEN_PLAY) {
    panel(ctx, VIEW.width / 2 - 240, VIEW.height - 210, 480, 120);
    ctx.fillStyle = '#dff0ff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MERIDIAN STATION — refuelling & repairs under way', VIEW.width / 2, VIEW.height - 184);
    ctx.font = '12.5px system-ui, sans-serif';
    UPGRADES.forEach((u, i) => {
      const owned = state.upgrades[u.id];
      ctx.fillStyle = s.alloys >= u.cost ? '#ffe9a8' : 'rgba(200,220,255,0.5)';
      ctx.fillText(`[${u.key}] ${u.name} — ${u.cost} alloys (${u.desc})${owned ? ` · owned ×${owned}` : ''}`, VIEW.width / 2, VIEW.height - 158 + i * 22);
    });
    ctx.textAlign = 'left';
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let drawn = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + drawn * lineHeight);
      drawn += 1;
      if (drawn >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && drawn < maxLines) ctx.fillText(line, x, y + drawn * lineHeight);
}

function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(4,8,18,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText('STARLIGHT CARTOGRAPHER', VIEW.width / 2, 250);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#bfe3ff';
  ctx.fillText('Chart eight unmapped worlds. Mind your fuel. Reach the Far Beacon.', VIEW.width / 2, 292);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#d6e9ff';
  ctx.fillText('WASD / arrows — thrust    Click — set course    Hold Space — scan a planet', VIEW.width / 2, 350);
  ctx.fillText('Dock at Meridian Station to refuel, repair and buy upgrades with alloys', VIEW.width / 2, 378);
  ctx.fillText('Asteroid fields and radiation damage your hull — drifting is free, thrusting burns fuel', VIEW.width / 2, 406);
  if (Math.sin(time * 3) > -0.3) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Press Enter or click to launch', VIEW.width / 2, 470);
  }
  ctx.textAlign = 'left';
}

function drawOver(ctx, world) {
  const state = world.state;
  ctx.fillStyle = 'rgba(4,8,18,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.won ? '#ffe9a8' : '#ff9a8a';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.fillText(state.won ? 'SECTOR CHARTED!' : 'MISSION LOST', VIEW.width / 2, 240);
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillStyle = '#d6e9ff';
  ctx.fillText(state.won ? 'Every world is on the map and the beacon is lit. Fine flying, Cartographer.' : state.loseReason, VIEW.width / 2, 282);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`Worlds charted: ${state.charted}/8 · Alloys: ${state.ship.alloys} · Time: ${fmtTime(state.time)}`, VIEW.width / 2, 322);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText('Press R or click to fly again', VIEW.width / 2, 380);
  ctx.textAlign = 'left';
}
