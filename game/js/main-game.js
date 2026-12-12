// Main entry: input, screen flow handlers, screenshot staging scenes and
// a headless self-test that auto-plays whole runs (?selftest=1).
'use strict';
function beginDescent() {
  SoundSynth.ensure(); SoundSynth.click();
  startRun(window.__titleSeed || 1);
  renderAll();
}
function newRun() {
  window.__titleSeed = Math.floor(Math.random() * 900000) + 1000;
  startRun(window.__titleSeed);
  renderAll();
}
function chooseStarterCharm(i) {
  const id = G.charmChoices[i];
  G.charms.push(id);
  if (id === 'candle-stub') { G.maxHp += 10; healRun(G, 10); }
  SoundSynth.gold();
  G.screen = 'map';
  renderAll();
}
function uiEnterNode(id) {
  // Travel is only possible from the full map screen — never from an
  // overlay (the M-key map is a read-only view of the climb).
  if (!G || G.screen !== 'map' || G.overlay) return;
  const node = findNode(G.map, id);
  if (node && availableNodes(G).some((n) => n.id === id)) {
    SoundSynth.ensure(); SoundSynth.click();
    enterNode(node);
  }
}
function uiPlayCard(i) { SoundSynth.ensure(); playCard(i); }
function uiEndTurn() { SoundSynth.ensure(); SoundSynth.click(); endTurn(); }
function selectTarget(i) {
  if (G.battle && G.battle.enemies[i] && G.battle.enemies[i].hp > 0) {
    G.battle.targetIdx = i; SoundSynth.click(); renderAll();
  }
}
function uiDraftPick(i) {
  G.deck.push(G.draft.choices[i]);
  SoundSynth.gold();
  finishNodeToMap();
}
function uiDraftSkip() { G.gold += 15; finishNodeToMap(); }
function uiRestHeal() { healRun(G, Math.round(G.maxHp * 0.3)); SoundSynth.gold(); finishNodeToMap(); }
function uiRestUpgrade(i) {
  if (G.deck[i] && !G.deck[i].up) { G.deck[i].up = true; SoundSynth.banner(); }
  finishNodeToMap();
}
function uiShopBuyCard(i) {
  const item = G.shop.cards[i];
  if (!item.sold && G.gold >= item.price) {
    G.gold -= item.price; item.sold = true; G.deck.push(item.inst); SoundSynth.gold();
  }
  renderAll();
}
function uiShopBuyCharm() {
  const s = G.shop;
  if (!s.charmSold && s.charmId && G.gold >= s.charmPrice) {
    G.gold -= s.charmPrice; s.charmSold = true;
    G.charms.push(s.charmId);
    if (s.charmId === 'candle-stub') { G.maxHp += 10; healRun(G, 10); }
    SoundSynth.gold();
  }
  renderAll();
}
function uiShopRemove(i) {
  const s = G.shop;
  if (!s.removed && G.gold >= s.removePrice && G.deck.length > 5) {
    G.gold -= s.removePrice; s.removed = true;
    G.deck.splice(i, 1); SoundSynth.click();
  }
  G.overlay = null;
  renderAll();
}
function uiEventChoice(i) {
  const choice = G.event.def.choices[i];
  if (choice.can && !choice.can(G)) return;
  G.event.result = choice.apply(G, G.rng);
  SoundSynth.gold();
  renderAll();
}
function toggleOverlay(name) {
  if (!G) return;
  G.overlay = (G.overlay === name) ? null : name;
  renderOverlay();
}
function toggleMute() { SoundSynth.ensure(); SoundSynth.toggleMute(); renderTopbar(); }

document.addEventListener('keydown', (ev) => {
  SoundSynth.unlocked = true;
  if (!G) { if (ev.key === 'Enter') beginDescent(); return; }
  const key = ev.key;
  if (key === 'Escape') { G.overlay = null; renderOverlay(); return; }
  if (key === 'h' || key === 'H') { toggleOverlay('help'); return; }
  if (key === 'm' || key === 'M') {
    // read-only climb view from any node screen (not title/charm/map itself)
    if (['battle', 'draft', 'rest', 'shop', 'event', 'treasure'].includes(G.screen)) {
      toggleOverlay('map');
    }
    return;
  }
  if (G.screen !== 'battle' || G.overlay) return;
  if (key >= '1' && key <= '9') { uiPlayCard(Number(key) - 1); return; }
  if (key === 'e' || key === 'E' || key === 'Enter') { uiEndTurn(); return; }
  if (key === 'Tab' || key === 'ArrowRight' || key === 'ArrowLeft') {
    ev.preventDefault();
    const alive = livingEnemies();
    if (alive.length > 1) {
      const cur = alive.indexOf(selectedEnemy());
      const step = key === 'ArrowLeft' ? -1 : 1;
      const next = alive[(cur + step + alive.length) % alive.length];
      selectTarget(G.battle.enemies.indexOf(next));
    }
  }
});
document.addEventListener('pointerdown', () => { SoundSynth.unlocked = true; SoundSynth.ensure(); }, { once: true });
document.addEventListener('keydown', () => { SoundSynth.unlocked = true; }, { once: true });

