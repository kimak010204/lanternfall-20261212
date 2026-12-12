// Run state: one descent through the Sunken Observatory. Permadeath —
// when the lantern goes out, the run ends and a new seed begins.
'use strict';
let G = null; // global game state, rebuilt by startRun / showTitle

function freshPlayerStatus() {
  return { scorch:0, drenched:0, cracked:0, weak:0, bright:0, mend:0, briar:0 };
}
function startRun(seed) {
  const rng = makeRng(seed);
  G = {
    seed, rng,
    screen: 'charm', // title|charm|map|battle|draft|rest|shop|event|treasure|victory|defeat
    hp: 72, maxHp: 72, gold: 60,
    deck: starterDeck(), charms: [],
    map: generateBranchingMap(rng),
    currentNodeId: null, floor: 0,
    battle: null, draft: null, shop: null, event: null,
    charmChoices: [], lastGoldGain: 0, message: '',
    stats: { battlesWon: 0, cardsPlayed: 0, alignments: 0, trines: 0, damageDealt: 0 },
    overlay: null, stagedScene: null,
  };
  const pool = CHARM_LIBRARY.slice();
  rng.shuffle(pool);
  G.charmChoices = pool.slice(0, 3).map((c) => c.id);
  return G;
}
function hasCharm(id) { return G && G.charms.includes(id); }
function runScore() {
  if (!G) return 0;
  return G.floor * 100 + G.stats.battlesWon * 60 + G.stats.alignments * 25 +
    G.stats.trines * 25 + G.charms.length * 40 + G.gold +
    (G.screen === 'victory' ? 1000 + G.hp * 5 : 0);
}
function enterNode(node) {
  node.done = true;
  G.currentNodeId = node.id;
  G.floor = node.floor;
  G.message = '';
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startBattle(node.type);
  } else if (node.type === 'rest') {
    G.screen = 'rest';
  } else if (node.type === 'shop') {
    openShop();
  } else if (node.type === 'event') {
    G.event = { def: G.rng.pick(EVENT_LIBRARY), result: null };
    G.screen = 'event';
  } else if (node.type === 'treasure') {
    const id = gainCharm(G);
    G.message = id ? ('The chest holds a charm: ' + CHARM_BY_ID[id].name + '.') : 'The chest holds only shining water.';
    if (!id) G.gold += 50;
    G.screen = 'treasure';
  }
  renderAll();
}
function openShop() {
  const cards = draftRewardCards(G.rng, false).map((inst) => ({
    inst, price: { common: 45, uncommon: 75, rare: 130 }[cardDef(inst).rarity] || 60, sold: false,
  }));
  const charmId = randomCharm(G.rng, G.charms);
  G.shop = { cards, charmId, charmPrice: 150, charmSold: false, removePrice: 75, removed: false };
  G.screen = 'shop';
}
function finishNodeToMap() {
  G.battle = null; G.draft = null; G.shop = null; G.event = null;
  G.screen = 'map';
  renderAll();
}
