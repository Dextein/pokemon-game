// Dados estáticos do jogo: tipos, ataques, criaturas e o mapa de Sávatown.

export const TILE = 32;
export const VIEW_W = 20;
export const VIEW_H = 15;
export const MAP_W = 40;
export const MAP_H = 28;

export const TYPE_COLORS = {
  fogo: '#e8593f',
  agua: '#3f8fe8',
  planta: '#46a84b',
  normal: '#a89f8a',
};

export const TYPE_NAMES = {
  fogo: 'Fogo',
  agua: 'Água',
  planta: 'Planta',
  normal: 'Normal',
};

export const MOVES = {
  investida: { name: 'Investida', type: 'normal', power: 10 },
  arranhao: { name: 'Arranhão', type: 'normal', power: 9 },
  mordida: { name: 'Mordida', type: 'normal', power: 13 },
  bicada: { name: 'Bicada', type: 'normal', power: 12 },
  brasa: { name: 'Brasa', type: 'fogo', power: 11 },
  chama: { name: 'Chama', type: 'fogo', power: 16 },
  bolha: { name: 'Bolha', type: 'agua', power: 10 },
  jato: { name: 'Jato de Água', type: 'agua', power: 14 },
  cipo: { name: 'Chicote de Cipó', type: 'planta', power: 11 },
  folha: { name: 'Folha Navalha', type: 'planta', power: 15 },
};

export const TYPE_CHART = {
  fogo: { planta: 2, agua: 0.5, fogo: 0.5 },
  agua: { fogo: 2, planta: 0.5, agua: 0.5 },
  planta: { agua: 2, fogo: 0.5, planta: 0.5 },
  normal: {},
};

export function typeMultiplier(moveType, defenderType) {
  const row = TYPE_CHART[moveType];
  return (row && row[defenderType]) || 1;
}

export const SPECIES = {
  chamito: {
    id: 'chamito',
    name: 'Chamito',
    type: 'fogo',
    shape: 'flame',
    desc: 'Uma bolinha de fogo. Adora dormir ao sol.',
    colors: { body: '#f29a44', accent: '#e35a2f', belly: '#ffd8a0' },
    base: { hp: 44, atk: 13, def: 10, spd: 11 },
    learn: [
      [1, 'investida'],
      [1, 'brasa'],
      [4, 'arranhao'],
      [7, 'chama'],
    ],
  },
  aquino: {
    id: 'aquino',
    name: 'Aquino',
    type: 'agua',
    shape: 'drop',
    desc: 'Uma gota curiosa, sempre a saltar poças.',
    colors: { body: '#59b7e8', accent: '#2d7fc0', belly: '#d8f2ff' },
    base: { hp: 46, atk: 12, def: 11, spd: 10 },
    learn: [
      [1, 'investida'],
      [1, 'bolha'],
      [4, 'arranhao'],
      [7, 'jato'],
    ],
  },
  brasito: {
    id: 'brasito',
    name: 'Brasito',
    type: 'planta',
    shape: 'leaf',
    desc: 'Tem uma folha na cabeça que cresce com ele.',
    colors: { body: '#7cc463', accent: '#3f8f3f', belly: '#dff0c0' },
    base: { hp: 45, atk: 13, def: 11, spd: 9 },
    learn: [
      [1, 'investida'],
      [1, 'cipo'],
      [4, 'arranhao'],
      [7, 'folha'],
    ],
  },
  ratito: {
    id: 'ratito',
    name: 'Ratito',
    type: 'normal',
    shape: 'quad',
    desc: 'Rápido, barrigudo e sempre à procura de migalhas.',
    colors: { body: '#b9a58a', accent: '#8a7660', belly: '#efe2c8' },
    base: { hp: 35, atk: 10, def: 8, spd: 12 },
    learn: [
      [1, 'investida'],
      [1, 'arranhao'],
      [5, 'mordida'],
    ],
  },
  folhinho: {
    id: 'folhinho',
    name: 'Folhinho',
    type: 'planta',
    shape: 'leaf',
    desc: 'Esconde-se entre a relva alta e faz cócegas nas canelas.',
    colors: { body: '#8fd16e', accent: '#4f9a3a', belly: '#e6f4c8' },
    base: { hp: 38, atk: 10, def: 10, spd: 9 },
    learn: [
      [1, 'cipo'],
      [1, 'investida'],
      [5, 'folha'],
    ],
  },
  gotinha: {
    id: 'gotinha',
    name: 'Gotinha',
    type: 'agua',
    shape: 'drop',
    desc: 'Uma gota pequenina que nunca perde o brilho.',
    colors: { body: '#6ec6f0', accent: '#2f8ac0', belly: '#dff4ff' },
    base: { hp: 38, atk: 10, def: 9, spd: 10 },
    learn: [
      [1, 'bolha'],
      [1, 'investida'],
      [5, 'jato'],
    ],
  },
  faisca: {
    id: 'faisca',
    name: 'Faísca',
    type: 'fogo',
    shape: 'flame',
    desc: 'Uma faúlha mexida. Cuidado com as sobrancelhas.',
    colors: { body: '#f2a24a', accent: '#d85a2a', belly: '#ffe4b0' },
    base: { hp: 36, atk: 11, def: 8, spd: 11 },
    learn: [
      [1, 'brasa'],
      [1, 'investida'],
      [5, 'chama'],
    ],
  },
  bicudo: {
    id: 'bicudo',
    name: 'Bicudo',
    type: 'normal',
    shape: 'bird',
    desc: 'Passa o dia a bicar bagas e a espiar viajantes.',
    colors: { body: '#c9b8a0', accent: '#8a6d54', belly: '#f0e6d2' },
    base: { hp: 37, atk: 11, def: 8, spd: 12 },
    learn: [
      [1, 'bicada'],
      [1, 'investida'],
      [6, 'mordida'],
    ],
  },
  douradinho: {
    id: 'douradinho',
    name: 'Douradinho',
    type: 'normal',
    shape: 'blob',
    desc: 'Dizem que só aparece a quem tem sorte. Brilha ao sol.',
    colors: { body: '#f0cf5a', accent: '#c79a2a', belly: '#fff0b0' },
    base: { hp: 40, atk: 12, def: 11, spd: 10 },
    learn: [
      [1, 'mordida'],
      [1, 'investida'],
      [6, 'arranhao'],
    ],
  },
};

