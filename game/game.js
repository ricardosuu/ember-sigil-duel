/* Ember Sigil Duel — game engine, AI opponent, rendering and input.
   Turn-based card battler: energy, summoning, attacks, Guard, sigil combos,
   draw/discard, fatigue, three difficulties, win/loss screens. */
'use strict';

var HAND_LIMIT = 7;
var BOARD_LIMIT = 5;
var START_LIFE = 30;
var DIFFICULTY = {
  casual:  { label: 'Casual',  enemyLife: 24, enemyEnergyBonus: 0, smart: 0 },
  duelist: { label: 'Duelist', enemyLife: 30, enemyEnergyBonus: 0, smart: 1 },
  oracle:  { label: 'Oracle',  enemyLife: 36, enemyEnergyBonus: 1, smart: 2 },
};

var uidSeq = 1;
var G = null; /* whole game state, rebuilt by newGame() */

function $(id) { return document.getElementById(id); }
function shuffle(arr) {
  for (var i = arr.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}
function makeCardInstance(id) {
  var def = CARD_BY_ID[id];
  return {
    uid: uidSeq++, id: id, name: def.name, sigil: def.sigil, cost: def.cost,
    kind: def.kind, art: def.art, text: def.text,
    atk: def.atk || 0, hp: def.hp || 0, maxHp: def.hp || 0,
    rush: !!def.rush, guard: !!def.guard, fx: def.fx || null,
    ready: false, shield: 0,
  };
}
function makeDuelist(isPlayer, life) {
  return {
    isPlayer: isPlayer, life: life, maxLife: life, shield: 0,
    energy: 0, maxEnergy: 3, deck: shuffle(buildDeckList().slice()),
    hand: [], board: [], discard: [], fatigue: 0,
  };
}

function newGame(diffKey) {
  var diff = DIFFICULTY[diffKey] || DIFFICULTY.duelist;
  G = {
    diffKey: diffKey, diff: diff, turn: 1, phase: 'title', busy: false,
    player: makeDuelist(true, START_LIFE),
    enemy: makeDuelist(false, diff.enemyLife),
    selectedUid: null, sigilsPlayed: {}, combosDone: {},
    stats: { cardsPlayed: 0, damageDealt: 0, combos: 0, creaturesSummoned: 0 },
    log: 'Welcome to the duel.',
  };
  for (var i = 0; i < 4; i++) { drawCard(G.player, true); drawCard(G.enemy, true); }
  return G;
}

function energyForTurn(turn, bonus) {
  return Math.min(7, 3 + Math.floor((turn - 1) / 2) + (bonus || 0));
}
function opponentOf(side) { return side.isPlayer ? G.enemy : G.player; }
function logMsg(msg) { G.log = msg; var el = $('battle-log'); if (el) el.textContent = msg; }

function drawCard(side, silent) {
  if (side.deck.length === 0) {
    side.fatigue += 1;
    damageHero(side, side.fatigue, 'fatigue');
    if (!silent) logMsg((side.isPlayer ? 'Your' : "Vex's") + ' deck is empty — fatigue ' + side.fatigue + '!');
    return null;
  }
  var card = makeCardInstance(side.deck.pop());
  if (side.hand.length >= HAND_LIMIT) {
    side.discard.push(card);
    if (!silent) logMsg(card.name + ' was discarded — hand is full (' + HAND_LIMIT + ').');
    return null;
  }
  side.hand.push(card);
  if (!silent && side.isPlayer) Sfx.draw();
  return card;
}

function damageHero(side, amount, source) {
  if (amount <= 0) return 0;
  var absorbed = Math.min(side.shield, amount);
  side.shield -= absorbed;
  var dealt = amount - absorbed;
  side.life -= dealt;
  if (side.isPlayer === false && source !== 'fatigue') G.stats.damageDealt += dealt;
  floatNumber(side.isPlayer ? $('player-portrait') : $('enemy-portrait'),
    absorbed > 0 && dealt === 0 ? 'BLOCKED' : '-' + dealt,
    absorbed > 0 && dealt === 0 ? 'shield' : '');
  sparkBurst(side.isPlayer ? $('player-portrait') : $('enemy-portrait'),
    absorbed > 0 && dealt === 0 ? '#8fd0f2' : '#ff8a4d');
  shake(side.isPlayer ? $('player-portrait') : $('enemy-portrait'));
  checkGameEnd();
  return dealt;
}
function healHero(side, amount) {
  var healed = Math.min(amount, side.maxLife - side.life);
  side.life += healed;
  if (healed > 0) floatNumber(side.isPlayer ? $('player-portrait') : $('enemy-portrait'), '+' + healed, 'heal');
  return healed;
}
function gainShield(side, amount) {
  side.shield += amount;
  floatNumber(side.isPlayer ? $('player-portrait') : $('enemy-portrait'), '+' + amount + ' SHIELD', 'shield');
}

function checkGameEnd() {
  if (!G || G.phase === 'ended' || G.phase === 'title') return false;
  if (G.enemy.life <= 0 || G.player.life <= 0) {
    G.phase = 'ended';
    var won = G.enemy.life <= 0 && G.player.life > 0;
    setTimeout(function () { showEndScreen(won); }, 650);
    return true;
  }
  return false;
}

function applyFx(side, fx, sourceName) {
  if (!fx) return;
  var foe = opponentOf(side);
  if (fx.blast) { damageHero(foe, fx.blast, 'spell'); logMsg(sourceName + ' blasts ' + (foe.isPlayer ? 'you' : 'Vex') + ' for ' + fx.blast + '!'); }
  if (fx.blastAll) {
    foe.board.slice().forEach(function (c) { damageCreature(foe, c, fx.blastAll); });
    logMsg(sourceName + ' scorches every enemy creature for ' + fx.blastAll + '!');
  }
  if (fx.heal) healHero(side, fx.heal);
  if (fx.shield) gainShield(side, fx.shield);
  if (fx.draw) { for (var i = 0; i < fx.draw; i++) drawCard(side); }
  if (fx.buffAtk) {
    side.board.forEach(function (c) { c.atk += fx.buffAtk; });
    logMsg(sourceName + ': friendly creatures gain +' + fx.buffAtk + ' Attack.');
  }
  cleanupBoards();
}

function damageCreature(owner, creature, amount) {
  creature.hp -= amount;
  var el = document.querySelector('[data-uid="' + creature.uid + '"]');
  if (el) { floatNumber(el, '-' + amount, ''); shake(el); }
}
function cleanupBoards() {
  [G.player, G.enemy].forEach(function (side) {
    var dead = side.board.filter(function (c) { return c.hp <= 0; });
    dead.forEach(function (c) {
      side.discard.push(c);
      logMsg(c.name + ' is destroyed.');
      Sfx.death();
    });
    side.board = side.board.filter(function (c) { return c.hp > 0; });
  });
  if (G.selectedUid && !findOnBoard(G.player, G.selectedUid)) G.selectedUid = null;
}
function findOnBoard(side, uid) {
  for (var i = 0; i < side.board.length; i++) if (side.board[i].uid === uid) return side.board[i];
  return null;
}

/* Sigil combo: the second card of one sigil in a turn triggers its bonus. */
function registerSigilPlay(side, card) {
  if (!side.isPlayer && G.diff.smart === 0) return;
  G.sigilsPlayed[card.sigil] = (G.sigilsPlayed[card.sigil] || 0) + 1;
  if (G.sigilsPlayed[card.sigil] >= 2 && !G.combosDone[card.sigil]) {
    G.combosDone[card.sigil] = true;
    if (side.isPlayer) G.stats.combos += 1;
    Sfx.combo();
    showToast(SIGILS[card.sigil].name.toUpperCase() + ' COMBO!');
    var foe = opponentOf(side);
    if (card.sigil === 'flame') damageHero(foe, 2, 'combo');
    if (card.sigil === 'tide') drawCard(side);
    if (card.sigil === 'thorn') gainShield(side, 3);
    if (card.sigil === 'star') healHero(side, 3);
    logMsg(SIGILS[card.sigil].name + ' Combo: ' + SIGILS[card.sigil].combo + '.');
  }
}

function canPlay(side, card) {
  if (card.cost > side.energy) return false;
  if (card.kind === 'creature' && side.board.length >= BOARD_LIMIT) return false;
  return true;
}
function playCard(side, card) {
  if (!canPlay(side, card)) return false;
  side.energy -= card.cost;
  side.hand = side.hand.filter(function (c) { return c.uid !== card.uid; });
  if (side.isPlayer) G.stats.cardsPlayed += 1;
  if (card.kind === 'creature') {
    card.ready = card.rush;
    side.board.push(card);
    if (side.isPlayer) G.stats.creaturesSummoned += 1;
    Sfx.summon();
    logMsg((side.isPlayer ? 'You summon ' : 'Vex summons ') + card.name + ' (' + card.atk + '/' + card.hp + ').');
    if (card.fx) applyFx(side, card.fx, card.name);
  } else {
    side.discard.push(card);
    Sfx.play();
    logMsg((side.isPlayer ? 'You cast ' : 'Vex casts ') + card.name + '.');
    applyFx(side, card.fx, card.name);
  }
  registerSigilPlay(side, card);
  cleanupBoards();
  render();
  checkGameEnd();
  return true;
}

function legalTargets(attackerSide) {
  var foe = opponentOf(attackerSide);
  var guards = foe.board.filter(function (c) { return c.guard; });
  return { creatures: guards.length ? guards : foe.board.slice(), face: guards.length === 0 };
}
function attackWith(side, attacker, targetCreature) {
  if (!attacker.ready || attacker.atk <= 0) return false;
  var foe = opponentOf(side);
  attacker.ready = false;
  if (G.selectedUid === attacker.uid) G.selectedUid = null;
  Sfx.attack();
  var el = document.querySelector('[data-uid="' + attacker.uid + '"]');
  if (el) {
    el.style.setProperty('--lunge-y', side.isPlayer ? '-38px' : '38px');
    el.classList.add('lunging');
  }
  if (targetCreature) {
    logMsg(attacker.name + ' attacks ' + targetCreature.name + '!');
    damageCreature(foe, targetCreature, attacker.atk);
    damageCreature(side, attacker, targetCreature.atk);
    Sfx.hurt();
  } else {
    logMsg(attacker.name + ' strikes ' + (foe.isPlayer ? 'you' : 'Vex') + ' for ' + attacker.atk + '!');
    damageHero(foe, attacker.atk, 'attack');
    Sfx.hurt();
  }
  cleanupBoards();
  render();
  checkGameEnd();
  return true;
}

function startTurn(side) {
  side.maxEnergy = energyForTurn(G.turn, side.isPlayer ? 0 : G.diff.enemyEnergyBonus);
  side.energy = side.maxEnergy;
  side.board.forEach(function (c) { c.ready = true; });
  G.sigilsPlayed = {};
  G.combosDone = {};
  drawCard(side);
}
function beginPlayerTurn() {
  G.phase = 'player';
  G.busy = false;
  startTurn(G.player);
  logMsg('Turn ' + G.turn + ' — your move. Energy ' + G.player.energy + '.');
  Sfx.turn();
  render();
  checkGameEnd();
}
function endPlayerTurn() {
  if (G.phase !== 'player' || G.busy) return;
  G.selectedUid = null;
  G.phase = 'enemy';
  G.busy = true;
  logMsg('Vex is plotting her move…');
  render();
  setTimeout(enemyTurn, 750);
}
function finishEnemyTurn() {
  if (G.phase === 'ended') return;
  G.turn += 1;
  beginPlayerTurn();
}

/* ---------------- AI opponent: readable, counterable ---------------- */
function aiCardScore(side, card) {
  var foe = opponentOf(side);
  var score = card.cost * 2;
  if (card.kind === 'creature') {
    score += card.atk * 1.6 + card.hp;
    if (card.guard && side.life <= 14) score += 5;
    if (card.rush && foe.life <= card.atk + 4) score += 6;
  } else if (card.fx) {
    if (card.fx.blast) score += card.fx.blast * (foe.life <= 10 ? 2.4 : 1.3);
    if (card.fx.blastAll) score += foe.board.length * 3.2;
    if (card.fx.heal) score += side.life <= 16 ? 6 : 1;
    if (card.fx.shield) score += side.life <= 14 ? 5 : 2;
    if (card.fx.draw) score += 3;
    if (card.fx.buffAtk) score += side.board.length * 2.4;
  }
  if (G.sigilsPlayed[card.sigil] === 1 && !G.combosDone[card.sigil]) score += 3.5; /* chase combo */
  return score;
}
function enemyTurn() {
  if (G.phase === 'ended') return;
  startTurn(G.enemy);
  render();
  if (checkGameEnd()) return;
  var steps = [];
  /* Play phase: repeatedly pick the best affordable card. */
  var guardLoop = 0;
  while (guardLoop++ < 8) {
    var playable = G.enemy.hand.filter(function (c) { return canPlay(G.enemy, c); });
    if (!playable.length) break;
    playable.sort(function (a, b) { return aiCardScore(G.enemy, b) - aiCardScore(G.enemy, a); });
    var pick = G.diff.smart === 0 && Math.random() < 0.45
      ? playable[Math.floor(Math.random() * playable.length)] : playable[0];
    if (G.diff.smart > 0 && aiCardScore(G.enemy, pick) < 2) break;
    steps.push({ type: 'play', card: pick });
    /* Simulate cost/board so the loop terminates like the real play will. */
    G.enemy.energy -= pick.cost;
    G.enemy.hand = G.enemy.hand.filter(function (c) { return c.uid !== pick.uid; });
    if (pick.kind === 'creature') { pick.ready = pick.rush; G.enemy.board.push(pick); }
    else G.enemy.discard.push(pick);
    G.sigilsPlayed[pick.sigil] = (G.sigilsPlayed[pick.sigil] || 0) + 1;
  }
  /* Undo the simulation: replay for real, one animated step at a time. */
  steps.slice().reverse().forEach(function (s) {
    G.enemy.energy += s.card.cost;
    if (s.card.kind === 'creature') G.enemy.board = G.enemy.board.filter(function (c) { return c.uid !== s.card.uid; });
    else G.enemy.discard = G.enemy.discard.filter(function (c) { return c.uid !== s.card.uid; });
    G.enemy.hand.push(s.card);
  });
  G.sigilsPlayed = {}; G.combosDone = {};
  render();

  var idx = 0;
  function nextStep() {
    if (G.phase === 'ended') return;
    if (idx < steps.length) {
      var s = steps[idx++];
      playCard(G.enemy, s.card);
      setTimeout(nextStep, 820);
      return;
    }
    aiAttacks(function () { setTimeout(finishEnemyTurn, 620); });
  }
  setTimeout(nextStep, 500);
}
function aiAttacks(done) {
  var attackers = G.enemy.board.filter(function (c) { return c.ready && c.atk > 0; });
  var i = 0;
  function next() {
    if (G.phase === 'ended') return;
    while (i < attackers.length && !findOnBoard(G.enemy, attackers[i].uid)) i++;
    if (i >= attackers.length) { done(); return; }
    var attacker = attackers[i++];
    if (!attacker.ready) { next(); return; }
    var targets = legalTargets(G.enemy);
    var target = null;
    if (targets.creatures.length) {
      var killable = targets.creatures.filter(function (c) { return c.hp <= attacker.atk; });
      var threat = targets.creatures.slice().sort(function (a, b) { return b.atk - a.atk; })[0];
      if (!targets.face) {
        target = (killable.sort(function (a, b) { return b.atk - a.atk; })[0]) || targets.creatures[0];
      } else if (G.diff.smart >= 1 && threat && threat.atk >= 4 && killable.indexOf(threat) >= 0 && attacker.hp > threat.atk) {
        target = threat; /* remove a big threat when it is a clean trade */
      } else if (G.player.life <= attacker.atk) {
        target = null; /* lethal: go face */
      }
    }
    attackWith(G.enemy, attacker, target);
    setTimeout(next, 780);
  }
  next();
}

/* ---------------- rendering ---------------- */
function cardElement(card, opts) {
  opts = opts || {};
  var el = document.createElement('div');
  el.className = 'card sigil-' + card.sigil + (opts.extraClass ? ' ' + opts.extraClass : '');
  el.dataset.uid = card.uid;
  var stats = card.kind === 'creature'
    ? '<div class="stat-row"><div class="stat atk"><span class="stat-icon">ATK</span>' + card.atk + '</div>' +
      '<div class="stat hp' + (card.hp < card.maxHp ? ' hurt' : '') + '"><span class="stat-icon">HP</span>' + card.hp + '</div></div>'
    : '<div class="stat-row"><div class="stat atk" style="visibility:hidden">0</div>' +
      '<div class="card-type" style="font-size:13px">SPELL</div></div>';
  el.innerHTML =
    '<div class="cost-gem">' + card.cost + '</div>' +
    '<div class="sigil-mark">' + SIGILS[card.sigil].mark + '</div>' +
    '<div class="card-name">' + card.name + '</div>' +
    '<div class="card-art">' + card.art + '</div>' +
    '<div class="card-type">' + SIGILS[card.sigil].name + ' ' + card.kind + (card.guard ? ' · Guard' : '') + (card.rush ? ' · Rush' : '') + '</div>' +
    '<div class="card-text">' + card.text + '</div>' + stats +
    (card.shield > 0 ? '<div class="shield-chip">&#128737; ' + card.shield + '</div>' : '') +
    (opts.keyHint ? '<div class="key-chip">KEY ' + opts.keyHint + '</div>' : '');
  if (opts.rotation) el.style.transform = 'rotate(' + opts.rotation + 'deg)';
  if (opts.onClick) el.addEventListener('click', opts.onClick);
  return el;
}
function renderPips(el, energy, maxEnergy) {
  el.innerHTML = '';
  for (var i = 0; i < maxEnergy; i++) {
    var pip = document.createElement('span');
    pip.className = 'pip' + (i < energy ? '' : ' spent');
    pip.textContent = '\u26A1';
    el.appendChild(pip);
  }
}
function render() {
  if (!G) return;
  var p = G.player, e = G.enemy;
  $('player-life').textContent = Math.max(0, p.life);
  $('enemy-life').textContent = Math.max(0, e.life);
  [['player-shield', p], ['enemy-shield', e]].forEach(function (pair) {
    var el = $(pair[0]);
    el.hidden = pair[1].shield <= 0;
    el.querySelector('span').textContent = pair[1].shield;
  });
  document.querySelector('#player-deck .pile-count').textContent = p.deck.length;
  document.querySelector('#enemy-deck .pile-count').textContent = e.deck.length;
  document.querySelector('#player-discard .pile-count').textContent = p.discard.length;
  renderPips($('player-energy'), p.energy, p.maxEnergy);
  renderPips($('enemy-energy'), e.energy, e.maxEnergy);

  var banner = $('turn-banner');
  banner.textContent = G.phase === 'player' ? 'YOUR TURN · ' + G.turn
    : G.phase === 'enemy' ? "VEX'S TURN · " + G.turn : 'EMBER SIGIL DUEL';
  banner.classList.toggle('enemy-turn', G.phase === 'enemy');
  $('end-turn-btn').disabled = G.phase !== 'player' || G.busy;
  document.querySelectorAll('.combo-sigil').forEach(function (el) {
    el.classList.toggle('lit', (G.sigilsPlayed[el.dataset.sigil] || 0) > 0);
  });

  /* Enemy hand: face-down backs, fanned. */
  var eh = $('enemy-hand');
  eh.innerHTML = '';
  e.hand.forEach(function (card, i) {
    var back = document.createElement('div');
    back.className = 'card-back';
    back.textContent = SIGILS[card.sigil].mark;
    var mid = (e.hand.length - 1) / 2;
    back.style.transform = 'rotate(' + ((i - mid) * 5) + 'deg) translateY(' + Math.abs(i - mid) * 3 + 'px)';
    eh.appendChild(back);
  });

  var selected = G.selectedUid ? findOnBoard(p, G.selectedUid) : null;
  var targets = selected ? legalTargets(p) : { creatures: [], face: false };

  var eb = $('enemy-board');
  eb.innerHTML = '';
  e.board.forEach(function (card) {
    var isTarget = targets.creatures.indexOf(card) >= 0;
    eb.appendChild(cardElement(card, {
      extraClass: (isTarget ? 'targetable' : '') + (card.ready ? '' : ' sleeping'),
      onClick: isTarget ? function () { attackWith(p, selected, card); } : null,
    }));
  });
  $('enemy-portrait').classList.toggle('targetable', !!selected && targets.face);

  var pb = $('player-board');
  pb.innerHTML = '';
  p.board.forEach(function (card) {
    var ready = G.phase === 'player' && card.ready && card.atk > 0;
    pb.appendChild(cardElement(card, {
      extraClass: (ready ? 'ready' : '') + (G.selectedUid === card.uid ? ' selected' : '') +
        (!card.ready ? ' sleeping' : ''),
      onClick: ready ? function () {
        G.selectedUid = G.selectedUid === card.uid ? null : card.uid;
        if (G.selectedUid) logMsg(card.name + ' ready — click an enemy creature or Vex herself.');
        render();
      } : null,
    }));
  });

  var ph = $('player-hand');
  ph.innerHTML = '';
  p.hand.forEach(function (card, i) {
    var playable = G.phase === 'player' && !G.busy && canPlay(p, card);
    var mid = (p.hand.length - 1) / 2;
    var el = cardElement(card, {
      extraClass: playable ? 'playable dealt' : 'unplayable dealt',
      keyHint: i + 1,
      rotation: (i - mid) * 2.4,
      onClick: function () { tryPlayFromHand(card); },
    });
    el.style.animationDelay = (i * 0.05) + 's';
    ph.appendChild(el);
  });
  logMsg(G.log);
}
function tryPlayFromHand(card) {
  if (G.phase !== 'player' || G.busy) return;
  if (!canPlay(G.player, card)) {
    Sfx.error();
    logMsg(card.cost > G.player.energy
      ? 'Not enough energy for ' + card.name + ' (cost ' + card.cost + ', you have ' + G.player.energy + ').'
      : 'Your board is full (' + BOARD_LIMIT + ' creatures).');
    return;
  }
  playCard(G.player, card);
}

/* ---------------- fx helpers ---------------- */
function floatNumber(anchorEl, text, kind) {
  if (!anchorEl) return;
  var layer = $('fx-layer');
  var r = anchorEl.getBoundingClientRect();
  var t = $('table').getBoundingClientRect();
  var el = document.createElement('div');
  el.className = 'float-num' + (kind ? ' ' + kind : '');
  el.textContent = text;
  el.style.left = (r.left - t.left + r.width / 2) + 'px';
  el.style.top = (r.top - t.top + r.height / 2) + 'px';
  layer.appendChild(el);
  setTimeout(function () { el.remove(); }, 1100);
}
/* Particle burst: 14 sparks fly out from the anchor and fade. */
function sparkBurst(anchorEl, color) {
  if (!anchorEl) return;
  var layer = $('fx-layer');
  var r = anchorEl.getBoundingClientRect();
  var t = $('table').getBoundingClientRect();
  var cx = r.left - t.left + r.width / 2;
  var cy = r.top - t.top + r.height / 2;
  for (var i = 0; i < 14; i++) {
    var spark = document.createElement('div');
    spark.className = 'spark';
    spark.style.background = color || '#ffd94d';
    spark.style.boxShadow = '0 0 8px ' + (color || '#ffd94d');
    spark.style.left = cx + 'px';
    spark.style.top = cy + 'px';
    layer.appendChild(spark);
    var angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
    var dist = 46 + Math.random() * 58;
    spark.animate([
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
      { transform: 'translate(calc(-50% + ' + Math.cos(angle) * dist + 'px), calc(-50% + ' + Math.sin(angle) * dist + 'px)) scale(0.2)', opacity: 0 },
    ], { duration: 560 + Math.random() * 260, easing: 'cubic-bezier(.17,.67,.35,1)' })
      .onfinish = (function (s) { return function () { s.remove(); }; })(spark);
  }
}
function shake(el) {
  if (!el) return;
  el.classList.remove('shaking');
  void el.offsetWidth;
  el.classList.add('shaking');
  setTimeout(function () { el.classList.remove('shaking'); }, 380);
}
var toastTimer = null;
function showToast(text) {
  var el = $('toast');
  el.textContent = text;
  el.hidden = false;
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { el.hidden = true; }, 1500);
}

