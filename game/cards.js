/* Ember Sigil Duel — card pool data.
   Four sigils told apart by colour AND shape: Flame triangle, Tide circle,
   Thorn diamond, Star star. Each card: cost, kind, stats, effect, flavour. */
'use strict';

var SIGILS = {
  flame: { name: 'Flame', mark: '\u25B2', combo: 'deal 2 damage to the enemy hero' },
  tide:  { name: 'Tide',  mark: '\u25CF', combo: 'draw a card' },
  thorn: { name: 'Thorn', mark: '\u25C6', combo: 'gain 3 Shield' },
  star:  { name: 'Star',  mark: '\u2605', combo: 'heal your hero for 3' },
};

/* kind: 'creature' | 'spell'
   fx keys: blast (damage to enemy hero), blastAll (damage to all enemy creatures),
   heal, shield, draw, buffAtk (all friendly creatures), drain (damage + heal) */
var CARD_POOL = [
  /* ---- Flame: aggression and direct damage ---- */
  { id: 'cinder-imp',   name: 'Cinder Imp',    sigil: 'flame', cost: 1, kind: 'creature', atk: 2, hp: 1, art: '\u25B2', text: '<b>Rush.</b> Can attack at once.', rush: true },
  { id: 'ember-hound',  name: 'Ember Hound',   sigil: 'flame', cost: 2, kind: 'creature', atk: 3, hp: 2, art: '\u25B2', text: 'A loyal spark with teeth.' },
  { id: 'pyre-knight',  name: 'Pyre Knight',   sigil: 'flame', cost: 3, kind: 'creature', atk: 4, hp: 3, art: '\u25B2', text: '<b>Rush.</b> Charges from the ash.', rush: true },
  { id: 'magma-titan',  name: 'Magma Titan',   sigil: 'flame', cost: 5, kind: 'creature', atk: 6, hp: 6, art: '\u25B2', text: 'The mountain learned to walk.' },
  { id: 'spark-bolt',   name: 'Spark Bolt',    sigil: 'flame', cost: 1, kind: 'spell', art: '\u26A1', text: '<b>Blast 3.</b> Deal 3 damage to the enemy hero.', fx: { blast: 3 } },
  { id: 'wildfire',     name: 'Wildfire',      sigil: 'flame', cost: 3, kind: 'spell', art: '\u26A1', text: '<b>Blast All 2.</b> 2 damage to every enemy creature.', fx: { blastAll: 2 } },

  /* ---- Tide: draw and tempo ---- */
  { id: 'mist-sprite',  name: 'Mist Sprite',   sigil: 'tide', cost: 1, kind: 'creature', atk: 1, hp: 2, art: '\u25CF', text: '<b>Draw</b> a card when played.', fx: { draw: 1 } },
  { id: 'reef-serpent', name: 'Reef Serpent',  sigil: 'tide', cost: 2, kind: 'creature', atk: 2, hp: 4, art: '\u25CF', text: 'Patient as the tide.' },
  { id: 'storm-herald', name: 'Storm Herald',  sigil: 'tide', cost: 4, kind: 'creature', atk: 4, hp: 5, art: '\u25CF', text: '<b>Draw</b> a card when played.', fx: { draw: 1 } },
  { id: 'tidal-wave',   name: 'Tidal Wave',    sigil: 'tide', cost: 2, kind: 'spell', art: '\u2248', text: '<b>Blast 2</b> and <b>Draw</b> a card.', fx: { blast: 2, draw: 1 } },
  { id: 'deep-insight', name: 'Deep Insight',  sigil: 'tide', cost: 2, kind: 'spell', art: '\u2248', text: '<b>Draw 2</b> cards.', fx: { draw: 2 } },

  /* ---- Thorn: guard, shield, growth ---- */
  { id: 'briar-cub',    name: 'Briar Cub',     sigil: 'thorn', cost: 1, kind: 'creature', atk: 1, hp: 3, art: '\u25C6', text: '<b>Guard.</b> Enemies must attack this first.', guard: true },
  { id: 'thorn-golem',  name: 'Thorn Golem',   sigil: 'thorn', cost: 3, kind: 'creature', atk: 2, hp: 6, art: '\u25C6', text: '<b>Guard.</b> A wall that bites back.', guard: true },
  { id: 'elder-oak',    name: 'Elder Oak',     sigil: 'thorn', cost: 5, kind: 'creature', atk: 4, hp: 8, art: '\u25C6', text: '<b>Guard.</b> Older than the duel itself.', guard: true },
  { id: 'bark-armor',   name: 'Bark Armor',    sigil: 'thorn', cost: 1, kind: 'spell', art: '\u25C6', text: 'Gain <b>Shield 4</b>.', fx: { shield: 4 } },
  { id: 'wild-growth',  name: 'Wild Growth',   sigil: 'thorn', cost: 2, kind: 'spell', art: '\u25C6', text: 'Your creatures gain <b>+1 Attack</b>.', fx: { buffAtk: 1 } },

  /* ---- Star: healing and drain ---- */
  { id: 'dawn-acolyte', name: 'Dawn Acolyte',  sigil: 'star', cost: 2, kind: 'creature', atk: 2, hp: 3, art: '\u2605', text: '<b>Heal 3</b> when played.', fx: { heal: 3 } },
  { id: 'void-reaper',  name: 'Void Reaper',   sigil: 'star', cost: 4, kind: 'creature', atk: 5, hp: 4, art: '\u2605', text: 'It collects what the stars forget.' },
  { id: 'starfall',     name: 'Starfall',      sigil: 'star', cost: 3, kind: 'spell', art: '\u2605', text: '<b>Drain 3.</b> Deal 3, heal 3.', fx: { blast: 3, heal: 3 } },
  { id: 'celestial-mend', name: 'Celestial Mend', sigil: 'star', cost: 2, kind: 'spell', art: '\u2605', text: '<b>Heal 6.</b>', fx: { heal: 6 } },
];

var CARD_BY_ID = {};
CARD_POOL.forEach(function (c) { CARD_BY_ID[c.id] = c; });

/* A 24-card deck: two copies of the cheap core, one of the heavy finishers. */
function buildDeckList() {
  var doubles = ['cinder-imp', 'ember-hound', 'spark-bolt', 'mist-sprite', 'reef-serpent',
    'briar-cub', 'bark-armor', 'dawn-acolyte', 'tidal-wave', 'wild-growth'];
  var singles = ['pyre-knight', 'magma-titan', 'wildfire', 'storm-herald',
    'thorn-golem', 'elder-oak', 'void-reaper', 'starfall', 'deep-insight', 'celestial-mend'];
  var list = [];
  doubles.forEach(function (id) { list.push(id, id); });
  singles.forEach(function (id) { list.push(id); });
  return list; /* 30 cards */
}
