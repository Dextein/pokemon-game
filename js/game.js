// Motor do jogo: entrada, som, mapa, diálogos e ligação ao combate.

import {
  TILE,
  SPECIES,
  TYPE_NAMES,
  ENCOUNTERS,
  createMon,
  buildWorld,
} from './data.js';
import {
  clamp,
  drawBox,
  drawKeyHint,
  drawMonster,
  drawPauseScreen,
  drawText,
  drawTitle,
  drawTypeChip,
  drawWorldScene,
  ellipse,
  layoutText,
  PAUSE_OPTIONS,
  roundRect,
} from './draw.js';
import { Battle } from './battle.js';

const STEP_TIME = 0.16;
const CONFIRM = ['KeyE', 'Space', 'Enter'];
const DIR_VEC = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

const PREVENT = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();

    window.addEventListener('keydown', (e) => {
      if (PREVENT.has(e.code)) e.preventDefault();
      if (!this.held.has(e.code)) this.pressed.add(e.code);
      this.held.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
    });
    window.addEventListener('blur', () => this.held.clear());
  }

  isDown(...codes) {
    return codes.some((c) => this.held.has(c));
  }

  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  endFrame() {
    this.pressed.clear();
  }
}

class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastStep = 0;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur = 0.08, type = 'square', vol = 0.03, when = 0) {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  play(name) {
    switch (name) {
      case 'cursor':
        this.tone(660, 0.05, 'square', 0.018);
        break;
      case 'confirm':
        this.tone(880, 0.07, 'square', 0.026);
        this.tone(1180, 0.06, 'square', 0.018, 0.05);
        break;
      case 'cancel':
        this.tone(330, 0.08, 'triangle', 0.026);
        break;
      case 'bump':
        this.tone(110, 0.05, 'square', 0.016);
        break;
      case 'step': {
        const now = performance.now();
        if (now - this.lastStep < 120) return;
        this.lastStep = now;
        this.tone(170 + Math.random() * 40, 0.03, 'triangle', 0.01);
        break;
      }
      case 'encounter':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.09, 'square', 0.032, i * 0.08));
        break;
      case 'hit':
        this.tone(150, 0.12, 'sawtooth', 0.045);
        this.tone(90, 0.16, 'square', 0.035, 0.03);
        break;
      case 'throw':
        this.tone(500, 0.07, 'triangle', 0.025);
        this.tone(300, 0.1, 'triangle', 0.02, 0.06);
        break;
      case 'heal':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.1, 'triangle', 0.026, i * 0.09));
        break;
      case 'level':
        [659, 784, 988, 1318].forEach((f, i) => this.tone(f, 0.1, 'square', 0.026, i * 0.08));
        break;
      case 'catch':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.03, i * 0.1));
        break;
      case 'break':
        this.tone(300, 0.1, 'square', 0.035);
        this.tone(200, 0.12, 'square', 0.035, 0.08);
        break;
      case 'flee':
        this.tone(400, 0.08, 'triangle', 0.026);
        this.tone(300, 0.1, 'triangle', 0.026, 0.08);
        break;
      default:
        break;
    }
  }
}

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input();
    this.sound = new Sound();

    this.world = buildWorld();
    this.party = [];
    this.activeIndex = 0;
    this.bag = { potions: 3, balls: 5 };

    const start = this.world.start;
    this.player = {
      x: start.x,
      y: start.y,
      dir: start.dir,
      moving: false,
      fromX: start.x,
      fromY: start.y,
      toX: start.x,
      toY: start.y,
      t: 0,
      renderX: start.x,
      renderY: start.y,
      walk: -1,
      bumpCd: 0,
    };

    this.mode = 'title';
    this.time = 0;
    this.dialog = null;
    this.starterMenu = null;
    this.pause = null;
    this.battle = null;
    this.flash = 0;
    this.encounterCooldown = 0;
    this.toast = null;
  }

  // ------------------------------------------------------------- ciclo

  update(dt) {
    this.time += dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.toast) {
      this.toast.t -= dt;
      if (this.toast.t <= 0) this.toast = null;
    }

    if (this.input.wasPressed('KeyM')) {
      this.sound.muted = !this.sound.muted;
      this.toast = { text: this.sound.muted ? 'Som desligado' : 'Som ligado', t: 1.2 };
    }

    if (this.mode === 'title') {
      this.updateTitle();
      return;
    }
    if (this.battle) {
      this.battle.update(dt, this.input);
      return;
    }
    if (this.dialog) {
      this.updateDialog(dt);
      return;
    }
    if (this.starterMenu) {
      this.updateStarterMenu();
      return;
    }
    if (this.pause) {
      this.updatePause();
      return;
    }
    this.updateWorld(dt);
  }

  draw() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;

    if (this.mode === 'title') {
      drawTitle(ctx, this.time, [SPECIES.chamito, SPECIES.aquino, SPECIES.brasito]);
    } else if (this.battle) {
      this.battle.draw(ctx, this.time);
    } else {
      this.drawWorld(ctx);
      if (this.starterMenu) this.drawStarterMenu(ctx);
      else if (this.dialog) this.drawDialog(ctx);
      else if (this.pause) this.drawPause(ctx);
    }

    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, this.flash)})`;
      ctx.fillRect(0, 0, 640, 480);
    }

    if (this.toast) this.drawToast(ctx);
  }

  // ------------------------------------------------------------- título / intro

  updateTitle() {
    if (this.input.wasPressed(...CONFIRM)) {
      this.sound.ensure();
      this.sound.play('confirm');
      this.startIntro();
    }
  }

  startIntro() {
    this.mode = 'world';
    this.openDialog(
      [
        { speaker: 'Prof. Baga', text: 'Olá! Bem-vindo a Sávatown, uma vila pequenina no meio da Rota 1.' },
        {
          speaker: 'Prof. Baga',
          text: 'Eu sou o Professor Baga. Estudo os SubQmon, monstros de bolso que vivem por todo o lado.',
        },
        { speaker: 'Prof. Baga', text: 'Antes de explorares a relva alta, escolhe o teu primeiro parceiro!' },
      ],
      () => this.openStarterMenu()
    );
  }

  openDialog(lines, onDone = null) {
    this.dialog = {
      lines: lines.map((l) => (typeof l === 'string' ? { text: l } : l)),
      index: 0,
      shown: 0,
      onDone,
    };
  }

  updateDialog(dt) {
    const d = this.dialog;
    if (!d) return;
    const line = d.lines[d.index];
    if (!line) {
      this.dialog = null;
      return;
    }

    if (d.shown < line.text.length) d.shown = Math.min(line.text.length, d.shown + dt * 60);

    if (this.input.wasPressed(...CONFIRM)) {
      if (d.shown < line.text.length) {
        d.shown = line.text.length;
      } else {
        this.sound.play('cursor');
        d.index++;
        d.shown = 0;
        if (d.index >= d.lines.length) {
          this.dialog = null;
          if (d.onDone) d.onDone();
        }
      }
    }
  }

  drawDialog(ctx) {
    const d = this.dialog;
    const line = d.lines[d.index];
    if (!line) return;

    drawBox(ctx, 16, 344, 608, 120);

    if (line.speaker) {
      const w = 24 + line.speaker.length * 8.4;
      roundRect(ctx, 30, 320, w, 26, 8);
      ctx.fillStyle = '#3a2e1f';
      ctx.fill();
      drawText(ctx, line.speaker, 30 + w / 2, 333.5, {
        size: 12,
        align: 'center',
        baseline: 'middle',
        color: '#ffcb69',
      });
    }

    const font = '700 17px "Courier New", monospace';
    const lines = layoutText(ctx, line.text, 552, font);
    let y = 368;
    for (const ln of lines) {
      if (d.shown > ln.start) {
        const part = line.text.slice(ln.start, Math.min(ln.end, Math.floor(d.shown)));
        drawText(ctx, part, 40, y, { size: 17 });
      }
      y += 24;
    }

    if (d.shown >= line.text.length && Math.sin(this.time * 6) > -0.2) {
      drawText(ctx, '▼', 596, 438, { size: 12, align: 'right', color: '#8a6a3a' });
    }
  }

  // ------------------------------------------------------------- escolha do parceiro

  openStarterMenu() {
    this.starterMenu = { index: 0, options: ['chamito', 'aquino', 'brasito'] };
  }

  updateStarterMenu() {
    const m = this.starterMenu;
    if (this.input.wasPressed('ArrowLeft', 'KeyA')) {
      m.index = (m.index + 2) % 3;
      this.sound.play('cursor');
    } else if (this.input.wasPressed('ArrowRight', 'KeyD')) {
      m.index = (m.index + 1) % 3;
      this.sound.play('cursor');
    }

    if (this.input.wasPressed(...CONFIRM)) {
      const id = m.options[m.index];
      this.starterMenu = null;
      this.party = [createMon(id, 5)];
      this.activeIndex = 0;
      this.sound.play('confirm');
      this.openDialog([
        { speaker: 'Prof. Baga', text: `Excelente escolha! ${SPECIES[id].name} vai ser um grande parceiro.` },
        { speaker: 'Prof. Baga', text: 'Usa WASD ou as setas para andar e E para falar com as pessoas.' },
        {
          speaker: 'Prof. Baga',
          text: 'Na relva alta aparecem SubQmons selvagens. Enfraquece-os e usa uma SubQ Bola!',
        },
        {
          speaker: 'Prof. Baga',
          text: 'Leva também umas Poções. A Enfermeira Lia trata da equipa no Centro SubQ. Boa sorte!',
        },
      ]);
    }
  }

  drawStarterMenu(ctx) {
    ctx.fillStyle = 'rgba(10, 15, 20, 0.45)';
    ctx.fillRect(0, 0, 640, 480);

    drawBox(ctx, 60, 96, 520, 300);
    drawText(ctx, 'Escolhe o teu primeiro parceiro!', 320, 118, { size: 20, align: 'center' });

    const m = this.starterMenu;
    m.options.forEach((id, i) => {
      const sp = SPECIES[id];
      const cx = 150 + i * 170;
      const sel = m.index === i;

      if (sel) {
        roundRect(ctx, cx - 70, 150, 140, 204, 12);
        ctx.fillStyle = 'rgba(255, 203, 105, 0.5)';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#3a2e1f';
        ctx.stroke();
      }

      drawMonster(ctx, sp, cx, 298, 82, { time: this.time + i, facing: 'right' });
      drawText(ctx, sp.name, cx, 312, { size: 16, align: 'center' });
      const label = TYPE_NAMES[sp.type].toUpperCase();
      drawTypeChip(ctx, sp.type, cx - (10 + label.length * 6.4) / 2, 334);
    });

    drawText(ctx, '◀ ▶ escolher      E confirmar', 320, 372, {
      size: 12,
      align: 'center',
      color: '#6a5a42',
      weight: '400',
    });
  }

  // ------------------------------------------------------------- menu de pausa

  openPause() {
    this.pause = { screen: 'main', index: 0 };
    this.sound.play('cursor');
  }

  closePause() {
    this.pause = null;
    this.sound.play('cancel');
  }

  bagItems() {
    const items = [];
    if (this.bag.potions > 0) items.push({ key: 'potion', label: `Poção ×${this.bag.potions}` });
    if (this.bag.balls > 0) items.push({ key: 'ball', label: `SubQ Bola ×${this.bag.balls}` });
    return items;
  }

  updatePause() {
    const p = this.pause;
    if (!p) return;

    const up = this.input.wasPressed('ArrowUp', 'KeyW');
    const down = this.input.wasPressed('ArrowDown', 'KeyS');
    const confirm = this.input.wasPressed(...CONFIRM);
    const cancel = this.input.wasPressed('Escape', 'KeyX', 'KeyQ');

    if (p.screen === 'main') {
      if (up || down) {
        p.index = (p.index + (down ? 1 : -1) + PAUSE_OPTIONS.length) % PAUSE_OPTIONS.length;
        this.sound.play('cursor');
      }
      if (cancel) {
        this.closePause();
        return;
      }
      if (confirm) {
        this.sound.play('confirm');
        if (p.index === 0) {
          p.screen = 'party';
          p.index = this.activeIndex;
        } else if (p.index === 1) {
          p.screen = 'bag';
          p.index = 0;
        } else {
          this.closePause();
        }
      }
      return;
    }

    if (p.screen === 'party') {
      const count = this.party.length;
      if (count && (up || down)) {
        p.index = (p.index + (down ? 1 : -1) + count) % count;
        this.sound.play('cursor');
      }
      if (cancel) {
        p.screen = 'main';
        this.sound.play('cancel');
        return;
      }
      const mon = this.party[p.index];
      if (confirm && mon) {
        if (mon.hp <= 0) {
          this.sound.play('bump');
          this.toast = { text: `${mon.species.name} está desmaiado!`, t: 1.6 };
        } else if (p.index === this.activeIndex) {
          this.sound.play('cursor');
          this.toast = { text: `${mon.species.name} já é o líder.`, t: 1.6 };
        } else {
          this.activeIndex = p.index;
          this.sound.play('confirm');
          this.toast = { text: `${mon.species.name} é agora o líder!`, t: 1.8 };
        }
      }
      return;
    }

    if (p.screen === 'bag') {
      const items = this.bagItems();
      if (items.length && (up || down)) {
        p.index = (p.index + (down ? 1 : -1) + items.length) % items.length;
        this.sound.play('cursor');
      }
      if (cancel) {
        p.screen = 'main';
        this.sound.play('cancel');
        return;
      }
      const item = items[p.index];
      if (confirm && item) {
        if (item.key === 'potion') {
          p.screen = 'potion';
          p.index = this.activeIndex;
          this.sound.play('confirm');
        } else {
          this.sound.play('bump');
          this.toast = { text: 'As SubQ Bolas só se usam em combate.', t: 1.8 };
        }
      }
      return;
    }

    if (p.screen === 'potion') {
      const count = this.party.length;
      if (count && (up || down)) {
        p.index = (p.index + (down ? 1 : -1) + count) % count;
        this.sound.play('cursor');
      }
      if (cancel) {
        p.screen = 'bag';
        p.index = 0;
        this.sound.play('cancel');
        return;
      }
      const mon = this.party[p.index];
      if (confirm && mon) {
        if (mon.hp <= 0) {
          this.sound.play('bump');
          this.toast = { text: `${mon.species.name} está desmaiado!`, t: 1.6 };
        } else if (mon.hp >= mon.maxHp) {
          this.sound.play('bump');
          this.toast = { text: `${mon.species.name} já está com a vida cheia.`, t: 1.6 };
        } else {
          const heal = Math.min(25, mon.maxHp - mon.hp);
          mon.hp += heal;
          this.bag.potions--;
          this.sound.play('heal');
          this.toast = { text: `${mon.species.name} recuperou ${heal} de vida!`, t: 1.8 };
          if (this.bag.potions <= 0) {
            p.screen = 'bag';
            p.index = 0;
          }
        }
      }
    }
  }

  drawPause(ctx) {
    drawPauseScreen(ctx, this.pause, {
      party: this.party,
      activeIndex: this.activeIndex,
      bagItems: this.bagItems(),
      time: this.time,
    });
  }

  // ------------------------------------------------------------- mundo

  updateWorld(dt) {
    const p = this.player;
    this.encounterCooldown = Math.max(0, this.encounterCooldown - dt);
    p.bumpCd = Math.max(0, p.bumpCd - dt);

    if (p.moving) {
      p.t = Math.min(1, p.t + dt / STEP_TIME);
      if (p.t < 1) {
        const e = p.t * p.t * (3 - 2 * p.t);
        p.renderX = p.fromX + (p.toX - p.fromX) * e;
        p.renderY = p.fromY + (p.toY - p.fromY) * e;
        p.walk = p.t;
        return;
      }
      p.moving = false;
      p.x = p.toX;
      p.y = p.toY;
      p.renderX = p.x;
      p.renderY = p.y;
      p.walk = -1;
      this.onStepComplete();
      if (this.battle) return;
    }

    if (this.input.wasPressed('Escape', 'KeyX')) {
      this.openPause();
      return;
    }

    if (this.input.wasPressed(...CONFIRM)) {
      this.interact();
      return;
    }

    let dir = null;
    if (this.input.isDown('ArrowUp', 'KeyW')) dir = 'up';
    else if (this.input.isDown('ArrowDown', 'KeyS')) dir = 'down';
    else if (this.input.isDown('ArrowLeft', 'KeyA')) dir = 'left';
    else if (this.input.isDown('ArrowRight', 'KeyD')) dir = 'right';

    if (!dir) {
      p.walk = -1;
      return;
    }

    p.dir = dir;
    const [dx, dy] = DIR_VEC[dir];
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (!this.isBlocked(nx, ny)) {
      p.moving = true;
      p.t = 0;
      p.fromX = p.x;
      p.fromY = p.y;
      p.toX = nx;
      p.toY = ny;
      this.sound.play('step');
    } else if (p.bumpCd <= 0) {
      this.sound.play('bump');
      p.bumpCd = 0.4;
    }
  }

  onStepComplete() {
    if (this.encounterCooldown > 0) return;
    const ch = this.world.tiles[this.player.y]?.[this.player.x];
    if (ch === '"' && Math.random() < 0.14) this.startEncounter();
  }

  isBlocked(x, y) {
    const { tiles, W, H } = this.world;
    if (x < 0 || y < 0 || x >= W || y >= H) return true;
    const ch = tiles[y][x];
    if (ch === 'T' || ch === '~' || ch === 'r') return true;
    if (this.world.buildings.some((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) return true;
    if (this.world.npcs.some((n) => n.x === x && n.y === y)) return true;
    if (this.world.items.some((i) => !i.taken && i.x === x && i.y === y)) return true;
    return false;
  }

  facingTarget() {
    const [dx, dy] = DIR_VEC[this.player.dir];
    const x = this.player.x + dx;
    const y = this.player.y + dy;
    if (this.world.npcs.some((n) => n.x === x && n.y === y)) return { x, y };
    if (this.world.items.some((i) => !i.taken && i.x === x && i.y === y)) return { x, y };
    if (this.world.buildings.some((b) => b.door.x === x && b.door.y === y)) return { x, y };
    return null;
  }

  interact() {
    const [dx, dy] = DIR_VEC[this.player.dir];
    const x = this.player.x + dx;
    const y = this.player.y + dy;

    const npc = this.world.npcs.find((n) => n.x === x && n.y === y);
    if (npc) {
      if (npc.kind !== 'sign') npc.dir = OPPOSITE[this.player.dir];
      this.sound.play('confirm');
      this.talkTo(npc);
      return;
    }

    const item = this.world.items.find((i) => !i.taken && i.x === x && i.y === y);
    if (item) {
      this.pickUp(item);
      return;
    }

    const door = this.world.buildings.find((b) => b.door.x === x && b.door.y === y);
    if (door) {
      this.enterDoor(door);
      return;
    }

    this.sound.play('bump');
  }

  talkTo(npc) {
    if (npc.kind === 'sign') {
      this.openDialog([
        {
          speaker: 'Placa',
          text:
            npc.id === 'sign1'
              ? 'ROTA 1 — Sávatown fica a sul. Cuidado com a relva alta!'
              : 'SÁVATOWN — Vila pacata, gente simpática e SubQmons à solta.',
        },
      ]);
      return;
    }

    switch (npc.id) {
      case 'nurse':
        this.healParty();
        this.sound.play('heal');
        this.openDialog([
          { speaker: 'Enf. Lia', text: 'Deixa-me ver a tua equipa... Pronto! Todos os teus SubQmons estão cheios de energia.' },
          { speaker: 'Enf. Lia', text: 'Volta sempre que precisares. Cuidar deles é um prazer!' },
        ]);
        break;
      case 'prof':
        this.openDialog([
          {
            speaker: 'Prof. Baga',
            text: 'A relva alta esconde SubQmons selvagens. Um bom treinador enfraquece antes de capturar!',
          },
          {
            speaker: 'Prof. Baga',
            text: 'Fogo vence Planta, Planta vence Água e Água vence Fogo. Usa isso a teu favor nas batalhas!',
          },
        ]);
        break;
      case 'tito':
        this.openDialog([
          { speaker: 'Tito', text: 'Vês a relva a mexer? É aí que aparecem os selvagens!' },
          { speaker: 'Tito', text: 'Quando um deles estiver fraquinho, atira uma SubQ Bola. Funciona quase sempre!' },
        ]);
        break;
      case 'ze':
        this.openDialog([
          { speaker: 'Velho Zé', text: 'No meu tempo, não havia bolas. Apanhávamos SubQmons com um cesto e muita paciência...' },
          { speaker: 'Velho Zé', text: 'Fogo queima Planta, Planta bebe Água e Água apaga Fogo. Nunca falha!' },
        ]);
        break;
      case 'nina':
        this.openDialog([
          { speaker: 'Nina', text: 'Juro que vi um SubQmon dourado perto do lago!' },
          { speaker: 'Nina', text: 'Se o encontrares, tens de me contar. Douradinho é raríssimo!' },
        ]);
        break;
      default:
        break;
    }
  }

  enterDoor(b) {
    if (b.kind === 'center') {
      this.healParty();
      this.sound.play('heal');
      this.openDialog([
        { speaker: 'Centro SubQ', text: 'Entras no Centro SubQ... A equipa foi tratada e está como nova!' },
      ]);
    } else if (b.kind === 'lab') {
      this.openDialog([
        {
          speaker: 'Laboratório',
          text: 'Máquinas a zumbir e pilhas de papéis. O Prof. Baga deve estar lá fora, a apanhar ar.',
        },
      ]);
    } else {
      this.openDialog([{ speaker: 'Casa', text: 'A tua casa. Está tudo em silêncio... talvez voltes mais tarde.' }]);
    }
  }

  pickUp(item) {
    item.taken = true;
    this.sound.play('confirm');
    if (item.kind === 'balls') {
      this.bag.balls += 3;
      this.openDialog([{ speaker: 'Bolsa', text: 'Encontraste 3 SubQ Bolas!' }]);
    } else {
      this.bag.potions += 2;
      this.openDialog([{ speaker: 'Bolsa', text: 'Encontraste 2 Poções!' }]);
    }
  }

  healParty() {
    for (const mon of this.party) mon.hp = mon.maxHp;
  }

  // ------------------------------------------------------------- combate

  startEncounter() {
    if (this.party[this.activeIndex]?.hp <= 0) {
      const idx = this.party.findIndex((m) => m.hp > 0);
      if (idx >= 0) this.activeIndex = idx;
      else return;
    }

    const total = ENCOUNTERS.reduce((s, e) => s + e.weight, 0);
    let r = Math.random() * total;
    let pick = ENCOUNTERS[0];
    for (const e of ENCOUNTERS) {
      r -= e.weight;
      if (r <= 0) {
        pick = e;
        break;
      }
    }

    const level = pick.min + Math.floor(Math.random() * (pick.max - pick.min + 1));
    const enemy = createMon(pick.species, level);
    this.sound.play('encounter');
    this.flash = 1;
    this.battle = new Battle(this, enemy);
  }

  endBattle(result) {
    this.battle = null;
    this.encounterCooldown = 1.2;
    this.flash = Math.max(this.flash, 0.5);

    if (result === 'lose') {
      const s = this.world.start;
      Object.assign(this.player, {
        x: s.x,
        y: s.y,
        renderX: s.x,
        renderY: s.y,
        dir: 'down',
        moving: false,
        walk: -1,
      });
      this.healParty();
      this.openDialog([
        {
          speaker: 'Enf. Lia',
          text: 'Vi-te a cambalear na Rota 1... Tratei da tua equipa. Descansa antes de voltares, está bem?',
        },
      ]);
    }
  }

  // ------------------------------------------------------------- desenho do mundo

  drawWorld(ctx) {
    const camX = clamp((this.player.renderX + 0.5) * TILE - 320, 0, this.world.W * TILE - 640);
    const camY = clamp((this.player.renderY + 0.5) * TILE - 240, 0, this.world.H * TILE - 480);

    drawWorldScene(ctx, this.world, this.player, camX, camY, this.time);

    const target = this.facingTarget();
    if (target) {
      ctx.save();
      ctx.translate(-Math.round(camX), -Math.round(camY));
      drawKeyHint(ctx, (target.x + 0.5) * TILE, target.y * TILE, 'E', this.time);
      ctx.restore();
    }
  }

  drawToast(ctx) {
    const text = this.toast.text;
    const w = 36 + text.length * 7.4;
    roundRect(ctx, 320 - w / 2, 14, w, 26, 13);
    ctx.fillStyle = 'rgba(20, 26, 36, 0.84)';
    ctx.fill();
    drawText(ctx, text, 320, 27, {
      size: 12,
      align: 'center',
      baseline: 'middle',
      color: '#f3ead8',
      weight: '600',
    });
  }
}

// ---------------------------------------------------------------- arranque

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.subqmonGame = game; // gancho de depuração (consola do browser)

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  game.update(dt);
  game.draw();
  game.input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