/* ---------------- screens & scenes ---------------- */
function showEndScreen(won) {
  var screen = $('end-screen');
  screen.hidden = false;
  screen.classList.toggle('defeat', !won);
  $('end-sigil').textContent = won ? '\u2605' : '\u25C6';
  $('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('end-text').textContent = won
    ? 'The Ash Oracle bows to your sigils. The ember is yours.'
    : 'Vex scatters your sigils to the ash. Shuffle up and duel again.';
  $('end-stats').innerHTML =
    'Turns played <b>' + G.turn + '</b> · Cards played <b>' + G.stats.cardsPlayed + '</b><br>' +
    'Damage dealt <b>' + G.stats.damageDealt + '</b> · Sigil combos <b>' + G.stats.combos + '</b> · ' +
    'Your Life <b>' + Math.max(0, G.player.life) + '</b> vs Vex <b>' + Math.max(0, G.enemy.life) + '</b>';
  if (won) Sfx.win(); else Sfx.lose();
  render();
}
function startDuel(diffKey) {
  newGame(diffKey);
  $('title-screen').hidden = true;
  $('end-screen').hidden = true;
  G.turn = 1;
  G.player.energy = energyForTurn(1, 0);
  G.player.maxEnergy = G.player.energy;
  G.enemy.maxEnergy = energyForTurn(1, G.diff.enemyEnergyBonus);
  G.phase = 'player';
  logMsg('Turn 1 — you open the duel. Play a card, then end your turn.');
  showToast('DUEL START');
  Sfx.turn();
  render();
}
/* Deterministic mid-game tableau, also used by ?scene= screenshots. */
function setupDemoBattle() {
  newGame('duelist');
  $('title-screen').hidden = true;
  $('end-screen').hidden = true;
  var p = G.player, e = G.enemy;
  G.turn = 5; G.phase = 'player'; G.busy = false;
  p.life = 24; p.shield = 4; p.energy = 4; p.maxEnergy = 5;
  e.life = 19; e.shield = 0; e.energy = 2; e.maxEnergy = 5;
  p.hand = ['pyre-knight', 'spark-bolt', 'thorn-golem', 'deep-insight', 'starfall'].map(makeCardInstance);
  e.hand = ['ember-hound', 'wildfire', 'dawn-acolyte', 'bark-armor'].map(makeCardInstance);
  p.board = ['ember-hound', 'briar-cub', 'dawn-acolyte'].map(makeCardInstance);
  e.board = ['reef-serpent', 'thorn-golem', 'cinder-imp'].map(makeCardInstance);
  p.board.forEach(function (c) { c.ready = true; });
  e.board.forEach(function (c) { c.ready = true; });
  p.board[0].hp = 1; e.board[0].hp = 3;
  p.deck = p.deck.slice(0, 18); e.deck = e.deck.slice(0, 17);
  p.discard = ['cinder-imp', 'bark-armor', 'mist-sprite'].map(makeCardInstance);
  G.sigilsPlayed = { flame: 1 };
  G.selectedUid = p.board[0].uid; /* Ember Hound selected: Guard target glows */
  G.stats = { cardsPlayed: 9, damageDealt: 11, combos: 2, creaturesSummoned: 5 };
  logMsg('Turn 5 — Ember Hound selected. Strike the Guard, or play Flame for a combo!');
  render();
}
function buildTitleFan() {
  var fan = $('title-fan');
  var picks = ['magma-titan', 'storm-herald', 'elder-oak', 'void-reaper'];
  picks.forEach(function (id, i) {
    var el = cardElement(makeCardInstance(id), {});
    var angle = -24 + i * 16;
    var spreadX = (i - 1.5) * 92;
    var dropY = Math.abs(i - 1.5) * 26;
    el.style.transform = 'translate(calc(-50% + ' + spreadX + 'px), calc(-50% + ' + dropY + 'px)) rotate(' + angle + 'deg)';
    el.style.zIndex = i;
    fan.appendChild(el);
  });
}

/* ---------------- input ---------------- */
var chosenDiff = 'duelist';
document.querySelectorAll('.diff-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    chosenDiff = btn.dataset.diff;
    document.querySelectorAll('.diff-btn').forEach(function (b) { b.classList.toggle('selected', b === btn); });
    Sfx.unlock(); Sfx.play();
  });
});
$('start-btn').addEventListener('click', function () { Sfx.unlock(); startDuel(chosenDiff); });
$('again-btn').addEventListener('click', function () { Sfx.unlock(); startDuel(chosenDiff); });
$('end-turn-btn').addEventListener('click', function () { Sfx.unlock(); endPlayerTurn(); });
$('enemy-portrait').addEventListener('click', function () {
  if (!G || G.phase !== 'player' || !G.selectedUid) return;
  var attacker = findOnBoard(G.player, G.selectedUid);
  if (attacker && legalTargets(G.player).face) attackWith(G.player, attacker, null);
  else if (attacker) { Sfx.error(); logMsg('A Guard creature blocks the way — attack it first!'); }
});
document.addEventListener('keydown', function (ev) {
  if (!G) return;
  var key = ev.key.toLowerCase();
  if (key === 'm') { showToast(Sfx.toggleMute() ? 'SOUND OFF' : 'SOUND ON'); return; }
  if (!$('title-screen').hidden && (key === 'enter' || key === ' ')) { ev.preventDefault(); Sfx.unlock(); startDuel(chosenDiff); return; }
  if (!$('end-screen').hidden && (key === 'r' || key === 'enter')) { startDuel(chosenDiff); return; }
  if (G.phase !== 'player' || G.busy) return;
  if (key === ' ' || key === 'e') { ev.preventDefault(); endPlayerTurn(); return; }
  var n = parseInt(key, 10);
  if (n >= 1 && n <= G.player.hand.length) tryPlayFromHand(G.player.hand[n - 1]);
  if (key === 'escape') { G.selectedUid = null; render(); }
});

/* ---------------- boot: title by default, ?scene= for screenshots ---------------- */
(function boot() {
  buildTitleFan();
  var scene = new URLSearchParams(window.location.search).get('scene');
  if (scene === 'battle') {
    setupDemoBattle();
  } else if (scene === 'win' || scene === 'lose') {
    setupDemoBattle();
    G.phase = 'ended';
    if (scene === 'win') { G.enemy.life = 0; G.player.life = 14; G.stats.damageDealt = 30; }
    else { G.player.life = 0; G.enemy.life = 9; }
    render();
    showEndScreen(scene === 'win');
  } else {
    newGame('duelist');
    render();
  }
})();
