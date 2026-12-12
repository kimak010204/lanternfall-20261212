// Battle engine: Light, Guard, statuses, enemy intents, the Tide meter,
// and the signature Constellation Alignment / Trine suit mechanics.
'use strict';
function startBattle(kind) {
  const rng = G.rng;
  const drawPile = rng.shuffle(G.deck.map((c) => ({ id: c.id, up: c.up })));
  G.battle = {
    kind, floor: G.floor,
    enemies: pickEncounter(G.floor, rng, kind),
    drawPile, hand: [], discardPile: [],
    light: 3, maxLight: 3, guard: 0,
    status: freshPlayerStatus(),
    turn: 0, targetIdx: 0,
    suitsThisTurn: {}, alignmentDone: false, trineDone: false,
    over: false, log: '',
  };
  if (hasCharm('glass-ribs')) G.battle.guard += 8;
  if (hasCharm('thorn-seed')) G.battle.status.briar += 4;
  G.screen = 'battle';
  beginPlayerTurn(true);
}
function livingEnemies() { return G.battle.enemies.filter((e) => e.hp > 0); }
function selectedEnemy() {
  const b = G.battle;
  if (!b.enemies[b.targetIdx] || b.enemies[b.targetIdx].hp <= 0) {
    const alive = livingEnemies();
    if (alive.length) b.targetIdx = b.enemies.indexOf(alive[0]);
  }
  return b.enemies[b.targetIdx];
}
function isHighTide() { return G.battle && G.battle.turn % 4 === 0; }
function tideSegments() { return G.battle ? ((G.battle.turn - 1) % 4) + 1 : 0; }

