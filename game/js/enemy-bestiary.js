// Enemy bestiary: 12 tide-creatures, 3 elites, and the Drowned Lenskeeper.
// Intents follow readable patterns (cycles), never pure randomness, so the
// player can plan around the intent shown above each enemy.
'use strict';
const atk = (amt, hits) => ({ kind: 'atk', amt, hits: hits || 1 });
const grd = (amt) => ({ kind: 'guard', amt });
const buf = (amt) => ({ kind: 'buff', amt });
const deb = (status, amt) => ({ kind: 'debuff', status, amt });

const ENEMY_LIBRARY = [
  { id:'gloam-eel', name:'Gloam Eel', sprite:'eel', hp:[28,36], color:'#3cc8a8',
    pattern:[atk(7), atk(5,2), grd(8)] },
  { id:'barnacle-choir', name:'Barnacle Choir', sprite:'choir', hp:[34,44], color:'#c9a24d',
    pattern:[atk(6), deb('weak',1), atk(10)] },
  { id:'glass-hermit', name:'Glass Hermit', sprite:'hermit', hp:[38,48], color:'#7fc4ff',
    pattern:[grd(12), atk(9), atk(7)] },
  { id:'mirror-squid', name:'Mirror Squid', sprite:'squid', hp:[30,40], color:'#b78aff',
    pattern:[atk(4,3), atk(9), deb('cracked',1)] },
  { id:'tide-revenant', name:'Tide Revenant', sprite:'revenant', hp:[40,52], color:'#5ce8ff',
    pattern:[atk(11), atk(8), buf(2)] },
  { id:'lantern-angler', name:'Lantern Angler', sprite:'angler', hp:[32,42], color:'#ffd76a',
    pattern:[deb('weak',2), atk(12), atk(6,2)] },
  { id:'salt-wraith', name:'Salt Wraith', sprite:'revenant', hp:[36,46], color:'#e8f2ff',
    pattern:[atk(8), atk(8), atk(14)] },
  { id:'prism-crab', name:'Prism Crab', sprite:'crab', hp:[44,56], color:'#ff8a70',
    pattern:[grd(10), atk(10), atk(6,2)] },
  { id:'drowned-astrologer', name:'Drowned Astrologer', sprite:'revenant', hp:[42,54], color:'#a97fff',
    pattern:[buf(3), atk(9), deb('cracked',2)] },
  { id:'kelp-knight', name:'Kelp Knight', sprite:'knight', hp:[48,60], color:'#5ce87a',
    pattern:[atk(12), grd(12), atk(8,2)] },
  { id:'echo-jelly', name:'Echo Jelly', sprite:'jelly', hp:[34,44], color:'#ff9ad5',
    pattern:[atk(5,2), atk(5,2), deb('weak',1)] },
  { id:'obsidian-urchin', name:'Obsidian Urchin', sprite:'urchin', hp:[46,58], color:'#8a93b8',
    pattern:[atk(9), buf(2), atk(13)] },
];
const ELITE_LIBRARY = [
  { id:'cartographers-widow', name:'The Cartographer’s Widow', sprite:'widow', hp:[78,90], color:'#e8d9ff',
    pattern:[atk(11), deb('cracked',2), atk(6,3), buf(2)] },
  { id:'admiral-of-wrecks', name:'Admiral of Wrecks', sprite:'knight', hp:[88,100], color:'#ffd76a',
    pattern:[atk(13), grd(14), atk(8,2), atk(15)] },
  { id:'choir-of-the-deep', name:'Choir of the Deep', sprite:'choir', hp:[82,94], color:'#5ce8ff',
    pattern:[deb('weak',2), atk(7,3), buf(2), atk(14)] },
];
const BOSS_DEF = { id:'drowned-lenskeeper', name:'The Drowned Lenskeeper', sprite:'boss',
  hp:[168,168], color:'#ffd76a',
  pattern:[atk(12), deb('cracked',2), atk(5,3), grd(18), atk(16)],
  phase2:[atk(8,3), atk(18), deb('weak',2), atk(6,4), buf(3)] };

function scaleEnemy(def, floor, rng) {
  const isBig = def.hp[0] >= 70; // elites and boss are pre-tuned, barely scale
  const hpScale = isBig ? 1 : 1 + Math.max(0, floor - 1) * 0.032;
  const dmgBonus = isBig ? Math.min(2, Math.floor(floor / 6))
    : Math.floor(Math.max(0, floor - 1) / 4);
  const hp = Math.round(rng.int(def.hp[0], def.hp[1]) * hpScale);
  const scalePattern = (pat) => pat.map((it) => {
    const copy = Object.assign({}, it);
    if (copy.kind === 'atk') copy.amt += dmgBonus;
    if (copy.kind === 'guard') copy.amt += dmgBonus;
    return copy;
  });
  return {
    defId: def.id, name: def.name, sprite: def.sprite, color: def.color,
    hp, maxHp: hp, guard: 0, strength: 0, phase: 1,
    pattern: scalePattern(def.pattern),
    phase2: def.phase2 ? scalePattern(def.phase2) : null,
    intentIdx: rng.int(0, def.pattern.length - 1),
    status: { scorch:0, drenched:0, cracked:0, weak:0, bright:0, mend:0, briar:0 },
    flash: 0, shake: 0, bobSeed: rng.next() * 10,
  };
}
function pickEncounter(floor, rng, kind) {
  if (kind === 'boss') return [scaleEnemy(BOSS_DEF, floor, rng)];
  if (kind === 'elite') return [scaleEnemy(rng.pick(ELITE_LIBRARY), floor, rng)];
  const count = floor <= 3 ? 1 : (rng.chance(0.45) ? 2 : 1);
  const out = [];
  for (let i = 0; i < count; i++) {
    const def = rng.pick(ENEMY_LIBRARY);
    out.push(scaleEnemy(def, floor, rng));
  }
  return out;
}
function currentIntent(enemy) {
  const pat = (enemy.phase === 2 && enemy.phase2) ? enemy.phase2 : enemy.pattern;
  return pat[enemy.intentIdx % pat.length];
}
// The exact per-hit damage an attack intent will deal, with every modifier
// that applies at execution time, in the same order and rounding as
// resolveEnemyIntents: base + Strength + Brightened, then Weakened −25%,
// then the player's Cracked +50%. The label and the execution share this.
function intentAttackAmount(intent, enemy) {
  let amt = intent.amt + (enemy ? enemy.strength : 0) +
    (enemy && enemy.status ? enemy.status.bright : 0);
  if (enemy && enemy.status && enemy.status.weak > 0) amt = Math.round(amt * 0.75);
  if (typeof G !== 'undefined' && G && G.battle && G.battle.status.cracked > 0) {
    amt = Math.round(amt * 1.5);
  }
  return amt;
}
function intentLabel(intent, enemy) {
  if (intent.kind === 'atk') {
    const amt = intentAttackAmount(intent, enemy);
    return '⚔ ' + amt + (intent.hits > 1 ? '×' + intent.hits : '');
  }
  if (intent.kind === 'guard') return 'Guard ' + intent.amt;
  if (intent.kind === 'buff') return '↑ Power +' + intent.amt;
  if (intent.kind === 'debuff') return '✦ ' + (intent.status === 'weak' ? 'Weakened' : 'Cracked') + ' ' + intent.amt;
  return '✦';
}