function fitStage() {
  const stage = document.getElementById('stage');
  const scale = Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H);
  stage.style.transform = 'scale(' + scale + ')';
}
window.addEventListener('resize', fitStage);

function stageRun(seed, floor) {
  startRun(seed);
  G.stagedScene = true;
  G.charms = ['ember-heart', 'glass-ribs', 'star-compass'];
  G.deck = starterDeck().concat([
    { id: 'undertow-waltz', up: false }, { id: 'briar-glass', up: false },
    { id: 'borrowed-starlight', up: false }, { id: 'kiln-heart', up: true },
    { id: 'prism-net', up: false }, { id: 'comet-tail', up: false },
    { id: 'hedge-of-shards', up: false }, { id: 'cold-current', up: false },
    { id: 'cracked-lens', up: false }, { id: 'astrolabe', up: false },
  ]);
  let node = G.map[0][0];
  for (let f = 1; f <= floor; f++) {
    node.done = true;
    G.currentNodeId = node.id;
    G.floor = f;
    if (f < floor) {
      // staging only: walk a varied golden path, not a straight battle row
      const options = node.next.map((id) => findNode(G.map, id));
      const wanted = ['event', 'treasure', 'shop', 'rest', 'elite'][f % 5];
      node = options.find((n) => n.type === wanted) ||
        options.find((n) => n.type !== 'battle') || options[options.length - 1];
    }
  }
  return node;
}
function stageScene(scene, seed) {
  if (scene === 'map') {
    stageRun(seed, 6);
    G.hp = 54; G.gold = 118;
    G.screen = 'map';
  } else if (scene === 'cover') {
    stageRun(seed, 6);
    G.hp = 54; G.gold = 118;
    startBattle('battle');
    const b = G.battle;
    const rng = makeRng(seed * 31 + 7);
    b.enemies = [scaleEnemy(ENEMY_LIBRARY[4], 6, rng), scaleEnemy(ENEMY_LIBRARY[3], 6, rng)];
    b.enemies[0].hp = 38; b.enemies[0].maxHp = 52;
    b.enemies[0].pattern = [atk(12)]; b.enemies[0].intentIdx = 0;
    b.enemies[1].hp = 29; b.enemies[1].maxHp = 36;
    b.enemies[1].pattern = [atk(4, 3)]; b.enemies[1].intentIdx = 0;
    b.turn = 3; // tide meter 3/4
    b.guard = 8;
    b.light = 2; b.maxLight = 3;
    b.suitsThisTurn = { ember: 1, tide: 1 };
    b.hand = [
      { id: 'briar-glass', up: false }, { id: 'saltglass-shard', up: false },
      { id: 'undertow-waltz', up: false }, { id: 'borrowed-starlight', up: false },
      { id: 'glass-guard', up: true },
    ];
    b.drawPile = G.deck.slice(0, 14).map((c) => ({ id: c.id, up: c.up }));
    b.discardPile = G.deck.slice(0, 3).map((c) => ({ id: c.id, up: c.up }));
    b.log = 'Alignment! Play a third suit — Thorn or Star.';
    showBanner('ALIGNMENT!');
    addFloater(b.enemies[0], '-14', '#ffe9a8');
    addFloater(b.enemies[1], '-8', '#ffe9a8');
  } else if (scene === 'draft') {
    stageRun(seed, 6);
    G.hp = 49; G.gold = 146; G.lastGoldGain = 34;
    G.message = 'The tide withdraws. Choose a card for your deck.';
    G.draft = { choices: [
      { id: 'thorn-lash', up: false },
      { id: 'drowning-bell', up: false },
      { id: 'bottled-dawn', up: false },
    ] };
    G.screen = 'draft';
  } else if (scene === 'boss') {
    stageRun(seed, 15);
    G.hp = 38; G.gold = 92;
    startBattle('boss');
    const b = G.battle;
    const boss = b.enemies[0];
    boss.hp = 121; boss.maxHp = 182;
    boss.pattern = [atk(6, 3)]; boss.intentIdx = 0;
    boss.status.scorch = 3; boss.status.drenched = 2; boss.status.cracked = 2;
    b.turn = 4; // HIGH TIDE
    b.guard = 6;
    b.light = 3; b.maxLight = 3;
    b.suitsThisTurn = { star: 1 };
    b.hand = [
      { id: 'great-lens', up: false }, { id: 'undertow-waltz', up: true },
      { id: 'briar-glass', up: false }, { id: 'borrowed-starlight', up: false },
      { id: 'keepers-oath', up: false },
    ];
    b.drawPile = G.deck.slice(0, 11).map((c) => ({ id: c.id, up: c.up }));
    b.discardPile = G.deck.slice(0, 6).map((c) => ({ id: c.id, up: c.up }));
    b.log = 'High Tide! The Lenskeeper is Drenched and Cracked.';
    showBanner('HIGH TIDE', 'tide');
    addFloater(boss, '-18', '#ffe9a8');
  }
  renderAll();
}

