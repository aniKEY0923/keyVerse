// KEY:VERSE 시제품 화면과 규칙 (320 x 180 캔버스, 누르기만 씀)
(function () {
  const D = window.DATA, W = 320, H = 180;
  const FONT = '10px Galmuri9, "Malgun Gothic", sans-serif';
  const BIG = '20px Galmuri9, "Malgun Gothic", sans-serif';
  const SAVE_KEY = 'keyverse-save-v1', DEX_KEY = 'keymaker-dex-v1';
  // 방은 위에서 비스듬히 내려다보는 3/4 뷰: 바닥 9 x 5 칸(칸 20 x 20), 뒷벽 높이 WALL. HS: 가구 높이 배율
  const COLS = 9, ROWS = 5, TS = 20, OX = 8, OY = 44, WALL = 38, HS = 1.7;
  const KEY = {}; D.keys.forEach(k => { KEY[k.id] = k; });
  const ITEM = {}; D.items.forEach(i => { ITEM[i.id] = i; });
  const STY = D.styles;

  let cv, g, S = null;
  const ui = { screen: 'title', mouse: { x: -1, y: -1 }, buttons: [], t: 0, toast: null, floats: [],
    sel: null, style: 'cute', talk: null, panel: 'main', allOpen: false, noSave: false };

  // ───────── 저장과 도감 ─────────
  function loadSave() { try { return migrate(JSON.parse(localStorage.getItem(SAVE_KEY))); } catch (e) { return null; } }
  function save() { if (ui.noSave || !S) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
  // 스타일이 없던 옛 저장: 가구는 모두 '아늑한'으로
  function migrate(s) {
    if (!s || !s.room) return s;
    s.room.forEach(r => { if (!r.st) r.st = 'soc'; });
    Object.keys(s.owned || {}).forEach(k => {
      if (k.indexOf(':') < 0) { s.owned[k + ':soc'] = (s.owned[k + ':soc'] || 0) + s.owned[k]; delete s.owned[k]; }
    });
    s.outs = s.outs || {}; s.known = s.known || {};
    // 1년 달력 이전 저장: 낮부터, 새 상대의 호감도 채우기
    s.slot = s.slot || 0; s.evDone = s.evDone || {};
    D.targetPool.filter(id => id !== s.pro).forEach(t => { if (s.aff[t] == null) s.aff[t] = D.startAffinity; });
    return s;
  }
  function readDex() {
    try { const o = JSON.parse(localStorage.getItem(DEX_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; }
    catch (e) { return {}; }
  }
  function dexIds() { const d = readDex(); return D.keys.filter(k => d[k.id]).map(k => k.id); }

  // ───────── 규칙 ─────────
  function newGame(pro) {
    S = { v: 3, pro, day: 1, slot: 0, coins: D.startCoins, aff: {}, visits: {}, outs: {}, known: {}, evDone: {},
      owned: Object.assign({}, D.startOwned), room: D.startRoom.map(r => Object.assign({}, r)), phase: 'home',
      msg: '봄이 왔다. 새 방에서 보내는 1년, 누구와 가까워질까요?' };
    targets().forEach(t => { S.aff[t] = D.startAffinity; });
  }
  function targets() { return D.targetPool.filter(id => id !== S.pro); }
  function abilities() { return KEY[S.pro].abil; }
  const okey = (id, st) => id + ':' + st;
  function placed(id, st) { return S.room.filter(r => r.id === id && (!st || r.st === st)).length; }
  function remaining(id, st) { return (S.owned[okey(id, st)] || 0) - placed(id, st); }
  function likedPresent(tid) { return D.targets[tid].likes.filter(id => placed(id) > 0); }
  function levelOf(a) { return D.levels.find(l => a >= l.min); }
  // 방 분위기: 스타일마다 놓인 가구의 점수 합
  function mood() {
    const m = {}; D.styleOrder.forEach(s => { m[s] = 0; });
    S.room.forEach(r => { m[r.st] += ITEM[r.id].pt; });
    return m;
  }
  function moodFor(tid) { const m = mood(); return KEY[tid].abil.reduce((a, s) => a + (m[s] || 0), 0); }
  function moodLine() {
    const m = mood(), top = D.styleOrder.filter(s => m[s] > 0).sort((a, b) => m[b] - m[a]).slice(0, 2);
    return top.length ? '분위기: ' + top.map(s => STY[s].name + ' ' + m[s]).join(' · ') : '분위기: 아직 없음';
  }
  function talkBonus(tid) {
    return Math.min(D.moodBonusMax, Math.floor(moodFor(tid) / D.moodPerBonus)) + Math.min(likedPresent(tid).length, 1) * D.likedBonus;
  }
  // ───────── 달력: 계절 4개 x 21일, 하루는 낮과 저녁 ─────────
  function seasonIdx(day) { return Math.min(D.seasons.length - 1, Math.floor(((day || S.day) - 1) / D.seasonDays)); }
  function season() { return D.seasons[seasonIdx()]; }
  function dayIn() { return (S.day - 1) % D.seasonDays + 1; }
  function festToday() { const s = season(); return s.fest && s.fest.day === dayIn() ? s.fest : null; }
  function festById(id) { const s = D.seasons.find(x => x.fest && x.fest.id === id); return s && s.fest; }
  // 행동 하나가 끝남: 낮이면 저녁으로, 저녁이면 다음 날. 손님은 저녁에 찾아옴
  function spendSlot() {
    if (S.slot === 0) {
      S.slot = 1; ui.screen = 'home'; ui.panel = 'main';
      S.pendingVisit = pickVisitor();
      save();
    } else endDay();
  }
  function endDay() {
    const before = seasonIdx();
    S.day++; S.slot = 0; ui.panel = 'main';
    S.pendingVisit = null; S.pendingOut = null; S.pendingFest = null; S.festAsked = [];
    if (S.day > D.days) { S.phase = 'ending'; ui.screen = 'ending'; save(); return; }
    ui.screen = 'home';
    if ((S.day - 1) % D.missDays === 0) {   // 일주일마다 그리움
      const last = S.last || {};
      targets().forEach(t => {
        const gap = S.day - (last[t] == null ? 1 : last[t]);
        if (gap > D.missDays && S.aff[t] > D.startAffinity) S.aff[t] = Math.max(D.startAffinity, S.aff[t] - D.missLoss);
      });
    }
    if (seasonIdx() !== before) S.msg = season().name + '이 왔다. 이번 계절엔 ' + D.places[season().place].name + '에 갈 수 있다.';
    const f = festToday();
    if (f) S.pendingFest = f.id; else S.pendingOut = pickOuting();
    save();
  }
  // 초대하지 않아도 찾아오는 친구: 좋아하는 분위기와 물건이 방에 충분하고 마지막 만남에서 3일 이상 지났을 때. 하루 한 명
  function visitScore(t) { return moodFor(t) + likedPresent(t).length * 2; }
  function pickVisitor() {
    const last = S.last || {};
    const c = targets().filter(t => visitScore(t) >= D.visitMood && S.day - (last[t] == null ? -9 : last[t]) >= 3)
      .sort((a, b) => visitScore(b) - visitScore(a) || S.aff[a] - S.aff[b]);
    return c[0] || null;
  }
  // 지금 초대하거나 놀러 갈 수 있는가 (밤에만 만나는 상대는 저녁에만)
  function canMeet(t) { return !D.targets[t].nightOnly || S.slot === 1; }
  // 깜짝 외출: 편한 사이 이상인 친구가 이번 계절에 아직 같이 안 간 곳(계절 장소, 영화관)에 가자고 연락함
  function pickOuting() {
    if (Math.random() >= D.outChance) return null;
    const sid = season().id, places = [season().place, 'movie'];
    const left = t => places.filter(p => !(S.outs[t] || []).includes(sid + ':' + p) && D.targets[t].outings && D.targets[t].outings[p]);
    const c = targets().filter(t => S.aff[t] >= D.outMinAff && left(t).length);
    if (!c.length) return null;
    const t = c[Math.floor(Math.random() * c.length)], ps = left(t);
    return { tid: t, place: ps[Math.floor(Math.random() * ps.length)] };
  }
  function fits(id, x, y, ignore) {
    const it = ITEM[id];
    if (x < 0 || y < 0 || x + it.w > COLS || y + it.h > ROWS) return false;
    return !S.room.some(r => {
      if (r === ignore) return false;
      const o = ITEM[r.id];
      if (!!o.flat !== !!it.flat) return false;
      return x < r.x + o.w && r.x < x + it.w && y < r.y + o.h && r.y < y + it.h;
    });
  }

  // ───────── 그리기 도구 ─────────
  function fp(x, y) { return [OX + x * TS, OY + y * TS]; }   // 바닥 칸 좌표 → 화면 좌표
  function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function disc(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function shade(hex, d) {
    const n = parseInt(hex.slice(1), 16);
    const c = v => Math.max(0, Math.min(255, v + d));
    return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function text(s, x, y, color, align, font) {
    g.font = font || FONT; g.fillStyle = color || '#fff'; g.textAlign = align || 'left'; g.textBaseline = 'top';
    g.fillText(s, Math.round(x), Math.round(y));
  }
  function wrap(s, maxW, font) {
    g.font = font || FONT;
    const out = []; let cur = '';
    for (const ch of s) {
      if (g.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch === ' ' ? '' : ch; } else cur += ch;
    }
    if (cur) out.push(cur);
    return out;
  }
  function hit(b, x, y) { return x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h; }
  // 효과음(sound.js). cue: 같은 일로는 한 번만 울림(초인종처럼 화면이 계속 그려지는 동안)
  function sfx(name, arg) { if (window.Sfx) window.Sfx.play(name, arg); }
  function cue(k, name) { if (ui.cue !== k) { ui.cue = k; sfx(name); } }
  // opt.sfx: 누를 때 소리(기본 tap). 누른 뒤 따로 소리를 내는 버튼은 false
  function button(x, y, w, h, label, fn, opt) {
    opt = opt || {};
    const b = { x, y, w, h, fn, off: !!opt.off, sfx: opt.sfx == null ? 'tap' : opt.sfx };
    ui.buttons.push(b);
    const over = !b.off && hit(b, ui.mouse.x, ui.mouse.y);
    g.fillStyle = b.off ? '#2a2838' : opt.on ? '#5a4aa8' : over ? '#4a3e96' : '#322c66';
    g.fillRect(x, y, w, h);
    g.strokeStyle = b.off ? '#4a4858' : opt.on ? '#ffe08a' : '#8a7ad8'; g.lineWidth = 1;
    g.strokeRect(x + .5, y + .5, w - 1, h - 1);
    text(label, opt.left ? x + 5 : x + w / 2, y + Math.round((h - 10) / 2), b.off ? '#7a7890' : '#fff', opt.left ? 'left' : 'center');
    if (opt.right) text(opt.right, x + w - 5, y + Math.round((h - 10) / 2), b.off ? '#7a7890' : '#ffe08a', 'right');
    return b;
  }
  function box(x, y, w, h) {
    g.fillStyle = 'rgba(14,10,40,.92)'; g.fillRect(x, y, w, h);
    g.strokeStyle = '#8a7ad8'; g.strokeRect(x + .5, y + .5, w - 1, h - 1);
  }
  function toast(s) { ui.toast = { s, until: ui.t + 2200 }; }
  function styleChip(x, y, st) { rect(x, y, 5, 5, STY[st].color); rect(x + 2, y + 2, 1, 1, STY[st].acc); }

  // ───────── 가구 ─────────
  // 정면에서 본 모양. (tx, ty)는 가구가 차지하는 칸의 왼쪽 위. 색은 스타일에서 옴
  const BOOKS = ['#c85a5a', '#5a8ac8', '#e8c84a', '#6ab86a', '#b87ad8'];
  function drawItem(id, st, tx, ty, alpha) {
    const it = ITEM[id], sty = STY[st] || STY.soc, c = sty.color, a = sty.acc;
    const [px, py] = fp(tx, ty), w = it.w * TS, d = it.h * TS;
    const L = px + 1, Rw = w - 2, B = py + d - 2, cx = px + w / 2, H = Math.round(it.ht * HS);
    g.globalAlpha = alpha == null ? 1 : alpha;
    if (!it.flat) rect(L + 1, B - 1, Rw, 3, '#00000030');   // 그림자
    if (id === 'rug') {
      rect(px + 2, py + 3, w - 4, d - 6, c); rect(px + 4, py + 5, w - 8, d - 10, shade(c, -18)); rect(px + 6, py + 7, w - 12, d - 14, c);
      rect(px + w / 2 - 3, py + d / 2 - 3, 6, 6, a);
      for (let k = py + 4; k < py + d - 4; k += 3) { rect(px, k, 2, 1, '#e8e0d0'); rect(px + w - 2, k, 2, 1, '#e8e0d0'); }
    } else if (id === 'table') {
      const tt = B - H - 9;
      rect(L + 2, B - H + 3, 2, H - 3, shade(c, -40)); rect(L + Rw - 4, B - H + 3, 2, H - 3, shade(c, -40));
      rect(L, tt, Rw, 9, shade(c, 14)); rect(L, tt, Rw, 1, shade(c, 34)); rect(L, B - H, Rw, 3, shade(c, -22));
      rect(cx - 2, tt + 3, 4, 3, a); rect(cx - 1, tt + 2, 2, 1, '#ffffffa0');
    } else if (id === 'sofa') {
      const sb = B - 7;
      rect(L + 2, sb - 17, Rw - 4, 12, c); rect(L + 2, sb - 17, Rw - 4, 1, shade(c, 26)); rect(cx, sb - 16, 1, 10, shade(c, -20));
      rect(L, sb - 6, Rw, 6, shade(c, 8)); rect(L, sb, Rw, 7, shade(c, -24)); rect(cx, sb - 6, 1, 6, shade(c, -14));
      [L, L + Rw - 5].forEach(x => { rect(x, sb - 11, 5, 18, shade(c, -10)); rect(x, sb - 11, 5, 2, shade(c, 16)); });
      rect(L + 7, sb - 12, 6, 6, a); rect(L + Rw - 13, sb - 12, 6, 6, a);
      rect(L + 2, B, 2, 1, '#3a2a20'); rect(L + Rw - 4, B, 2, 1, '#3a2a20');
    } else if (id === 'lamp') {
      rect(cx - 4, B - 2, 8, 2, shade(c, -50)); rect(cx - 1, B - H + 9, 2, H - 11, shade(c, -40));
      for (let i = 0; i < 9; i++) { const s = Math.floor(i / 2); rect(cx - 4 - s, B - H + i, 8 + 2 * s, 1, i ? c : shade(c, 30)); }
      rect(cx - 8, B - H + 9, 16, 1, shade(c, -30)); rect(cx - 3, B - H + 10, 6, 1, a);
    } else if (id === 'flower') {
      const lc = '#3a8a4a', lc2 = '#4aa85a';
      disc(cx - 3, B - 12, 4, lc); disc(cx + 3, B - 13, 4, lc); disc(cx - 4, B - 15, 3, lc2); disc(cx + 4, B - 16, 3, lc2); disc(cx, B - H + 5, 5, lc2);
      rect(cx - 2, B - H + 2, 2, 2, a); rect(cx + 3, B - H + 6, 2, 2, a); rect(cx - 5, B - H + 8, 2, 2, a);
      rect(cx - 5, B - 8, 10, 8, c); rect(cx - 6, B - 9, 12, 2, shade(c, 20)); rect(cx - 5, B - 2, 10, 2, shade(c, -30));
    } else if (id === 'lp') {
      const tt = B - H - 8;
      rect(L + 1, B - H, Rw - 2, H, shade(c, -14)); rect(L + 1, tt, Rw - 2, 8, shade(c, 12)); rect(L + 1, tt, Rw - 2, 1, shade(c, 30));
      rect(L + 3, B - H + 4, Rw - 6, 1, shade(c, -40)); rect(cx - 1, B - H + 7, 2, 1, a);
      disc(cx - 2, tt + 4, 3.5, '#121218'); disc(cx - 2, tt + 4, 1, a); rect(cx + 4, tt + 1, 1, 5, '#c8c8d0');
    } else if (id === 'mirror') {
      const by = B - H + 5, ball = shade(c, 30);
      rect(cx - 4, B - 2, 8, 2, '#5a5a70'); rect(cx - 1, by + 5, 2, B - by - 7, '#7a7a90');
      disc(cx, by, 6, ball);
      for (let i = -4; i <= 4; i += 3) for (let j = -4; j <= 4; j += 3)
        if (i * i + j * j <= 22) rect(cx + i, by + j, 1, 1, Math.abs(i + j + Math.floor(ui.t / 250)) % 2 ? a : shade(ball, -40));
      rect(cx - 3, by - 4, 2, 2, '#ffffff');
    } else if (id === 'speaker') {
      rect(L + 3, B - H - 4, Rw - 6, 4, shade(c, 18)); rect(L + 3, B - H, Rw - 6, H, c); rect(L + 3, B - H, Rw - 6, 1, shade(c, -25));
      disc(cx, B - 7, 4.5, '#1c1c26'); disc(cx, B - 7, 2 + (Math.floor(ui.t / 300) % 2) * .5, a); disc(cx, B - H + 6, 2.5, '#1c1c26');
    } else if (id === 'shelf') {
      rect(L, B - H - 4, Rw, 4, shade(c, 16)); rect(L, B - H, Rw, H, c); rect(L + 2, B - H + 2, Rw - 4, H - 4, shade(c, -45));
      const rh = (H - 4) / 3;
      for (let k = 0; k < 3; k++) {
        const sy = B - H + 2 + Math.round((k + 1) * rh);
        let bx = L + 3, i = 0;
        while (bx < L + Rw - 5) {
          const bw = 2 + (k * 3 + i) % 2, bh = Math.round(rh) - 6 + (k + i) % 3;
          rect(bx, sy - 2 - bh, bw, bh, BOOKS[(k * 2 + i) % 5]); bx += bw + 1; i++;
        }
        rect(L + 2, sy - 2, Rw - 4, 2, shade(c, 10));
      }
    } else {
      rect(L, B - H, Rw, H, shade(c, -22)); rect(L, B - H - 8, Rw, 8, shade(c, 10));
    }
    g.globalAlpha = 1;
  }
  // 화면에서 가구가 차지하는 네모 (누르면 집어 들기용)
  function itemBox(r) {
    const it = ITEM[r.id], [px, py] = fp(r.x, r.y), w = it.w * TS, d = it.h * TS;
    if (it.flat) return { x: px, y: py, w, h: d };
    const top = py + d - Math.round(it.ht * HS) - 14;
    return { x: px, y: top, w, h: py + d - top };
  }

  // ───────── 사람 ─────────
  // 키메이커 캐릭터 그림(24x45, 정면·측면·후면). 빨간 옷만 키 색으로 바꿔 씀
  const sheet = new Image(); sheet.src = window.SPRITE_DATA;
  const cache = {};
  function frameFor(key, f) {
    const id = key.id + f;
    if (cache[id]) return cache[id];
    if (!sheet.complete || !sheet.naturalWidth) return null;
    const a = document.createElement('canvas'); a.width = 24; a.height = 45;
    const x = a.getContext('2d'); x.drawImage(sheet, f * 24, 0, 24, 45, 0, 0, 24, 45);
    const im = x.getImageData(0, 0, 24, 45), d = im.data, n = parseInt(key.color.slice(1), 16);
    const kr = n >> 16, kg = (n >> 8) & 255, kb = n & 255;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      if (d[i + 3] && r > 90 && r > gg * 1.6 && r > b * 1.6) {
        const l = Math.min(1.25, r / 200);
        d[i] = Math.min(255, kr * l); d[i + 1] = Math.min(255, kg * l); d[i + 2] = Math.min(255, kb * l);
      }
    }
    x.putImageData(im, 0, 0);
    return (cache[id] = a);
  }
  // 캐릭터 크기 배율 (원본 24x45). 줄일 때는 픽셀을 골라 내는 방식이라 흐려지지 않음. 시험: index.html?cs=0.8
  const CS = parseFloat(new URLSearchParams(location.search).get('cs')) || 0.8;
  const CW = Math.round(24 * CS), CH = Math.round(45 * CS);
  const scaled = {};
  function scaledFrame(key, f) {
    const id = key.id + f;
    if (scaled[id]) return scaled[id];
    const src = frameFor(key, f);
    if (!src) return null;
    if (CS === 1) return (scaled[id] = src);
    const a = document.createElement('canvas'); a.width = CW; a.height = CH;
    const x = a.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(src, 0, 0, CW, CH);
    return (scaled[id] = a);
  }
  // f: 0 정면, 1 측면, 2 뒷모습. 없으면 flip 에 따라 정면/측면
  function sprite(px, py, key, bob, flip, f) {
    const by = Math.round(Math.sin(ui.t / 300 + px) * bob);
    py += by; px = Math.round(px);
    const sw = Math.round(18 * CS);
    g.fillStyle = '#00000030'; g.fillRect(px - sw / 2, py - 2, sw, 4);
    const c = scaledFrame(key, f != null ? f : flip ? 1 : 0);
    if (!c) return;
    const hw = Math.floor(CW / 2);
    if (flip) { g.save(); g.translate(px, 0); g.scale(-1, 1); g.drawImage(c, -hw, py - CH); g.restore(); }
    else g.drawImage(c, px - hw, py - CH);
  }
  // 사람: 발이 (fx, fy) 칸 좌표에 오도록. 깊이는 발 위치로 정함
  function person(key, fx, fy, flip) { return { d: fy, f: () => { const p = fp(fx, fy); sprite(p[0], p[1], key, 1, flip); } }; }

  // ───────── 방 ─────────
  // look: 벽과 바닥 색, items: 놓인 가구. 없으면 내 방
  function drawRoom(chars, grid, look, items) {
    look = look || D.homeRoom; items = items || S.room;
    const x1 = OX + COLS * TS, yW = OY - WALL, y1 = OY + ROWS * TS, RW = x1 - OX;
    rect(OX - 4, yW - 4, RW + 8, y1 - yW + 8, '#2e2660');   // 테두리
    rect(OX - 4, yW - 4, RW + 8, 1, '#4a3e8a');
    // 뒷벽: 세로 줄무늬 벽지, 몰딩, 걸레받이
    rect(OX, yW, RW, WALL, look.wall);
    for (let x = OX + 4; x < x1; x += 10) rect(x, yW + 4, 3, WALL - 10, look.stripe);
    rect(OX, yW, RW, 3, shade(look.wall, -28)); rect(OX, yW + 3, RW, 1, shade(look.wall, 30));
    rect(OX, OY - 6, RW, 6, look.base); rect(OX, OY - 6, RW, 1, shade(look.base, 30));
    // 창문
    const wx = OX + 1.5 * TS, wy = yW + 8, eve = S.slot === 1, sid = season().id;
    rect(wx - 2, wy - 2, 38, 26, '#d8d0f0');
    rect(wx, wy, 34, 22, eve ? '#1e2050' : '#8ac8ec'); rect(wx, wy + 14, 34, 8, eve ? '#2a2a62' : '#a8d8f4');
    if (eve) { rect(wx + 7, wy + 4, 1, 1, '#ffffff'); rect(wx + 25, wy + 6, 1, 1, '#ffffff'); rect(wx + 22, wy + 2, 3, 3, '#f4f0c0'); }
    else if (sid === 'spring') { rect(wx + 5, wy + 15, 4, 3, '#f4b8d0'); rect(wx + 24, wy + 13, 5, 4, '#f4b8d0'); }
    else if (sid === 'autumn') { rect(wx + 5, wy + 15, 4, 3, '#e08a3a'); rect(wx + 24, wy + 13, 5, 4, '#d8a030'); }
    rect(wx + 16, wy, 2, 22, '#d8d0f0'); rect(wx, wy + 10, 34, 2, '#d8d0f0'); if (!eve) rect(wx + 3, wy + 2, 2, 6, '#ffffffa0');
    rect(wx - 4, wy + 22, 42, 3, '#b8aee0');
    if (sid === 'winter') rect(wx - 3, wy + 20, 40, 2, '#ffffff');   // 창틀에 쌓인 눈
    // 문 (찾아온 손님이 서는 곳)
    const dx = OX + 7 * TS + 2, dw = TS - 4;
    rect(dx - 2, yW + 4, dw + 4, OY - yW - 4, '#4a3a6a'); rect(dx, yW + 6, dw, OY - yW - 6, '#7a5a44');
    rect(dx + 2, yW + 9, dw - 4, 9, '#6a4c38'); rect(dx + 2, yW + 21, dw - 4, 11, '#6a4c38'); rect(dx + dw - 4, yW + 21, 2, 2, '#ffe08a');
    // 바닥: 가로 나무판
    const ph = TS / 2;
    for (let r = 0; r < ROWS * 2; r++) {
      const y = OY + r * ph;
      rect(OX, y, RW, ph, r % 2 ? look.floorB : look.floorA); rect(OX, y + ph - 1, RW, 1, look.seam);
      for (let x = OX + (r % 2 ? 10 : 30); x < x1; x += 40) rect(x, y, 1, ph - 1, look.seam);
    }
    rect(OX, OY, RW, 3, '#00000026');   // 벽 그림자
    if (grid) {
      for (let i = 1; i < COLS; i++) rect(OX + i * TS, OY, 1, ROWS * TS, '#ffffff20');
      for (let j = 1; j < ROWS; j++) rect(OX, OY + j * TS, RW, 1, '#ffffff20');
    }
    // 가구와 사람을 깊이(앞쪽 가장자리) 순서로
    const list = [];
    items.forEach(r => { const it = ITEM[r.id]; list.push({ d: it.flat ? -1 : r.y + it.h, f: () => drawItem(r.id, r.st, r.x, r.y) }); });
    (chars || []).forEach(c => list.push(c));
    list.sort((a, b) => a.d - b.d).forEach(o => o.f());
    if (S.slot === 1) rect(OX - 4, yW - 4, RW + 8, y1 - yW + 8, '#1a0e4038');   // 저녁은 조금 어둡게
  }
  function tileAt(mx, my) {
    const x = Math.floor((mx - OX) / TS), y = Math.floor((my - OY) / TS);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  }
  // 사람이 설 칸: 가구(깔개 제외)가 없는 칸 중 앞에 적은 것부터. 되도록 가구 바로 앞(가리게 되는 칸)은 피함
  function freeSpot(prefs, not, items) {
    items = items || S.room;
    const busy = (x, y) => items.some(r => { const o = ITEM[r.id]; return !o.flat && x >= r.x && x < r.x + o.w && y >= r.y && y < r.y + o.h; });
    const ok = p => !busy(p[0], p[1]) && !(not && not[0] === p[0] && not[1] === p[1]);
    return prefs.find(p => ok(p) && !busy(p[0], p[1] - 1)) || prefs.find(ok) || prefs[0];
  }
  function charsHome() {
    const s = freeSpot([[4, 3], [5, 3], [3, 3], [4, 4], [2, 3], [6, 3], [4, 2], [1, 4], [7, 4]]);
    const list = [person(KEY[S.pro], s[0] + .5, s[1] + .8, false)];
    if (S.pendingVisit) list.push(person(KEY[S.pendingVisit], 7.5, .6, false));   // 문 앞의 손님
    return list;
  }

  // ───────── 바깥 장소 (깜짝 외출, 계절 행사) ─────────
  // kind: movie sea park amusement skate fireworks christmas. opt: time(바다), season(공원 나무 색), lanterns(축제 등불)
  const SEASON_LOOK = {
    spring: { grass: '#7ac070', leaf: ['#f4b8d0', '#f8d0e0'], fall: '#f8c8d8' },
    summer: { grass: '#5aa850', leaf: ['#3a8a3a', '#4aa04a'] },
    autumn: { grass: '#b8a050', leaf: ['#e07a30', '#d8a030'], fall: '#e08a3a' },
    winter: { grass: '#e8eef4', leaf: ['#e8eef4', '#ffffff'], fall: '#ffffff' }
  };
  function falling(color, n, X0, Y0, PW, PH) {   // 꽃잎, 낙엽, 눈
    for (let i = 0; i < n; i++) {
      const x = X0 + ((i * 47 + ui.t / 40 + Math.sin(ui.t / 700 + i) * 10) % PW + PW) % PW;
      const y = Y0 + ((i * 29 + ui.t / 30) % PH);
      rect(x, y, 2, 2, color);
    }
  }
  function drawPlace(kind, opt, pro, tgt) {
    opt = opt || {};
    const X0 = 4, Y0 = 2, PW = 188, PH = 114, time = opt.time || 'dusk';
    g.save(); g.beginPath(); g.rect(X0, Y0, PW, PH); g.clip();
    if (kind === 'movie') {
      const fl = Math.round(Math.sin(ui.t / 500) * 8);
      rect(X0, Y0, PW, PH, '#120e24');
      rect(22, 6, 152, 50, '#2a2850'); rect(24, 8, 148, 46, shade('#c8d4f4', fl));
      rect(24, 38, 148, 16, shade('#7a8ac0', fl)); disc(132, 26, 7, '#fff4c0'); rect(40, 32, 30, 6, shade('#9aa8d8', fl));
      rect(X0, 56, PW, 4, '#1c1630');
      const seats = (y, c) => { for (let x = X0 + 6; x < X0 + PW; x += 22) { rect(x, y, 18, 16, c); rect(x + 1, y, 16, 2, shade(c, 25)); } };
      seats(62, '#4a1a2a'); seats(78, '#5a1e30');
      sprite(85, 112, pro, 0, false, 2); sprite(107, 112, tgt, 0, false, 2);
      seats(94, '#6a2236');
    } else if (kind === 'sea') {   // 바다. time: day, dusk, night
      const sky = time === 'day' ? ['#7ab8e8', '#8ac4ec', '#9ad0f0', '#b0dcf4', '#c8e8f8']
        : time === 'night' ? ['#1a1a40', '#222650', '#2a3060', '#3a3a70', '#5a4a80']
        : ['#6a5aa0', '#a070a8', '#e08898', '#f0a888', '#f8c890'];
      sky.forEach((c, i) => rect(X0, Y0 + i * 11, PW, 11, c));
      if (time === 'night') { disc(150, 20, 6, '#f4f0d0'); for (let i = 0; i < 14; i++) rect(X0 + (i * 53) % PW, Y0 + (i * 17) % 40, 1, 1, '#ffffffa0'); }
      else disc(140, time === 'day' ? 22 : 56, 10, time === 'day' ? '#fffae0' : '#fff0b0');
      const seaC = time === 'day' ? '#3a7ac0' : time === 'night' ? '#1a2a50' : '#4a5a98';
      rect(X0, 57, PW, 34, seaC); rect(X0, 57, PW, 1, shade(seaC, 40));
      for (let i = 0; i < 18; i++) {
        const x = X0 + ((i * 37 + ui.t / 60) % PW), y = 60 + (i * 7) % 28;
        rect(x, y, 6, 1, i % 3 ? shade(seaC, 30) : (time === 'day' ? '#ffffff' : '#ffe0b0'));
      }
      const sand = time === 'night' ? '#8a7a7a' : '#e8cc98';
      rect(X0, 91, PW, PH - 89, sand);
      for (let x = X0; x < X0 + PW; x += 4) rect(x, 89 + Math.round(Math.sin(x / 9 + ui.t / 500) * 1.5), 4, 2, '#e8f0ff');
      for (let i = 0; i < 20; i++) rect(X0 + (i * 41) % PW, 96 + (i * 13) % 18, 1, 1, shade(sand, -30));
      sprite(84, 112, pro, 0, false, 2); sprite(106, 112, tgt, 0, false, 2);
    } else if (kind === 'park') {   // 공원: 계절마다 나무 색이 다름. 축제면 저녁 하늘과 등불
      const L = SEASON_LOOK[opt.season] || SEASON_LOOK.spring, fest = opt.lanterns;
      const sky = fest ? ['#2a2460', '#3a2e70', '#5a3a80', '#7a4a88'] : ['#8ac4ec', '#9ad0f0', '#aad8f4', '#bce2f6'];
      sky.forEach((c, i) => rect(X0, Y0 + i * 13, PW, 13, c));
      rect(X0, 54, PW, PH - 52, L.grass);
      rect(X0, 92, PW, 10, opt.season === 'winter' ? '#d0d8e4' : '#d8c8a0');   // 산책길
      [[18, 54], [52, 58], [146, 56], [178, 52]].forEach(([x, y], i) => {
        rect(x - 2, y - 4, 4, 18, '#6a4a30');
        if (opt.season === 'winter') { rect(x - 8, y - 14, 16, 2, '#6a4a30'); rect(x - 6, y - 16, 12, 2, '#ffffff'); }
        else { disc(x, y - 14, 12, L.leaf[i % 2]); disc(x - 7, y - 9, 8, L.leaf[(i + 1) % 2]); disc(x + 7, y - 9, 8, L.leaf[i % 2]); }
      });
      if (fest) {
        rect(X0, 14, PW, 1, '#3a2a20');
        for (let x = X0 + 8; x < X0 + PW; x += 16) { disc(x, 18, 3, ['#ff8a5a', '#ffd04a', '#ff6a8a'][(x / 16 | 0) % 3]); rect(x - 1, 21, 2, 1, '#ffe08a'); }
      }
      if (L.fall) falling(L.fall, 14, X0, Y0, PW, PH);
      sprite(84, 110, pro, 0, false, 0); sprite(106, 110, tgt, 0, false, 0);
    } else if (kind === 'amusement') {   // 놀이공원: 해 질 녘 관람차
      ['#5a4a98', '#8a5aa0', '#c87098', '#f09a88', '#f8c088'].forEach((c, i) => rect(X0, Y0 + i * 12, PW, 12, c));
      const cx = 140, cy = 46, r = 34, a0 = ui.t / 4000;
      g.strokeStyle = '#3a2a5a'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke(); g.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const a = a0 + i * Math.PI / 4, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        g.strokeStyle = '#3a2a5a'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(x, y); g.stroke();
        rect(x - 3, y, 6, 5, ['#ff6a8a', '#ffd04a', '#6ac8ff', '#8aff9a'][i % 4]);
      }
      rect(cx - 2, cy, 4, 62, '#3a2a5a');
      rect(X0, 92, PW, PH - 90, '#5a4a6a');
      for (let x = X0 + 4; x < X0 + PW; x += 10) rect(x, 90, 2, 2, (x / 10 + Math.floor(ui.t / 300)) % 2 ? '#ffe08a' : '#ff8a5a');
      rect(18, 64, 34, 28, '#e8c8d8'); rect(16, 60, 38, 6, '#c84a6a'); rect(33, 52, 4, 8, '#c84a6a');   // 매표소
      sprite(84, 112, pro, 0, false, 0); sprite(106, 112, tgt, 0, false, 0);
    } else if (kind === 'skate') {   // 스케이트장: 눈 오는 날
      rect(X0, Y0, PW, 40, '#b8c8dc'); rect(X0, 42, PW, 14, '#d8e4f0');
      for (let x = X0; x < X0 + PW; x += 22) { rect(x + 8, 30, 3, 14, '#5a4a40'); disc(x + 10, 28, 8, '#e8f0f8'); }
      rect(X0, 56, PW, PH - 54, '#d8f0ff');
      for (let i = 0; i < 6; i++) rect(X0 + i * 34, 70 + (i % 3) * 12, 20, 1, '#b8d8f0');
      rect(X0, 56, PW, 3, '#8a6a50'); for (let x = X0; x < X0 + PW; x += 12) rect(x, 50, 2, 8, '#8a6a50');
      falling('#ffffff', 18, X0, Y0, PW, PH);
      sprite(84, 112, pro, 0, false, 0); sprite(106, 112, tgt, 0, false, 0);
    } else if (kind === 'fireworks') {   // 불꽃놀이: 강가의 밤
      rect(X0, Y0, PW, 80, '#0e1030'); rect(X0, 50, PW, 30, '#16184a');
      for (let k = 0; k < 3; k++) {
        const ph = ((ui.t / 1400) + k * .37) % 1, cx = [50, 112, 160][k], cy = [30, 20, 36][k], rr = 4 + ph * 22;
        const col = ['#ff6a8a', '#ffd04a', '#6ac8ff'][k];
        g.globalAlpha = Math.max(0, 1 - ph);
        for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; rect(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2, 2, col); }
        g.globalAlpha = 1;
      }
      rect(X0, 80, PW, 16, '#141e44');
      for (let i = 0; i < 12; i++) rect(X0 + ((i * 31 + ui.t / 80) % PW), 82 + (i * 5) % 12, 5, 1, ['#ff6a8a', '#ffd04a', '#6ac8ff'][i % 3]);
      rect(X0, 96, PW, PH - 94, '#2a2838');
      sprite(84, 114, pro, 0, false, 2); sprite(106, 114, tgt, 0, false, 2);
    } else if (kind === 'christmas') {   // 크리스마스 거리
      rect(X0, Y0, PW, PH, '#141838');
      [[X0, 30, 40], [44, 20, 36], [150, 26, 42]].forEach(([x, y, w]) => {
        rect(x, y, w, 70, '#22264a');
        for (let i = 0; i < 6; i++) rect(x + 5 + (i % 3) * 12, y + 8 + Math.floor(i / 3) * 16, 6, 8, i % 2 ? '#f4d88a' : '#3a3a6a');
      });
      for (let i = 0; i < 5; i++) { const w = 12 + i * 9; rect(110 - w / 2, 28 + i * 11, w, 12, i % 2 ? '#2a6a3a' : '#327a42'); }
      rect(107, 83, 6, 10, '#5a3a2a'); disc(110, 24, 4, '#ffe08a');
      for (let i = 0; i < 14; i++) {
        const lx = 110 + ((i * 13) % 40) - 20, ly = 36 + (i * 7) % 44;
        if (Math.abs(lx - 110) < 4 + (ly - 28) * .45) rect(lx, ly, 2, 2, (i + Math.floor(ui.t / 400)) % 3 ? '#ff6a6a' : '#ffe08a');
      }
      rect(X0, 92, PW, PH - 90, '#e8eef8');
      falling('#ffffff', 20, X0, Y0, PW, PH);
      sprite(84, 112, pro, 0, false, 0); sprite(136, 112, tgt, 0, false, 0);
    }
    g.restore();
    rect(X0 - 1, Y0 - 1, PW + 2, 1, '#2e2660'); rect(X0 - 1, Y0 + PH, PW + 2, 1, '#2e2660');
  }

  // ───────── 화면 ─────────
  function bg() { g.fillStyle = '#1a1640'; g.fillRect(0, 0, W, H); }
  function stars() {
    g.fillStyle = '#ffffff30';
    for (let i = 0; i < 30; i++) g.fillRect((i * 97) % W, (i * 53) % 90, 1, 1);
  }

  function drawTitle() {
    bg(); stars();
    text('KEY:VERSE', W / 2, 40, '#ffe08a', 'center', BIG);
    text('만난 키와 함께 지내는 시간', W / 2, 68, '#cfc8f0', 'center');
    const sv = loadSave();
    let y = 100;
    if (sv && sv.phase !== 'ending') { button(100, y, 120, 20, '이어하기 (' + sv.day + '일차)', () => { S = sv; ui.screen = 'home'; ui.panel = 'main'; }); y += 26; }
    button(100, y, 120, 20, '새로 하기', () => { ui.screen = 'pick'; });
    if (window.Sfx) button(250, 6, 64, 14, '소리: ' + (window.Sfx.on ? '켬' : '끔'), () => { window.Sfx.toggle(); }, { on: window.Sfx.on, sfx: false });
    text('시제품 · 키메이커 도감을 읽어 주인공을 고릅니다', W / 2, 166, '#8a84b8', 'center');
  }

  function drawPick() {
    bg();
    const dex = dexIds();
    const open = id => ui.allOpen || dex.includes(id);
    text('누구로 지낼까요?', 10, 6, '#ffe08a');
    text('키메이커 도감 ' + dex.length + ' / ' + D.keys.length, 310, 6, '#cfc8f0', 'right');
    if (!dex.length) text('도감이 비었습니다. 시험용을 켜서 고르세요.', 10, 18, '#e0a0a0');
    const cw = 102, ch = 14;
    D.keys.forEach((k, i) => {
      const x = 6 + (i % 3) * (cw + 4), y = 30 + Math.floor(i / 3) * (ch + 2);
      const o = open(k.id);
      button(x, y, cw, ch, o ? k.name : '???', () => { newGame(k.id); ui.screen = 'home'; ui.panel = 'main'; save(); }, { off: !o, left: true });
      if (o) { g.fillStyle = k.color; g.fillRect(x + cw - 8, y + 3, 5, 8); }
    });
    button(6, 164, 110, 14, ui.allOpen ? '시험용 전체 열기: 켬' : '시험용 전체 열기: 끔', () => { ui.allOpen = !ui.allOpen; }, { on: ui.allOpen });
    button(244, 164, 70, 14, '뒤로', () => { ui.screen = 'title'; });
  }

  // 위: 해/달 그림, 계절과 날짜, 코인. 아래: 주인공 이름
  function statusBar() {
    if (S.slot === 1) { disc(208, 13, 4, '#f4f0c0'); disc(210, 11, 3.5, '#1a1640'); }
    else { disc(208, 13, 3.5, '#ffd04a'); for (let i = 0; i < 4; i++) rect(208 + [5, -6, 0, 0][i], 13 + [0, 0, 5, -6][i] - .5, 1, 1, '#ffd04a'); }
    text(season().name + ' ' + dayIn() + '일 ' + D.slots[S.slot], 216, 8, '#ffe08a');
    text(S.coins + '', 314, 8, '#ffe08a', 'right');
    text(KEY[S.pro].name, 204, 20, '#cfc8f0');
  }
  // 호감도 막대 한 줄. 다음 특별한 장면이 열렸으면 ★
  function affRow(t, y) {
    text(KEY[t].name.replace(' 키', ''), 204, y, '#cfc8f0');
    const done = S.evDone[t] || 0, ready = D.targets[t].events && D.targets[t].events[done] && S.aff[t] >= D.eventAt[done];
    if (ready) text('★', 250, y, '#ffe08a');
    g.fillStyle = '#00000060'; g.fillRect(258, y + 3, 54, 4);
    g.fillStyle = KEY[t].color; g.fillRect(258, y + 3, Math.round(54 * S.aff[t] / 100), 4);
  }
  function msgBox(lines) {
    box(4, 150, 192, 26);
    lines.slice(0, 2).forEach((l, i) => text(l, 10, 154 + i * 11, '#fff'));
  }

  function drawHome() {
    bg(); drawRoom(charsHome()); statusBar();
    if (S.pendingVisit) {   // 초인종: 맞이할지 돌려보낼지
      const t = S.pendingVisit, k = KEY[t];
      cue('visit' + S.day + t, 'bell');
      text('딩동!', 204, 40, '#ffe08a');
      text(k.name, 204, 54, '#fff');
      text('찾아왔어요.', 204, 66, '#cfc8f0');
      button(200, 86, 116, 20, '맞이하기', () => startTalk(t, 'visit'));
      button(200, 110, 116, 20, '돌려보내기', () => {
        S.aff[t] = Math.max(0, S.aff[t] - 1); (S.last = S.last || {})[t] = S.day;
        S.msg = k.name + '을(를) 돌려보냈다. 호감도 -1'; S.pendingVisit = null; save();
      }, { sfx: 'down' });
      msgBox(['방 분위기가 마음에 들어서 온 것 같다.']);
      return;
    }
    if (S.pendingOut) {   // 깜짝 외출 연락
      const o = S.pendingOut, k = KEY[o.tid], P = D.places[o.place];
      cue('out' + S.day + o.tid, 'phone');
      text('띠링!', 204, 40, '#ffe08a');
      text(k.name, 204, 54, '#fff');
      text(P.ask + ' 가자고 해요.', 204, 66, '#cfc8f0');
      button(200, 86, 116, 20, '같이 가기', () => startTalk(o.tid, 'out', o.place), { right: '하루', sfx: 'go' });
      button(200, 110, 116, 20, '다음에', () => { S.msg = k.name + '에게 다음에 가자고 답했다.'; S.pendingOut = null; save(); });
      msgBox(['휴대폰에 메시지가 왔다.']);
      return;
    }
    if (S.pendingFest) {   // 계절 행사 날: 누구와 갈지
      const f = festById(S.pendingFest), asked = S.festAsked || [];
      cue('fest' + S.day, 'go');
      text('오늘은 ' + f.name + '!', 204, 34, '#ffe08a');
      targets().forEach((t, i) => {
        const y = 48 + i * 17;
        button(200, y, 116, 15, KEY[t].name, () => {
          if (S.aff[t] >= D.festMinAff) startTalk(t, 'fest', f.id);
          else { (S.festAsked = asked).push(t); S.msg = KEY[t].name + '은(는) 선약이 있다고 했다.'; sfx('down'); save(); }
        }, { left: true, off: asked.includes(t), sfx: false });
      });
      button(200, 160, 116, 14, '이번엔 안 가기', () => { S.pendingFest = null; S.msg = '축제 소리가 멀리서 들린다.'; save(); });
      msgBox(wrap(S.msg && asked.length ? S.msg : '누구와 같이 갈까요? 하루를 씁니다.', 180));
      return;
    }
    let hint = null;   // 잠깐 보여 줄 안내 (메시지를 바꾸지 않음)
    if (ui.panel === 'invite' || ui.panel === 'goto') {
      const go = ui.panel === 'goto';
      text(go ? '누구네 집에 갈까요?' : '누구를 부를까요?', 204, 34, '#fff');
      targets().forEach((t, i) => {
        const y = 48 + i * 18, a = S.aff[t], night = !canMeet(t);
        button(200, y, 116, 16, KEY[t].name, () => startTalk(t, go ? 'goto' : 'invite'), { left: true, sfx: go ? 'go' : 'bell', off: night, right: night ? '밤에만' : '' });
        if (night && hit({ x: 200, y, w: 116, h: 16 }, ui.mouse.x, ui.mouse.y)) hint = KEY[t].name + '은(는) ' + D.targets[t].nightOnly + ' 만날 수 있다.';
        if (S.known[t] && !night) KEY[t].abil.forEach((s, j) => styleChip(302 - j * 7, y + 3, s));   // 놀러 가서 본 취향
        g.fillStyle = '#00000060'; g.fillRect(205, y + 13, 106, 2);
        g.fillStyle = KEY[t].color; g.fillRect(205, y + 13, Math.round(106 * a / 100), 2);
      });
      button(200, 160, 116, 14, '뒤로', () => { ui.panel = 'main'; });
    } else {
      button(200, 32, 116, 14, '방 꾸미기', () => { ui.screen = 'decor'; ui.sel = null; });
      button(200, 48, 116, 14, '상점', () => { ui.screen = 'shop'; });
      button(200, 64, 116, 14, '일하기', () => doWork(), { right: '+' + D.workCoins[S.slot], sfx: 'coin' });
      button(200, 80, 116, 14, '초대하기', () => { ui.panel = 'invite'; });
      button(200, 96, 116, 14, '놀러 가기', () => { ui.panel = 'goto'; });
      targets().forEach((t, i) => affRow(t, 114 + i * 11));
    }
    msgBox(wrap(hint || S.msg || '', 180));
  }

  function doWork() {
    const w = D.workCoins[S.slot];
    S.coins += w;
    S.msg = (S.slot ? '밤늦게까지 일했다. ' : '낮에 일했다. ') + w + ' 코인을 벌었다.';
    spendSlot();
  }

  // ───────── 방 꾸미기, 상점 ─────────
  // 스타일 고르는 칸 6개
  function styleTabs(y) {
    D.styleOrder.forEach((s, i) => {
      const x = 200 + i * 19, b = { x, y, w: 18, h: 12, fn: () => { ui.style = s; }, off: false, sfx: 'tab' };
      ui.buttons.push(b);
      rect(x, y, 18, 12, STY[s].color); rect(x + 7, y + 4, 4, 4, STY[s].acc);
      g.strokeStyle = ui.style === s ? '#ffe08a' : '#00000090'; g.lineWidth = 1; g.strokeRect(x + .5, y + .5, 17, 11);
    });
  }
  function drawDecor() {
    bg(); drawRoom(charsHome(), true); statusBar();
    const m = ui.mouse, t = tileAt(m.x, m.y);
    if (ui.sel && t) {
      const it = ITEM[ui.sel.id], ok = fits(ui.sel.id, t.x, t.y), [px, py] = fp(t.x, t.y);
      const w = Math.min(it.w, COLS - t.x) * TS, h = Math.min(it.h, ROWS - t.y) * TS;
      rect(px, py, w, h, ok ? '#7aff9a50' : '#ff5a5a50');
      g.strokeStyle = ok ? '#7aff9a' : '#ff5a5a'; g.lineWidth = 1; g.strokeRect(px + .5, py + .5, w - 1, h - 1);
      if (ok) drawItem(ui.sel.id, ui.sel.st, t.x, t.y, .75);
    } else if (!ui.sel) {
      const r = pickAt(m.x, m.y);
      if (r) { const b = itemBox(r); g.strokeStyle = '#ffe08a'; g.lineWidth = 1; g.strokeRect(b.x + .5, b.y + .5, b.w - 1, b.h - 1); }
    }
    styleTabs(32);
    let y = 47;
    D.items.forEach(it => {
      const r = remaining(it.id, ui.style), on = ui.sel && ui.sel.id === it.id && ui.sel.st === ui.style;
      button(200, y, 116, 11, it.name, () => { ui.sel = on ? null : { id: it.id, st: ui.style }; }, { left: true, off: r <= 0, on, right: r > 0 ? '×' + r : '' });
      y += 12;
    });
    button(200, 162, 116, 14, '완료', () => { ui.screen = 'home'; ui.sel = null; save(); });
    const hint = ui.sel ? STY[ui.sel.st].name + ' ' + ITEM[ui.sel.id].name + ': 바닥을 눌러 놓으세요.' : '가구를 고른 뒤 바닥을 누르세요. 놓인 가구를 누르면 집어 듭니다.';
    msgBox([wrap(hint, 180)[0], moodLine()]);
    if (ui.toast && ui.t < ui.toast.until) text(ui.toast.s, 8, 138, '#ffb0b0');
  }
  // 누른 곳에 보이는 가구: 앞에 있는 것부터, 깔개는 마지막에
  function pickAt(x, y) {
    const order = S.room.slice().sort((a, b) => (b.y + ITEM[b.id].h) - (a.y + ITEM[a.id].h));
    return order.find(r => !ITEM[r.id].flat && hit(itemBox(r), x, y)) || order.find(r => ITEM[r.id].flat && hit(itemBox(r), x, y)) || null;
  }
  function floorClick(x, y) {
    const t = tileAt(x, y);
    if (ui.sel) {
      if (!t) return;
      if (fits(ui.sel.id, t.x, t.y)) {
        S.room.push({ id: ui.sel.id, st: ui.sel.st, x: t.x, y: t.y });
        if (remaining(ui.sel.id, ui.sel.st) <= 0) ui.sel = null;
        save(); sfx('place');
      } else { toast('거기에는 놓을 수 없어요.'); sfx('no'); }
    } else {
      const pick = pickAt(x, y);
      if (pick) { S.room.splice(S.room.indexOf(pick), 1); ui.sel = { id: pick.id, st: pick.st }; ui.style = pick.st; save(); sfx('pickup'); }
    }
  }

  function drawShop() {
    bg(); drawRoom(charsHome()); statusBar();
    styleTabs(32);
    let y = 47;
    D.items.forEach(it => {
      const k = okey(it.id, ui.style), own = S.owned[k] || 0;
      button(200, y, 116, 11, it.name, () => {
        if (S.coins < it.price) { toast('코인이 모자라요.'); sfx('no'); return; }
        S.coins -= it.price; S.owned[k] = own + 1; save(); sfx('coin');
        toast(STY[ui.style].name + ' ' + it.name + ' 구입!');
      }, { left: true, off: S.coins < it.price, right: it.price + (own ? '·' + own : ''), sfx: false });
      y += 12;
    });
    button(200, 162, 116, 14, '닫기', () => { ui.screen = 'home'; });
    const st = STY[ui.style];
    const l2 = ui.toast && ui.t < ui.toast.until ? ui.toast.s : '놓으면 ' + D.abilities[ui.style] + ' 분위기가 쌓여요.';
    msgBox([st.name + ' 가구 · 가격·가진 수', l2]);
  }

  // ───────── 대화 ─────────
  // mode: invite(내가 부름), visit(찾아옴), goto(친구 집), out(깜짝 외출), fest(계절 행사)
  // 집에서 만날 때는 호감도가 eventAt 에 닿았으면 특별한 장면, 아니면 정해진 장면 차례로, 다 보면 평범한 만남
  function pickCasual() {
    let i = Math.floor(Math.random() * D.casual.length);
    if (D.casual.length > 1 && i === S.lastCasual) i = (i + 1) % D.casual.length;
    S.lastCasual = i;
    return D.casual[i];
  }
  // 외출·행사 장면의 배경: [장소 종류, 옵션]
  function placeLook(mode, place, scene) {
    if (mode === 'out') return [place, { time: scene.time, season: season().id }];
    return { blossom: ['park', { season: 'spring', lanterns: true }], maple: ['park', { season: 'autumn', lanterns: true }],
      fireworks: ['fireworks', {}], christmas: ['christmas', {}] }[place] || ['park', { season: season().id }];
  }
  function startTalk(tid, mode, place) {
    const T = D.targets[tid], name = KEY[tid].name, home = mode === 'invite' || mode === 'visit';
    let scene, ev = false, lines = [];
    if (mode === 'out') scene = T.outings[place];
    else if (mode === 'fest') scene = T.fests[place];
    else {
      const done = S.evDone[tid] || 0, e = T.events && T.events[done];
      if (e && S.aff[tid] >= D.eventAt[done]) { scene = e; ev = true; }
      else scene = T.scenes[S.visits[tid] || 0] || pickCasual();
    }
    if (mode === 'visit') lines.push(['n', '딩동! 문을 열자 ' + name + '의 모습이 보였다. 방이 궁금해서 찾아왔다고 한다.']);
    else if (mode === 'invite') lines.push(['n', '초인종이 울렸다. 문 앞에 ' + name + '의 모습이 보인다.']);
    else if (mode === 'goto') lines.push(['n', name + '의 집에 놀러 갔다.'], ['t', T.homeLine]);
    else if (mode === 'fest') lines.push(['n', festById(place).name + '. ' + name + '와(과) 함께 왔다.']);
    else lines.push(['n', name + '와(과) ' + D.places[place].name + '에 왔다.']);
    const lp = likedPresent(tid);
    if (home && lp.length && !ev) lines.push(['t', T.likeLines[lp[0]]]);
    scene.lines.forEach(l => lines.push(l));
    ui.talk = { tid, scene, lines, i: 0, stage: 'lines', reply: '', mode, place, ev, bonus: home ? talkBonus(tid) : 0 };
    S.pendingVisit = null; S.pendingOut = null; S.pendingFest = null;
    ui.screen = 'talk';
  }
  function choose(c) {
    const tk = ui.talk, name = KEY[tk.tid].name;
    let a = c.a + (c.need ? D.gatedBonus : 0);
    if (c.a > 0) a += tk.bonus;
    S.aff[tk.tid] = Math.max(0, Math.min(100, S.aff[tk.tid] + a));
    if (tk.mode === 'out') (S.outs[tk.tid] = S.outs[tk.tid] || []).push(season().id + ':' + tk.place);
    else if (tk.ev) S.evDone[tk.tid] = (S.evDone[tk.tid] || 0) + 1;
    else if (tk.mode !== 'fest') S.visits[tk.tid] = (S.visits[tk.tid] || 0) + 1;
    (S.last = S.last || {})[tk.tid] = S.day;
    tk.reply = c.r; tk.delta = a; tk.stage = 'reply';
    sfx(a >= 8 ? 'upBig' : a > 0 ? 'up' : 'down');
    ui.floats.push({ s: (a > 0 ? '+' : '') + a, t: ui.t });
    const d = ' 호감도 ' + (a > 0 ? '+' : '') + a;
    if (tk.mode === 'out') S.msg = name + '와(과) ' + D.places[tk.place].name + '에 다녀왔다.' + d;
    else if (tk.mode === 'fest') S.msg = name + '와(과) ' + festById(tk.place).name + '에 다녀왔다.' + d;
    else if (tk.mode === 'goto') {
      S.known[tk.tid] = true;
      S.msg = name + '의 방은 ' + KEY[tk.tid].abil.map(s => STY[s].name).join(', ') + ' 가구로 가득했다.' + d;
    } else S.msg = name + '와(과) 시간을 보냈다.' + d;
  }
  function drawTalk() {
    const tk = ui.talk, key = KEY[tk.tid], T = D.targets[tk.tid];
    bg();
    let fx, fy;
    if (tk.mode === 'out' || tk.mode === 'fest') {
      const [kind, opt] = placeLook(tk.mode, tk.place, tk.scene);
      drawPlace(kind, opt, KEY[S.pro], key);
      fx = kind === 'christmas' ? 136 : 106; fy = 112;
    } else {
      const items = tk.mode === 'goto' ? T.room.items : S.room, look = tk.mode === 'goto' ? T.room : null;
      const ps = freeSpot([[3, 2], [3, 3], [2, 2], [2, 3], [4, 3], [1, 2]], null, items);
      const ts = freeSpot([[5, 2], [5, 3], [6, 2], [6, 3], [4, 2], [7, 2]], ps, items);
      [fx, fy] = fp(ts[0] + .5, ts[1] + .8);
      drawRoom([person(KEY[S.pro], ps[0] + .5, ps[1] + .8, false), person(key, ts[0] + .5, ts[1] + .8, true)], false, look, items);
    }
    statusBar();
    text(key.name, 204, 36, '#fff');
    g.fillStyle = '#00000060'; g.fillRect(204, 50, 106, 5);
    g.fillStyle = key.color; g.fillRect(204, 50, Math.round(106 * S.aff[tk.tid] / 100), 5);
    text('호감도 ' + S.aff[tk.tid] + ' · ' + levelOf(S.aff[tk.tid]).name, 204, 60, '#cfc8f0');
    const where = tk.mode === 'out' ? D.places[tk.place].name : tk.mode === 'fest' ? festById(tk.place).name
      : tk.mode === 'goto' ? key.name.replace(' 키', '') + '의 방' : tk.bonus ? '방 분위기 보너스 +' + tk.bonus : '';
    if (where) text(where, 204, 74, '#8a84b8');
    if (tk.ev) text('★ ' + tk.scene.title, 204, 88, '#ffe08a');
    ui.floats = ui.floats.filter(f => ui.t - f.t < 1500);
    ui.floats.forEach(f => text(f.s, fx, fy - CH - 11 - (ui.t - f.t) / 40, f.s[0] === '-' ? '#ff9a9a' : '#ffe08a', 'center'));
    box(4, 118, 312, 58);
    const next = () => { ui.buttons.push({ x: 0, y: 0, w: W, h: H, fn: advance, off: false, sfx: 'next' }); };
    if (tk.stage === 'lines') {
      const l = tk.lines[tk.i], who = l[0] === 't' ? key.name : l[0] === 'p' ? KEY[S.pro].name : '';
      if (who) text(who, 10, 123, '#ffe08a');
      wrap(l[1], 296).slice(0, 3).forEach((s, i) => text(s, 10, 136 + i * 12, '#fff'));
      text('▼', 306, 164, '#ffe08a', 'right');
      next();
    } else if (tk.stage === 'choice') {
      tk.scene.choices.forEach((c, i) => {
        const y = 122 + i * 17;
        const locked = c.need && !abilities().includes(c.need);
        const label = c.need ? '[' + D.abilities[c.need] + '] ' + (locked ? '???' : c.t) : c.t;
        button(8, y, 304, 15, label, () => choose(c), { off: locked, left: true, sfx: false });
      });
    } else {
      text(key.name, 10, 123, '#ffe08a');
      wrap(tk.reply, 296).slice(0, 3).forEach((s, i) => text(s, 10, 136 + i * 12, '#fff'));
      text('▼', 306, 164, '#ffe08a', 'right');
      next();
    }
  }
  function advance() {
    const tk = ui.talk;
    if (tk.stage === 'lines') { tk.i++; if (tk.i >= tk.lines.length) tk.stage = 'choice'; }
    else if (tk.stage === 'reply') {
      ui.talk = null;
      // 찾아온 손님과 보낸 시간은 행동을 쓰지 않음. 외출과 행사는 하루, 나머지는 행동 하나(낮 또는 저녁)
      if (tk.mode === 'visit') { ui.screen = 'home'; ui.panel = 'main'; save(); }
      else if (tk.mode === 'out' || tk.mode === 'fest') endDay();
      else spendSlot();
    }
  }

  // ───────── 엔딩 ─────────
  function drawEnding() {
    bg(); stars();
    const ts = targets().slice().sort((a, b) => S.aff[b] - S.aff[a]);
    const best = ts[0], lv = levelOf(S.aff[best]), key = KEY[best];
    cue('ending' + S.pro + best, 'ending');
    text('1년이 지났다', W / 2, 8, '#cfc8f0', 'center');
    text(lv.name, W / 2, 24, '#ffe08a', 'center', BIG);
    sprite(130, 96, KEY[S.pro], 1, false); sprite(190, 96, key, 1, true);
    text(KEY[S.pro].name + ' · ' + key.name, W / 2, 100, '#fff', 'center');
    wrap(D.targets[best].endings[lv.id], 280).slice(0, 3).forEach((s, i) => text(s, W / 2, 114 + i * 12, '#fff', 'center'));
    ts.slice(1, 3).forEach((t, i) => text(KEY[t].name + ' ' + S.aff[t] + ' (' + levelOf(S.aff[t]).name + ')', W / 2, 152 + i * 11, '#8a84b8', 'center'));
    button(236, 160, 78, 16, '처음으로', () => { S = null; ui.screen = 'title'; try { localStorage.removeItem(SAVE_KEY); } catch (e) {} });
  }

  // ───────── 입력과 반복 ─────────
  function toPoint(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  function onDown(e) {
    const p = toPoint(e); ui.mouse = p;
    for (let i = ui.buttons.length - 1; i >= 0; i--) {
      const b = ui.buttons[i];
      if (hit(b, p.x, p.y)) {
        if (b.off) sfx('no');
        else { if (b.sfx) sfx(b.sfx); b.fn(); }
        return;
      }
    }
    if (ui.screen === 'decor') floorClick(p.x, p.y);
  }
  function frame(now) {
    ui.t = now; ui.buttons = [];
    g.imageSmoothingEnabled = false;
    if (ui.screen === 'title') drawTitle();
    else if (ui.screen === 'pick') drawPick();
    else if (!S) ui.screen = 'title';
    else if (ui.screen === 'home') drawHome();
    else if (ui.screen === 'decor') drawDecor();
    else if (ui.screen === 'shop') drawShop();
    else if (ui.screen === 'talk') drawTalk();
    else if (ui.screen === 'ending') drawEnding();
    requestAnimationFrame(frame);
  }
  function fit() {
    const s = Math.max(1, Math.floor(Math.min(innerWidth / W, innerHeight / H)));
    cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
  }

  // 화면 찍기용 바로가기: index.html?shot=home 등 (저장하지 않음)
  // home decor shop talk2 visit phone goto movie sea ending pick
  function shot(name) {
    ui.noSave = true;
    const q = new URLSearchParams(location.search);
    newGame(q.get('pro') || 'gasoline');
    S.day = 5; S.coins = 80;
    const add = (id, st, x, y) => { S.owned[okey(id, st)] = (S.owned[okey(id, st)] || 0) + 1; if (x != null) S.room.push({ id, st, x, y }); };
    add('sofa', 'cute', 0, 1); add('shelf', 'myst', 4, 0); add('lamp', 'perf', 5, 0); add('lp', 'scary', 1, 4);
    add('flower', 'humor', 8, 0); add('speaker', 'perf', 8, 3); add('mirror', 'myst', 7, 4); add('flower', 'cute');
    const t0 = targets()[0];
    S.aff[t0] = 42;
    ui.screen = name;
    if (name === 'pick') { S = null; ui.allOpen = true; }
    if (name === 'talk') startTalk(t0, 'invite');
    if (name === 'talk2') { startTalk(t0, 'invite'); ui.talk.stage = 'choice'; }
    if (name === 'decor') { ui.sel = { id: 'flower', st: 'cute' }; ui.style = 'cute'; }
    if (name === 'shop') ui.style = 'myst';
    if (name === 'visit') { S.slot = 1; S.pendingVisit = t0; ui.screen = 'home'; }
    if (name === 'phone') { S.pendingOut = { tid: t0, place: 'sea' }; ui.screen = 'home'; }
    if (name === 'goto') { startTalk(q.get('t') || t0, 'goto'); ui.talk.i = 1; }
    if (name === 'evening') { S.slot = 1; ui.screen = 'home'; }
    if (name === 'invite') { ui.screen = 'home'; ui.panel = 'invite'; ui.mouse = { x: 250, y: 90 }; }
    if (name === 'event') { S.aff[t0] = 35; startTalk(t0, 'invite'); ui.talk.i = 1; }
    // 외출과 행사: 그 계절의 날로 옮겨서 보여 줌
    const dayOf = { park: 5, sea: 26, amusement: 47, skate: 68, movie: 5, blossom: 14, fireworks: 35, maple: 56, christmas: 84 };
    if (D.places[name]) { S.day = dayOf[name]; startTalk(q.get('t') || t0, 'out', name); ui.talk.i = 1; }
    if (festById(name)) { S.day = dayOf[name]; startTalk(q.get('t') || t0, 'fest', name); ui.talk.i = 1; }
    if (name === 'fest') { S.day = 14; S.pendingFest = 'blossom'; ui.screen = 'home'; }
    if (name === 'ending') { S.aff[t0] = 63; S.aff[targets()[1]] = 30; }
  }

  window.KV = {
    // 개발용: 아무렇게나 골라 한 판을 끝까지 돌려 보고 숫자를 돌려줌 (저장하지 않음). 화면은 그리지 않음
    sim(runs, pro) {
      const res = [];
      for (let r = 0; r < (runs || 1); r++) {
        ui.noSave = true; newGame(pro || 'gasoline'); ui.screen = 'home';
        const n = { talks: 0, lines: 0, works: 0, events: 0, outs: 0, fests: 0, casual: 0, visits: 0 };
        let guard = 0;
        while (S.phase !== 'ending' && guard++ < 3000) {
          if (S.pendingVisit) { startTalk(S.pendingVisit, 'visit'); n.visits++; }
          else if (S.pendingOut) startTalk(S.pendingOut.tid, 'out', S.pendingOut.place);
          else if (S.pendingFest) {
            const t = targets().slice().sort((a, b) => S.aff[b] - S.aff[a])[0];
            if (S.aff[t] >= D.festMinAff) startTalk(t, 'fest', S.pendingFest); else S.pendingFest = null;
          } else {
            const x = Math.random();
            if (x < .3) { doWork(); n.works++; continue; }
            const ts = targets().filter(canMeet), t = ts[Math.floor(Math.random() * ts.length)];
            startTalk(t, x < .75 ? 'invite' : 'goto');
          }
          if (ui.screen !== 'talk') continue;
          const tk = ui.talk;
          n.talks++; n.lines += tk.lines.length + 2;
          if (tk.ev) n.events++; if (tk.mode === 'out') n.outs++; if (tk.mode === 'fest') n.fests++;
          if (D.casual.includes(tk.scene)) n.casual++;
          tk.stage = 'choice';
          const ok = tk.scene.choices.filter(c => !c.need || abilities().includes(c.need));
          choose(ok[Math.floor(Math.random() * ok.length)]); advance();
        }
        n.day = S.day; n.ended = S.phase === 'ending'; n.aff = Object.assign({}, S.aff);
        res.push(n);
      }
      return res;
    },
    init(canvas) {
      cv = canvas; g = cv.getContext('2d');
      cv.addEventListener('pointerdown', onDown);
      cv.addEventListener('pointermove', e => { ui.mouse = toPoint(e); cv.style.cursor = ui.buttons.some(b => !b.off && hit(b, ui.mouse.x, ui.mouse.y)) ? 'pointer' : 'default'; });
      addEventListener('resize', fit); fit();
      const s = new URLSearchParams(location.search).get('shot');
      if (s) shot(s);
      requestAnimationFrame(frame);
    }
  };
})();
