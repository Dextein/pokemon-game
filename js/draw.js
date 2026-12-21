// Desenho de tudo: cenário, personagens, SubQmons e interface.

import { TILE, TYPE_COLORS, TYPE_NAMES } from './data.js';

const FONT_STACK = '"Courier New", ui-monospace, monospace';

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function hash2(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
}

function triangle(ctx, x1, y1, x2, y2, x3, y3) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
}

// ---------------------------------------------------------------- texto / UI

export function drawText(ctx, text, x, y, opts = {}) {
  const {
    size = 16,
    color = '#2c2416',
    align = 'left',
    baseline = 'top',
    weight = '700',
    family = FONT_STACK,
    alpha = 1,
  } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(text, x, y);
  ctx.restore();
}

// Devolve as linhas já quebradas, com o índice inicial de cada uma no texto original.
export function layoutText(ctx, text, maxWidth, font) {
  ctx.save();
  ctx.font = font;
  const words = [];
  const re = /\S+/g;
  let match;
  while ((match = re.exec(text))) words.push({ word: match[0], start: match.index });

  const lines = [];
  let line = null;
  for (const w of words) {
    if (!line) {
      line = { text: w.word, start: w.start, end: w.start + w.word.length };
    } else {
      const test = `${line.text} ${w.word}`;
      if (ctx.measureText(test).width > maxWidth) {
        lines.push(line);
        line = { text: w.word, start: w.start, end: w.start + w.word.length };
      } else {
        line.text = test;
        line.end = w.start + w.word.length;
      }
    }
  }
  if (line) lines.push(line);
  ctx.restore();
  return lines;
}

export function drawBox(ctx, x, y, w, h, opts = {}) {
  const { fill = '#fdf3d8', border = '#3a2e1f', radius = 12, shadow = true } = opts;
  ctx.save();
  if (shadow) {
    roundRect(ctx, x + 4, y + 5, w, h, radius);
    ctx.fillStyle = 'rgba(20, 14, 6, 0.28)';
    ctx.fill();
  }
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = border;
  ctx.stroke();

  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, Math.max(2, radius - 5));
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.stroke();
  ctx.restore();
}

export function drawHpBar(ctx, x, y, w, h, ratio) {
  ratio = clamp(ratio, 0, 1);
  ctx.save();
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, (h + 4) / 2);
  ctx.fillStyle = '#2c2416';
  ctx.fill();

  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = '#6b6150';
  ctx.fill();

  if (ratio > 0) {
    ctx.save();
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.clip();
    const color = ratio > 0.5 ? '#4cb84a' : ratio > 0.22 ? '#e8b23f' : '#d94b3f';
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * ratio, h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, y + 1, w * ratio, 2);
    ctx.restore();
  }
  ctx.restore();
}

export function drawXpBar(ctx, x, y, w, h, ratio) {
  ratio = clamp(ratio, 0, 1);
  ctx.save();
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = '#3c4a5c';
  ctx.fill();
  if (ratio > 0) {
    ctx.save();
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.clip();
    ctx.fillStyle = '#57c7e8';
    ctx.fillRect(x, y, w * ratio, h);
    ctx.restore();
  }
  ctx.restore();
}

export function drawTypeChip(ctx, type, x, y) {
  const label = (TYPE_NAMES[type] || type).toUpperCase();
  const w = 10 + label.length * 6.4;
  const h = 14;
  roundRect(ctx, x, y, w, h, 4);
  ctx.fillStyle = TYPE_COLORS[type] || '#888';
  ctx.fill();
  drawText(ctx, label, x + w / 2, y + h / 2 + 0.5, {
    size: 9,
    color: '#fff',
    align: 'center',
    baseline: 'middle',
    weight: '700',
  });
  return w;
}

export function drawKeyHint(ctx, cx, cy, label, time) {
  const bob = Math.sin(time * 4) * 2;
  const y = cy - 14 + bob;
  ctx.save();
  roundRect(ctx, cx - 9, y - 9, 18, 18, 6);
  ctx.fillStyle = '#fdf3d8';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#3a2e1f';
  ctx.stroke();
  drawText(ctx, label, cx, y + 1, {
    size: 12,
    align: 'center',
    baseline: 'middle',
    weight: '700',
    color: '#3a2e1f',
  });
  ctx.restore();
}

export function drawCursor(ctx, x, y, color = '#c95b32') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.lineTo(x + 9, y);
  ctx.lineTo(x, y + 6);
  ctx.closePath();
  ctx.fill();
}

export const PAUSE_OPTIONS = ['Equipa', 'Bolsa', 'Continuar'];

// Ecrã de equipa partilhado pelo combate e pelo menu de pausa.
export function drawPartyScreen(ctx, party, activeIndex, selectedIndex, opts = {}) {
  const { title = 'A tua equipa', hint = 'E escolhe · Q volta', activeLabel = 'EM COMBATE', time = 0 } = opts;

  ctx.fillStyle = 'rgba(8, 12, 16, 0.55)';
  ctx.fillRect(0, 0, 640, 480);

  drawBox(ctx, 40, 52, 560, 392);

  drawText(ctx, title, 64, 72, { size: 20 });
  drawText(ctx, hint, 576, 78, { size: 10, align: 'right', color: '#8a7a5a', weight: '400' });

  party.forEach((mon, i) => {
    const y = 104 + i * 52;
    const sel = selectedIndex === i;
    const active = i === activeIndex;

    roundRect(ctx, 60, y, 520, 44, 8);
    ctx.fillStyle = sel ? 'rgba(255, 203, 105, 0.45)' : 'rgba(255, 255, 255, 0.35)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = sel ? '#3a2e1f' : 'rgba(58, 46, 31, 0.25)';
    ctx.stroke();

    drawMonster(ctx, mon.species, 92, y + 38, 32, { facing: 'right', time: time + i });
    drawText(ctx, mon.species.name, 124, y + 8, { size: 14 });
    drawText(ctx, `Nv. ${mon.level}`, 124, y + 26, { size: 10, color: '#6a5a42' });

    drawHpBar(ctx, 300, y + 17, 150, 9, mon.hp / mon.maxHp);
    drawText(ctx, `${Math.ceil(mon.hp)}/${mon.maxHp}`, 458, y + 12, { size: 9, color: '#6a5a42' });

    if (active) {
      roundRect(ctx, 492, y + 12, 76, 20, 6);
      ctx.fillStyle = '#3f6fb8';
      ctx.fill();
      drawText(ctx, activeLabel, 530, y + 22.5, { size: 7.5, align: 'center', baseline: 'middle', color: '#fff' });
    } else if (mon.hp <= 0) {
      drawText(ctx, 'DESMAIADO', 568, y + 16, { size: 8, align: 'right', color: '#a83a32' });
    }
  });
}

