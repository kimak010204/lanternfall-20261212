// Branching 15-floor map of the Sunken Observatory. Floor 15 is the Boss.
'use strict';
const NODE_TYPES = {
  battle:   { glyph: '⚔', label: 'Battle' },
  elite:    { glyph: '♛', label: 'Elite' },
  event:    { glyph: '✦', label: 'Event' },
  rest:     { glyph: '☾', label: 'Rest' },
  shop:     { glyph: '◆', label: 'Shop' },
  treasure: { glyph: '✚', label: 'Treasure' },
  boss:     { glyph: '◉', label: 'Boss' },
};
function generateBranchingMap(rng) {
  const floors = [];
  for (let f = 1; f <= 15; f++) {
    let count;
    if (f === 1 || f === 15) count = 1;
    else if (f === 14) count = 2;
    else count = rng.int(2, 4);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      let type;
      if (f === 15) type = 'boss';
      else if (f === 1) type = 'battle';
      else if (f === 14) type = i === 0 ? 'rest' : 'shop';
      else if (f === 8 && i === 0) type = 'treasure';
      else type = rng.weighted([
        ['battle', 46], ['event', 16], ['elite', f >= 5 ? 13 : 0],
        ['rest', 9], ['shop', 9], ['treasure', 7],
      ]);
      nodes.push({
        id: f + '-' + i, floor: f, index: i, type,
        lane: count === 1 ? 0.5 : (i / (count - 1)) * 0.8 + 0.1 + (rng.next() - 0.5) * 0.06,
        next: [], done: false,
      });
    }
    floors.push(nodes);
  }
  for (let f = 0; f < 14; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    for (const node of cur) {
      const sorted = nxt.slice().sort((a, b) =>
        Math.abs(a.lane - node.lane) - Math.abs(b.lane - node.lane));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const target of nxt) {
      if (!cur.some((n) => n.next.includes(target.id))) {
        const nearest = cur.slice().sort((a, b) =>
          Math.abs(a.lane - target.lane) - Math.abs(b.lane - target.lane))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return floors;
}
function findNode(map, id) {
  for (const floor of map) for (const n of floor) if (n.id === id) return n;
  return null;
}
function availableNodes(run) {
  if (!run.currentNodeId) return run.map[0];
  const cur = findNode(run.map, run.currentNodeId);
  if (!cur || cur.floor >= 15) return [];
  return cur.next.map((id) => findNode(run.map, id)).filter(Boolean);
}
