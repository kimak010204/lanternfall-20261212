// Screens: title, First Light charm choice, branching map, draft, rest,
// shop, events, treasure, victory/defeat, and help/deck overlays.
'use strict';
function renderAll() {
  renderTopbar();
  renderRail();
  const screen = document.getElementById('screen');
  if (!G) { screen.innerHTML = titleHtml(); return; }
  switch (G.screen) {
    case 'title': screen.innerHTML = titleHtml(); break;
    case 'charm': screen.innerHTML = charmChoiceHtml(); break;
    case 'map': screen.innerHTML = mapHtml(); break;
    case 'battle': screen.innerHTML = renderBattleHud(); break;
    case 'draft': screen.innerHTML = draftHtml(); break;
    case 'rest': screen.innerHTML = restHtml(); break;
    case 'shop': screen.innerHTML = shopHtml(); break;
    case 'event': screen.innerHTML = eventHtml(); break;
    case 'treasure': screen.innerHTML = treasureHtml(); break;
    case 'victory': screen.innerHTML = endHtml(true); break;
    case 'defeat': screen.innerHTML = endHtml(false); break;
    default: screen.innerHTML = '';
  }
  renderOverlay();
}
function titleHtml() {
  const seed = G ? G.seed : (window.__titleSeed || 1);
  return '<div class="titlewrap">' +
    '<div class="subtitle">DECK OF THE SUNKEN OBSERVATORY</div>' +
    '<h1 class="game-title">LANTERNFALL</h1>' +
    '<div class="howto">You are the last Keeper. Draft <b>constellation cards</b>, play <b>3 different suits</b> ' +
    'in one turn for <b>ALIGNMENT</b> (or 3 of one suit for a <b>TRINE</b>), read enemy <b>intents</b>, ' +
    'climb the branching <b>15-floor</b> map, and relight the Great Lens. Death is permanent.<br>' +
    'Mouse or keys <b>1–9</b> play cards · <b>E</b> end turn · <b>Tab/←→</b> target · <b>M</b> map · <b>H</b> help</div>' +
    '<button class="bigbtn" onclick="beginDescent()">Begin the Descent</button>' +
    '<div class="seed" style="font-size:14px">seed ' + seed + ' — add ?seed=&lt;n&gt; to replay a run</div></div>';
}
function charmChoiceHtml() {
  const cards = G.charmChoices.map((id, i) => {
    const c = CHARM_BY_ID[id];
    return '<div class="panel choicecard"><div class="choiceglyph">' + c.glyph + '</div>' +
      '<h3>' + esc(c.name) + '</h3><p>' + esc(c.text) + '</p>' +
      '<p style="margin-top:12px"><button class="bigbtn" style="font-size:16px;padding:9px 20px" ' +
      'onclick="chooseStarterCharm(' + i + ')">Take this charm</button></p></div>';
  }).join('');
  return '<div style="padding:16px 30px"><div class="screenhead"><h2>First Light</h2>' +
    '<p>Choose one charm to carry into the dark.</p></div>' +
    '<div class="choicerow">' + cards + '</div></div>';
}
function mapHtml(readOnly) {
  // readOnly: the M-key overlay view. Nodes are never clickable there —
  // travel only happens from the full map screen between nodes.
  const avail = readOnly ? new Set() : new Set(availableNodes(G).map((n) => n.id));
  const W = 1120, H = 368, padX = 52;
  const pos = (node) => ({
    x: padX + ((node.floor - 1) / 14) * (W - padX * 2),
    y: 34 + node.lane * (H - 92),
  });
  let edges = '';
  for (const floor of G.map) for (const node of floor) {
    const a = pos(node);
    for (const nextId of node.next) {
      const target = findNode(G.map, nextId);
      const b = pos(target);
      const lit = node.done && target.done;
      const next = node.id === G.currentNodeId && avail.has(target.id);
      edges += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y +
        '" stroke="' + (lit ? '#ffd76a' : next ? '#ffe9a8' : 'rgba(127,168,216,0.45)') +
        '" stroke-width="' + (lit || next ? 4 : 2) + '" stroke-dasharray="' + (lit ? '0' : '6 5') + '"/>';
    }
  }
  let nodes = '';
  for (const floor of G.map) for (const node of floor) {
    const p = pos(node);
    const isAvail = avail.has(node.id);
    const cls = 'mapnode' + (node.type === 'boss' ? ' bossnode' : '') +
      (node.done ? ' done' : isAvail ? ' avail' : ' locked');
    const click = (!readOnly && isAvail) ? ' onclick="uiEnterNode(\'' + node.id + '\')"' : '';
    nodes += '<div class="' + cls + '" style="left:' + p.x + 'px;top:' + p.y + 'px"' + click +
      ' title="Floor ' + node.floor + ' — ' + NODE_TYPES[node.type].label + '">' +
      NODE_TYPES[node.type].glyph + '</div>';
    if (node.type === 'boss') {
      // anchor the label left of the boss node so it never clips the right edge
      nodes += '<div class="bosslabel" style="left:' + (p.x - 76) + 'px;top:' + (p.y + 38) + 'px">The Drowned Lenskeeper</div>';
    }
  }
  const legend = Object.keys(NODE_TYPES).map((k) =>
    '<span>' + NODE_TYPES[k].glyph + ' ' + NODE_TYPES[k].label + '</span>').join('');
  const hint = readOnly
    ? 'Your climb so far — press M or Esc to close.'
    : G.currentNodeId
      ? 'Choose a glowing node on floor ' + (G.floor + 1) + '.'
      : 'Choose your first node — the climb begins.';
  return '<div class="mapwrap"><div class="screenhead" style="margin-bottom:0">' +
    '<h2 style="font-size:27px">The Sunken Observatory — 15 Floors</h2><p>' + hint + '</p></div>' +
    '<svg width="' + W + '" height="' + H + '" style="position:absolute;left:8px;top:52px">' + edges + '</svg>' +
    '<div style="position:absolute;left:8px;top:52px;width:' + W + 'px;height:' + H + 'px">' + nodes + '</div>' +
    '<div class="maplegend">' + legend + '</div></div>';
}
function draftHtml() {
  const cards = G.draft.choices.map((inst, i) =>
    '<div>' + cardHtml(inst, { big: true, onclick: 'uiDraftPick(' + i + ')' }) + '</div>').join('');
  return '<div style="position:absolute;inset:0;background:rgba(4,8,20,0.55);padding:12px 30px">' +
    '<div class="screenhead"><h2>Choose a Card</h2><p>' + esc(G.message) +
    ' &nbsp;<span class="gold">+' + G.lastGoldGain + ' ◆ shards</span></p></div>' +
    '<div class="choicerow">' + cards + '</div>' +
    '<div style="text-align:center;margin-top:12px"><button class="ghostbtn" onclick="uiDraftSkip()">Skip (+15 ◆)</button></div></div>';
}
function restHtml() {
  const heal = Math.round(G.maxHp * 0.3);
  const upgradable = G.deck.map((inst, i) => ({ inst, i })).filter((x) => !x.inst.up);
  const cards = upgradable.map(({ inst, i }) =>
    cardHtml(inst, { onclick: 'uiRestUpgrade(' + i + ')' })).join('');
  return '<div style="padding:14px 30px"><div class="screenhead"><h2>☾ A Dry Landing</h2>' +
    '<p>Rest by a brazier of bottled dawn — or hone one card into its brighter self.</p></div>' +
    '<div style="text-align:center;margin-bottom:12px"><button class="bigbtn" onclick="uiRestHeal()">' +
    'Heal ' + heal + ' HP (30%)</button></div>' +
    '<p style="text-align:center;font-weight:800;color:#bfe3ff;margin-bottom:8px">…or click a card to upgrade it (+) — all ' +
    upgradable.length + ' upgradable cards, scroll to see every one</p>' +
    '<div class="deckgrid" style="max-height:196px">' + cards + '</div></div>';
}
function shopHtml() {
  const s = G.shop;
  const cards = s.cards.map((item, i) =>
    '<div>' + cardHtml(item.inst, { big: true, onclick: item.sold ? '' : 'uiShopBuyCard(' + i + ')' }) +
    '<div class="price">' + (item.sold ? 'SOLD' : '◆ ' + item.price) + '</div></div>').join('');
  const charm = s.charmId ? CHARM_BY_ID[s.charmId] : null;
  const charmHtml = charm
    ? '<div class="panel choicecard" style="width:210px"><div class="choiceglyph">' + charm.glyph + '</div>' +
      '<h3>' + esc(charm.name) + '</h3><p>' + esc(charm.text) + '</p>' +
      '<div class="price">' + (s.charmSold ? 'SOLD' : '◆ ' + s.charmPrice) + '</div>' +
      (s.charmSold ? '' : '<button class="ghostbtn" onclick="uiShopBuyCharm()">Buy charm</button>') + '</div>'
    : '';
  return '<div style="padding:10px 26px"><div class="screenhead"><h2>◆ The Shard-Monger</h2>' +
    '<p>“Shards for starlight, Keeper. No refunds below the tide line.” &nbsp;<span class="gold">You hold ◆ ' + G.gold + '</span></p></div>' +
    '<div class="shoprow">' + cards + charmHtml + '</div>' +
    '<div style="text-align:center;margin-top:10px;display:flex;gap:14px;justify-content:center">' +
    '<button class="ghostbtn" onclick="toggleOverlay(\'remove\')" ' + (s.removed ? 'disabled' : '') + '>' +
    (s.removed ? 'Card removed' : 'Remove a card — ◆ ' + s.removePrice) + '</button>' +
    '<button class="bigbtn" style="font-size:17px;padding:9px 26px" onclick="finishNodeToMap()">Leave</button></div></div>';
}
function eventHtml() {
  const ev = G.event;
  if (ev.result !== null) {
    return '<div style="padding:40px 60px"><div class="panel" style="max-width:820px;margin:0 auto;text-align:center">' +
      '<div class="choiceglyph">' + ev.def.glyph + '</div><h2 style="color:#ffe9a8;font-size:30px;margin:6px 0">' +
      esc(ev.def.title) + '</h2><p class="eventtext">' + esc(ev.result) + '</p>' +
      '<button class="bigbtn" onclick="finishNodeToMap()">Climb on</button></div></div>';
  }
  const choices = ev.def.choices.map((choice, i) => {
    const can = !choice.can || choice.can(G);
    return '<button class="ghostbtn" style="display:block;width:560px;margin:8px auto;font-size:17px;padding:12px" ' +
      (can ? 'onclick="uiEventChoice(' + i + ')"' : 'disabled') + '>' + esc(choice.label) + '</button>';
  }).join('');
  return '<div style="padding:26px 60px"><div class="panel" style="max-width:880px;margin:0 auto;text-align:center">' +
    '<div class="choiceglyph">' + ev.def.glyph + '</div><h2 style="color:#ffe9a8;font-size:32px;margin:6px 0">' +
    esc(ev.def.title) + '</h2><p class="eventtext">' + esc(ev.def.text) + '</p>' + choices + '</div></div>';
}
function treasureHtml() {
  return '<div style="padding:60px"><div class="panel" style="max-width:760px;margin:0 auto;text-align:center">' +
    '<div class="choiceglyph">✚</div><h2 style="color:#ffe9a8;font-size:32px;margin:8px 0">A Sunken Chest</h2>' +
    '<p class="eventtext">' + esc(G.message) + '</p>' +
    '<button class="bigbtn" onclick="finishNodeToMap()">Climb on</button></div></div>';
}
function endHtml(won) {
  return '<div class="titlewrap">' +
    '<h1 class="game-title" style="font-size:58px">' + (won ? 'THE LENS IS LIT' : 'THE LANTERN FALLS') + '</h1>' +
    '<div class="subtitle">' + (won
      ? 'Dawn returns to the Sunken Observatory.'
      : 'The tide keeps what it catches. Floor ' + G.floor + ' of 15.') + '</div>' +
    '<div class="panel endstats">Run score <b>' + runScore() + '</b> · Battles won <b>' + G.stats.battlesWon +
    '</b> · Alignments <b>' + G.stats.alignments + '</b> · Trines <b>' + G.stats.trines + '</b><br>' +
    'Charms <b>' + G.charms.length + '</b> · Deck <b>' + G.deck.length + ' cards</b> · Seed <b>' + G.seed + '</b></div>' +
    '<button class="bigbtn" onclick="newRun()">New Run (new seed)</button></div>';
}
function renderOverlay() {
  const el = document.getElementById('overlay');
  if (!G || !G.overlay) { el.className = ''; el.innerHTML = ''; return; }
  el.className = 'open';
  if (G.overlay === 'help') {
    el.innerHTML = '<div class="panel" style="max-width:860px"><h2 style="color:#ffe9a8;font-size:28px;margin-bottom:10px">How to Keep the Light</h2>' +
      '<p class="eventtext" style="text-align:left;font-size:15.5px">' +
      '• Each turn: <b>3 Light</b>, draw 5. Unplayed cards are discarded; Guard fades at your turn start.<br>' +
      '• <b>ALIGNMENT:</b> play 3 different suits (▲ Ember, ≈ Tide, ♣ Thorn, ★ Star) in one turn — damage all enemies, draw 1, plus the third suit’s gift. <b>TRINE:</b> 3 of one suit for a stronger surge. Once each per turn.<br>' +
      '• <b>Tide meter:</b> every 4th turn is HIGH TIDE — Tide cards hit harder and all enemies become Drenched (Tide hits them for +3).<br>' +
      '• Statuses: ✹ Scorched burns at turn start · ◇ Cracked +50% damage taken · ↓ Weakened −25% damage dealt · ☀ Brightened +damage per hit · ✚ Mending Light heals · ♣ Briar Glass reflects.<br>' +
      '• Enemy intent above each foe is exact — it already counts Brightened, Weakened and your Cracked. Click an enemy (or Tab/←→) to target it. Keys 1–9 play cards, E ends turn, M map (view only), H help, Esc closes.<br>' +
      '• Climb 15 floors, draft cards, gather charms, and defeat The Drowned Lenskeeper. Death is permanent.</p>' +
      '<div style="text-align:center"><button class="bigbtn" onclick="toggleOverlay(null)">Back</button></div></div>';
  } else if (G.overlay === 'deck' || G.overlay === 'remove') {
    const removing = G.overlay === 'remove';
    const cards = G.deck.map((inst, i) =>
      cardHtml(inst, removing ? { onclick: 'uiShopRemove(' + i + ')' } : {})).join('');
    el.innerHTML = '<div class="panel" style="max-width:1060px;width:1060px"><h2 style="color:#ffe9a8;font-size:26px;text-align:center;margin-bottom:8px">' +
      (removing ? 'Choose a card to remove (◆ ' + G.shop.removePrice + ')' : 'Your Deck — ' + G.deck.length + ' cards') + '</h2>' +
      '<div class="deckgrid">' + cards + '</div>' +
      '<div style="text-align:center;margin-top:10px"><button class="ghostbtn" onclick="toggleOverlay(null)">Close (Esc)</button></div></div>';
  } else if (G.overlay === 'map') {
    el.innerHTML = '<div class="panel" style="width:1180px;height:430px;position:relative">' + mapHtml(true) +
      '<button class="ghostbtn" style="position:absolute;right:14px;top:10px;z-index:5" onclick="toggleOverlay(null)">Close (Esc)</button></div>';
  }
}