export function drawPauseScreen(ctx, pause, opts = {}) {
  const { party = [], activeIndex = 0, bagItems = [], time = 0 } = opts;

  if (pause.screen === 'party' || pause.screen === 'potion') {
    const potion = pause.screen === 'potion';
    drawPartyScreen(ctx, party, activeIndex, pause.index, {
      title: potion ? 'Usar Poção em quem?' : 'A tua equipa',
      hint: potion ? 'E usar · Q voltar' : 'E escolher líder · Q voltar',
      activeLabel: 'LÍDER',
      time,
    });
    return;
  }

  ctx.fillStyle = 'rgba(10, 15, 20, 0.45)';
  ctx.fillRect(0, 0, 640, 480);

  if (pause.screen === 'bag') {
    drawBox(ctx, 130, 110, 380, 270);
    drawText(ctx, 'Bolsa', 320, 136, { size: 22, align: 'center' });

    if (!bagItems.length) {
      drawText(ctx, 'A bolsa está vazia...', 320, 222, { size: 15, align: 'center', color: '#6a5a42' });
    }
    bagItems.forEach((item, i) => {
      const y = 196 + i * 40;
      const sel = pause.index === i;
      if (sel) {
        roundRect(ctx, 162, y - 7, 316, 32, 8);
        ctx.fillStyle = 'rgba(255, 203, 105, 0.45)';
        ctx.fill();
        drawCursor(ctx, 176, y + 9);
      }
      drawText(ctx, item.label, 200, y, { size: 16, color: sel ? '#2c2416' : '#6a5a42' });
      if (item.key === 'ball') {
        drawText(ctx, 'só em combate', 458, y + 2, {
          size: 9,
          align: 'right',
          color: '#8a7a5a',
          weight: '400',
        });
      }
    });
    drawText(ctx, 'E escolher · Q voltar', 320, 352, {
      size: 10,
      align: 'center',
      color: '#8a7a5a',
      weight: '400',
    });
    return;
  }

  drawBox(ctx, 190, 120, 260, 234);
  drawText(ctx, 'Pausa', 320, 146, { size: 22, align: 'center' });
  PAUSE_OPTIONS.forEach((label, i) => {
    const y = 200 + i * 44;
    const sel = pause.index === i;
    if (sel) {
      roundRect(ctx, 222, y - 7, 196, 32, 8);
      ctx.fillStyle = 'rgba(255, 203, 105, 0.45)';
      ctx.fill();
      drawCursor(ctx, 236, y + 9);
    }
    drawText(ctx, label, 262, y, { size: 17, color: sel ? '#2c2416' : '#6a5a42' });
  });
  drawText(ctx, 'W/S mover · E escolher · Q fechar', 320, 330, {
    size: 10,
    align: 'center',
    color: '#8a7a5a',
    weight: '400',
  });
}

// ---------------------------------------------------------------- cenário

function drawGrassBase(ctx, px, py, x, y) {
  ctx.fillStyle = hash2(x, y) > 0.5 ? '#7cc35c' : '#77bd57';
  ctx.fillRect(px, py, TILE, TILE);

  ctx.fillStyle = 'rgba(58, 120, 44, 0.35)';
  const n = hash2(x, y) > 0.66 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const hx = hash2(x * 7 + i, y * 13 + i * 3);
    const hy = hash2(x * 11 + i * 5, y * 3 + i);
    const gx = Math.round(px + 3 + hx * (TILE - 9));
    const gy = Math.round(py + 5 + hy * (TILE - 11));
    ctx.fillRect(gx, gy, 2, 4);
    ctx.fillRect(gx + 3, gy + 2, 2, 3);
  }
}

function drawPathTile(ctx, px, py, x, y) {
  ctx.fillStyle = '#e6d3a0';
  ctx.fillRect(px, py, TILE, TILE);

  ctx.fillStyle = 'rgba(160, 130, 70, 0.32)';
  for (let i = 0; i < 4; i++) {
    const dx = hash2(x * 3 + i, y + i) * (TILE - 6) + 2;
    const dy = hash2(x + i, y * 5 + i) * (TILE - 6) + 2;
    ctx.fillRect(px + dx, py + dy, 2, 2);
  }
  if (hash2(x, y) > 0.72) {
    ctx.fillStyle = '#d2b97f';
    ctx.fillRect(px + 12, py + 18, 6, 3);
  }
}

function drawWaterTile(ctx, tiles, x, y, px, py, time) {
  ctx.fillStyle = '#4fa8d8';
  ctx.fillRect(px, py, TILE, TILE);

  const wave = Math.sin(time * 2 + x * 0.7 + y * 0.9);
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.fillRect(px + 6, py + 10 + wave * 2, 12, 2);
  ctx.fillRect(px + 16, py + 22 - wave * 2, 9, 2);

  ctx.fillStyle = 'rgba(30, 110, 160, 0.16)';
  ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);

  const isWater = (nx, ny) => tiles[ny]?.[nx] === '~';
  ctx.fillStyle = 'rgba(240, 250, 255, 0.55)';
  if (!isWater(x, y - 1)) ctx.fillRect(px, py, TILE, 2);
  if (!isWater(x, y + 1)) ctx.fillRect(px, py + TILE - 2, TILE, 2);
  if (!isWater(x - 1, y)) ctx.fillRect(px, py, 2, TILE);
  if (!isWater(x + 1, y)) ctx.fillRect(px + TILE - 2, py, 2, TILE);
}

