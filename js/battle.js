// Combate por turnos: ataques, tipos, experiência, captura e itens.

import { MOVES, typeMultiplier, xpToNext, xpGain, recalcMon } from './data.js';
import {
  clamp,
  drawBall,
  drawBox,
  drawHpBar,
  drawMonster,
  drawText,
  drawTypeChip,
  drawXpBar,
  ellipse,
  layoutText,
  roundRect,
} from './draw.js';

function gridMove(index, cols, count, dx, dy) {
  if (!dx && !dy) return index;
  const rows = Math.ceil(count / cols);
  let col = index % cols;
  let row = Math.floor(index / cols);
  col = (col + dx + cols) % cols;
  row = (row + dy + rows) % rows;
  let next = row * cols + col;
  while (next >= count && next > 0) next--;
  return next;
}

function wrap(index, count) {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

function drawCursor(ctx, x, y, color = '#c95b32') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - 6);
  ctx.lineTo(x + 9, y);
  ctx.lineTo(x, y + 6);
  ctx.closePath();
  ctx.fill();
}

export class Battle {
  constructor(game, enemy) {
    this.game = game;
    this.enemy = enemy;
    this.player = game.party[game.activeIndex];

    this.enemyHpShown = enemy.hp;
    this.playerHpShown = this.player.hp;

    this.queue = [];
    this.message = null;
    this.menu = null;
    this.wait = 0;
    this.ballFx = null;
    this.enemyVisible = true;

    this.done = false;
    this.result = null;
    this.finished = false;

    this.time = 0;
    this.shakeEnemy = 0;
    this.shakePlayer = 0;
    this.flashEnemy = 0;
    this.flashPlayer = 0;
    this.lungeEnemy = 0;
    this.lungePlayer = 0;

    this.enqueue(`Um ${enemy.species.name} selvagem apareceu!`);
    this.enqueue(`Vai, ${this.player.species.name}!`);
    this.advance();
  }

  enqueue(...steps) {
    this.queue.push(...steps);
  }

  showMessage(text) {
    this.message = { text, shown: 0 };
  }

  advance() {
    if (this.message || this.wait > 0 || this.done) return;
    while (this.queue.length) {
      const ev = this.queue.shift();

      if (typeof ev === 'string') {
        this.showMessage(ev);
        return;
      }

      if (typeof ev === 'function') {
        ev();
        if (this.message || this.wait > 0 || this.done) return;
        continue;
      }

      if (ev && ev.anim) {
        this.playAnim(ev);
        continue;
      }

      if (ev && ev.ball !== undefined) {
        const dur = ev.wait ?? 1.1;
        this.ballFx = { t: 0, dur, success: ev.ball };
        this.wait = dur;
        return;
      }

      if (ev && ev.wait) {
        this.wait = ev.wait;
        return;
      }
    }

    if (this.done) {
      this.finish();
      return;
    }
    if (!this.menu) this.menu = { kind: 'main', index: 0 };
  }

  playAnim(ev) {
    if (ev.anim === 'lunge') {
      if (ev.who === 'player') this.lungePlayer = 1;
      else this.lungeEnemy = 1;
    } else if (ev.anim === 'hit') {
      this.game.sound.play('hit');
      if (ev.who === 'enemy') {
        this.shakeEnemy = 1;
        this.flashEnemy = 1;
      } else {
        this.shakePlayer = 1;
        this.flashPlayer = 1;
      }
    } else if (ev.anim === 'levelup') {
      this.game.sound.play('level');
    }
  }