export function recalcMon(mon) {
  const { base } = mon.species;
  const L = mon.level;
  mon.maxHp = Math.floor(base.hp / 2) + L * 3;
  mon.atk = Math.floor(base.atk / 2) + L * 2;
  mon.def = Math.floor(base.def / 2) + L * 2;
  mon.spd = Math.floor(base.spd / 2) + L * 2;

  const learned = [];
  for (const [lvl, moveId] of mon.species.learn) {
    if (lvl <= L && !learned.includes(moveId)) learned.push(moveId);
  }
  mon.moves = learned.slice(-4);
}

export function createMon(speciesId, level) {
  const species = SPECIES[speciesId];
  const mon = {
    speciesId,
    species,
    level,
    xp: 0,
    hp: 0,
    maxHp: 0,
    atk: 0,
    def: 0,
    spd: 0,
    moves: [],
  };
  recalcMon(mon);
  mon.hp = mon.maxHp;
  return mon;
}

export function xpToNext(level) {
  return 16 + level * 10;
}

export function xpGain(level) {
  return 8 + level * 7;
}

export const ENCOUNTERS = [
  { species: 'ratito', min: 2, max: 4, weight: 24 },
  { species: 'folhinho', min: 3, max: 5, weight: 20 },
  { species: 'gotinha', min: 3, max: 5, weight: 20 },
  { species: 'faisca', min: 3, max: 5, weight: 16 },
  { species: 'bicudo', min: 4, max: 6, weight: 14 },
  { species: 'douradinho', min: 5, max: 6, weight: 6 },
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildWorld() {
  const W = MAP_W;
  const H = MAP_H;
  const tiles = Array.from({ length: H }, () => Array(W).fill('.'));
  const rng = mulberry32(0x5ab9);

  const set = (x, y, ch) => {
    if (x >= 0 && y >= 0 && x < W && y < H) tiles[y][x] = ch;
  };
  const rect = (x0, y0, x1, y1, ch) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, ch);
  };
  const get = (x, y) => (y >= 0 && y < H && x >= 0 && x < W ? tiles[y][x] : 'T');

  // Moldura de árvores
  rect(0, 0, W - 1, 0, 'T');
  rect(0, H - 1, W - 1, H - 1, 'T');
  rect(0, 0, 0, H - 1, 'T');
  rect(W - 1, 0, W - 1, H - 1, 'T');
  rect(0, 1, W - 1, 1, 'T');

  // Caminhos
  rect(3, 20, 26, 20, '='); // rua principal da vila
  rect(17, 13, 17, 19, '='); // ligação à rota
  rect(8, 13, 28, 13, '='); // trilho da Rota 1
  rect(17, 4, 17, 12, '='); // subida a norte
  rect(25, 21, 27, 21, '='); // desvio para o lago

  // Lago
  rect(30, 16, 34, 23, '~');
  rect(29, 17, 35, 22, '~');
  set(29, 16, 'T');
  set(35, 16, 'T');
  set(29, 23, 'T');
  set(35, 23, 'T');

  // Relva alta com SubQmon selvagens
  const patches = [
    [4, 5, 8, 9],
    [11, 5, 15, 8],
    [21, 5, 25, 9],
    [6, 10, 10, 12],
    [23, 10, 27, 12],
    [12, 15, 15, 17],
    [20, 15, 23, 18],
  ];
  for (const [x0, y0, x1, y1] of patches) rect(x0, y0, x1, y1, '"');

  // Rochas decorativas
  for (const [x, y] of [[3, 18], [36, 10], [5, 24], [33, 14], [19, 7], [8, 16]]) set(x, y, 'r');

  const buildings = [
    { id: 'centro', kind: 'center', name: 'Centro SubQ', x: 4, y: 17, w: 5, h: 3, door: { x: 6, y: 19 } },
    { id: 'lab', kind: 'lab', name: 'Laboratório', x: 14, y: 17, w: 5, h: 3, door: { x: 16, y: 19 } },
    { id: 'casa', kind: 'house', name: 'A tua casa', x: 9, y: 23, w: 5, h: 3, door: { x: 11, y: 25 } },
  ];

  // Nada de relva ou rochas escondidas debaixo dos edifícios
  for (const b of buildings) {
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) set(x, y, '.');
  }

  const npcs = [
    { id: 'nurse', kind: 'npc', name: 'Enf. Lia', x: 5, y: 21, dir: 'down', palette: 'nurse' },
    { id: 'prof', kind: 'npc', name: 'Prof. Baga', x: 16, y: 21, dir: 'down', palette: 'prof' },
    { id: 'tito', kind: 'npc', name: 'Tito', x: 15, y: 14, dir: 'down', palette: 'kid' },
    { id: 'ze', kind: 'npc', name: 'Velho Zé', x: 26, y: 22, dir: 'left', palette: 'old' },
    { id: 'nina', kind: 'npc', name: 'Nina', x: 23, y: 14, dir: 'right', palette: 'girl' },
    { id: 'sign1', kind: 'sign', name: 'Placa', x: 18, y: 12, dir: 'down', text: 'ROTA 1' },
    { id: 'sign2', kind: 'sign', name: 'Placa', x: 12, y: 21, dir: 'down', text: 'SÁVATOWN' },
  ];

  const items = [
    { id: 'item1', kind: 'balls', x: 31, y: 25, taken: false },
    { id: 'item2', kind: 'potion', x: 7, y: 6, taken: false },
    { id: 'item3', kind: 'balls', x: 24, y: 11, taken: false },
  ];

  // Reservar espaço à volta de coisas importantes para as árvores não bloquearem
  const reserved = new Set();
  const reserve = (x, y, r = 0) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) reserved.add(`${x + dx},${y + dy}`);
  };
  for (const b of buildings) {
    for (let y = b.y - 1; y <= b.y + b.h; y++) for (let x = b.x - 1; x <= b.x + b.w; x++) reserved.add(`${x},${y}`);
    reserve(b.door.x, b.door.y + 1, 1);
  }
  for (const n of npcs) reserve(n.x, n.y, 1);
  for (const it of items) reserve(it.x, it.y, 1);
  reserve(11, 20, 2); // início do jogador

  // Bosques em manchas, a crescer a partir das bordas
  for (let y = 2; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      if (tiles[y][x] !== '.') continue;
      if (reserved.has(`${x},${y}`)) continue;
      if (x >= 2 && x <= 27 && y >= 15 && y <= 26) continue; // vila limpa

      let adjNonGrass = false;
      for (let dy = -1; dy <= 1 && !adjNonGrass; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const ch = get(x + dx, y + dy);
          if (ch !== '.' && ch !== ',' && ch !== 'T') {
            adjNonGrass = true;
            break;
          }
        }
      }
      if (adjNonGrass) continue;

      let treeNeighbours = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (get(x + dx, y + dy) === 'T') treeNeighbours++;
        }
      }
      const chance = treeNeighbours >= 2 ? 0.45 : treeNeighbours === 1 ? 0.16 : 0.015;
      if (rng() < chance) set(x, y, 'T');
    }
  }

  // Flores espalhadas
  for (let y = 2; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      if (tiles[y][x] !== '.') continue;
      if (reserved.has(`${x},${y}`)) continue;
      if (rng() < (y >= 16 ? 0.09 : 0.05)) set(x, y, ',');
    }
  }

  return {
    tiles,
    W,
    H,
    buildings,
    npcs,
    items,
    start: { x: 11, y: 20, dir: 'down' },
  };
}