function drawTree(ctx, px, py, x, y, time) {
  const sway = Math.sin(time * 1.1 + x * 0.9 + y * 0.7) * 1.4;

  ctx.fillStyle = '#7a5230';
  ctx.fillRect(px + 13, py + 18, 6, 12);
  ctx.fillStyle = '#5f3d22';
  ctx.fillRect(px + 18, py + 18, 2, 12);

  ctx.fillStyle = 'rgba(0,0,0,0.13)';
  ellipse(ctx, px + 17, py + 30, 9, 2.5);
  ctx.fill();

  ctx.fillStyle = '#2f6b33';
  ellipse(ctx, px + 16 + sway, py + 14, 15, 13);
  ctx.fill();
  ctx.fillStyle = '#3f8a3f';
  ellipse(ctx, px + 11 + sway, py + 11, 10, 9);
  ctx.fill();
  ellipse(ctx, px + 22 + sway, py + 12, 9, 8);
  ctx.fill();
  ctx.fillStyle = '#4fa84c';
  ellipse(ctx, px + 10 + sway, py + 8, 5, 4);
  ctx.fill();
  ctx.fillStyle = '#66bd5c';
  ellipse(ctx, px + 8 + sway, py + 6, 2.4, 2);
  ctx.fill();
}

function drawTallGrassBase(ctx, px, py, x, y, time) {
  ctx.fillStyle = 'rgba(40, 110, 40, 0.35)';
  ctx.fillRect(px, py, TILE, TILE);

  ctx.strokeStyle = '#2f7a33';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const bx = px + 3 + i * 5;
    const sway = Math.sin(time * 2 + x + y + i) * 2;
    ctx.beginPath();
    ctx.moveTo(bx, py + TILE - 1);
    ctx.quadraticCurveTo(bx + sway, py + 21, bx + sway * 2, py + 14);
    ctx.stroke();
  }
}