  update(dt, input) {
    this.time += dt;

    for (const key of ['shakeEnemy', 'shakePlayer', 'lungeEnemy', 'lungePlayer']) {
      this[key] = Math.max(0, this[key] - dt * 3.2);
    }
    for (const key of ['flashEnemy', 'flashPlayer']) {
      this[key] = Math.max(0, this[key] - dt * 4);
    }

    const ease = Math.min(1, dt * 6);
    this.enemyHpShown += (this.enemy.hp - this.enemyHpShown) * ease;
    if (Math.abs(this.enemy.hp - this.enemyHpShown) < 0.3) this.enemyHpShown = this.enemy.hp;
    this.playerHpShown += (this.player.hp - this.playerHpShown) * ease;
    if (Math.abs(this.player.hp - this.playerHpShown) < 0.3) this.playerHpShown = this.player.hp;

    if (this.ballFx) this.ballFx.t += dt;

    if (this.message) {
      const m = this.message;
      m.shown = Math.min(m.text.length, m.shown + dt * 70);
      if (input.wasPressed('KeyE', 'Space', 'Enter')) {
        if (m.shown < m.text.length) {
          m.shown = m.text.length;
        } else {
          this.message = null;
          this.game.sound.play('cursor');
          this.advance();
        }
      }
      return;
    }

    if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait > 0) return;
      this.wait = 0;
      if (this.ballFx) {
        if (this.ballFx.success) this.enemyVisible = false;
        this.ballFx = null;
      }
      this.advance();
      return;
    }

    if (this.done) {
      this.finish();
      return;
    }

    if (this.menu) {
      this.updateMenu(input);
      return;
    }

    this.advance();
  }

  updateMenu(input) {
    const m = this.menu;
    if (!m) return;

    const up = input.wasPressed('ArrowUp', 'KeyW');
    const down = input.wasPressed('ArrowDown', 'KeyS');
    const left = input.wasPressed('ArrowLeft', 'KeyA');
    const right = input.wasPressed('ArrowRight', 'KeyD');
    const confirm = input.wasPressed('KeyE', 'Space', 'Enter');
    const cancel = input.wasPressed('KeyQ', 'Escape', 'Backspace');

    if (m.kind === 'main') {
      if (up || down || left || right) {
        m.index = gridMove(m.index, 2, 4, left ? -1 : right ? 1 : 0, up ? -1 : down ? 1 : 0);
        this.game.sound.play('cursor');
      }
      if (confirm) {
        this.game.sound.play('confirm');
        if (m.index === 0) this.menu = { kind: 'moves', index: 0 };
        else if (m.index === 1) this.menu = { kind: 'bag', index: 0 };
        else if (m.index === 2) this.menu = { kind: 'party', index: this.game.activeIndex };
        else this.tryFlee();
      }
    } else if (m.kind === 'moves') {
      const count = this.player.moves.length;
      if (up || down || left || right) {
        m.index = gridMove(m.index, 2, count, left ? -1 : right ? 1 : 0, up ? -1 : down ? 1 : 0);
        this.game.sound.play('cursor');
      }
      if (confirm) {
        const moveId = this.player.moves[m.index];
        if (moveId) this.chooseMove(moveId);
      } else if (cancel) {
        this.game.sound.play('cancel');
        this.menu = { kind: 'main', index: 0 };
      }
    } else if (m.kind === 'bag') {
      const items = this.bagItems();
      if (up || down) {
        m.index = wrap(m.index + (down ? 1 : -1), items.length);
        this.game.sound.play('cursor');
      }
      if (confirm && items[m.index]) {
        if (items[m.index].key === 'potion') this.usePotion();
        else this.throwBall();
      } else if (cancel) {
        this.game.sound.play('cancel');
        this.menu = { kind: 'main', index: 1 };
      }
    } else if (m.kind === 'party') {
      const count = this.game.party.length;
      if (up || down) {
        m.index = wrap(m.index + (down ? 1 : -1), count);
        this.game.sound.play('cursor');
      }
      if (confirm) this.switchTo(m.index);
      else if (cancel) {
        this.game.sound.play('cancel');
        this.menu = { kind: 'main', index: 2 };
      }
    }
  }

  bagItems() {
    const items = [];
    if (this.game.bag.potions > 0) items.push({ key: 'potion', label: `Poção ×${this.game.bag.potions}` });
    if (this.game.bag.balls > 0) items.push({ key: 'ball', label: `SubQ Bola ×${this.game.bag.balls}` });
    return items;
  }

  pickEnemyMove() {
    if (!this.enemy.moves.length) return 'investida';
    return this.enemy.moves[Math.floor(Math.random() * this.enemy.moves.length)];
  }

  chooseMove(moveId) {
    this.menu = null;
    this.resolveTurn(moveId);
  }

  resolveTurn(playerMoveId) {
    const events = [];
    const enemyMoveId = this.pickEnemyMove();
    const playerFirst = this.player.spd >= this.enemy.spd;
    const order = playerFirst
      ? [
          ['player', playerMoveId],
          ['enemy', enemyMoveId],
        ]
      : [
          ['enemy', enemyMoveId],
          ['player', playerMoveId],
        ];

    for (const [who, moveId] of order) {
      const attacker = who === 'player' ? this.player : this.enemy;
      const defender = who === 'player' ? this.enemy : this.player;
      if (attacker.hp <= 0 || defender.hp <= 0) continue;

      events.push(...this.computeAttack(attacker, defender, MOVES[moveId], who));
      if (defender.hp <= 0) {
        events.push(...this.computeFaint(defender));
        break;
      }
    }

    this.queue.push(...events);
    this.advance();
  }

  computeAttack(attacker, defender, move, who) {
    const events = [`${attacker.species.name} usou ${move.name}!`, { anim: 'lunge', who }];

    const crit = Math.random() < 0.08;
    const mult = typeMultiplier(move.type, defender.species.type);
    const raw = (move.power * attacker.atk) / (defender.def + 8);
    const dmg = Math.max(1, Math.floor(raw * (0.85 + Math.random() * 0.3) * mult * (crit ? 1.5 : 1)));
    defender.hp = Math.max(0, defender.hp - dmg);

    events.push({ anim: 'hit', who: who === 'player' ? 'enemy' : 'player', dmg });
    if (crit) events.push('Golpe crítico!');
    if (mult > 1) events.push('Foi super eficaz!');
    else if (mult < 1) events.push('Não foi muito eficaz...');
    return events;
  }

  computeFaint(defender) {
    const events = [`${defender.species.name} desmaiou!`];

    if (defender === this.enemy) {
      events.push(...this.computeXp());
      events.push(() => {
        this.done = true;
        this.result = 'win';
      });
    } else {
      const next = this.game.party.findIndex((m) => m.hp > 0);
      if (next >= 0) {
        events.push(() => {
          this.game.activeIndex = next;
          this.player = this.game.party[next];
          this.playerHpShown = this.player.hp;
        });
        events.push(`Vai, ${this.game.party[next].species.name}!`);
      } else {
        events.push('Ficaste sem SubQmons capazes de lutar...');
        events.push(() => {
          this.done = true;
          this.result = 'lose';
        });
      }
    }
    return events;
  }

  computeXp() {
    const events = [];
    const mon = this.player;
    const gain = xpGain(this.enemy.level);
    mon.xp += gain;
    events.push(`${mon.species.name} ganhou ${gain} de experiência!`);

    while (mon.xp >= xpToNext(mon.level)) {
      mon.xp -= xpToNext(mon.level);
      mon.level++;
      const oldMax = mon.maxHp;
      const oldMoves = [...mon.moves];
      recalcMon(mon);
      mon.hp = Math.min(mon.maxHp, mon.hp + (mon.maxHp - oldMax));
      events.push(`${mon.species.name} subiu para o nível ${mon.level}!`);
      events.push({ anim: 'levelup' });
      const newMove = mon.moves.find((mv) => !oldMoves.includes(mv));
      if (newMove) events.push(`${mon.species.name} aprendeu ${MOVES[newMove].name}!`);
    }
    return events;
  }

  afterEnemyFreeHit() {
    const enemyMoveId = this.pickEnemyMove();
    this.queue.push(...this.computeAttack(this.enemy, this.player, MOVES[enemyMoveId], 'enemy'));
    if (this.player.hp <= 0) this.queue.push(...this.computeFaint(this.player));
    this.advance();
  }

  tryFlee() {
    this.menu = null;
    if (Math.random() < 0.75) {
      this.game.sound.play('flee');
      this.queue.push('Fugiste em segurança!');
      this.queue.push(() => {
        this.done = true;
        this.result = 'flee';
      });
      this.advance();
    } else {
      this.queue.push('Não conseguiste fugir!');
      this.afterEnemyFreeHit();
    }
  }

  usePotion() {
    const mon = this.player;
    if (mon.hp >= mon.maxHp) {
      this.menu = null;
      this.queue.push(`${mon.species.name} já está com a vida cheia!`);
      this.advance();
      return;
    }
    if (this.game.bag.potions <= 0) return;
    this.menu = null;
    this.game.bag.potions--;
    const heal = Math.min(25, mon.maxHp - mon.hp);
    mon.hp += heal;
    this.game.sound.play('heal');
    this.queue.push(`Usaste uma Poção! ${mon.species.name} recuperou ${heal} de vida.`);
    this.afterEnemyFreeHit();
  }

  throwBall() {
    this.menu = null;
    if (this.game.bag.balls <= 0) return;
    this.game.bag.balls--;

    const ratio = this.enemy.hp / this.enemy.maxHp;
    const chance = clamp(0.22 + 0.6 * (1 - ratio), 0.15, 0.92);
    const success = Math.random() < chance;

    this.game.sound.play('throw');
    this.queue.push('Lançaste uma SubQ Bola!');
    this.queue.push({ ball: success, wait: 1.1 });
    this.queue.push(() => this.game.sound.play(success ? 'catch' : 'break'));

    if (success) {
      this.queue.push(`Apanhaste ${this.enemy.species.name}!`);
      let joined = false;
      if (this.game.party.length < 6) {
        this.game.party.push(this.enemy);
        joined = true;
      }
      this.queue.push(
        joined
          ? `${this.enemy.species.name} juntou-se à equipa!`
          : `${this.enemy.species.name} foi enviado para o laboratório do Prof. Baga.`
      );
      this.queue.push(() => {
        this.done = true;
        this.result = 'caught';
      });
      this.advance();
    } else {
      this.queue.push(`Oh não! ${this.enemy.species.name} escapou da bola!`);
      this.afterEnemyFreeHit();
    }
  }

  switchTo(index) {
    const party = this.game.party;
    const mon = party[index];
    if (!mon) return;

    if (index === this.game.activeIndex) {
      this.menu = null;
      this.queue.push(`${mon.species.name} já está em combate!`);
      this.advance();
      return;
    }
    if (mon.hp <= 0) {
      this.menu = null;
      this.queue.push(`${mon.species.name} está desmaiado!`);
      this.advance();
      return;
    }

    this.menu = null;
    this.game.activeIndex = index;
    this.player = mon;
    this.playerHpShown = mon.hp;
    this.game.sound.play('confirm');
    this.queue.push(`Vai, ${mon.species.name}!`);
    this.afterEnemyFreeHit();
  }

  finish() {
    if (this.finished) return;
    this.finished = true;
    this.game.endBattle(this.result);
  }

  // ------------------------------------------------------------- desenho

  draw(ctx, time) {
    this.drawBackground(ctx, time);

    const shakeEnemy = Math.sin(time * 70) * this.shakeEnemy * 6;
    const shakePlayer = Math.sin(time * 70) * this.shakePlayer * 6;
    const lungeEnemy = Math.sin((1 - this.lungeEnemy) * Math.PI) * -18;
    const lungePlayer = Math.sin((1 - this.lungePlayer) * Math.PI) * 18;

    const hideEnemy = this.ballFx && this.ballFx.t > this.ballFx.dur * 0.3;
    if (this.enemyVisible && !hideEnemy) {
      drawMonster(ctx, this.enemy.species, 456 + shakeEnemy + lungeEnemy, 214, 110, {
        facing: 'left',
        time: time + 0.8,
        flash: this.flashEnemy,
      });
    }

    if (this.ballFx) this.drawBallFx(ctx);

    drawMonster(ctx, this.player.species, 176 + shakePlayer + lungePlayer, 332, 132, {
      facing: 'right',
      time: time + 1.7,
      flash: this.flashPlayer,
    });

    if (this.enemyVisible) this.drawEnemyBox(ctx);
    this.drawPlayerBox(ctx);
    this.drawPanel(ctx, time);
  }

  drawBackground(ctx, time) {
    const sky = ctx.createLinearGradient(0, 0, 0, 340);
    sky.addColorStop(0, '#b9e6fb');
    sky.addColorStop(1, '#eaf8e2');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 640, 360);

    ctx.fillStyle = 'rgba(255, 244, 190, 0.6)';
    ctx.beginPath();
    ctx.arc(92, 66, 34, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    for (const [cx, cy, s, sp] of [[180, 84, 1, 0.25], [420, 58, 0.7, 0.18], [560, 120, 0.55, 0.3]]) {
      const x = cx + Math.sin(time * sp + cx) * 10;
      ellipse(ctx, x, cy, 30 * s, 13 * s);
      ctx.fill();
      ellipse(ctx, x - 18 * s, cy + 5 * s, 16 * s, 9 * s);
      ctx.fill();
      ellipse(ctx, x + 20 * s, cy + 4 * s, 18 * s, 10 * s);
      ctx.fill();
    }

    ctx.fillStyle = '#b7e09a';
    ellipse(ctx, 140, 344, 270, 92);
    ctx.fill();
    ellipse(ctx, 520, 352, 310, 104);
    ctx.fill();

    ctx.fillStyle = '#8ecb6c';
    ctx.fillRect(0, 298, 640, 76);
    ctx.fillStyle = '#7cbb5b';
    ctx.fillRect(0, 340, 640, 30);

    ctx.fillStyle = 'rgba(60, 120, 44, 0.35)';
    for (let i = 0; i < 22; i++) {
      const x = (i * 79 + 23) % 620;
      const y = 318 + ((i * 37) % 46);
      ctx.fillRect(x, y, 2, 5);
      ctx.fillRect(x + 3, y + 2, 2, 4);
    }

    ctx.fillStyle = 'rgba(70, 120, 50, 0.22)';
    ellipse(ctx, 456, 218, 108, 22);
    ctx.fill();
    ellipse(ctx, 176, 336, 128, 28);
    ctx.fill();
  }

  drawBallFx(ctx) {
    const f = this.ballFx;
    const t = clamp(f.t / f.dur, 0, 1);
    if (t < 0.3) {
      const k = t / 0.3;
      const x = 210 + (456 - 210) * k;
      const y = 320 + (198 - 320) * k - Math.sin(k * Math.PI) * 130;
      drawBall(ctx, x, y, 10, t * 14);
    } else {
      const k = (t - 0.3) / 0.7;
      const wiggle = Math.sin(k * 26) * 0.3 * Math.max(0, 1 - k * 1.4);
      drawBall(ctx, 456, 198, 10, wiggle);
      if (f.success && k > 0.75) {
        ctx.fillStyle = `rgba(255, 245, 180, ${0.6 * Math.sin((k - 0.75) * 20)})`;
        ctx.beginPath();
        ctx.arc(456, 198, 18 + k * 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawEnemyBox(ctx) {
    drawBox(ctx, 16, 16, 252, 66, { radius: 9 });
    drawText(ctx, this.enemy.species.name, 32, 30, { size: 16 });
    drawText(ctx, `Nv. ${this.enemy.level}`, 252, 32, { size: 12, align: 'right', color: '#6a5a42' });
    drawHpBar(ctx, 32, 54, 218, 10, this.enemyHpShown / this.enemy.maxHp);
  }

  drawPlayerBox(ctx) {
    drawBox(ctx, 372, 238, 252, 86, { radius: 9 });
    drawText(ctx, this.player.species.name, 388, 252, { size: 16 });
    drawText(ctx, `Nv. ${this.player.level}`, 608, 254, { size: 12, align: 'right', color: '#6a5a42' });

    drawHpBar(ctx, 388, 276, 190, 10, this.playerHpShown / this.player.maxHp);
    drawText(ctx, `${Math.ceil(this.playerHpShown)}/${this.player.maxHp}`, 578, 290, {
      size: 9,
      align: 'right',
      color: '#6a5a42',
    });

    drawXpBar(ctx, 388, 306, 190, 5, this.player.xp / xpToNext(this.player.level));
    drawText(ctx, 'EXP', 608, 302, { size: 9, align: 'right', color: '#6a5a42' });
  }

  drawPanel(ctx, time) {
    if (this.menu && this.menu.kind === 'party') {
      this.drawPartyScreen(ctx);
      return;
    }

    drawBox(ctx, 16, 344, 608, 120);

    const m = this.message;
    if (m) {
      const font = '700 17px "Courier New", monospace';
      const lines = layoutText(ctx, m.text, 552, font);
      let y = 370;
      for (const line of lines) {
        if (m.shown > line.start) {
          const part = m.text.slice(line.start, Math.min(line.end, Math.floor(m.shown)));
          drawText(ctx, part, 40, y, { size: 17 });
        }
        y += 24;
      }
      if (m.shown >= m.text.length && Math.sin(time * 6) > -0.2) {
        drawText(ctx, '▼', 596, 438, { size: 12, align: 'right', color: '#8a6a3a' });
      }
      return;
    }

    if (this.menu) this.drawMenu(ctx, time);
  }

  drawMenu(ctx, time) {
    const m = this.menu;
    if (!m) return;

    if (m.kind === 'main') {
      drawText(ctx, 'O que vais fazer?', 40, 368, { size: 16, color: '#3a2e1f' });
      drawText(ctx, 'Escolhe uma ação', 40, 398, { size: 11, color: '#8a7a5a', weight: '400' });

      const labels = ['Lutar', 'Bolsa', 'Equipa', 'Fugir'];
      labels.forEach((label, i) => {
        const x = 340 + (i % 2) * 132;
        const y = 366 + Math.floor(i / 2) * 42;
        const sel = m.index === i;
        if (sel) {
          roundRect(ctx, x - 26, y - 5, 122, 30, 7);
          ctx.fillStyle = 'rgba(255, 203, 105, 0.35)';
          ctx.fill();
          drawCursor(ctx, x - 17, y + 9);
        }
        drawText(ctx, label, x, y, { size: 16, color: sel ? '#2c2416' : '#6a5a42' });
      });
    } else if (m.kind === 'moves') {
      drawText(ctx, 'Escolhe um ataque:', 40, 358, { size: 16 });
      this.player.moves.forEach((moveId, i) => {
        const move = MOVES[moveId];
        const x = 40 + (i % 2) * 286;
        const y = 386 + Math.floor(i / 2) * 38;
        const sel = m.index === i;
        if (sel) {
          roundRect(ctx, x - 8, y - 6, 270, 32, 7);
          ctx.fillStyle = 'rgba(255, 203, 105, 0.35)';
          ctx.fill();
          drawCursor(ctx, x + 2, y + 8);
        }
        drawText(ctx, move.name, x + 16, y, { size: 14, color: sel ? '#2c2416' : '#6a5a42' });
        drawTypeChip(ctx, move.type, x + 196, y - 2);
      });
      drawText(ctx, 'Q volta', 592, 444, { size: 10, align: 'right', color: '#8a7a5a', weight: '400' });
    } else if (m.kind === 'bag') {
      drawText(ctx, 'Bolsa', 40, 358, { size: 16 });
      const items = this.bagItems();
      if (!items.length) {
        drawText(ctx, 'A bolsa está vazia...', 40, 390, { size: 14, color: '#6a5a42' });
      }
      items.forEach((item, i) => {
        const y = 390 + i * 28;
        const sel = m.index === i;
        if (sel) {
          roundRect(ctx, 30, y - 5, 300, 26, 6);
          ctx.fillStyle = 'rgba(255, 203, 105, 0.35)';
          ctx.fill();
          drawCursor(ctx, 36, y + 7);
        }
        drawText(ctx, item.label, 54, y, { size: 14, color: sel ? '#2c2416' : '#6a5a42' });
      });
      drawText(ctx, 'E usa · Q volta', 592, 444, { size: 10, align: 'right', color: '#8a7a5a', weight: '400' });
    }
  }

  drawPartyScreen(ctx) {
    ctx.fillStyle = 'rgba(8, 12, 16, 0.55)';
    ctx.fillRect(0, 0, 640, 480);

    drawBox(ctx, 40, 52, 560, 392);

    drawText(ctx, 'A tua equipa', 64, 72, { size: 20 });
    drawText(ctx, 'E escolhe · Q volta', 576, 78, { size: 10, align: 'right', color: '#8a7a5a', weight: '400' });

    const m = this.menu;
    this.game.party.forEach((mon, i) => {
      const y = 104 + i * 52;
      const sel = m.index === i;
      const active = i === this.game.activeIndex;

      roundRect(ctx, 60, y, 520, 44, 8);
      ctx.fillStyle = sel ? 'rgba(255, 203, 105, 0.45)' : 'rgba(255, 255, 255, 0.35)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = sel ? '#3a2e1f' : 'rgba(58, 46, 31, 0.25)';
      ctx.stroke();

      drawMonster(ctx, mon.species, 92, y + 38, 32, { facing: 'right', time: this.time + i });
      drawText(ctx, mon.species.name, 124, y + 8, { size: 14 });
      drawText(ctx, `Nv. ${mon.level}`, 124, y + 26, { size: 10, color: '#6a5a42' });

      drawHpBar(ctx, 300, y + 17, 150, 9, mon.hp / mon.maxHp);
      drawText(ctx, `${Math.ceil(mon.hp)}/${mon.maxHp}`, 458, y + 12, { size: 9, color: '#6a5a42' });

      if (active) {
        roundRect(ctx, 492, y + 12, 76, 20, 6);
        ctx.fillStyle = '#3f6fb8';
        ctx.fill();
        drawText(ctx, 'EM COMBATE', 530, y + 22.5, { size: 7.5, align: 'center', baseline: 'middle', color: '#fff' });
      } else if (mon.hp <= 0) {
        drawText(ctx, 'DESMAIADO', 568, y + 16, { size: 8, align: 'right', color: '#a83a32' });
      }
    });
  }
}