function drawCards(n) {
  const b = G.battle;
  for (let i = 0; i < n; i++) {
    if (b.hand.length >= 10) return;
    if (!b.drawPile.length) {
      if (!b.discardPile.length) return;
      b.drawPile = G.rng.shuffle(b.discardPile);
      b.discardPile = [];
    }
    b.hand.push(b.drawPile.pop());
  }
}
function beginPlayerTurn(first) {
  const b = G.battle;
  b.turn += 1;
  b.suitsThisTurn = {};
  b.alignmentDone = false;
  b.trineDone = false;
  if (!first) b.guard = 0; // Guard fades at the start of your turn
  if (b.status.scorch > 0) {
    damagePlayer(b.status.scorch, true);
    addFloater('player', '✹ ' + b.status.scorch, '#ff8a3c');
    b.status.scorch = Math.max(0, b.status.scorch - 1);
  }
  if (b.status.mend > 0) {
    healRun(G, b.status.mend);
    addFloater('player', '+' + b.status.mend, '#5ce87a');
    b.status.mend = Math.max(0, b.status.mend - 1);
  }
  b.maxLight = 3;
  b.light = b.maxLight + ((first && hasCharm('first-light')) ? 1 : 0);
  drawCards(5 + ((first && hasCharm('star-compass')) ? 1 : 0));
  if (isHighTide()) {
    showBanner('HIGH TIDE', 'tide');
    SoundSynth.tide();
    for (const e of livingEnemies()) e.status.drenched += 2;
    if (hasCharm('drowned-bell')) b.guard += 8;
    b.log = 'High Tide! Tide cards surge; all enemies are Drenched.';
  }
  checkBattleEnd();
}
function damagePlayer(amt, piercing) {
  const b = G.battle;
  let left = amt;
  if (!piercing && b.guard > 0) {
    const absorbed = Math.min(b.guard, left);
    b.guard -= absorbed; left -= absorbed;
    if (absorbed > 0) addFloater('player', 'Guard ' + absorbed, '#7fc4ff');
  }
  if (left > 0) {
    G.hp -= left;
    addFloater('player', '-' + left, '#ff6a4d');
    flashPlayer();
  }
  if (G.hp <= 0) { G.hp = 0; checkBattleEnd(); }
  return left;
}
function damageEnemy(enemy, amt, suit) {
  if (enemy.hp <= 0) return 0;
  let dmg = amt;
  if (suit === 'tide' && enemy.status.drenched > 0) dmg += 3; // Drenched: +3 from Tide
  if (suit === 'tide' && isHighTide()) dmg += 4;
  if (enemy.status.cracked > 0) dmg = Math.round(dmg * 1.5);
  if (hasCharm('salt-crown') && G.battle.kind !== 'battle') dmg = Math.round(dmg * 1.15);
  let left = dmg;
  if (enemy.guard > 0) {
    const absorbed = Math.min(enemy.guard, left);
    enemy.guard -= absorbed; left -= absorbed;
  }
  enemy.hp -= left;
  enemy.flash = 1; enemy.shake = 1;
  G.stats.damageDealt += left;
  addFloater(enemy, '-' + dmg, left > 0 ? '#ffe9a8' : '#7fc4ff');
  spawnParticles(enemy, suit);
  SoundSynth.hit();
  return dmg;
}
function applyStatus(target, key, amt) {
  target.status[key] += amt;
}
function playCard(handIdx) {
  const b = G.battle;
  if (!b || b.over) return false;
  const inst = b.hand[handIdx];
  if (!inst) return false;
  const def = cardDef(inst), fx = cardFx(inst);
  if (def.cost > b.light) { b.log = 'Not enough Light for ' + def.name + '.'; renderAll(); return false; }
  b.light -= def.cost;
  b.hand.splice(handIdx, 1);
  b.discardPile.push(inst);
  G.stats.cardsPlayed += 1;
  SoundSynth.cardPlay(def.suit);
  const target = selectedEnemy();
  const targets = fx.all ? livingEnemies() : (target ? [target] : []);
  if (fx.selfDmg) damagePlayer(fx.selfDmg, true);
  if (fx.guard) { b.guard += fx.guard; addFloater('player', 'Guard +' + fx.guard, '#7fc4ff'); SoundSynth.guard(); }
  if (fx.heal) { healRun(G, fx.heal); addFloater('player', '+' + fx.heal, '#5ce87a'); }
  if (fx.bright) b.status.bright += fx.bright;
  if (fx.mend) b.status.mend += fx.mend;
  if (fx.briar) b.status.briar += fx.briar;
  if (fx.light) b.light += fx.light;
  if (hasCharm('moon-mirror') && def.suit === 'star') b.guard += 3;
  const suitBonus = (def.suit === 'ember' && hasCharm('ember-heart')) ||
    (def.suit === 'tide' && hasCharm('tide-pearl')) ? 2 : 0;
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (const enemy of targets) {
      for (let h = 0; h < hits; h++) {
        let amt = fx.dmg + b.status.bright + suitBonus;
        if (b.status.weak > 0) amt = Math.round(amt * 0.75);
        damageEnemy(enemy, amt, def.suit);
        if (enemy.hp <= 0) break;
      }
    }
  }
  for (const enemy of targets) {
    if (fx.scorch) applyStatus(enemy, 'scorch', fx.scorch);
    if (fx.drenched) applyStatus(enemy, 'drenched', fx.drenched);
    if (fx.cracked) applyStatus(enemy, 'cracked', fx.cracked);
    if (fx.weak) applyStatus(enemy, 'weak', fx.weak);
  }
  if (fx.draw) drawCards(fx.draw);
  b.suitsThisTurn[def.suit] = (b.suitsThisTurn[def.suit] || 0) + 1;
  triggerConstellationAlignment(def.suit);
  checkBossPhase();
  checkBattleEnd();
  renderAll();
  return true;
}
function triggerConstellationAlignment(lastSuit) {
  const b = G.battle;
  const distinct = Object.keys(b.suitsThisTurn).length;
  if (!b.alignmentDone && distinct >= 3) {
    b.alignmentDone = true;
    G.stats.alignments += 1;
    showBanner('ALIGNMENT!');
    SoundSynth.banner();
    const dmg = 8 + (hasCharm('deep-chart') ? 6 : 0);
    for (const e of livingEnemies()) damageEnemy(e, dmg, lastSuit);
    drawCards(1);
    if (lastSuit === 'ember') for (const e of livingEnemies()) e.status.scorch += 2;
    if (lastSuit === 'tide') for (const e of livingEnemies()) e.status.drenched += 2;
    if (lastSuit === 'thorn') b.guard += 10;
    if (lastSuit === 'star') b.light += 1;
    b.log = 'Constellation Alignment! ' + dmg + ' damage to all enemies, draw 1.';
  }
  if (!b.trineDone && b.suitsThisTurn[lastSuit] >= 3) {
    b.trineDone = true;
    G.stats.trines += 1;
    showBanner('TRINE!');
    SoundSynth.banner();
    if (lastSuit === 'ember') { for (const e of livingEnemies()) { damageEnemy(e, 12, 'ember'); e.status.scorch += 3; } }
    if (lastSuit === 'tide') { for (const e of livingEnemies()) { damageEnemy(e, 10, 'tide'); e.status.drenched += 3; } drawCards(1); }
    if (lastSuit === 'thorn') { b.guard += 18; b.status.briar += 3; }
    if (lastSuit === 'star') { b.light += 2; drawCards(2); }
    if (hasCharm('second-wick')) drawCards(1);
    b.log = 'Trine of ' + SUITS[lastSuit].name + '! The suit surges.';
  }
}
function checkBossPhase() {
  const b = G.battle;
  if (b.kind !== 'boss') return;
  const boss = b.enemies[0];
  if (boss && boss.phase === 1 && boss.hp > 0 && boss.hp < boss.maxHp / 2) {
    boss.phase = 2;
    boss.intentIdx = 0;
    boss.status.bright += 2;
    showBanner('THE LENS CRACKS OPEN', 'tide');
    b.log = 'The Drowned Lenskeeper’s lens cracks open — its intents grow crueller.';
  }
}
function endTurn() {
  const b = G.battle;
  if (!b || b.over) return;
  b.discardPile.push.apply(b.discardPile, b.hand);
  b.hand = [];
  resolveEnemyIntents();
  if (b.over) { renderAll(); return; }
  for (const e of b.enemies) {
    if (e.status.cracked > 0) e.status.cracked -= 1;
    if (e.status.weak > 0) e.status.weak -= 1;
    if (e.status.drenched > 0) e.status.drenched -= 1;
  }
  if (b.status.cracked > 0) b.status.cracked -= 1;
  if (b.status.weak > 0) b.status.weak -= 1;
  beginPlayerTurn(false);
  renderAll();
}
function resolveEnemyIntents() {
  const b = G.battle;
  for (const enemy of b.enemies) {
    if (enemy.hp <= 0 || b.over) continue;
    enemy.guard = 0; // enemy Guard fades at the start of its turn
    if (enemy.status.scorch > 0) {
      enemy.hp -= enemy.status.scorch;
      addFloater(enemy, '✹ ' + enemy.status.scorch, '#ff8a3c');
      enemy.status.scorch = Math.max(0, enemy.status.scorch - 1);
      if (enemy.hp <= 0) { checkBattleEnd(); continue; }
    }
    if (enemy.status.mend > 0) {
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + enemy.status.mend);
      enemy.status.mend = Math.max(0, enemy.status.mend - 1);
    }
    const intent = currentIntent(enemy);
    enemy.intentIdx += 1;
    if (intent.kind === 'atk') {
      let amt = intent.amt + enemy.strength + enemy.status.bright;
      if (enemy.status.weak > 0) amt = Math.round(amt * 0.75);
      if (b.status.cracked > 0) amt = Math.round(amt * 1.5);
      for (let h = 0; h < intent.hits; h++) {
        const dealt = damagePlayer(amt, false);
        SoundSynth.hurt();
        if (b.status.briar > 0 && dealt >= 0) {
          enemy.hp -= b.status.briar;
          addFloater(enemy, '♣ ' + b.status.briar, '#5ce87a');
        }
        if (G.hp <= 0 || enemy.hp <= 0) break;
      }
    } else if (intent.kind === 'guard') {
      enemy.guard += intent.amt;
      addFloater(enemy, 'Guard ' + intent.amt, '#7fc4ff');
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.amt;
      addFloater(enemy, '↑ +' + intent.amt, '#ffd76a');
    } else if (intent.kind === 'debuff') {
      b.status[intent.status] += intent.amt;
      addFloater('player', '✦ ' + intent.status, '#b78aff');
    }
    checkBossPhase();
    checkBattleEnd();
  }
}
function checkBattleEnd() {
  const b = G.battle;
  if (!b || b.over) return;
  if (G.hp <= 0) {
    b.over = true;
    G.screen = 'defeat';
    return;
  }
  if (livingEnemies().length === 0) {
    b.over = true;
    G.stats.battlesWon += 1;
    if (b.kind === 'boss') { G.screen = 'victory'; SoundSynth.victory(); return; }
    let gold = b.kind === 'elite' ? G.rng.int(55, 80) : G.rng.int(22, 38);
    if (hasCharm('shard-magnet')) gold += 12;
    G.gold += gold;
    G.lastGoldGain = gold;
    healRun(G, 4 + (hasCharm('brass-lungs') ? 6 : 0)); // lantern-light mends a little
    if (b.kind === 'elite') {
      const id = gainCharm(G);
      G.message = id ? ('Elite felled! Charm claimed: ' + CHARM_BY_ID[id].name + '.') : 'Elite felled!';
    } else {
      G.message = 'The tide withdraws. Choose a card for your deck.';
    }
    SoundSynth.gold();
    G.draft = { choices: draftRewardCards(G.rng, b.kind === 'elite') };
    G.screen = 'draft';
  }
}
