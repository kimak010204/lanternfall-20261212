// Canvas arena: layered sunken-observatory backdrop, procedural sprites,
// particles, floating combat numbers and banners.
'use strict';
const STAGE_W = 1280, STAGE_H = 480;
let particles = [];
let playerFlash = 0;
let visualRng = makeRng(12345);
const stars = [], bubbles = [], ruins = [];
(function seedBackdrop() {
  const r = makeRng(987654);
  for (let i = 0; i < 130; i++) stars.push({ x: r.next() * STAGE_W, y: r.next() * 300, s: r.next() * 1.8 + 0.4, tw: r.next() * 6 });
  for (let i = 0; i < 46; i++) bubbles.push({ x: r.next() * STAGE_W, y: r.next() * STAGE_H, s: r.next() * 3 + 1, v: r.next() * 14 + 6 });
  const ruinKinds = ['dome', 'spire', 'arch', 'lean', 'broken', 'dome', 'arch', 'spire', 'broken'];
  for (let i = 0; i < 9; i++) ruins.push({ x: i * 155 + r.int(-30, 30), w: r.int(52, 96), h: r.int(120, 290), kind: ruinKinds[i] });
})();

function playerPos() { return { x: 300, y: 292 }; }
function enemyPos(i, count, kind) {
  if (kind === 'boss') return { x: 985, y: 240, scale: 1.08 };
  if (count === 1) return { x: 960, y: 222, scale: 1.15 };
  if (count === 2) return [{ x: 895, y: 214, scale: 1.05 }, { x: 1125, y: 214, scale: 1.05 }][i];
  return { x: 730 + i * 225, y: 232, scale: 0.98 };
}
function spawnParticles(enemy, suit) {
  if (!G || !G.battle) return;
  const i = G.battle.enemies.indexOf(enemy);
  const p = enemyPos(i, G.battle.enemies.length, G.battle.kind);
  const color = suit && SUITS[suit] ? SUITS[suit].color : '#ffe9a8';
  for (let k = 0; k < 16; k++) {
    particles.push({ x: p.x, y: p.y - 30, vx: (visualRng.next() - 0.5) * 260,
      vy: -visualRng.next() * 190 - 30, life: 0.75, color, s: visualRng.next() * 4 + 2 });
  }
}
function flashPlayer() { playerFlash = 1; }
function addFloater(who, text, color) {
  const layer = document.getElementById('floaters');
  if (!layer || !G) return;
  let x, y;
  if (who === 'player') { const p = playerPos(); x = p.x; y = p.y - 118; }
  else if (G.battle) {
    const i = G.battle.enemies.indexOf(who);
    const p = enemyPos(i, G.battle.enemies.length, G.battle.kind);
    x = p.x + (visualRng.next() - 0.5) * 40; y = p.y - 62 * p.scale;
  } else return;
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.color = color;
  layer.appendChild(el);
  setTimeout(() => el.remove(), G.stagedScene ? 60000 : 1200);
}
let bannerTimer = null;
function showBanner(text, cls) {
  const el = document.getElementById('banner');
  if (!el) return;
  el.textContent = text;
  el.className = 'show' + (cls ? ' ' + cls : '');
  if (bannerTimer) clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => { el.className = ''; },
    (G && G.stagedScene) ? 60000 : 1500);
}

