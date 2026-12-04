// Sector layout and tuning for Starlight Cartographer.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1800 };
export const STEP = 1 / 60;

export const SHIP = {
  accel: 210,
  maxSpeed: 320,
  drag: 0.35,
  turnRate: 3.4,
  radius: 14,
  fuelUse: 2.6,
  scanRange: 190,
  scanTime: 2.2,
  dockRange: 120,
};

export const HOME = { name: 'Meridian Station', x: 320, y: 900 };
export const BEACON = { name: 'Far Beacon', x: 2380, y: 300 };

export const PLANETS = [
  { name: 'Cinder', x: 640, y: 520, r: 46, c1: '#ff9a5c', c2: '#8a2f16', kind: 'volcanic', fuel: 0, alloys: 6, note: 'Magma seas and iron rain' },
  { name: 'Vesper', x: 980, y: 1150, r: 54, c1: '#7fd4ff', c2: '#1d4e8a', kind: 'ocean', fuel: 35, alloys: 4, note: 'Endless shallow seas' },
  { name: 'Thorn', x: 1250, y: 640, r: 40, c1: '#a8e063', c2: '#2e5d1e', kind: 'jungle', fuel: 0, alloys: 8, note: 'Canopy signals, rich soil' },
  { name: 'Pale Giant', x: 1600, y: 1050, r: 74, c1: '#f2d5a0', c2: '#9a6a2f', kind: 'gas', fuel: 45, alloys: 5, note: 'Fuel-rich upper clouds', ring: true },
  { name: 'Nix', x: 1900, y: 560, r: 38, c1: '#e8f4ff', c2: '#5a7fa6', kind: 'ice', fuel: 25, alloys: 7, note: 'Frozen oceans under thin ice' },
  { name: 'Obsidian', x: 1450, y: 1500, r: 44, c1: '#b8a6ff', c2: '#3a2a6e', kind: 'crystal', fuel: 0, alloys: 12, note: 'Crystal fields, strong echoes' },
  { name: 'Sable', x: 2150, y: 1250, r: 50, c1: '#ff7d9c', c2: '#6e1f38', kind: 'desert', fuel: 30, alloys: 6, note: 'Dune seas and buried ruins' },
  { name: 'Aurora', x: 2200, y: 820, r: 42, c1: '#7dffc4', c2: '#14665a', kind: 'aurora', fuel: 20, alloys: 9, note: 'Permanent auroras, charged dust' },
];

export const HAZARDS = [
  { name: 'Kessler Field', x: 1080, y: 880, r: 180, type: 'asteroid' },
  { name: 'Drift Shoal', x: 1780, y: 860, r: 150, type: 'asteroid' },
  { name: 'Violet Radiation', x: 1980, y: 1500, r: 210, type: 'radiation' },
];

export const UPGRADES = [
  { id: 'tank', key: '1', name: 'Reserve Tank', cost: 8, desc: '+40 max fuel' },
  { id: 'scanner', key: '2', name: 'Long Scanner', cost: 8, desc: '+70 scan range, faster scans' },
  { id: 'engine', key: '3', name: 'Ion Engine', cost: 10, desc: '+35% thrust, -25% fuel use' },
];
