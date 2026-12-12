// Charms (passive keepsakes) and shrine events with real consequences.
'use strict';
const CHARM_LIBRARY = [
  { id:'first-light', name:'First Light', glyph:'☀', text:'+1 Light on the first turn of each battle.' },
  { id:'ember-heart', name:'Ember Heart', glyph:'♥', text:'Ember cards deal +2 damage.' },
  { id:'tide-pearl', name:'Tide Pearl', glyph:'●', text:'Tide cards deal +2 damage.' },
  { id:'thorn-seed', name:'Thorn Seed', glyph:'♣', text:'Start each battle with 4 Briar Glass.' },
  { id:'star-compass', name:'Star Compass', glyph:'★', text:'Draw +1 card on the first turn of each battle.' },
  { id:'brass-lungs', name:'Brass Lungs', glyph:'◆', text:'Heal 6 HP after every battle.' },
  { id:'glass-ribs', name:'Glass Ribs', glyph:'▦', text:'Start each battle with 8 Guard.' },
  { id:'shard-magnet', name:'Shard Magnet', glyph:'◆', text:'Gain +12 glass shards after every battle.' },
  { id:'deep-chart', name:'Chart of the Deep', glyph:'✦', text:'Alignment deals +6 damage.' },
  { id:'candle-stub', name:'Candle Stub', glyph:'♠', text:'Max HP +10. Heal 10 HP now.' },
  { id:'moon-mirror', name:'Moon Mirror', glyph:'☾', text:'Star cards grant +3 Guard when played.' },
  { id:'salt-crown', name:'Salt Crown', glyph:'♛', text:'Elites and the Boss take +15% damage from your cards.' },
  { id:'second-wick', name:'Second Wick', glyph:'✹', text:'Trine also draws 1 extra card.' },
  { id:'drowned-bell', name:'Drowned Bell', glyph:'♫', text:'High Tide also grants you 8 Guard.' },
];
const CHARM_BY_ID = {};
for (const c of CHARM_LIBRARY) CHARM_BY_ID[c.id] = c;
function randomCharm(rng, owned) {
  const pool = CHARM_LIBRARY.filter((c) => !owned.includes(c.id));
  return pool.length ? rng.pick(pool).id : null;
}

const EVENT_LIBRARY = [
  { id:'sunken-shrine', title:'The Sunken Shrine', glyph:'✦',
    text:'A shrine of green glass hums below the stair. Its offering bowl still holds dry ash, impossibly, under nine fathoms of black water.',
    choices:[
      { label:'Offer 30 ◆ shards', can:(r)=>r.gold>=30, apply:(r)=>{ r.gold-=30; gainCharm(r); return 'The ash flares gold. A charm drifts up into your hand.'; } },
      { label:'Drink the shrine water', apply:(r)=>{ healRun(r,14); return 'It tastes of starlight and iron. Wounds close like shutters. +14 HP.'; } },
      { label:'Leave it sleeping', apply:()=>'You bow, and climb on. Some doors are load-bearing.' },
    ] },
  { id:'chart-room', title:'The Flooded Chart Room', glyph:'★',
    text:'Charts peel from the walls in slow ribbons. One, weighted with a brass astrolabe, still shows a route that does not exist yet.',
    choices:[
      { label:'Study the impossible route', apply:(r)=>{ r.deck.push({id:'chart-deep',up:true}); return 'You memorise a shortcut through tomorrow. Added Chart the Deep+ to your deck.'; } },
      { label:'Take the brass astrolabe', apply:(r)=>{ r.gold+=55; return 'Heavy, beautiful, and nobody left to miss it. +55 ◆.'; } },
      { label:'Burn the charts for warmth', apply:(r)=>{ healRun(r,8); r.deck.push({id:'cinder-wick',up:false}); return 'Blue flames, brief comfort. +8 HP, added Cinder Wick.'; } },
    ] },
  { id:'keeper-ghost', title:'A Keeper, Still on Shift', glyph:'☾',
    text:'A translucent keeper trims a lantern that burned out a century ago. “You are late,” she says, kindly. “The Lens notices.”',
    choices:[
      { label:'Ask her to bless your deck', apply:(r,rng)=>{ const c=rng.pick(r.deck.filter((x)=>!x.up)); if(c){c.up=true; return 'She touches a card and it remembers being brighter. One card upgraded.';} return '“Already shining,” she says.'; } },
      { label:'Ask what the Lens fears', apply:(r)=>{ r.deck.push({id:'cracked-lens',up:false}); return '“Being seen clearly.” Added Cracked Lens to your deck.'; } },
      { label:'Offer her your light', apply:(r)=>{ hurtRun(r,8); gainCharm(r); return 'She takes a little of your warmth, and leaves a charm in exchange. −8 HP.'; } },
    ] },
  { id:'glass-garden', title:'The Glass Garden', glyph:'✿',
    text:'Thorn-vines of blown glass climb a broken dome. Their fruit are small bottled dawns, ticking faintly, like cooling embers.',
    choices:[
      { label:'Pick a bottled dawn', apply:(r)=>{ hurtRun(r,5); r.deck.push({id:'bottled-dawn',up:false}); return 'The thorns object. −5 HP, added Bottled Dawn.'; } },
      { label:'Eat the pale fruit', apply:(r)=>{ r.maxHp+=6; healRun(r,6); return 'Sweet, cold, sustaining. Max HP +6.'; } },
      { label:'Prune the vines for shards', apply:(r)=>{ r.gold+=40; return 'Glass cuttings sell well to nobody in particular. +40 ◆.'; } },
    ] },
  { id:'tide-pool', title:'The Listening Tide Pool', glyph:'≈',
    text:'The pool repeats your heartbeat back to you, half a second late, in a voice almost like your own.',
    choices:[
      { label:'Listen until it finishes', apply:(r)=>{ r.deck.push({id:'undertow-waltz',up:true}); return 'It teaches you the steps. Added Undertow Waltz+.'; } },
      { label:'Throw in 20 ◆ shards', can:(r)=>r.gold>=20, apply:(r)=>{ r.gold-=20; healRun(r,18); return 'The pool accepts, and returns you mended. +18 HP.'; } },
      { label:'Cover your ears and go', apply:()=>'The heartbeat follows you up one flight, then stops. Probably.' },
    ] },
  { id:'lens-maintenance', title:'Maintenance Hatch', glyph:'⚙',
    text:'A hatch stencilled LENS CREW ONLY. Inside: tools, a dry bunk, and a logbook whose last entry is dated next week.',
    choices:[
      { label:'Rest in the dry bunk', apply:(r)=>{ healRun(r,20); return 'Real sleep, dry socks. +20 HP.'; } },
      { label:'Take the crew tools', apply:(r)=>{ gainCharm(r); return 'A charm, still warm from someone’s pocket.'; } },
      { label:'Read next week’s logbook', apply:(r,rng)=>{ const c=rng.pick(r.deck.filter((x)=>!x.up)); if(c)c.up=true; hurtRun(r,4); return 'You learn something you should not know yet. One card upgraded, −4 HP.'; } },
    ] },
];
function healRun(run, amt) { run.hp = clamp(run.hp + amt, 0, run.maxHp); }
function hurtRun(run, amt) { run.hp = Math.max(1, run.hp - amt); }
function gainCharm(run) {
  const id = randomCharm(run.rng, run.charms);
  if (id) { run.charms.push(id); if (id === 'candle-stub') { run.maxHp += 10; healRun(run, 10); } }
  return id;
}