function drawBackdrop(ctx, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, STAGE_H);
  grad.addColorStop(0, '#0b1e42'); grad.addColorStop(0.55, '#0d3350'); grad.addColorStop(1, '#06222e');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, STAGE_W, STAGE_H);
  const lens = ctx.createRadialGradient(985, 66, 6, 985, 66, 120);
  lens.addColorStop(0, 'rgba(255,233,168,0.85)'); lens.addColorStop(0.35, 'rgba(255,190,90,0.28)');
  lens.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = lens; ctx.beginPath(); ctx.arc(985, 66, 120, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(985, 66, 44, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,106,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(985, 66, 58, 0, 7); ctx.stroke();
  for (const s of stars) {
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.001 + s.tw));
    ctx.fillStyle = '#d9ecff'; ctx.fillRect(s.x, s.y, s.s, s.s);
  }
  ctx.globalAlpha = 1;
  for (const r of ruins) {
    const top = 392 - r.h, cx = r.x + r.w / 2;
    const sil = ctx.createLinearGradient(0, top - 40, 0, 392);
    sil.addColorStop(0, 'rgba(21,50,88,0.94)'); sil.addColorStop(1, 'rgba(6,16,34,0.97)');
    ctx.save();
    if (r.kind === 'lean') { ctx.translate(cx, 392); ctx.rotate(-0.045); ctx.translate(-cx, -392); }
    ctx.fillStyle = sil;
    ctx.beginPath();
    if (r.kind === 'broken' || r.kind === 'lean') {
      ctx.moveTo(r.x, 392); ctx.lineTo(r.x, top + 26); ctx.lineTo(r.x + r.w * 0.34, top + 6);
      ctx.lineTo(r.x + r.w * 0.55, top + 30); ctx.lineTo(r.x + r.w * 0.8, top + 12);
      ctx.lineTo(r.x + r.w, top + 34); ctx.lineTo(r.x + r.w, 392);
    } else {
      ctx.moveTo(r.x, 392); ctx.lineTo(r.x, top); ctx.lineTo(r.x + r.w, top); ctx.lineTo(r.x + r.w, 392);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(201,162,77,0.38)'; ctx.lineWidth = 2; ctx.stroke();
    if (r.kind === 'dome') { // observatory dome with a lens slit
      ctx.beginPath(); ctx.arc(cx, top, r.w / 2, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,215,106,0.5)';
      ctx.beginPath(); ctx.arc(cx, top - r.w / 2 - 4, 4, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,215,106,0.45)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx + 6, top - r.w / 2 + 4); ctx.lineTo(cx + 14, top - 6); ctx.stroke();
    } else if (r.kind === 'spire') {
      ctx.fillStyle = sil;
      ctx.beginPath(); ctx.moveTo(r.x - 4, top); ctx.lineTo(cx, top - 58); ctx.lineTo(r.x + r.w + 4, top);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(201,162,77,0.38)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = 'rgba(127,220,255,0.65)';
      ctx.beginPath(); ctx.arc(cx, top - 64, 4.5, 0, 7); ctx.fill();
    } else if (r.kind === 'arch') { // flooded gateway arch
      const aw = Math.min(r.w * 0.52, 44), ah = Math.min(r.h * 0.55, 150);
      ctx.fillStyle = 'rgba(13,51,80,0.92)';
      ctx.beginPath();
      ctx.moveTo(cx - aw / 2, 392); ctx.lineTo(cx - aw / 2, 392 - ah + aw / 2);
      ctx.arc(cx, 392 - ah + aw / 2, aw / 2, Math.PI, 0);
      ctx.lineTo(cx + aw / 2, 392); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(201,162,77,0.55)'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.fillStyle = 'rgba(127,196,255,0.20)';
    for (let wy = top + 16; wy < 380; wy += 30)
      for (let wx = r.x + 8; wx < r.x + r.w - 10; wx += 20)
        if ((wx * 7 + wy * 13) % 5 < 2) ctx.fillRect(wx, wy, 9, 14);
    ctx.restore();
  }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i++) {
    const x = 260 + i * 300 + Math.sin(t * 0.0004 + i) * 26;
    const ray = ctx.createLinearGradient(x, 0, x + 90, 400);
    ray.addColorStop(0, 'rgba(127,220,255,0.13)'); ray.addColorStop(1, 'rgba(127,220,255,0)');
    ctx.fillStyle = ray;
    ctx.beginPath(); ctx.moveTo(x, 38); ctx.lineTo(x + 56, 38); ctx.lineTo(x + 150, 400); ctx.lineTo(x + 20, 400); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const floor = ctx.createLinearGradient(0, 392, 0, STAGE_H);
  floor.addColorStop(0, 'rgba(23,74,104,0.95)'); floor.addColorStop(1, 'rgba(4,16,28,1)');
  ctx.fillStyle = floor; ctx.fillRect(0, 392, STAGE_W, STAGE_H - 392);
  ctx.strokeStyle = 'rgba(127,220,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 392); ctx.lineTo(STAGE_W, 392); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,106,0.16)';
  for (let i = 0; i < 26; i++) {
    const y = 400 + i * 3.4, x = ((i * 173 + t * 0.02) % (STAGE_W + 160)) - 80;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 64, y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(190,235,255,0.55)'; ctx.lineWidth = 1.4;
  for (const b of bubbles) {
    const y = STAGE_H - ((b.y + t * 0.001 * b.v) % STAGE_H);
    ctx.beginPath(); ctx.arc(b.x + Math.sin(t * 0.002 + b.y) * 5, y, b.s, 0, 7); ctx.stroke();
  }
  const vig = ctx.createRadialGradient(640, 230, 330, 640, 240, 820);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,10,0.55)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, STAGE_W, STAGE_H);
}