export function drawTallGrassOverlay(ctx, px, py, x, y, time) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = px + 2 + i * 4.5;
    const sway = Math.sin(time * 2.2 + x * 0.6 + y * 0.4 + i * 0.8) * 3;
    ctx.strokeStyle = i % 2 ? '#2c7a32' : '#3a8f3a';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(bx, py + TILE + 2);
    ctx.quadraticCurveTo(bx + sway * 0.6, py + 13, bx + sway, py + 3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFlowerTile(ctx, px, py, x, y) {
  for (let i = 0; i < 3; i++) {
    const fx = Math.round(px + 6 + hash2(x + i, y) * 20);
    const fy = Math.round(py + 8 + hash2(x, y + i) * 18);
    const col = ['#fff3f3', '#ffe27a', '#f0a0c0'][Math.floor(hash2(x * i + 1, y + i) * 3)];
    ctx.fillStyle = '#3a7a34';
    ctx.fillRect(fx, fy + 2, 1, 3);
    ctx.fillStyle = col;
    ctx.fillRect(fx - 2, fy, 2, 2);
    ctx.fillRect(fx + 1, fy, 2, 2);
    ctx.fillRect(fx, fy - 2, 2, 2);
    ctx.fillRect(fx, fy + 1, 2, 2);
    ctx.fillStyle = '#f2b43f';
    ctx.fillRect(fx, fy, 1, 1);
  }
}

function drawRock(ctx, px, py) {
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ellipse(ctx, px + 16, py + 28, 12, 4);
  ctx.fill();

  ctx.fillStyle = '#8a8f8a';
  ctx.beginPath();
  ctx.moveTo(px + 6, py + 27);
  ctx.quadraticCurveTo(px + 4, py + 14, px + 14, py + 9);
  ctx.quadraticCurveTo(px + 24, py + 4, px + 27, py + 17);
  ctx.quadraticCurveTo(px + 29, py + 27, px + 22, py + 27);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a8ada6';
  ctx.beginPath();
  ctx.moveTo(px + 10, py + 22);
  ctx.quadraticCurveTo(px + 10, py + 13, px + 17, py + 11);
  ctx.quadraticCurveTo(px + 14, py + 18, px + 17, py + 23);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6f746f';
  ctx.fillRect(px + 8, py + 25, 16, 2);
}

function drawTile(ctx, tiles, x, y, time) {
  const px = x * TILE;
  const py = y * TILE;
  const ch = tiles[y][x];

  drawGrassBase(ctx, px, py, x, y);

  if (ch === '=') drawPathTile(ctx, px, py, x, y);
  else if (ch === '~') drawWaterTile(ctx, tiles, x, y, px, py, time);
  else if (ch === 'T') drawTree(ctx, px, py, x, y, time);
  else if (ch === '"') drawTallGrassBase(ctx, px, py, x, y, time);
  else if (ch === ',') drawFlowerTile(ctx, px, py, x, y);
  else if (ch === 'r') drawRock(ctx, px, py);
}

// ---------------------------------------------------------------- edifícios

export function drawBuilding(ctx, b, time) {
  const x = b.x * TILE;
  const y = b.y * TILE;
  const w = b.w * TILE;
  const h = b.h * TILE;
  const wallTop = y + h - TILE;

  const roofs = {
    center: { main: '#d9564a', dark: '#a83a32', light: '#ef7a66' },
    lab: { main: '#4a7d9e', dark: '#32607c', light: '#6fa3c2' },
    house: { main: '#c77b3e', dark: '#9a5a26', light: '#e39a58' },
  };
  const roof = roofs[b.kind] || roofs.house;

  ctx.save();

  // sombra no chão
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, x + w / 2, wallTop + TILE - 2, w / 2 + 4, 7);
  ctx.fill();

  // parede
  ctx.fillStyle = '#efe2c4';
  ctx.fillRect(x + 4, wallTop - 2, w - 8, TILE + 2);
  ctx.fillStyle = '#d9c8a4';
  ctx.fillRect(x + 4, wallTop + TILE - 6, w - 8, 6);
  ctx.strokeStyle = '#5a4a32';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 4, wallTop - 2, w - 8, TILE + 2);

  // telhado
  ctx.beginPath();
  ctx.moveTo(x - 8, wallTop + 6);
  ctx.lineTo(x + 10, y - 2);
  ctx.lineTo(x + w - 10, y - 2);
  ctx.lineTo(x + w + 8, wallTop + 6);
  ctx.closePath();
  ctx.fillStyle = roof.main;
  ctx.fill();
  ctx.strokeStyle = '#4a3626';
  ctx.lineWidth = 3;
  ctx.stroke();

  // faixas do telhado
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x - 8, wallTop + 6);
  ctx.lineTo(x + 10, y - 2);
  ctx.lineTo(x + w - 10, y - 2);
  ctx.lineTo(x + w + 8, wallTop + 6);
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = roof.dark;
  for (let i = 0; i < 5; i++) {
    ctx.fillRect(x - 10, y + 10 + i * 12, w + 20, 4);
  }
  ctx.fillStyle = roof.light;
  ctx.beginPath();
  ctx.moveTo(x - 8, wallTop + 6);
  ctx.lineTo(x + 10, y - 2);
  ctx.lineTo(x + w * 0.45, y - 2);
  ctx.lineTo(x + w * 0.2, wallTop + 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x - 8, wallTop + 4, w + 16, 3);

  // chaminé
  ctx.fillStyle = '#b6a488';
  ctx.fillRect(x + w - 34, y + 4, 12, 18);
  ctx.fillStyle = '#8f7f66';
  ctx.fillRect(x + w - 36, y + 2, 16, 5);
  if (b.kind === 'house') {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ellipse(ctx, x + w - 28 + Math.sin(time) * 2, y - 6, 6, 4);
    ctx.fill();
    ellipse(ctx, x + w - 22 + Math.sin(time + 1) * 3, y - 12, 4, 3);
    ctx.fill();
  }

  // janelas
  const winY = wallTop + 8;
  for (const wx of [x + 16, x + w - 40]) {
    ctx.fillStyle = '#7fb7d6';
    roundRect(ctx, wx, winY, 24, 18, 3);
    ctx.fill();
    ctx.strokeStyle = '#5a4a32';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(wx + 3, winY + 3, 7, 3);
  }

  // porta
  const dx = b.door.x * TILE;
  const dy = b.door.y * TILE;
  ctx.fillStyle = '#5a3a22';
  roundRect(ctx, dx + 5, dy + 4, TILE - 10, TILE - 2, 5);
  ctx.fill();
  ctx.strokeStyle = '#3a2514';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#c9a45a';
  ctx.beginPath();
  ctx.arc(dx + TILE - 10, dy + 20, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(dx + 8, dy + 7, 5, TILE - 10);

  // símbolo / placa
  if (b.kind === 'center') {
    ctx.fillStyle = '#fff';
    roundRect(ctx, x + w / 2 - 11, y + 14, 22, 22, 5);
    ctx.fill();
    ctx.strokeStyle = '#a83a32';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#d9564a';
    ctx.fillRect(x + w / 2 - 2, y + 18, 4, 14);
    ctx.fillRect(x + w / 2 - 7, y + 23, 14, 4);
  } else if (b.kind === 'lab') {
    ctx.fillStyle = '#fdf3d8';
    roundRect(ctx, x + w / 2 - 16, y + 18, 32, 14, 4);
    ctx.fill();
    drawText(ctx, 'LAB', x + w / 2, y + 25, { size: 9, align: 'center', baseline: 'middle', color: '#32607c' });
  } else {
    ctx.fillStyle = '#7a4b2a';
    roundRect(ctx, x + w / 2 - 12, y + 18, 24, 12, 3);
    ctx.fill();
    drawText(ctx, 'CASA', x + w / 2, y + 24, { size: 8, align: 'center', baseline: 'middle', color: '#fdf3d8' });
  }

  ctx.restore();
}

// ---------------------------------------------------------------- objetos

export function drawSign(ctx, npc) {
  const px = npc.x * TILE;
  const py = npc.y * TILE;
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ellipse(ctx, px + 16, py + 30, 9, 3);
  ctx.fill();
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(px + 14, py + 16, 4, 14);
  ctx.fillStyle = '#a8763f';
  roundRect(ctx, px + 4, py + 5, 24, 14, 3);
  ctx.fill();
  ctx.strokeStyle = '#6d4a26';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(60,40,20,0.6)';
  ctx.fillRect(px + 8, py + 9, 16, 2);
  ctx.fillRect(px + 8, py + 13, 10, 2);
}

export function drawBall(ctx, cx, cy, r, rotation = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);

  ctx.fillStyle = '#d94b3f';
  ctx.beginPath();
  ctx.arc(0, 0, r, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = '#f7f3ea';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI);
  ctx.fill();

  ctx.fillStyle = '#2b2b33';
  ctx.fillRect(-r, -1.5, r * 2, 3);

  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.strokeStyle = '#2b2b33';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#2b2b33';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-r * 0.35, -r * 0.45, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGroundItem(ctx, item, px, py, time) {
  const bob = Math.sin(time * 3 + item.x) * 2;
  if (item.kind === 'balls') {
    drawBall(ctx, px + 16, py + 19 + bob, 8);
  } else {
    const cx = px + 16;
    const cy = py + 19 + bob;
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ellipse(ctx, cx, py + 28, 8, 3);
    ctx.fill();
    ctx.fillStyle = '#cfe3ef';
    roundRect(ctx, cx - 6, cy - 8, 12, 14, 4);
    ctx.fill();
    ctx.strokeStyle = '#5b7280';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#e86a8a';
    roundRect(ctx, cx - 4, cy - 2, 8, 7, 2);
    ctx.fill();
    ctx.fillStyle = '#8a6a3a';
    ctx.fillRect(cx - 3, cy - 11, 6, 4);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(cx - 4, cy - 6, 2, 4);
  }
  const spark = Math.sin(time * 4 + item.y) * 0.5 + 0.5;
  ctx.fillStyle = `rgba(255,255,255,${0.35 + spark * 0.4})`;
  ctx.fillRect(px + 26, py + 8, 2, 2);
  ctx.fillRect(px + 8, py + 13, 1.5, 1.5);
}

