// DOM rendering for cards, the top bar, the mini-map rail and battle HUD.
'use strict';
function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function cardHtml(inst, opts) {
  opts = opts || {};
  const def = cardDef(inst);
  const unaffordable = opts.light !== undefined && def.cost > opts.light;
  const style = opts.style ? ' style="' + opts.style + '"' : '';
  const key = opts.keyHint ? '<div class="keyhint">' + opts.keyHint + '</div>' : '';
  return '<div class="card suit-' + def.suit + ' ' + def.rarity +
    (opts.big ? ' big' : '') + (unaffordable ? ' unaffordable' : '') + '"' + style +
    (opts.onclick ? ' onclick="' + opts.onclick + '"' : '') +
    ' title="' + esc(cardName(inst)) + ' — ' + esc(cardText(inst)) + '">' +
    '<div class="cost">' + def.cost + '</div>' + key +
    '<div class="suitband"' + (!opts.big && cardName(inst).length > 19 ? ' style="font-size:9.5px"' :
      !opts.big && cardName(inst).length > 16 ? ' style="font-size:10.5px"' :
      !opts.big && cardName(inst).length > 13 ? ' style="font-size:11.5px"' : '') +
    '><span>' + SUITS[def.suit].glyph + '</span><span>' + esc(cardName(inst)) + '</span></div>' +
    '<div class="art">' + (def.suit === 'tide' ? '≋' : def.glyph) + '</div>' +
    '<div class="ctext">' + esc(cardText(inst)) + '</div>' +
    '<div class="rarity">' + SUITS[def.suit].name + ' · ' + def.rarity + '</div></div>';
}
function statusChips(status) {
  const defs = [
    ['scorch', '✹ Scorched'], ['drenched', '≈ Drenched'], ['cracked', '◇ Cracked'],
    ['weak', '↓ Weakened'], ['bright', '☀ Bright'], ['mend', '✚ Mending'], ['briar', '♣ Briar'],
  ];
  return defs.filter(([k]) => status[k] > 0)
    .map(([k, label]) => '<span class="statuschip">' + label + ' ' + status[k] + '</span>').join('');
}
function renderTopbar() {
  const el = document.getElementById('topbar');
  if (!G) { el.innerHTML = '<span class="brand">LANTERNFALL</span>'; return; }
  const pct = clamp((G.hp / G.maxHp) * 100, 0, 100);
  const charms = G.charms.map((id) =>
    '<span class="charmicon" title="' + esc(CHARM_BY_ID[id].name + ' — ' + CHARM_BY_ID[id].text) + '">' +
    CHARM_BY_ID[id].glyph + '</span>').join('');
  el.innerHTML =
    '<span class="brand">LANTERNFALL</span>' +
    '<span class="hpwrap">♥ <span class="hpbar"><span class="hpfill" style="display:block;width:' + pct + '%"></span></span> ' +
    G.hp + '/' + G.maxHp + '</span>' +
    '<span class="gold">◆ ' + G.gold + ' shards</span>' +
    '<span>Deck ' + G.deck.length + '</span>' +
    '<span>Floor ' + Math.max(1, G.floor) + '/15</span>' +
    '<span class="charmicons">' + charms + '</span>' +
    '<span class="spacer"></span>' +
    '<span class="seed">seed ' + G.seed + '</span>' +
    '<button class="iconbtn" onclick="toggleOverlay(\'help\')" title="Help (H)">? Help</button>' +
    '<button class="iconbtn" onclick="toggleMute()" title="Mute">' + (SoundSynth.muted ? 'Sound off' : 'Sound on') + '</button>';
}
function renderRail() {
  const el = document.getElementById('rail');
  if (!G) { el.innerHTML = ''; return; }
  const avail = new Set(availableNodes(G).map((n) => n.id));
  let html = '<h4>THE CLIMB</h4>';
  for (let f = 15; f >= 1; f--) {
    const nodes = G.map[f - 1];
    const here = nodes.some((n) => n.id === G.currentNodeId);
    const done = nodes.some((n) => n.done);
    const next = nodes.some((n) => avail.has(n.id));
    const boss = f === 15;
    const cls = 'raildot' + (boss ? ' boss' : '') + (here ? ' here' : done ? ' done' : '');
    const glyph = boss ? '◉' : here ? '✦' : done ? '✓' : next ? '●' : '·';
    html += '<div class="railfloor"><span class="railnum">' + f + '</span>' +
      '<span class="' + cls + '" title="Floor ' + f + (boss ? ' — The Drowned Lenskeeper' : '') + '">' + glyph + '</span></div>';
  }
  el.innerHTML = html;
}
function renderBattleHud() {
  const b = G.battle;
  const off = 92; // rail width; #screen starts after it
  const yOff = 38; // topbar height; canvas coords are stage coords
  let html = '';
  const pips = Object.keys(SUITS).map((suit) => {
    const lit = b.suitsThisTurn[suit] > 0;
    return '<span class="suitpip' + (lit ? ' lit-' + suit : '') + '" title="' + SUITS[suit].name +
      (lit ? ' played this turn' : '') + '">' + SUITS[suit].glyph + '</span>';
  }).join('');
  html += '<div id="suithud" style="left:12px"><span class="lbl">ALIGN<br>3 SUITS</span>' + pips + '</div>';
  const segs = [1, 2, 3, 4].map((i) =>
    '<span class="seg' + (i <= tideSegments() ? ' on' : '') + '"></span>').join('');
  html += '<div id="tidemeter"><div class="lbl">' + (isHighTide() ? 'HIGH TIDE!' : 'TIDE') +
    '</div><div class="segs">' + segs + '</div></div>';
  b.enemies.forEach((enemy, i) => {
    if (enemy.hp <= 0) return;
    const p = enemyPos(i, b.enemies.length, b.kind);
    const x = p.x - off;
    const intent = currentIntent(enemy);
    const intentCls = intent.kind === 'guard' ? ' guard' : intent.kind === 'buff' ? ' buff' : '';
    const topY = p.y - (b.kind === 'boss' ? 178 : 116) * p.scale - yOff;
    if (i === b.targetIdx && livingEnemies().length > 1) {
      const r = 92 * p.scale;
      html += '<div class="targetring" style="left:' + x + 'px;top:' + (p.y - 38 - yOff) +
        'px;width:' + r * 2 + 'px;height:' + r * 2 + 'px"></div>';
    }
    html += '<div class="intent' + intentCls + '" style="left:' + x + 'px;top:' + topY + 'px">' +
      intentLabel(intent, enemy) + '</div>';
    const hpPct = clamp((enemy.hp / enemy.maxHp) * 100, 0, 100);
    html += '<div class="eplate" style="left:' + x + 'px;top:' + (p.y + 74 * p.scale - yOff) + 'px">' +
      '<div class="ename">' + esc(enemy.name) + (enemy.strength ? ' ↑' + enemy.strength : '') + '</div>' +
      '<div class="ehpbar"><div class="ehpfill" style="width:' + hpPct + '%"></div>' +
      '<div class="ehptext">' + enemy.hp + ' / ' + enemy.maxHp + '</div></div></div>';
    const chips = statusChips(enemy.status) +
      (enemy.guard > 0 ? '<span class="statuschip">Guard ' + enemy.guard + '</span>' : '');
    if (chips) html += '<div class="statusrow" style="left:' + (x - (b.kind === 'boss' ? 46 : 0)) + 'px;top:' + (p.y + 34 * p.scale - yOff) + 'px">' + chips + '</div>';
    html += '<div onclick="selectTarget(' + i + ')" title="Target ' + esc(enemy.name) +
      '" style="position:absolute;left:' + (x - 85 * p.scale) + 'px;top:' + (p.y - 130 * p.scale - yOff) +
      'px;width:' + 170 * p.scale + 'px;height:' + 250 * p.scale + 'px;cursor:pointer;z-index:15"></div>';
  });
  const pp = playerPos();
  if (b.guard > 0) html += '<div class="guardbadge" style="left:' + (pp.x - off - 96) + 'px;top:' + (pp.y - 92 - yOff) + 'px">Guard ' + b.guard + '</div>';
  const pChips = statusChips(b.status);
  if (pChips) html += '<div class="statusrow" style="left:' + (pp.x - off) + 'px;top:' + (pp.y - 142 - yOff) + 'px">' + pChips + '</div>';
  html += '<div id="lightorb" style="left:12px"><div class="orb"><span>LIGHT</span><b>' +
    b.light + '/' + b.maxLight + '</b></div></div>';
  html += '<div class="pile" id="deckpile" style="left:110px" onclick="toggleOverlay(\'deck\')" title="View deck">DECK<b>' +
    b.drawPile.length + '</b></div>';
  html += '<div class="pile" id="discardpile" style="right:150px">DISCARD<b>' + b.discardPile.length + '</b></div>';
  html += '<button id="endturn" onclick="uiEndTurn()">END TURN<small>press E</small></button>';
  if (b.log) html += '<div style="position:absolute;left:50%;top:6px;transform:translateX(-50%);' +
    'background:rgba(6,14,32,.85);border:1.5px solid rgba(201,162,77,.8);border-radius:9px;' +
    'padding:4px 16px;font-size:15px;font-weight:700;color:#ffe9a8;z-index:24;white-space:nowrap">' +
    esc(b.log) + '</div>';
  const n = b.hand.length;
  // fan spacing: names stay fully readable at 5 cards; bigger hands overlap
  // more so the fan never leaves the stage or covers the enemy plates
  const overlap = n <= 6 ? -7 : n === 7 ? -12 : n === 8 ? -18 : n === 9 ? -23 : -27;
  const cards = b.hand.map((inst, i) => {
    const mid = (n - 1) / 2;
    const rot = (i - mid) * 3.4;
    const lift = Math.abs(i - mid) * 5;
    return cardHtml(inst, {
      light: b.light, keyHint: i < 9 ? String(i + 1) : '',
      style: 'margin:0 ' + overlap + 'px;transform:rotate(' + rot + 'deg) translateY(' + lift + 'px);z-index:' + (30 + i),
      onclick: 'uiPlayCard(' + i + ')',
    });
  }).join('');
  html += '<div id="hand">' + cards + '</div>';
  return html;
}