function drawKeeper(ctx, t) {
  const p = playerPos();
  const bob = Math.sin(t * 0.0022) * 4;
  const x = p.x, y = p.y + bob;
  const glow = ctx.createRadialGradient(x + 52, y - 34, 4, x + 52, y - 34, 190);
  glow.addColorStop(0, 'rgba(255,226,150,0.85)'); glow.addColorStop(0.4, 'rgba(255,190,80,0.25)');
  glow.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x + 52, y - 34, 190, 0, 7); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createLinearGradient(x + 52, y - 34, x + 430, y - 70);
  beam.addColorStop(0, 'rgba(255,220,140,0.20)'); beam.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = beam;
  ctx.beginPath(); ctx.moveTo(x + 52, y - 44); ctx.lineTo(x + 440, y - 120); ctx.lineTo(x + 440, y + 16); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,205,110,0.16)';
  ctx.beginPath(); ctx.ellipse(x + 20, 404, 84, 12, 0, 0, 7); ctx.fill();
  const cloak = ctx.createLinearGradient(x - 46, y - 96, x + 46, y + 96);
  cloak.addColorStop(0, playerFlash > 0.4 ? '#ffffff' : '#27497c');
  cloak.addColorStop(1, playerFlash > 0.4 ? '#ffd9d2' : '#0e2142');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(x, y - 102);
  ctx.bezierCurveTo(x + 44, y - 88, x + 50, y - 10, x + 58, y + 96);
  ctx.quadraticCurveTo(x, y + 78, x - 58, y + 96);
  ctx.bezierCurveTo(x - 50, y - 10, x - 44, y - 88, x, y - 102);
  ctx.fill();
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = playerFlash > 0.4 ? '#fff' : '#16294d';
  ctx.beginPath(); ctx.arc(x, y - 72, 33, 0, 7); ctx.fill();
  ctx.strokeStyle = '#ffd76a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#050914';
  ctx.beginPath(); ctx.arc(x + 3, y - 68, 23, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(x - 4, y - 70, 3.4, 0, 7); ctx.arc(x + 12, y - 70, 3.4, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.9)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - 34, y - 18); ctx.lineTo(x + 36, y + 44); ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('★', x - 16, y + 8); ctx.fillText('★', x + 8, y + 30);
  ctx.fillStyle = '#b83a4d';
  ctx.beginPath(); ctx.moveTo(x - 30, y - 44); ctx.lineTo(x + 32, y - 44);
  ctx.lineTo(x + 22, y - 24); ctx.lineTo(x - 38, y - 20); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a1e2e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 30, y - 24);
  ctx.quadraticCurveTo(x - 62, y + 6 + Math.sin(t * 0.004) * 5, x - 54, y + 42);
  ctx.lineTo(x - 34, y + 34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2a10'; ctx.fillRect(x - 42, y + 34, 84, 13);
  ctx.fillStyle = '#ffd76a'; ctx.fillRect(x - 9, y + 36, 18, 9);
  ctx.fillStyle = '#7a4a12'; ctx.beginPath(); ctx.arc(x + 34, y + 56, 13, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = '#16294d'; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 26, y - 34); ctx.lineTo(x + 58, y - 58); ctx.stroke();
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(x + 66, y - 66, 13, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#3a2a10';
  ctx.beginPath(); ctx.moveTo(x + 46, y - 56); ctx.lineTo(x + 86, y - 56);
  ctx.lineTo(x + 80, y - 44); ctx.lineTo(x + 52, y - 44); ctx.closePath(); ctx.fill();
  const lampGlass = ctx.createRadialGradient(x + 66, y - 22, 3, x + 66, y - 22, 30);
  lampGlass.addColorStop(0, '#fff8dc'); lampGlass.addColorStop(1, 'rgba(255,170,60,0.85)');
  ctx.fillStyle = lampGlass; ctx.fillRect(x + 52, y - 44, 28, 40);
  ctx.strokeStyle = '#c9a24d'; ctx.lineWidth = 3.5; ctx.strokeRect(x + 50, y - 46, 32, 44);
  ctx.beginPath(); ctx.moveTo(x + 66, y - 46); ctx.lineTo(x + 66, y - 2); ctx.stroke();
  ctx.fillStyle = '#ff9a2e';
  ctx.beginPath(); ctx.ellipse(x + 66, y - 22, 6, 12 + Math.sin(t * 0.012) * 2.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a2a10'; ctx.fillRect(x + 48, y - 2, 36, 7);
  if (G && G.battle && G.battle.guard > 0) {
    ctx.strokeStyle = 'rgba(127,196,255,0.9)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(x, y - 6, 86, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(127,196,255,0.35)'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(x, y - 6, 86, -1.25, 1.25); ctx.stroke();
  }
  if (playerFlash > 0) playerFlash = Math.max(0, playerFlash - 0.04);
}

function drawEnemySprite(ctx, enemy, x, y, scale, t) {
  const bob = Math.sin(t * 0.002 + enemy.bobSeed) * 5;
  const shakeX = enemy.shake > 0 ? Math.sin(t * 0.09) * 6 * enemy.shake : 0;
  ctx.save();
  ctx.translate(x + shakeX, y + bob);
  ctx.scale(scale, scale);
  const body = enemy.flash > 0.35 ? '#ffffff' : enemy.color;
  const dark = enemy.flash > 0.35 ? '#ffe9e2' : '#0c1c38';
  ctx.fillStyle = 'rgba(120,220,255,0.14)';
  ctx.beginPath(); ctx.ellipse(0, 138 / scale * 0.72, 74, 11, 0, 0, 7); ctx.fill();
  ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,215,106,0.85)';
  const eye = (ex, ey, r) => {
    ctx.fillStyle = '#fff2cf'; ctx.beginPath(); ctx.arc(ex, ey, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#14081c'; ctx.beginPath(); ctx.arc(ex - r * 0.3, ey, r * 0.45, 0, 7); ctx.fill();
  };
  switch (enemy.sprite) {
    case 'eel': {
      ctx.strokeStyle = body; ctx.lineWidth = 26; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(58, 40);
      ctx.bezierCurveTo(10, -28 + Math.sin(t * 0.004) * 12, -52, 44, -84, -6); ctx.stroke();
      ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(-84, -8, 26, 19, -0.4, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,215,106,0.9)'; ctx.lineWidth = 3; ctx.stroke();
      eye(-92, -14, 6);
      ctx.fillStyle = '#ffe9a8';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(38 - i * 26, 6 - i * 4, 4, 0, 7); ctx.fill(); }
      break;
    }
    case 'squid': case 'jelly': {
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(0, -34, 46, Math.PI, 0);
      ctx.quadraticCurveTo(46, 6, 30, 12); ctx.quadraticCurveTo(0, -2, -30, 12);
      ctx.quadraticCurveTo(-46, 6, -46, -34); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = body; ctx.lineWidth = 11; ctx.lineCap = 'round';
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(i * 12, 8);
        ctx.quadraticCurveTo(i * 16 + Math.sin(t * 0.004 + i) * 9, 46, i * 19, 78); ctx.stroke();
      }
      eye(-16, -36, 8); eye(16, -36, 8);
      break;
    }
    case 'hermit': case 'crab': {
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(6, -8, 56, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = dark; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(6, -8, 38, 0.4, 5.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(6, -8, 20, 0.4, 5.6); ctx.stroke();
      ctx.strokeStyle = body; ctx.lineWidth = 12; ctx.lineCap = 'round';
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(s * 40, 26 + i * 8); ctx.lineTo(s * 76, 58 + i * 13); ctx.stroke();
      }
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.arc(-62, -42, 21, 0, 7); ctx.arc(66, -48, 16, 0, 7); ctx.fill();
      eye(-20, -30, 7); eye(2, -38, 7);
      break;
    }
    case 'choir': {
      for (let i = 0; i < 13; i++) {
        const a = i * 2.4, rr = 18 + (i % 4) * 15;
        const cx = Math.cos(a) * rr, cy = Math.sin(a) * rr * 0.82 - 12;
        ctx.fillStyle = i % 3 ? body : dark;
        ctx.beginPath(); ctx.arc(cx, cy, 19 - (i % 3) * 3, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,215,106,0.7)'; ctx.lineWidth = 2.5; ctx.stroke();
        if (i % 2 === 0) eye(cx, cy, 5);
      }
      ctx.fillStyle = '#14081c';
      ctx.beginPath(); ctx.ellipse(0, 26, 15, 20, 0, 0, 7); ctx.fill();
      break;
    }
    case 'angler': {
      ctx.fillStyle = body;
      ctx.beginPath(); ctx.ellipse(0, 0, 66, 44, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(58, 0); ctx.lineTo(96, -30); ctx.lineTo(96, 30); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = body; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-38, -36); ctx.quadraticCurveTo(-70, -84, -96, -70); ctx.stroke();
      const lg = ctx.createRadialGradient(-96, -66, 2, -96, -66, 42);
      lg.addColorStop(0, 'rgba(255,240,190,0.95)'); lg.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(-96, -66, 42, 0, 7); ctx.fill();
      eye(-34, -12, 8);
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-62 + i * 9, 16); ctx.lineTo(-58 + i * 9, 30); ctx.lineTo(-53 + i * 9, 16); ctx.fill(); }
      break;
    }
    case 'urchin': {
      ctx.strokeStyle = body; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30 - 6);
        ctx.lineTo(Math.cos(a) * 72, Math.sin(a) * 72 - 6); ctx.stroke();
      }
      ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(0, -6, 40, 0, 7); ctx.fill(); ctx.stroke();
      eye(-13, -14, 7); eye(13, -14, 7);
      break;
    }
    case 'boss': {
      const robe = ctx.createLinearGradient(0, -70, 0, 110);
      robe.addColorStop(0, enemy.flash > 0.35 ? '#fff' : '#3a1450');
      robe.addColorStop(1, enemy.flash > 0.35 ? '#ffe9e2' : '#12062a');
      ctx.fillStyle = robe;
      ctx.beginPath(); ctx.moveTo(0, -56);
      ctx.bezierCurveTo(58, -40, 66, 40, 78, 104);
      ctx.quadraticCurveTo(0, 84, -78, 104);
      ctx.bezierCurveTo(-66, 40, -58, -40, 0, -56); ctx.fill(); ctx.stroke();
      const sway = Math.sin(t * 0.003) * 7;
      for (const sgn of [-1, 1]) {
        ctx.strokeStyle = enemy.flash > 0.35 ? '#fff' : '#2a0f42';
        ctx.lineWidth = 19; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(sgn * 46, -2);
        ctx.bezierCurveTo(sgn * 92, 2 + sway * sgn, sgn * 84, 44, sgn * 112, 62 + sway);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,215,106,0.55)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(sgn * 50, -8);
        ctx.bezierCurveTo(sgn * 92, -4 + sway * sgn, sgn * 86, 38, sgn * 110, 54 + sway);
        ctx.stroke();
        const orb = ctx.createRadialGradient(sgn * 114, 60 + sway, 2, sgn * 114, 64 + sway, 15);
        orb.addColorStop(0, '#fff8dc'); orb.addColorStop(1, '#8e5a14');
        ctx.fillStyle = orb;
        ctx.beginPath(); ctx.arc(sgn * 114, 64 + sway, 12, 0, 7); ctx.fill();
        ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5; ctx.stroke();
        ctx.fillStyle = '#14081c';
        ctx.beginPath(); ctx.arc(sgn * 111, 62 + sway, 4.5, 0, 7); ctx.fill();
      }
      const lensG = ctx.createRadialGradient(-12, -102, 6, 0, -88, 62);
      lensG.addColorStop(0, '#fff8dc'); lensG.addColorStop(0.45, '#ffd76a');
      lensG.addColorStop(0.8, '#8e5a14'); lensG.addColorStop(1, '#3a2202');
      ctx.fillStyle = lensG; ctx.beginPath(); ctx.arc(0, -86, 52, 0, 7); ctx.fill();
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = '#14081c'; ctx.beginPath(); ctx.arc(-8, -88, 19, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-15, -97, 6, 0, 7); ctx.fill();
      if (enemy.phase === 2) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-40, -128); ctx.lineTo(-6, -92); ctx.lineTo(24, -122); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-6, -92); ctx.lineTo(6, -52); ctx.stroke();
      }
      ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('★', -26, 34); ctx.fillText('★', 22, 58);
      break;
    }
    default: { // revenant / knight / widow: robed figures
      const robe = ctx.createLinearGradient(0, -80, 0, 100);
      robe.addColorStop(0, body); robe.addColorStop(1, dark);
      ctx.fillStyle = robe;
      ctx.beginPath(); ctx.moveTo(0, -84);
      ctx.bezierCurveTo(44, -70, 50, 20, 58, 92);
      ctx.quadraticCurveTo(0, 72, -58, 92);
      ctx.bezierCurveTo(-50, 20, -44, -70, 0, -84); ctx.fill(); ctx.stroke();
      ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(0, -56, 27, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,215,106,0.9)'; ctx.lineWidth = 3; ctx.stroke();
      eye(-9, -58, 5); eye(9, -58, 5);
      ctx.strokeStyle = 'rgba(255,215,106,0.75)'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(-34, -16); ctx.lineTo(34, 40); ctx.stroke();
      ctx.fillStyle = '#ffe9a8'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('★', -14, 6); ctx.fillText('★', 10, 28);
      ctx.fillStyle = dark;
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath(); ctx.moveTo(i * 15 - 7, 88); ctx.lineTo(i * 15, 66 + (i % 2) * 8);
        ctx.lineTo(i * 15 + 7, 88); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = body; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-36, -8); ctx.quadraticCurveTo(-72, 18, -80, 52); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(36, -8); ctx.quadraticCurveTo(72, 12 + Math.sin(t * 0.004) * 7, 80, 44); ctx.stroke();
      if (enemy.sprite === 'knight') {
        ctx.strokeStyle = '#d9ecff'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(80, 44); ctx.lineTo(112, -34); ctx.stroke();
        ctx.fillStyle = '#c9a24d'; ctx.fillRect(66, 38, 26, 8);
      }
      if (enemy.sprite === 'widow') {
        ctx.strokeStyle = 'rgba(232,217,255,0.85)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, -56, 46, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-46, -56); ctx.lineTo(-58, 30); ctx.moveTo(46, -56); ctx.lineTo(58, 30); ctx.stroke();
      }
    }
  }
  ctx.restore();
  if (enemy.flash > 0) enemy.flash = Math.max(0, enemy.flash - 0.05);
  if (enemy.shake > 0) enemy.shake = Math.max(0, enemy.shake - 0.06);
}

function drawArena(t) {
  const canvas = document.getElementById('arena');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  drawBackdrop(ctx, t);
  const inBattle = G && (G.screen === 'battle' || G.screen === 'draft') && G.battle;
  if (!G || ['battle', 'draft', 'victory', 'defeat'].includes(G.screen)) drawKeeper(ctx, t);
  if (inBattle) {
    const b = G.battle;
    b.enemies.forEach((enemy, i) => {
      if (enemy.hp <= 0) return;
      const p = enemyPos(i, b.enemies.length, b.kind);
      drawEnemySprite(ctx, enemy, p.x, p.y, p.scale, t);
    });
  }
  particles = particles.filter((pt) => pt.life > 0);
  for (const pt of particles) {
    pt.life -= 0.016; pt.x += pt.vx * 0.016; pt.y += pt.vy * 0.016; pt.vy += 420 * 0.016;
    ctx.globalAlpha = clamp(pt.life / 0.75, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.x * 0.05);
    ctx.fillRect(-pt.s / 2, -pt.s / 2, pt.s, pt.s * 1.7); ctx.restore();
  }
  ctx.globalAlpha = 1;
}