function selftest() {
  const results = [];
  for (let seed = 1; seed <= 24; seed++) {
    startRun(seed * 7919);
    G.charms.push(G.charmChoices[0]);
    G.screen = 'map';
    let steps = 0, outcome = 'timeout';
    while (steps++ < 400) {
      if (G.screen === 'victory') { outcome = 'victory'; break; }
      if (G.screen === 'defeat') { outcome = 'defeat'; break; }
      if (G.screen === 'map') {
        const options = availableNodes(G);
        if (!options.length) { outcome = 'stuck-map'; break; }
        let node = options.find((n) => n.type === 'treasure') ||
          options.find((n) => n.type === 'event') ||
          options.find((n) => n.type === 'battle') || options[0];
        if (G.hp < 38) node = options.find((n) => n.type === 'rest') || node;
        if (G.hp < 55 && node.type === 'elite') node = options.find((n) => n.type !== 'elite') || node;
        enterNode(node);
      } else if (G.screen === 'battle') {
        let guard = 0;
        while (G.screen === 'battle' && guard++ < 400) {
          const b = G.battle;
          const alive = livingEnemies();
          if (!alive.length) break;
          const weakest = alive.slice().sort((a, c) => a.hp - c.hp)[0];
          b.targetIdx = G.battle.enemies.indexOf(weakest);
          const incoming = alive.reduce((sum, e) => {
            const it = currentIntent(e);
            return sum + (it.kind === 'atk' ? intentAttackAmount(it, e) * it.hits : 0);
          }, 0);
          let bestIdx = -1, bestScore = -1;
          b.hand.forEach((inst, i) => {
            const def = cardDef(inst), fx = cardFx(inst);
            if (def.cost > b.light) return;
            let score = (fx.dmg || 0) * (fx.hits || 1) * (fx.all ? alive.length : 1);
            score += (fx.guard || 0) * (incoming > b.guard + 4 ? 1.1 : 0.35);
            score += (fx.draw || 0) * 4 + (fx.light || 0) * 5 + (fx.heal || 0) * 0.8;
            score += (fx.scorch || 0) * 2 + (fx.weak || 0) * 3 + (fx.cracked || 0) * 3;
            if (!b.suitsThisTurn[def.suit]) score += 3;
            if (score > bestScore) { bestScore = score; bestIdx = i; }
          });
          if (bestIdx >= 0 && bestScore > 0) playCard(bestIdx);
          else endTurn();
        }
        if (guard >= 400) { outcome = 'stuck-battle'; break; }
      } else if (G.screen === 'draft') {
        let best = 0, bestVal = -1;
        G.draft.choices.forEach((inst, i) => {
          const fx = cardFx(inst);
          const val = (fx.dmg || 0) * (fx.hits || 1) + (fx.guard || 0) * 0.6 +
            (fx.draw || 0) * 4 + ({ rare: 8, uncommon: 4, common: 0 }[cardDef(inst).rarity] || 0);
          if (val > bestVal) { bestVal = val; best = i; }
        });
        uiDraftPick(best);
      } else if (G.screen === 'rest') {
        if (G.hp < G.maxHp * 0.65) uiRestHeal();
        else {
          const idx = G.deck.findIndex((c) => !c.up);
          if (idx >= 0) uiRestUpgrade(idx); else uiRestHeal();
        }
      } else if (G.screen === 'shop') {
        const item = G.shop.cards.find((c) => !c.sold && G.gold >= c.price);
        if (item) uiShopBuyCard(G.shop.cards.indexOf(item));
        finishNodeToMap();
      } else if (G.screen === 'event') {
        const idx = G.event.def.choices.findIndex((c) => !c.can || c.can(G));
        uiEventChoice(Math.max(0, idx));
        finishNodeToMap();
      } else if (G.screen === 'treasure') {
        finishNodeToMap();
      } else { outcome = 'stuck-' + G.screen; break; }
    }
    results.push({ seed: seed * 7919, outcome, floor: G.floor, hp: G.hp });
  }
  const wins = results.filter((r) => r.outcome === 'victory').length;
  const summary = 'SELFTEST wins=' + wins + '/' + results.length + ' ' +
    results.map((r) => r.outcome + '@f' + r.floor).join(' ');
  document.title = summary;
  const div = document.createElement('div');
  div.id = 'selftest-result';
  div.textContent = summary;
  document.body.appendChild(div);
}

(function boot() {
  const q = parseQuery();
  const seed = q.seed ? parseInt(q.seed, 10) : Math.floor(Math.random() * 900000) + 1000;
  window.__titleSeed = seed;
  visualRng = makeRng(seed * 13 + 5);
  fitStage();
  if (q.selftest) {
    selftest();
  } else if (q.scene) {
    stageScene(q.scene, seed);
  } else if (q.seed) {
    startRun(seed);
    renderAll();
  } else {
    G = null;
    renderAll();
  }
  const loop = (t) => { drawArena(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
