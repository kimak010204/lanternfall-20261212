// Card library: four constellation suits — Ember, Tide, Thorn, Star.
// Playing 3 different suits in one turn triggers Constellation Alignment;
// 3 of the same suit triggers a Trine (see battle-engine.js).
'use strict';
const SUITS = {
  ember: { name: 'Ember', glyph: '▲', color: '#ff8a3c' },
  tide:  { name: 'Tide',  glyph: '≈', color: '#3cc8ff' },
  thorn: { name: 'Thorn', glyph: '♣', color: '#5ce87a' },
  star:  { name: 'Star',  glyph: '★', color: '#b78aff' },
};
function card(id, name, suit, cost, rarity, glyph, text, fx, upText, upFx) {
  return { id, name, suit, cost, rarity, glyph, text, fx, upText, upFx };
}
const CARD_LIBRARY = [
  card('lantern-jab','Lantern Jab','ember',1,'starter','✦','Deal 7 damage.',{dmg:7},'Deal 10 damage.',{dmg:10}),
  card('glass-guard','Glass Guard','star',1,'starter','◆','Gain 6 Guard.',{guard:6},'Gain 9 Guard.',{guard:9}),
  card('spark-bottle','Spark Bottle','ember',1,'starter','●','Deal 4 damage. Apply 2 Scorched.',{dmg:4,scorch:2},'Deal 6 damage. Apply 3 Scorched.',{dmg:6,scorch:3}),
  card('chart-deep','Chart the Deep','star',1,'starter','★','Draw 2 cards.',{draw:2},'Draw 3 cards.',{draw:3}),
  card('saltglass-shard','Saltglass Shard','ember',1,'common','▲','Deal 8 damage.',{dmg:8},'Deal 12 damage.',{dmg:12}),
  card('cinder-wick','Cinder Wick','ember',0,'common','✹','Deal 3 damage. Apply 1 Scorched.',{dmg:3,scorch:1},'Deal 5 damage. Apply 2 Scorched.',{dmg:5,scorch:2}),
  card('eel-lantern','Eel Lantern','ember',1,'common','≋','Deal 4 damage twice.',{dmg:4,hits:2},'Deal 6 damage twice.',{dmg:6,hits:2}),
  card('flare-signal','Flare Signal','ember',1,'common','✦','Apply 3 Scorched to ALL enemies.',{scorch:3,all:true},'Apply 5 Scorched to ALL enemies.',{scorch:5,all:true}),
  card('kiln-heart','Kiln Heart','ember',2,'uncommon','♥','Deal 13 damage. Apply 2 Scorched.',{dmg:13,scorch:2},'Deal 18 damage. Apply 3 Scorched.',{dmg:18,scorch:3}),
  card('last-candle','Last Candle','ember',1,'uncommon','♠','Lose 3 HP. Gain 2 Light, draw 1.',{selfDmg:3,light:2,draw:1},'Lose 2 HP. Gain 2 Light, draw 2.',{selfDmg:2,light:2,draw:2}),
  card('bottled-dawn','Bottled Dawn','ember',2,'rare','☀','Deal 11 damage to ALL enemies. Apply 2 Scorched.',{dmg:11,all:true,scorch:2},'Deal 16 damage to ALL enemies. Apply 3 Scorched.',{dmg:16,all:true,scorch:3}),
  card('keepers-oath','Keeper’s Oath','ember',2,'rare','✚','Deal 16 damage. Heal 6 HP.',{dmg:16,heal:6},'Deal 22 damage. Heal 9 HP.',{dmg:22,heal:9}),
  card('undertow-waltz','Undertow Waltz','tide',1,'common','≈','Deal 6 damage. Apply 2 Drenched.',{dmg:6,drenched:2},'Deal 9 damage. Apply 3 Drenched.',{dmg:9,drenched:3}),
  card('prism-net','Prism Net','tide',1,'common','▦','Apply 2 Weakened and 2 Drenched.',{weak:2,drenched:2},'Apply 3 Weakened and 3 Drenched.',{weak:3,drenched:3}),
  card('cold-current','Cold Current','tide',1,'common','≋','Deal 5 damage. Draw 1 card.',{dmg:5,draw:1},'Deal 8 damage. Draw 1 card.',{dmg:8,draw:1}),
  card('brine-spear','Brine Spear','tide',2,'common','▲','Deal 12 damage. Drenched foes take +3 more.',{dmg:12,drenched:1},'Deal 17 damage. Apply 2 Drenched.',{dmg:17,drenched:2}),
  card('drowning-bell','Drowning Bell','tide',2,'uncommon','●','Deal 7 damage to ALL. Apply 2 Drenched to ALL.',{dmg:7,all:true,drenched:2},'Deal 10 damage to ALL. Apply 3 Drenched to ALL.',{dmg:10,all:true,drenched:3}),
  card('riptide-step','Riptide Step','tide',0,'uncommon','≈','Gain 4 Guard. Draw 1 card.',{guard:4,draw:1},'Gain 7 Guard. Draw 1 card.',{guard:7,draw:1}),
  card('moonpool','Moonpool Draught','tide',1,'uncommon','☾','Heal 7 HP. Gain 2 Mending Light.',{heal:7,mend:2},'Heal 11 HP. Gain 3 Mending Light.',{heal:11,mend:3}),
  card('the-ninth-wave','The Ninth Wave','tide',3,'rare','≋','Deal 9 damage to ALL three times.',{dmg:9,hits:3,all:true},'Deal 12 damage to ALL three times.',{dmg:12,hits:3,all:true}),
  card('abyssal-choir','Abyssal Choir','tide',2,'rare','♫','Apply 3 Cracked and 3 Drenched to ALL.',{cracked:3,drenched:3,all:true},'Apply 4 Cracked and 4 Drenched to ALL.',{cracked:4,drenched:4,all:true}),
  card('briar-glass','Briar Glass','thorn',1,'common','♣','Gain 6 Guard and 3 Briar Glass.',{guard:6,briar:3},'Gain 9 Guard and 5 Briar Glass.',{guard:9,briar:5}),
  card('kelp-snare','Kelp Snare','thorn',1,'common','✿','Deal 5 damage. Apply 2 Weakened.',{dmg:5,weak:2},'Deal 8 damage. Apply 3 Weakened.',{dmg:8,weak:3}),
  card('coral-ward','Coral Ward','thorn',2,'common','◆','Gain 13 Guard.',{guard:13},'Gain 19 Guard.',{guard:19}),
  card('thorn-lash','Thorn Lash','thorn',1,'common','♣','Deal 7 damage. Gain 3 Guard.',{dmg:7,guard:3},'Deal 10 damage. Gain 5 Guard.',{dmg:10,guard:5}),
  card('glasshouse','Glasshouse Bloom','thorn',2,'uncommon','✿','Gain 8 Guard and 3 Mending Light.',{guard:8,mend:3},'Gain 12 Guard and 4 Mending Light.',{guard:12,mend:4}),
  card('cracked-lens','Cracked Lens','thorn',1,'uncommon','◇','Apply 3 Cracked.',{cracked:3},'Apply 5 Cracked.',{cracked:5}),
  card('hedge-of-shards','Hedge of Shards','thorn',2,'uncommon','▲','Gain 10 Guard. Deal 6 damage to ALL.',{guard:10,dmg:6,all:true},'Gain 14 Guard. Deal 9 damage to ALL.',{guard:14,dmg:9,all:true}),
  card('observatory-key','Observatory Key','thorn',1,'rare','⚷','Gain 1 Light. Draw 2. Gain 6 Guard.',{light:1,draw:2,guard:6},'Gain 2 Light. Draw 2. Gain 8 Guard.',{light:2,draw:2,guard:8}),
  card('verdigris-heart','Verdigris Heart','thorn',2,'rare','♥','Gain 12 Guard and 6 Briar Glass. Heal 4.',{guard:12,briar:6,heal:4},'Gain 17 Guard and 9 Briar Glass. Heal 6.',{guard:17,briar:9,heal:6}),
  card('borrowed-starlight','Borrowed Starlight','star',0,'common','★','Gain 1 Light. Draw 1 card.',{light:1,draw:1},'Gain 1 Light. Draw 2 cards.',{light:1,draw:2}),
  card('astrolabe','Cracked Astrolabe','star',1,'common','✦','Draw 2. Gain 4 Guard.',{draw:2,guard:4},'Draw 3. Gain 5 Guard.',{draw:3,guard:5}),
  card('comet-tail','Comet Tail','star',2,'common','☄','Deal 14 damage.',{dmg:14},'Deal 20 damage.',{dmg:20}),
  card('brightening','Brightening','star',1,'uncommon','☀','Gain 2 Brightened (+2 damage per hit).',{bright:2},'Gain 3 Brightened.',{bright:3}),
  card('star-chart','Living Star Chart','star',1,'uncommon','★','Draw 2 cards. Gain 1 Light.',{draw:2,light:1},'Draw 3 cards. Gain 1 Light.',{draw:3,light:1}),
  card('eclipse-veil','Eclipse Veil','star',2,'uncommon','☾','Gain 11 Guard. Apply 2 Weakened to ALL.',{guard:11,weak:2,all:true},'Gain 16 Guard. Apply 3 Weakened to ALL.',{guard:16,weak:3,all:true}),
  card('great-lens','Shard of the Great Lens','star',3,'rare','◆','Deal 24 damage. Draw 1 card.',{dmg:24,draw:1},'Deal 34 damage. Draw 2 cards.',{dmg:34,draw:2}),
  card('constellation','Whole Constellation','star',2,'rare','✦','Deal 8 damage to ALL. Draw 2. Gain 1 Light.',{dmg:8,all:true,draw:2,light:1},'Deal 12 damage to ALL. Draw 2. Gain 1 Light.',{dmg:12,all:true,draw:2,light:1}),
];
const CARD_BY_ID = {};
for (const c of CARD_LIBRARY) CARD_BY_ID[c.id] = c;
function starterDeck() {
  const ids = ['lantern-jab','lantern-jab','lantern-jab','lantern-jab',
    'glass-guard','glass-guard','glass-guard','glass-guard',
    'spark-bottle','chart-deep'];
  return ids.map((id) => ({ id, up: false }));
}
function draftRewardCards(rng, rareLean) {
  const pool = (rarity) => CARD_LIBRARY.filter((c) => c.rarity === rarity);
  const picks = [];
  const slots = rareLean ? ['uncommon', 'rare', 'rare'] : ['common', 'uncommon', rng.chance(0.34) ? 'rare' : 'common'];
  for (const rarity of slots) {
    let c = rng.pick(pool(rarity));
    let guard = 0;
    while (picks.some((p) => p.id === c.id) && guard++ < 12) c = rng.pick(pool(rarity));
    picks.push({ id: c.id, up: false });
  }
  return picks;
}
function cardDef(inst) { return CARD_BY_ID[inst.id]; }
function cardFx(inst) { const d = cardDef(inst); return inst.up ? d.upFx : d.fx; }
function cardText(inst) { const d = cardDef(inst); return inst.up ? d.upText : d.text; }
function cardName(inst) { const d = cardDef(inst); return d.name + (inst.up ? '+' : ''); }