// ---------------------------------------------------------------- pessoas

export const PERSON_PALETTES = {
  player: { skin: '#f2c79a', hair: '#5a3a22', hat: '#d94b3f', shirt: '#3f6fb8', pants: '#2b3448', shoes: '#20242e' },
  nurse: { skin: '#f2c79a', hair: '#e88ab0', hat: '#fbf7f2', shirt: '#fbf7f2', pants: '#e88ab0', shoes: '#cfc5bc', capCross: true },
  prof: { skin: '#e8b98a', hair: '#cfcfcf', hat: null, shirt: '#f2ede2', pants: '#5c5348', shoes: '#3a332b', glasses: true },
  kid: { skin: '#f2c79a', hair: '#3f2a18', hat: '#5aa84a', shirt: '#f0c94a', pants: '#4a6f3a', shoes: '#3a2a1a' },
  old: { skin: '#e0b48a', hair: '#d8d4cc', hat: null, shirt: '#8a6f4a', pants: '#4a4034', shoes: '#2e2620', beard: true },
  girl: { skin: '#f4cba4', hair: '#7a4a8a', hat: null, shirt: '#e8a03f', pants: '#6a4a8a', shoes: '#3a2a3a' },
};

export function drawPerson(ctx, px, py, dir, walk, paletteName = 'player', scale = 1) {
  const pal = PERSON_PALETTES[paletteName] || PERSON_PALETTES.player;
  const active = walk >= 0;
  const swing = active ? Math.sin(walk * Math.PI * 2) : 0;
  const bob = active ? Math.abs(Math.sin(walk * Math.PI)) * 1.3 : 0;
  const liftA = active ? Math.max(0, swing) * 2.5 : 0;
  const liftB = active ? Math.max(0, -swing) * 2.5 : 0;
  const armSwing = active ? swing * 2 : 0;
  const side = dir === 'left' || dir === 'right';

  ctx.save();
  ctx.translate(Math.round(px), Math.round(py - bob));
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ellipse(ctx, 0, 1.5, 9, 3.2);
  ctx.fill();

  if (dir === 'left') ctx.scale(-1, 1);

  // pernas
  ctx.fillStyle = pal.pants;
  ctx.fillRect(-5, -8 - liftA, 4, 6.5);
  ctx.fillRect(1, -8 - liftB, 4, 6.5);
  ctx.fillStyle = pal.shoes;
  ctx.fillRect(-5, -2 - liftA, 4.5, 2.2);
  ctx.fillRect(1, -2 - liftB, 4.5, 2.2);

  // corpo
  ctx.fillStyle = pal.shirt;
  roundRect(ctx, -6, -17, 12, 10, 3);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(-6, -9, 12, 2);

  // braços
  ctx.fillStyle = pal.shirt;
  if (side) {
    ctx.fillRect(2, -16 + armSwing, 3, 5.5);
  } else {
    ctx.fillRect(-8.2, -16 - armSwing, 2.8, 5.5);
    ctx.fillRect(5.4, -16 + armSwing, 2.8, 5.5);
  }
  ctx.fillStyle = pal.skin;
  if (side) {
    ctx.fillRect(2, -10.8 + armSwing, 3, 2);
  } else {
    ctx.fillRect(-8.2, -10.8 - armSwing, 2.8, 2);
    ctx.fillRect(5.4, -10.8 + armSwing, 2.8, 2);
  }

  // pescoço
  ctx.fillStyle = pal.skin;
  ctx.fillRect(-2, -19, 4, 3);

  // cabeça
  ctx.fillStyle = pal.skin;
  ctx.beginPath();
  ctx.arc(0, -23, 6.4, 0, Math.PI * 2);
  ctx.fill();

  if (dir === 'up') {
    ctx.fillStyle = pal.hat || pal.hair;
    ctx.beginPath();
    ctx.arc(0, -23, 6.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (dir === 'down') {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(0, -23.6, 6.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-6.4, -23.6, 2, 4);
    ctx.fillRect(4.4, -23.6, 2, 4);

    ctx.fillStyle = '#2a2530';
    ctx.fillRect(-3.2, -23, 1.7, 2);
    ctx.fillRect(1.5, -23, 1.7, 2);
    ctx.fillStyle = 'rgba(90,40,40,0.55)';
    ctx.fillRect(-1, -19.3, 2, 1);
  } else {
    ctx.fillStyle = pal.hair;
    ctx.beginPath();
    ctx.arc(-1.2, -23.4, 6.2, Math.PI * 0.55, Math.PI * 1.5);
    ctx.fill();
    ctx.fillStyle = '#2a2530';
    ctx.fillRect(2.4, -23.2, 1.7, 2);
    ctx.fillStyle = pal.skin;
    ctx.fillRect(6, -21.8, 1.6, 1.6);
    ctx.fillStyle = 'rgba(90,40,40,0.55)';
    ctx.fillRect(3.4, -19.6, 2, 1);
  }

  if (pal.glasses && dir !== 'up') {
    ctx.strokeStyle = '#4a4a52';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(-2.3, -22, 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2.3, -22, 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.3, -22);
    ctx.lineTo(0.3, -22);
    ctx.stroke();
  }

  if (pal.beard && dir !== 'up') {
    ctx.fillStyle = '#e8e4da';
    ctx.beginPath();
    ctx.moveTo(-4.5, -20);
    ctx.quadraticCurveTo(0, -14.5, 4.5, -20);
    ctx.quadraticCurveTo(0, -18, -4.5, -20);
    ctx.fill();
  }

  if (pal.hat) {
    ctx.fillStyle = pal.hat;
    if (dir === 'down') {
      ctx.beginPath();
      ctx.arc(0, -24.8, 6.6, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-7, -25, 14, 2.2);
    } else if (dir === 'up') {
      ctx.beginPath();
      ctx.arc(0, -24.8, 6.6, Math.PI, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, -24.8, 6.4, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(0, -25, 7, 2.2);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.arc(-2, -27.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (pal.capCross) {
    ctx.fillStyle = '#e8586f';
    ctx.fillRect(-1, -29, 2, 6);
    ctx.fillRect(-3, -27, 6, 2);
  }

  ctx.restore();
}

// ---------------------------------------------------------------- SubQmons

function monsterEye(ctx, x, y, r) {
  ctx.fillStyle = '#fff';
  ellipse(ctx, x, y, r * 1.05, r * 1.25);
  ctx.fill();
  ctx.fillStyle = '#22242e';
  ellipse(ctx, x + r * 0.18, y + r * 0.12, r * 0.55, r * 0.8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + r * 0.35, y - r * 0.35, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

function monsterMouth(ctx, x, y, w, color = 'rgba(40,30,30,0.7)') {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, w, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

function flamePath(ctx, x, y, w, h, wobble) {
  ctx.beginPath();
  ctx.moveTo(x - w * 0.5, y);
  ctx.bezierCurveTo(x - w, y - h * 0.35, x - w * 0.45, y - h * 0.75, x + wobble, y - h);
  ctx.bezierCurveTo(x + w * 0.75, y - h * 0.55, x + w, y - h * 0.2, x + w * 0.5, y);
  ctx.closePath();
}

function leafPath(ctx, x, y, dx, dy) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + dx * 0.15, y + dy * 0.85, x + dx, y + dy);
  ctx.quadraticCurveTo(x + dx * 0.95, y + dy * 0.15, x, y);
  ctx.closePath();
}

export function drawMonster(ctx, species, cx, cy, size, opts = {}) {
  const { facing = 'right', time = 0, alpha = 1, flash = 0 } = opts;
  const c = species.colors;
  const u = size / 100;
  const dir = facing === 'left' ? -1 : 1;
  const bob = Math.sin(time * 3 + (species.id?.length || 0)) * size * 0.012;
  const wobble = Math.sin(time * 9) * 2;

  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(cx, cy + bob);

  // sombra
  ctx.fillStyle = 'rgba(0,0,0,0.20)';
  ellipse(ctx, 0, 2, size * 0.3, size * 0.06);
  ctx.fill();

  ctx.scale(u * dir, u);
  if (flash > 0) ctx.filter = `brightness(${1 + flash * 3})`;

  const shape = species.shape;

  if (shape === 'flame') {
    ctx.fillStyle = c.accent;
    flamePath(ctx, -24, -24, 24, 44, wobble);
    ctx.fill();
    ctx.fillStyle = '#ff9d3f';
    flamePath(ctx, -23, -22, 15, 30, wobble * 0.6);
    ctx.fill();
    ctx.fillStyle = '#ffd75e';
    flamePath(ctx, -22, -20, 8, 17, wobble * 0.4);
    ctx.fill();

    ctx.fillStyle = c.accent;
    ellipse(ctx, -13, -3, 9, 5);
    ctx.fill();
    ellipse(ctx, 15, -3, 9, 5);
    ctx.fill();

    ctx.fillStyle = c.body;
    ellipse(ctx, 0, -27, 27, 24);
    ctx.fill();
    ctx.fillStyle = c.belly;
    ellipse(ctx, 3, -18, 17, 12);
    ctx.fill();

    ctx.fillStyle = c.body;
    ellipse(ctx, 7, -48, 20, 17);
    ctx.fill();

    ctx.fillStyle = c.accent;
    triangle(ctx, -7, -57, -13, -69, 1, -62);
    ctx.fill();
    triangle(ctx, 13, -59, 8, -71, 22, -63);
    ctx.fill();

    ctx.fillStyle = c.accent;
    ellipse(ctx, -24, -26, 6, 9);
    ctx.fill();
    ellipse(ctx, 25, -24, 6, 9);
    ctx.fill();

    monsterEye(ctx, -3, -50, 4.6);
    monsterEye(ctx, 16, -50, 4.6);
    monsterMouth(ctx, 7, -38, 5);
    ctx.fillStyle = 'rgba(240,90,60,0.35)';
    ellipse(ctx, -9, -42, 4, 2.5);
    ctx.fill();
    ellipse(ctx, 23, -42, 4, 2.5);
    ctx.fill();
  } else if (shape === 'drop') {
    ctx.fillStyle = c.body;
    ctx.beginPath();
    ctx.moveTo(0, -78);
    ctx.bezierCurveTo(20, -54, 31, -40, 29, -21);
    ctx.bezierCurveTo(27, -2, -27, -2, -29, -21);
    ctx.bezierCurveTo(-31, -40, -20, -54, 0, -78);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = c.belly;
    ellipse(ctx, 1, -19, 17, 11);
    ctx.fill();

    ctx.fillStyle = c.accent;
    ellipse(ctx, -30, -27, 8, 14);
    ctx.fill();
    ellipse(ctx, 30, -27, 8, 14);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ellipse(ctx, -9, -55, 5, 9);
    ctx.fill();

    monsterEye(ctx, -8, -40, 5);
    monsterEye(ctx, 10, -40, 5);
    monsterMouth(ctx, 1, -27, 6);
  } else if (shape === 'leaf') {
    ctx.strokeStyle = '#3f7a33';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.quadraticCurveTo(2, -46, 4, -50);
    ctx.stroke();

    ctx.fillStyle = c.accent;
    leafPath(ctx, 2, -46, 24, -26);
    ctx.fill();
    ctx.fillStyle = '#6fbf55';
    leafPath(ctx, 0, -44, -18, -22);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,70,30,0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(2, -46);
    ctx.quadraticCurveTo(14, -58, 24, -70);
    ctx.stroke();

    ctx.fillStyle = c.accent;
    ellipse(ctx, -12, -3, 8, 5);
    ctx.fill();
    ellipse(ctx, 13, -3, 8, 5);
    ctx.fill();

    ctx.fillStyle = c.body;
    ellipse(ctx, 0, -24, 26, 23);
    ctx.fill();
    ctx.fillStyle = c.belly;
    ellipse(ctx, 3, -17, 15, 11);
    ctx.fill();

    monsterEye(ctx, -7, -27, 4.6);
    monsterEye(ctx, 9, -27, 4.6);
    monsterMouth(ctx, 1, -15, 5);
  } else if (shape === 'quad') {
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-24, -22);
    ctx.quadraticCurveTo(-47, -20, -45, -44);
    ctx.stroke();

    ctx.fillStyle = c.accent;
    for (const lx of [-24, -10, 6]) {
      roundRect(ctx, lx, -10, 8, 10, 3);
      ctx.fill();
    }

    ctx.fillStyle = c.body;
    ellipse(ctx, -6, -22, 28, 18);
    ctx.fill();
    ctx.fillStyle = c.belly;
    ellipse(ctx, -4, -15, 17, 9);
    ctx.fill();

    ctx.fillStyle = c.body;
    ellipse(ctx, 22, -36, 17, 15);
    ctx.fill();

    ctx.fillStyle = c.accent;
    triangle(ctx, 13, -47, 7, -61, 22, -51);
    ctx.fill();
    triangle(ctx, 28, -48, 37, -59, 37, -43);
    ctx.fill();

    ctx.fillStyle = 'rgba(240,160,160,0.5)';
    ellipse(ctx, 28, -30, 4, 2.4);
    ctx.fill();

    monsterEye(ctx, 18, -38, 4);
    monsterEye(ctx, 30, -38, 4);
    ctx.fillStyle = '#5a3a3a';
    ellipse(ctx, 37, -30, 2.4, 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(70,50,40,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(35, -28);
    ctx.lineTo(48, -24);
    ctx.moveTo(35, -31);
    ctx.lineTo(49, -32);
    ctx.stroke();
  } else if (shape === 'bird') {
    ctx.strokeStyle = '#e8a03f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(-6, 0);
    ctx.moveTo(8, -10);
    ctx.lineTo(8, 0);
    ctx.stroke();
    ctx.fillStyle = '#e8a03f';
    ellipse(ctx, -6, 0, 5, 2);
    ctx.fill();
    ellipse(ctx, 8, 0, 5, 2);
    ctx.fill();

    ctx.fillStyle = c.accent;
    triangle(ctx, -18, -30, -48, -44, -40, -18);
    ctx.fill();

    ctx.fillStyle = c.body;
    ellipse(ctx, 0, -28, 24, 22);
    ctx.fill();
    ctx.fillStyle = c.belly;
    ellipse(ctx, 6, -22, 14, 12);
    ctx.fill();

    ctx.fillStyle = c.accent;
    ellipse(ctx, -11, -30, 12, 16);
    ctx.fill();

    ctx.fillStyle = c.body;
    ellipse(ctx, 14, -50, 14, 13);
    ctx.fill();

    ctx.fillStyle = '#e8a03f';
    triangle(ctx, 26, -53, 42, -48, 26, -43);
    ctx.fill();

    ctx.fillStyle = c.accent;
    triangle(ctx, 9, -62, 4, -74, 17, -64);
    ctx.fill();

    monsterEye(ctx, 18, -52, 3.6);
  } else {
    // blob
    ctx.fillStyle = c.accent;
    ellipse(ctx, -15, -3, 10, 5);
    ctx.fill();
    ellipse(ctx, 16, -3, 10, 5);
    ctx.fill();

    ctx.fillStyle = c.accent;
    triangle(ctx, -8, -50, 0, -68, 8, -50);
    ctx.fill();

    ctx.fillStyle = c.body;
    ellipse(ctx, 0, -26, 32, 26);
    ctx.fill();
    ctx.fillStyle = c.belly;
    ellipse(ctx, 2, -17, 20, 14);
    ctx.fill();

    ctx.fillStyle = c.accent;
    ellipse(ctx, -34, -26, 6, 10);
    ctx.fill();
    ellipse(ctx, 34, -26, 6, 10);
    ctx.fill();

    monsterEye(ctx, -10, -32, 5);
    monsterEye(ctx, 12, -32, 5);
    monsterMouth(ctx, 1, -19, 7);

    ctx.fillStyle = 'rgba(220,120,120,0.35)';
    ellipse(ctx, -22, -22, 4.5, 2.6);
    ctx.fill();
    ellipse(ctx, 24, -22, 4.5, 2.6);
    ctx.fill();

    if (species.id === 'douradinho') {
      const tw = (Math.sin(time * 4) * 0.5 + 0.5) * 0.7 + 0.3;
      ctx.fillStyle = `rgba(255,250,200,${tw})`;
      for (const [sx, sy, sr] of [[-34, -54, 3], [30, -58, 2], [38, -14, 2.5]]) {
        ctx.beginPath();
        ctx.moveTo(sx, sy - sr * 2);
        ctx.lineTo(sx + sr * 0.6, sy - sr * 0.6);
        ctx.lineTo(sx + sr * 2, sy);
        ctx.lineTo(sx + sr * 0.6, sy + sr * 0.6);
        ctx.lineTo(sx, sy + sr * 2);
        ctx.lineTo(sx - sr * 0.6, sy + sr * 0.6);
        ctx.lineTo(sx - sr * 2, sy);
        ctx.lineTo(sx - sr * 0.6, sy - sr * 0.6);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

// ---------------------------------------------------------------- cena do mapa

export function drawWorldScene(ctx, world, player, camX, camY, time) {
  const { tiles, W, H } = world;
  const vw = ctx.canvas.width;
  const vh = ctx.canvas.height;

  const x0 = Math.max(0, Math.floor(camX / TILE) - 1);
  const y0 = Math.max(0, Math.floor(camY / TILE) - 1);
  const x1 = Math.min(W - 1, Math.ceil((camX + vw) / TILE) + 1);
  const y1 = Math.min(H - 1, Math.ceil((camY + vh) / TILE) + 1);

  ctx.save();
  ctx.translate(-Math.round(camX), -Math.round(camY));

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) drawTile(ctx, tiles, x, y, time);
  }

  const drawables = [];
  for (const b of world.buildings) {
    drawables.push({ y: (b.y + b.h) * TILE, draw: () => drawBuilding(ctx, b, time) });
  }
  for (const n of world.npcs) {
    drawables.push({
      y: (n.y + 1) * TILE,
      draw: () =>
        n.kind === 'sign'
          ? drawSign(ctx, n)
          : drawPerson(ctx, (n.x + 0.5) * TILE, (n.y + 1) * TILE, n.dir, -1, n.palette),
    });
  }
  for (const it of world.items) {
    if (it.taken) continue;
    drawables.push({
      y: (it.y + 1) * TILE,
      draw: () => drawGroundItem(ctx, it, it.x * TILE, it.y * TILE, time),
    });
  }
  drawables.push({
    y: (player.renderY + 1) * TILE,
    draw: () =>
      drawPerson(ctx, (player.renderX + 0.5) * TILE, (player.renderY + 1) * TILE, player.dir, player.walk, 'player'),
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (tiles[y][x] === '"') drawTallGrassOverlay(ctx, x * TILE, y * TILE, x, y, time);
    }
  }

  ctx.restore();
}

// ---------------------------------------------------------------- ecrã de título

function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ellipse(ctx, x, y, 34 * s, 16 * s);
  ctx.fill();
  ellipse(ctx, x - 22 * s, y + 6 * s, 20 * s, 11 * s);
  ctx.fill();
  ellipse(ctx, x + 24 * s, y + 5 * s, 22 * s, 12 * s);
  ctx.fill();
  ellipse(ctx, x + 4 * s, y - 10 * s, 20 * s, 12 * s);
  ctx.fill();
}

export function drawTitle(ctx, time, starters) {
  const g = ctx.createLinearGradient(0, 0, 0, 480);
  g.addColorStop(0, '#9fd8f0');
  g.addColorStop(0.55, '#ddf0d8');
  g.addColorStop(1, '#8ac96a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 640, 480);

  // sol
  ctx.fillStyle = 'rgba(255, 240, 180, 0.45)';
  ctx.beginPath();
  ctx.arc(518, 88, 58, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(518, 88, 38, 0, Math.PI * 2);
  ctx.fill();

  // nuvens
  drawCloud(ctx, 112 + Math.sin(time * 0.2) * 10, 86, 1);
  drawCloud(ctx, 360 + Math.sin(time * 0.16 + 2) * 14, 56, 0.7);
  drawCloud(ctx, 580 + Math.sin(time * 0.18 + 4) * 8, 160, 0.55);

  // colinas
  ctx.fillStyle = '#a7d98a';
  ellipse(ctx, 120, 360, 260, 100);
  ctx.fill();
  ellipse(ctx, 520, 370, 300, 110);
  ctx.fill();
  ctx.fillStyle = '#8ac96a';
  ctx.fillRect(0, 330, 640, 150);

  // árvores
  for (const [tx, ty, s] of [[40, 330, 1.1], [600, 320, 1.2], [260, 350, 0.8], [420, 345, 0.75]]) {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(tx - 3 * s, ty - 20 * s, 6 * s, 24 * s);
    ctx.fillStyle = '#3f8a3f';
    ellipse(ctx, tx, ty - 34 * s, 22 * s, 18 * s);
    ctx.fill();
    ctx.fillStyle = '#4fa84c';
    ellipse(ctx, tx - 8 * s, ty - 44 * s, 10 * s, 8 * s);
    ctx.fill();
  }

  // título
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 76px "Segoe UI", system-ui, sans-serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#3a2e1f';
  ctx.strokeText('SubQmon', 320, 182);
  ctx.fillStyle = '#7a4b12';
  ctx.fillText('SubQmon', 320, 188);
  ctx.fillStyle = '#ffcb69';
  ctx.fillText('SubQmon', 320, 180);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = '900 76px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SubQmon', 316, 172);
  ctx.restore();

  // bolinha ao lado do título
  drawBall(ctx, 548, 148, 18, Math.sin(time * 2) * 0.2);

  // subtítulo
  ctx.save();
  roundRect(ctx, 190, 206, 260, 30, 15);
  ctx.fillStyle = '#fdf3d8';
  ctx.fill();
  ctx.strokeStyle = '#3a2e1f';
  ctx.lineWidth = 3;
  ctx.stroke();
  drawText(ctx, 'Aventura em Sávatown', 320, 221, { size: 14, align: 'center', baseline: 'middle', color: '#3a2e1f' });
  ctx.restore();

  // parceiros
  starters.forEach((s, i) => {
    const x = 170 + i * 150;
    drawMonster(ctx, s, x, 400 + Math.sin(time * 2 + i) * 3, 86, { time: time + i * 0.7, facing: 'right' });
  });

  // prompt
  const blink = Math.sin(time * 3.2) > -0.35;
  if (blink) {
    drawText(ctx, 'Pressiona E para começar', 320, 444, {
      size: 16,
      align: 'center',
      color: '#243024',
      weight: '700',
    });
  }
  drawText(ctx, 'WASD / setas para andar · E para interagir', 320, 466, {
    size: 11,
    align: 'center',
    color: 'rgba(30, 50, 30, 0.65)',
  });
}
