// KEY:VERSE 시제품 화면과 규칙 (320 x 180 캔버스, 누르기만 씀)
// 2026-12-17 밤: UI 다듬기(창·버튼·아이콘, 대사 초상화·타자 효과, 날짜 카드, 화면 전환, 저녁 조명, 가구 그림 목록)
// 이전 판: ..\KEYVERSE_프로토_백업_12-17_야간전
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
  const EV = D.ev || null;   // events.js: 날씨, 아침 사건, 문자, 생일, 겹친 약속, 계절 편지, 고양이. 파일이 없으면 모두 꺼짐
  const TYPE_MS = 28;        // 대사 한 글자가 찍히는 시간(ms)
  const PAL = { ink: '#0b0820', gold: '#ffe08a', sub: '#cfc8f0', dim: '#8a84b8', line: '#3e3488' };

  let cv, g, S = null;
  const ui = { screen: 'title', mouse: { x: -1, y: -1 }, buttons: [], t: 0, toast: null, floats: [],
    sel: null, style: 'cute', talk: null, panel: 'main', allOpen: true /* 시험 기간 기본 켬. 정식판은 false */, noSave: false,
    down: false, press: null, prev: null, fade: -1e9, card: null, cardHold: false, banner: null, seenDay: null, seenSlot: null,
    pickSel: null, hoverItem: null, letter: null, fast: false };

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
    // 추가 사건 이전 저장
    s.notices = s.notices || []; s.bday = s.bday || {}; s.catSeen = s.catSeen || {}; s.cat = s.cat || 0;
    return s;
  }
  function readDex() {
    try { const o = JSON.parse(localStorage.getItem(DEX_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; }
    catch (e) { return {}; }
  }
  function dexIds() { const d = readDex(); return D.keys.filter(k => d[k.id]).map(k => k.id); }

  // ───────── 작은 도구 ─────────
  const rnd = n => Math.floor(Math.random() * n);
  const clamp = v => Math.max(0, Math.min(100, v));
  const sign = a => (a > 0 ? '+' : '') + a;
  const short = id => KEY[id].name.replace(' 키', '');
  // 받침에 따라 조사 고르기: josa('천사 키', '과/와') → '천사 키와'
  function josa(w, pair) {
    const [a, b] = pair.split('/'), c = w.charCodeAt(w.length - 1);
    const bat = c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0;
    return w + (bat ? a : b);
  }

  // ───────── 규칙 ─────────
  function newGame(pro) {
    S = { v: 4, pro, day: 1, slot: 0, coins: D.startCoins, aff: {}, visits: {}, outs: {}, known: {}, evDone: {},
      owned: Object.assign({}, D.startOwned), room: D.startRoom.map(r => Object.assign({}, r)), phase: 'home',
      notices: [], bday: {}, catSeen: {}, cat: 0, pet: false,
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
  // 방 분위기: 스타일마다 놓인 가구의 점수 합. 고양이는 '귀여운' +2
  function mood() {
    const m = {}; D.styleOrder.forEach(s => { m[s] = 0; });
    S.room.forEach(r => { m[r.st] += ITEM[r.id].pt; });
    if (S.pet) m.cute += 2;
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
  function priceOf(it) { return EV && S.sale === S.day ? Math.round(it.price * EV.salePct) : it.price; }
  // ───────── 달력: 계절 4개 x 21일, 하루는 낮과 저녁 ─────────
  function seasonIdx(day) { return Math.min(D.seasons.length - 1, Math.floor(((day || S.day) - 1) / D.seasonDays)); }
  function season() { return D.seasons[seasonIdx()]; }
  function dayIn(day) { return ((day || S.day) - 1) % D.seasonDays + 1; }
  function festOn(day) { const s = D.seasons[seasonIdx(day)]; return s.fest && s.fest.day === dayIn(day) ? s.fest : null; }
  function festToday() { return festOn(S.day); }
  function festById(id) { const s = D.seasons.find(x => x.fest && x.fest.id === id); return s && s.fest; }
  function nextFest() {
    for (let d = S.day; d <= D.days; d++) { const f = festOn(d); if (f) return { f, n: d - S.day }; }
    return null;
  }
  // 날씨: 날마다 정해져 있음(다시 해도 같음). 축제 날은 맑음
  function weather(day) {
    if (!EV) return 'clear';
    day = day || S.day;
    if (festOn(day)) return 'clear';
    const h = Math.abs(Math.sin(day * 12.9898 + 4.1) * 43758.5453) % 1;
    if (D.seasons[seasonIdx(day)].id === 'winter') return h < EV.snow ? 'snow' : 'clear';
    return h < EV.rain ? 'rain' : 'clear';
  }
  function bdayOn(day) { return EV ? targets().find(t => EV.birthdays[t] === day) || null : null; }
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
    S.pendingVisit = null; S.pendingOut = null; S.pendingFest = null; S.festAsked = []; S.notices = [];
    if (S.day > D.days) { S.phase = 'ending'; ui.screen = 'ending'; save(); return; }
    ui.screen = 'home';
    if ((S.day - 1) % D.missDays === 0) {   // 일주일마다 그리움
      const last = S.last || {};
      targets().forEach(t => {
        const gap = S.day - (last[t] == null ? 1 : last[t]);
        if (gap > D.missDays && S.aff[t] > D.startAffinity) S.aff[t] = Math.max(D.startAffinity, S.aff[t] - D.missLoss);
      });
    }
    const newSeason = seasonIdx() !== before;
    if (newSeason) S.msg = josa(season().name, '이/가') + ' 왔다. 이번 계절엔 ' + D.places[season().place].name + '에 갈 수 있다.';
    const f = festToday();
    if (EV) morningEvents(newSeason, !!f);
    if (f) S.pendingFest = f.id; else S.pendingOut = pickOuting();
    save();
  }
  // 아침에 생기는 일: 계절 편지, 생일, 오늘의 일, 문자 (S.notices 에 차례로)
  function morningEvents(newSeason, fest) {
    if (newSeason) { const l = pickLetter(); if (l) S.notices.push(l); }
    const b = bdayOn(S.day); if (b && !S.bday[b]) S.notices.push({ k: 'bday', tid: b });
    const tm = bdayOn(S.day + 1); if (tm && !newSeason) S.msg = '내일은 ' + KEY[tm].name + '의 생일이다.';
    if (!fest && Math.random() < EV.dailyChance) { const d = pickDaily(); if (d) S.notices.push(d); }
    if (Math.random() < EV.textChance) { const t = pickText(); if (t) S.notices.push(t); }
  }
  function pickLetter() {
    const t = targets().slice().sort((a, b) => S.aff[b] - S.aff[a])[0], lv = t && levelOf(S.aff[t]).id;
    return t && EV.letters[t] && EV.letters[t][lv] ? { k: 'letter', tid: t, lv } : null;
  }
  function pickDaily() {
    const last = S.last || {}, recent = targets().filter(t => last[t] != null && S.day - last[t] <= 3 && EV.lost[t]);
    const ok = { package: true, cat: !S.pet, flea: S.sale !== S.day, gig: true, lottery: true, lost: recent.length > 0 };
    const list = Object.keys(EV.daily).filter(id => ok[id]);
    if (!list.length) return null;
    let r = Math.random() * list.reduce((a, id) => a + EV.daily[id].w, 0);
    const id = list.find(x => (r -= EV.daily[x].w) < 0) || list[0];
    const n = { k: 'daily', id };
    if (id === 'lost') n.tid = recent[rnd(recent.length)];
    return n;
  }
  function pickText() {
    const c = targets().filter(t => S.aff[t] >= EV.textMinAff && EV.texts[t]);
    if (!c.length) return null;
    const t = c[rnd(c.length)], seen = (S.textSeen || {})[t] || 0;
    return { k: 'text', tid: t, i: seen % EV.texts[t].length, rep: null };
  }
  // 알림 처리. i: 고른 버튼 번호, 'close': 닫기
  function resolveNotice(n, i) {
    const done = () => { S.notices.shift(); save(); };
    if (n.k === 'letter') {
      if (i === 'close') {
        done(); ui.letter = null; ui.screen = 'home';
        S.aff[n.tid] = clamp(S.aff[n.tid] + EV.letterAff);
        S.msg = KEY[n.tid].name + '의 편지를 서랍에 넣었다. 호감도 +' + EV.letterAff; sfx('up');
      } else { ui.letter = n; ui.screen = 'letter'; sfx('paper'); }
    } else if (n.k === 'bday') {
      done();
      if (i === 0) startTalk(n.tid, 'goto');
      else S.msg = '오늘은 ' + KEY[n.tid].name + '의 생일. 놀러 가기에서 언제든 축하하러 갈 수 있다.';
    } else if (n.k === 'text') {
      if (i === 'close') { done(); return; }
      const c = EV.texts[n.tid][n.i].c[i], a = Math.round(c.a * EV.textScale) || 0;
      n.rep = i; (S.textSeen = S.textSeen || {})[n.tid] = ((S.textSeen || {})[n.tid] || 0) + 1;
      S.aff[n.tid] = clamp(S.aff[n.tid] + a);
      S.msg = josa(KEY[n.tid].name, '과/와') + ' 문자를 주고받았다.' + (a ? ' 호감도 ' + sign(a) : '');
      sfx(a > 0 ? 'up' : a < 0 ? 'down' : 'tap'); save();
    } else if (n.k === 'daily') { done(); dailyEffect(n, i); save(); }
  }
  function dailyEffect(n, i) {
    if (n.id === 'package') {
      const ids = ['flower', 'lamp', 'table', 'lp', 'speaker', 'shelf', 'mirror'], id = ids[rnd(ids.length)], st = D.styleOrder[rnd(D.styleOrder.length)];
      S.owned[okey(id, st)] = (S.owned[okey(id, st)] || 0) + 1;
      S.msg = '상자 안에 ' + josa(STY[st].name + ' ' + ITEM[id].name, '이/가') + ' 들어 있었다! 방 꾸미기에서 놓을 수 있다.'; sfx('coin');
    } else if (n.id === 'cat') {
      if (i === 0) {
        S.coins -= EV.catMilk; S.cat++; sfx('meow');
        if (S.cat >= EV.catFeeds) { S.pet = true; S.msg = '고양이가 방으로 들어와 자리를 잡았다. 오늘부터 같이 산다!'; }
        else S.msg = '고양이가 우유를 다 마시고, 한 번 돌아보고 갔다. 코인 -' + EV.catMilk;
      } else S.msg = '고양이는 잠시 기다리다 어디론가 갔다.';
    } else if (n.id === 'flea') { S.sale = S.day; S.msg = '오늘은 상점 가구가 모두 30% 싸다.'; }
    else if (n.id === 'gig') { S.gig = S.day; S.msg = '오늘 일하면 코인이 두 배다.'; }
    else if (n.id === 'lottery') {
      const r = Math.random(), w = r < .1 ? 50 : r < .4 ? 10 : 0;
      S.coins += w; S.msg = w ? '당첨! ' + w + ' 코인을 받았다.' : '꽝. 다음 기회에...'; sfx(w ? 'coin' : 'down');
    } else if (n.id === 'lost') {
      const it = EV.lost[n.tid];
      if (i === 0) {
        S.aff[n.tid] = clamp(S.aff[n.tid] + 3); (S.last = S.last || {})[n.tid] = S.day;
        S.msg = KEY[n.tid].name + '에게 ' + josa(it, '을/를') + ' 돌려주고 왔다. 무척 고마워했다. 호감도 +3'; sfx('up');
        spendSlot();
      } else S.msg = josa(it, '은/는') + ' 잘 챙겨 두었다.';
    }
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
  // 깜짝 외출: 편한 사이 이상인 친구가 이번 계절에 아직 같이 안 간 곳(계절 장소, 영화관)에 가자고 연락함. 비 오는 날은 없음
  function pickOuting() {
    if (weather() === 'rain') return null;
    if (Math.random() >= D.outChance) return null;
    const sid = season().id, places = [season().place, 'movie'];
    const left = t => places.filter(p => !(S.outs[t] || []).includes(sid + ':' + p) && D.targets[t].outings && D.targets[t].outings[p]);
    const c = targets().filter(t => S.aff[t] >= D.outMinAff && left(t).length);
    if (!c.length) return null;
    const t = c[rnd(c.length)], ps = left(t);
    return { tid: t, place: ps[rnd(ps.length)] };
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
    const n = parseInt(hex.slice(1, 7), 16);
    const c = v => Math.max(0, Math.min(255, v + d));
    return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function hexA(hex, a) { const n = parseInt(hex.slice(1, 7), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function glow(x, y, r, c, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, hexA(c, a)); gr.addColorStop(1, hexA(c, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function text(s, x, y, color, align, font) {
    g.font = font || FONT; g.fillStyle = color || '#fff'; g.textAlign = align || 'left'; g.textBaseline = 'top';
    g.fillText(s, Math.round(x), Math.round(y));
  }
  // 테두리 글씨 (어두운 1px 테두리)
  function outlined(s, x, y, color, align, font, oc) {
    [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]].forEach(([dx, dy]) => text(s, x + dx, y + dy, oc || PAL.ink, align, font));
    text(s, x, y, color, align, font);
  }
  function textW(s, font) { g.font = font || FONT; return Math.ceil(g.measureText(s).width); }
  function fitText(s, maxW, font) {
    if (textW(s, font) <= maxW) return s;
    while (s.length > 1 && textW(s + '…', font) > maxW) s = s.slice(0, -1);
    return s + '…';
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
  function sfx(name, arg) { if (window.Sfx && !ui.fast) window.Sfx.play(name, arg); }
  function cue(k, name) { if (ui.cue !== k) { ui.cue = k; sfx(name); } }

  // ───────── 아이콘 (7x7 점 그림) ─────────
  const ICONS = {
    coin: { p: { a: '#ffd04a', b: '#c8902a', c: '#fff4b0' }, d: ['..aaa..', '.aacaa.', 'aacaaab', 'aacaaab', 'aaaaaab', '.aaaab.', '..bbb..'] },
    heart: { p: { a: '#ff6a8a', b: '#c83a5a', c: '#ffd0dc' }, d: ['.aa.aa.', 'acaaaaa', 'aaaaaaa', 'aaaaaab', '.aaaab.', '..aab..', '...b...'] },
    sun: { p: { a: '#ffb030', b: '#ffd04a', c: '#fff4b0' }, d: ['...a...', '.a...a.', '..bbb..', 'abbcbba', '..bbb..', '.a...a.', '...a...'] },
    moon: { p: { a: '#f4f0c0', b: '#c8c49a' }, d: ['..aaa..', '.aab...', 'aab....', 'aab....', 'aab....', '.aab...', '..aaa..'] },
    rain: { p: { a: '#cfd8e8', b: '#6ac8ff' }, d: ['.aaa...', 'aaaaa..', 'aaaaaaa', '.aaaaa.', '.......', 'b..b..b', '.b..b..'] },
    snow: { p: { a: '#ffffff' }, d: ['...a...', '.a.a.a.', '..aaa..', 'aaaaaaa', '..aaa..', '.a.a.a.', '...a...'] },
    sofa: { p: { a: '#f0a0c0', b: '#d07898', c: '#5a3a2a' }, d: ['.......', '.aaaaa.', '.abbba.', 'aaaaaaa', 'abbbbba', 'aaaaaaa', '.c...c.'] },
    bag: { p: { a: '#e8d8b0', b: '#d8a838', c: '#ffe08a' }, d: ['..a.a..', '.a...a.', 'bbbbbbb', 'bcbbbbb', 'bbbbbbb', 'bbbbbbb', '.bbbbb.'] },
    work: { p: { a: '#6a4a30', b: '#9a6a3a', c: '#c8945a', d: '#ffe08a' }, d: ['..aaa..', '..a.a..', 'bbbbbbb', 'bcbbbbb', 'bbbdbbb', 'bbbbbbb', 'bbbbbbb'] },
    letter: { p: { a: '#f4ecd8', b: '#b89a6a', c: '#ff6a8a' }, d: ['.......', 'aaaaaaa', 'abaaaba', 'aabcbaa', 'aaabaaa', 'aaaaaaa', '.......'] },
    door: { p: { a: '#4a3a6a', b: '#9a6a44', c: '#ffe08a' }, d: ['.aaaaa.', '.abbba.', '.abbba.', '.abbca.', '.abbba.', '.abbba.', '.aaaaa.'] },
    star: { p: { a: '#ffe08a' }, d: ['...a...', '...a...', 'aaaaaaa', '.aaaaa.', '..aaa..', '.aa.aa.', '.a...a.'] },
    spk: { p: { a: '#cfc8f0', b: '#ffe08a' }, d: ['...a...', '..aa..b', 'aaaa.b.', 'aaaa.b.', 'aaaa.b.', '..aa..b', '...a...'] },
    full: { p: { a: '#cfc8f0' }, d: ['aaa.aaa', 'a.....a', 'a.....a', '.......', 'a.....a', 'a.....a', 'aaa.aaa'] },
    unfull: { p: { a: '#ffe08a' }, d: ['..a.a..', '..a.a..', 'aaa.aaa', '.......', 'aaa.aaa', '..a.a..', '..a.a..'] },
    spkOff: { p: { a: '#8a84b8', c: '#ff6a6a' }, d: ['...a...', '..aa...', 'aaaac.c', 'aaaa.c.', 'aaaac.c', '..aa...', '...a...'] },
    bell: { p: { a: '#ffd04a', b: '#c8902a', c: '#fff4b0' }, d: ['...a...', '..aaa..', '.acaaa.', '.acaaa.', '.aaaaa.', 'aaaaaaa', '...b...'] },
    phone: { p: { a: '#3a3a4a', b: '#8ac8ec', c: '#cfc8f0' }, d: ['.aaaaa.', '.abbba.', '.abbba.', '.abbba.', '.abbba.', '.aaaaa.', '.aacaa.'] },
    cake: { p: { a: '#ffd04a', b: '#ffffff', c: '#f4d0dc', d: '#ff6a8a' }, d: ['...a...', '...b...', '.ccccc.', '.cdcdc.', 'ccccccc', 'cdcdcdc', 'ccccccc'] },
    cat: { p: { a: '#e8a050', b: '#2a1a10', c: '#ff8a9a' }, d: ['a.....a', 'aa...aa', 'aaaaaaa', 'abaaaba', 'aaacaaa', '.aaaaa.', '.......'] },
    box: { p: { a: '#c8945a', b: '#e0b078', c: '#8a5a30' }, d: ['.......', 'aaaaaaa', 'abbcbba', 'aaacaaa', 'aaacaaa', 'aaacaaa', 'aaaaaaa'] },
    lock: { p: { a: '#a8a8c0', b: '#d8a838', c: '#5a3a10' }, d: ['..aaa..', '.a...a.', '.a...a.', 'bbbbbbb', 'bbbcbbb', 'bbbcbbb', 'bbbbbbb'] },
    back: { p: { a: '#cfc8f0' }, d: ['...a...', '..aa...', '.aaaaaa', 'aaaaaaa', '.aaaaaa', '..aa...', '...a...'] },
    catBody: { p: { a: '#e8a050', b: '#2a1a10', c: '#ff8a9a', d: '#c87a30' }, d: ['a.....a', 'aa...aa', 'aaaaaaa', 'abaaaba', 'aaacaaa', '.aaaaa.', '.adada.', '.aaaaa.', '.a...a.'] }
  };
  function icon(name, x, y, s) {
    const ic = ICONS[name]; if (!ic) return; s = s || 1;
    ic.d.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[i]; if (ch !== '.') rect(x + i * s, y + j * s, s, s, ic.p[ch]); } });
  }

  // ───────── 창과 버튼 ─────────
  // 모서리를 깎은 창. kind: win(기본) dark(대사) paper(편지)
  function panel(x, y, w, h, kind) {
    const k = { win: ['#221c4e', '#8a7ad8', '#3e3488'], dark: ['#140f34', '#8a7ad8', '#2a2266'], paper: ['#f4ecd8', '#b89a6a', '#fffaf0'] }[kind || 'win'];
    rect(x + 2, y + h, w - 2, 1, '#00000070'); rect(x + w, y + 2, 1, h - 2, '#00000070');   // 그림자
    rect(x + 1, y, w - 2, h, PAL.ink); rect(x, y + 1, w, h - 2, PAL.ink);
    rect(x + 1, y + 1, w - 2, h - 2, k[1]);
    rect(x + 2, y + 2, w - 4, h - 4, k[0]);
    rect(x + 2, y + 2, w - 4, 1, k[2]);
  }
  // opt: sfx(누를 때 소리, false 면 없음) off on left right icon wrap
  function button(x, y, w, h, label, fn, opt) {
    opt = opt || {};
    const b = { x, y, w, h, fn, off: !!opt.off, sfx: opt.sfx == null ? 'tap' : opt.sfx };
    ui.buttons.push(b);
    const over = !b.off && hit(b, ui.mouse.x, ui.mouse.y), down = over && ui.down, oy = down ? 1 : 0;
    const base = b.off ? '#262438' : opt.on ? '#5e4cb8' : over ? '#4a40a4' : '#332b72';
    rect(x + 1, y, w - 2, h, PAL.ink); rect(x, y + 1, w, h - 2, PAL.ink);
    rect(x + 1, y + 1, w - 2, h - 2, base);
    if (!b.off) {
      if (!down) { rect(x + 1, y + 1, w - 2, 1, shade(base, 44)); rect(x + 1, y + h - 2, w - 2, 1, shade(base, -26)); }
      else rect(x + 1, y + 1, w - 2, 1, shade(base, -30));
    }
    if (opt.on) { rect(x + 1, y + 1, w - 2, 1, PAL.gold); rect(x + 1, y + h - 2, w - 2, 1, PAL.gold); rect(x + 1, y + 1, 1, h - 2, PAL.gold); rect(x + w - 2, y + 1, 1, h - 2, PAL.gold); }
    if (over && !opt.on) rect(x + 1, y + 2, 1, h - 4, PAL.gold);
    const tc = b.off ? '#6e6c86' : '#fff';
    let tx = opt.left ? x + 6 : x + w / 2;
    if (opt.icon) {
      if (opt.left) { icon(opt.icon, x + 5, y + Math.round((h - 7) / 2) + oy); tx = x + 15; }
      else { const tw = textW(label); icon(opt.icon, Math.round(x + w / 2 - (tw + 10) / 2), y + Math.round((h - 7) / 2) + oy); tx = x + w / 2 + 5; }
    }
    if (opt.wrap) {
      const ls = wrap(label, w - 12).slice(0, 2), y0 = y + Math.round((h - ls.length * 11) / 2) + oy;
      ls.forEach((s, i) => text(s, opt.left ? tx : x + w / 2, y0 + i * 11, tc, opt.left ? 'left' : 'center'));
    } else if (label) text(label, tx, y + Math.round((h - 10) / 2) + oy, tc, opt.left ? 'left' : 'center');
    if (opt.right) text(opt.right, x + w - 5, y + Math.round((h - 10) / 2) + oy, b.off ? '#6e6c86' : PAL.gold, 'right');
    return b;
  }
  function iconButton(x, y, name, fn, opt) {
    opt = opt || {};
    const b = { x, y, w: 13, h: 13, fn, off: false, sfx: opt.sfx == null ? 'tap' : opt.sfx };
    ui.buttons.push(b);
    const over = hit(b, ui.mouse.x, ui.mouse.y);
    rect(x + 1, y, 11, 13, PAL.ink); rect(x, y + 1, 13, 11, PAL.ink);
    rect(x + 1, y + 1, 11, 11, over ? '#4a40a4' : '#332b72');
    icon(name, x + 3, y + 3);
    return b;
  }
  // 전체 화면 버튼: 브라우저가 지원할 때만(안드로이드 크롬 등). 홈 화면 앱으로 열었으면 이미 전체 화면이라 안 보임
  function fullButton(x, y) {
    const d = document, el = d.documentElement;
    const standalone = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
    if (standalone || !(d.fullscreenEnabled || d.webkitFullscreenEnabled)) return;
    const on = !!(d.fullscreenElement || d.webkitFullscreenElement);
    iconButton(x, y, on ? 'unfull' : 'full', () => {
      if (on) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else {
        const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
        // 전체 화면이 되면 가로로 고정(되는 폰만)
        if (p && p.then) p.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => {});
      }
    });
  }
  function toast(s) { ui.toast = { s, until: ui.t + 2200 }; }
  function drawToast() {
    if (!ui.toast || ui.t >= ui.toast.until) return;
    const w = Math.min(184, textW(ui.toast.s) + 16);
    panel(98 - w / 2, 8, w, 16, 'dark'); text(ui.toast.s, 98, 11, '#ffd0d0', 'center');
  }
  function styleChip(x, y, st) { rect(x, y, 5, 5, STY[st].color); rect(x + 2, y + 2, 1, 1, STY[st].acc); }
  // 능력 이름표 (오른쪽 끝이 rx)
  function abilTag(st, rx, y, dim) {
    const s = D.abilities[st], w = textW(s) + 8, x = rx - w;
    rect(x + 1, y, w - 2, 11, PAL.ink); rect(x, y + 1, w, 9, PAL.ink);
    const c = STY[st].color, n = parseInt(c.slice(1), 16), light = (n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11 > 120;
    rect(x + 1, y + 1, w - 2, 9, dim ? '#3a3848' : c);
    if (!dim) rect(x + 1, y + 1, w - 2, 1, shade(c, 40));
    text(s, x + 4, y + 1, dim ? '#7a7890' : light ? '#1a1430' : '#ffffff');
    return x;
  }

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
  // 목록에 쓰는 가구 그림(1배로 따로 그려 둠)
  const prevCache = {};
  function itemPreview(id, st) {
    const k = id + ':' + st; if (prevCache[k]) return prevCache[k];
    const it = ITEM[id], cw = it.w * TS + 2, d = it.h * TS;
    const ch = it.flat ? d + 1 : Math.round(it.ht * HS) + 13;
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const keep = g; g = c.getContext('2d');
    drawItem(id, st, (1 - OX) / TS, ((it.flat ? 0 : ch - d) - OY) / TS);
    g = keep;
    return (prevCache[k] = c);
  }
  function itemTile(it, st, x, y, opt) {
    const b = { x, y, w: 36, h: 32, fn: opt.fn, off: !!opt.off, sfx: opt.sfx == null ? 'tap' : opt.sfx };
    ui.buttons.push(b);
    const over = hit(b, ui.mouse.x, ui.mouse.y);
    if (over) ui.hoverItem = it.id;
    rect(x + 1, y, 34, 32, PAL.ink); rect(x, y + 1, 36, 30, PAL.ink);
    rect(x + 1, y + 1, 34, 30, opt.on ? '#5e4cb8' : over && !b.off ? '#463c98' : '#2c2566');
    rect(x + 1, y + 24, 34, 7, '#00000028');
    const pv = itemPreview(it.id, st), s = Math.min(1, 32 / pv.width, 28 / pv.height);
    const w = Math.max(1, Math.round(pv.width * s)), h = Math.max(1, Math.round(pv.height * s));
    g.globalAlpha = b.off ? .35 : 1;
    g.drawImage(pv, Math.round(x + 18 - w / 2), y + 30 - h, w, h);
    g.globalAlpha = 1;
    if (opt.on) { rect(x + 1, y + 1, 34, 1, PAL.gold); rect(x + 1, y + 30, 34, 1, PAL.gold); rect(x + 1, y + 1, 1, 30, PAL.gold); rect(x + 34, y + 1, 1, 30, PAL.gold); }
    if (opt.label) {
      const tw = textW(opt.label);
      rect(x + 33 - tw - 2, y + 21, tw + 3, 10, '#0b0820c8');
      text(opt.label, x + 33, y + 21, opt.labelColor || PAL.gold, 'right');
    }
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
  // 큰 그림(원본 크기의 s배). 고르기 화면, 엔딩
  function bigSprite(cx, footY, key, s, flip) {
    const f = frameFor(key, flip ? 1 : 0);
    rect(cx - 9 * s / 2, footY - 2, 9 * s, 3, '#00000040');
    if (!f) return;
    if (flip) { g.save(); g.translate(cx, 0); g.scale(-1, 1); g.drawImage(f, -12 * s, footY - 45 * s, 24 * s, 45 * s); g.restore(); }
    else g.drawImage(f, cx - 12 * s, footY - 45 * s, 24 * s, 45 * s);
  }
  // 대사 창의 얼굴 (원본 머리 부분을 2배로)
  function portrait(key, x, y) {
    rect(x + 1, y, 38, 40, PAL.ink); rect(x, y + 1, 40, 38, PAL.ink);
    rect(x + 1, y + 1, 38, 38, shade(key.color, -60)); rect(x + 1, y + 26, 38, 13, shade(key.color, -36));
    const f = frameFor(key, 0);
    if (f) { g.save(); g.beginPath(); g.rect(x + 1, y + 1, 38, 38); g.clip(); g.drawImage(f, 2, 0, 20, 22, x, y + 1, 40, 44); g.restore(); }
  }
  // 머리 위 말풍선 (x, y: 말풍선 꼬리 끝)
  function emote(x, y, kind) {
    const b = Math.floor(ui.t / 260) % 2, bx = Math.round(x), by = Math.round(y) - 12 - b;
    rect(bx + 1, by, 11, 11, PAL.ink); rect(bx, by + 1, 13, 9, PAL.ink); rect(bx + 1, by + 1, 11, 9, '#ffffff');
    rect(bx + 2, by + 11, 2, 1, PAL.ink); rect(bx + 2, by + 10, 2, 1, '#ffffff');
    if (kind === 'heart') icon('heart', bx + 3, by + 2);
    else if (kind === 'note') { rect(bx + 7, by + 2, 1, 6, '#5a3a9a'); rect(bx + 8, by + 2, 2, 1, '#5a3a9a'); rect(bx + 5, by + 6, 3, 2, '#5a3a9a'); }
    else { rect(bx + 5, by + 3, 2, 2, '#6ac8ff'); rect(bx + 4, by + 5, 4, 3, '#6ac8ff'); rect(bx + 5, by + 5, 1, 1, '#ffffff'); }
  }
  function nameplate(key, x, y) {
    const w = textW(key.name) + 12;
    rect(x + 1, y, w - 2, 12, PAL.ink); rect(x, y + 1, w, 10, PAL.ink);
    rect(x + 1, y + 1, w - 2, 10, shade(key.color, -10)); rect(x + 1, y + 1, w - 2, 1, shade(key.color, 40));
    outlined(key.name, x + 6, y + 1, '#fff');
  }
  // 사람: 발이 (fx, fy) 칸 좌표에 오도록. 깊이는 발 위치로 정함
  function person(key, fx, fy, flip) { return { d: fy, f: () => { const p = fp(fx, fy); sprite(p[0], p[1], key, 1, flip); } }; }
  // 같이 사는 고양이
  function drawCat(px, py) {
    const x = Math.round(px) - 3, y = Math.round(py) - 9, wag = Math.floor(ui.t / 350) % 2;
    rect(x, y + 8, 9, 2, '#00000030');
    icon('catBody', x, y);
    rect(x + 7, y + 7, 1, 1, '#e8a050'); rect(x + 8, y + 3 + wag, 1, 4, '#e8a050');
  }

  // ───────── 방 ─────────
  // look: 벽과 바닥 색, items: 놓인 가구. 없으면 내 방
  function drawRoom(chars, grid, look, items) {
    const home = !look;
    look = look || D.homeRoom; items = items || S.room;
    const x1 = OX + COLS * TS, yW = OY - WALL, y1 = OY + ROWS * TS, RW = x1 - OX;
    rect(OX - 4, yW - 4, RW + 8, y1 - yW + 8, '#2e2660');   // 테두리
    rect(OX - 5, yW - 4, 1, y1 - yW + 8, PAL.ink); rect(OX + RW + 4, yW - 4, 1, y1 - yW + 8, PAL.ink);
    rect(OX - 4, yW - 5, RW + 8, 1, PAL.ink); rect(OX - 4, y1 + 4, RW + 8, 1, PAL.ink);
    rect(OX - 4, yW - 4, RW + 8, 1, '#4a3e8a');
    // 뒷벽: 세로 줄무늬 벽지, 몰딩, 걸레받이
    rect(OX, yW, RW, WALL, look.wall);
    for (let x = OX + 4; x < x1; x += 10) rect(x, yW + 4, 3, WALL - 10, look.stripe);
    rect(OX, yW, RW, 3, shade(look.wall, -28)); rect(OX, yW + 3, RW, 1, shade(look.wall, 30));
    rect(OX, OY - 6, RW, 6, look.base); rect(OX, OY - 6, RW, 1, shade(look.base, 30));
    // 창문 (날씨와 계절이 보임)
    const wx = OX + 1.5 * TS, wy = yW + 8, eve = S.slot === 1, sid = season().id, wt = weather();
    rect(wx - 2, wy - 2, 38, 26, '#d8d0f0');
    const skyA = eve ? '#1e2050' : wt === 'rain' ? '#7a8aa8' : wt === 'snow' ? '#b8c8dc' : '#8ac8ec';
    const skyB = eve ? '#2a2a62' : wt === 'rain' ? '#8a98b0' : wt === 'snow' ? '#e8eef4' : '#a8d8f4';
    rect(wx, wy, 34, 22, skyA); rect(wx, wy + 14, 34, 8, skyB);
    if (eve && wt === 'clear') { rect(wx + 7, wy + 4, 1, 1, '#ffffff'); rect(wx + 25, wy + 6, 1, 1, '#ffffff'); rect(wx + 22, wy + 2, 3, 3, '#f4f0c0'); }
    else if (!eve && wt === 'clear' && sid === 'spring') { rect(wx + 5, wy + 15, 4, 3, '#f4b8d0'); rect(wx + 24, wy + 13, 5, 4, '#f4b8d0'); }
    else if (!eve && wt === 'clear' && sid === 'autumn') { rect(wx + 5, wy + 15, 4, 3, '#e08a3a'); rect(wx + 24, wy + 13, 5, 4, '#d8a030'); }
    if (wt === 'rain') for (let i = 0; i < 10; i++) rect(wx + (i * 7 + Math.floor(ui.t / 40)) % 34, wy + (i * 11 + Math.floor(ui.t / 14)) % 20, 1, 3, '#d8e4ff');
    if (wt === 'snow') for (let i = 0; i < 10; i++) rect(wx + ((i * 7 + Math.round(Math.sin(ui.t / 600 + i) * 2)) % 34 + 34) % 34, wy + (i * 9 + ui.t / 60) % 22, 1, 1, '#ffffff');
    rect(wx + 16, wy, 2, 22, '#d8d0f0'); rect(wx, wy + 10, 34, 2, '#d8d0f0'); if (!eve && wt === 'clear') rect(wx + 3, wy + 2, 2, 6, '#ffffffa0');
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
    if (home && S.pet) {   // 고양이는 몇 초마다 자리를 옮김
      const spots = [[1, 2], [6, 1], [0, 4], [8, 4], [3, 1], [6, 4]].filter(p => !busyAt(p[0], p[1], items));
      if (spots.length) { const p = spots[Math.floor(ui.t / 7000) % spots.length]; list.push({ d: p[1] + .6, f: () => { const q = fp(p[0] + .5, p[1] + .7); drawCat(q[0], q[1]); } }); }
    }
    list.sort((a, b) => a.d - b.d).forEach(o => o.f());
    if (wt === 'rain' && !eve) { g.globalAlpha = .12; rect(OX, yW, RW, y1 - yW, '#3a4a70'); g.globalAlpha = 1; }
    // 저녁: 방을 어둡게 하고 조명, 미러볼, 스피커, 창문 달빛을 밝힘
    if (eve) {
      g.save(); g.beginPath(); g.rect(OX, yW, RW, y1 - yW); g.clip();
      g.globalAlpha = .4; rect(OX, yW, RW, y1 - yW, '#0a0628'); g.globalAlpha = 1;
      g.globalCompositeOperation = 'lighter';
      items.forEach(r => {
        const it = ITEM[r.id], [px, py] = fp(r.x, r.y), cx = px + it.w * TS / 2, top = py + it.h * TS - 2 - Math.round(it.ht * HS);
        if (r.id === 'lamp') glow(cx, top + 7, 36, '#ffc870', .3);
        else if (r.id === 'mirror') glow(cx, top + 5, 22, STY[r.st].acc, .16);
        else if (r.id === 'speaker') glow(cx, py + it.h * TS - 9, 10, STY[r.st].acc, .14);
      });
      glow(OX + 1.5 * TS + 17, yW + 19, 26, '#8aa0ff', .12);
      g.restore();
    }
  }
  function busyAt(x, y, items) {
    return (items || S.room).some(r => { const o = ITEM[r.id]; return !o.flat && x >= r.x && x < r.x + o.w && y >= r.y && y < r.y + o.h; });
  }
  function tileAt(mx, my) {
    const x = Math.floor((mx - OX) / TS), y = Math.floor((my - OY) / TS);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  }
  // 사람이 설 칸: 가구(깔개 제외)가 없는 칸 중 앞에 적은 것부터. 되도록 가구 바로 앞(가리게 되는 칸)은 피함. nots: 이미 쓴 칸들
  function freeSpot(prefs, nots, items) {
    items = items || S.room;
    const ok = p => !busyAt(p[0], p[1], items) && !(nots || []).some(n => n && n[0] === p[0] && n[1] === p[1]);
    return prefs.find(p => ok(p) && !busyAt(p[0], p[1] - 1, items)) || prefs.find(ok) || prefs[0];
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
      bursts([50, 112, 160], [30, 20, 36], 22);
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
    rect(X0 - 1, Y0 - 1, PW + 2, 1, PAL.ink); rect(X0 - 1, Y0 + PH, PW + 2, 1, PAL.ink);
  }
  // 불꽃 여러 개 (불꽃놀이, 엔딩)
  function bursts(xs, ys, size) {
    const cols = ['#ff6a8a', '#ffd04a', '#6ac8ff', '#9aff9a'];
    xs.forEach((cx, k) => {
      const ph = ((ui.t / 1400) + k * .37) % 1, cy = ys[k], rr = 4 + ph * size;
      g.globalAlpha = Math.max(0, 1 - ph);
      for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; rect(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2, 2, cols[k % 4]); }
      g.globalAlpha = 1;
    });
  }

  // ───────── 화면 공통 ─────────
  function bg() { g.fillStyle = '#1a1640'; g.fillRect(0, 0, W, H); }
  function stars(n, maxY) {
    for (let i = 0; i < (n || 30); i++) {
      const x = (i * 97 + 13) % W, y = (i * 53 + 7) % (maxY || 90), tw = Math.sin(ui.t / 500 + i * 1.7);
      rect(x, y, 1, 1, tw > .6 ? '#ffffff' : '#ffffff40');
      if (tw > .9 && i % 4 === 0) { rect(x - 1, y, 3, 1, '#ffffff60'); rect(x, y - 1, 1, 3, '#ffffff60'); }
    }
  }
  // 오른쪽 창과 맨 위 줄(날짜, 날씨, 낮/저녁, 코인, 다음 축제)
  function sidePanel(h) { panel(196, 2, 120, h || 176); header(); }
  function header() {
    const eve = S.slot === 1, wt = weather();
    icon(eve ? 'moon' : 'sun', 202, 8);
    text(season().name + ' ' + dayIn() + '일', 212, 6, PAL.gold);
    if (wt !== 'clear') icon(wt, 270, 8);
    rect(282, 5, 29, 13, PAL.ink); rect(281, 6, 31, 11, PAL.ink); rect(282, 6, 29, 11, eve ? '#3a3a8a' : '#d8a838');
    rect(282, 6, 29, 1, eve ? '#5a5ab0' : '#f0d070');
    text(D.slots[S.slot], 296, 7, eve ? '#cfe0ff' : '#3a2a10', 'center');
    icon('coin', 202, 21);
    text(S.coins + '', 212, 19, PAL.gold);
    const nf = nextFest();
    if (nf) text(nf.n === 0 ? '오늘 ' + nf.f.name : nf.f.name.replace(' 축제', '') + ' D-' + nf.n, 312, 19, nf.n === 0 ? PAL.gold : PAL.dim, 'right');
    rect(200, 31, 112, 1, PAL.line);
  }
  // 호감도 한 줄. 다음 특별한 장면이 열렸으면 ★. 마우스를 올리면 자세히
  function affRow(t, y) {
    const k = KEY[t], a = S.aff[t];
    rect(201, y + 1, 3, 8, k.color);
    text(short(t), 207, y, PAL.sub);
    const done = S.evDone[t] || 0, ready = D.targets[t].events && D.targets[t].events[done] && a >= D.eventAt[done];
    if (ready) icon('star', 247, y + 1);
    rect(256, y + 3, 38, 4, '#00000070'); rect(256, y + 3, Math.round(38 * a / 100), 4, k.color);
    rect(256, y + 3, Math.round(38 * a / 100), 1, shade(k.color, 50));
    text(a + '', 312, y, PAL.dim, 'right');
    if (hit({ x: 200, y, w: 112, h: 10 }, ui.mouse.x, ui.mouse.y))
      return k.name + ' · ' + levelOf(a).name + (ready ? ' · 특별한 장면이 기다린다' : '') + (bdayOn(S.day + 1) === t ? ' · 내일 생일' : '');
    return null;
  }
  function msgBox(lines) {
    panel(4, 150, 188, 27, 'dark');
    lines.slice(0, 2).forEach((l, i) => text(fitText(l, 178), 10, 153 + i * 11, '#fff'));
  }
  // 알림 머리: 큰 아이콘, 제목, (상대 이름)
  function noticeHead(ic, title, tid) {
    icon(ic, 203, 35 + (Math.floor(ui.t / 300) % 2), 2);
    text(title, 222, 37, PAL.gold);
    if (tid) { rect(201, 55, 3, 8, KEY[tid].color); text(fitText(KEY[tid].name, 104), 207, 54, '#fff'); }
  }
  // 아래쪽에 쌓는 버튼들: [[글, 함수, 옵션]]
  function noticeButtons(list, h) {
    h = h || 16;
    list.forEach((b, i) => button(200, 176 - (list.length - i) * (h + 3), 112, h, b[0], b[1], b[2]));
  }
  // 휴대폰 화면: bubbles = [{ me, s }]. 아래에서부터 쌓고 넘치면 위가 잘림
  function drawPhone(tid, bubbles) {
    const k = KEY[tid];
    rect(204, 33, 104, 94, PAL.ink); rect(205, 34, 102, 92, '#2a2a3a');
    rect(208, 40, 96, 80, '#eef0f8');
    rect(208, 40, 96, 11, shade(k.color, -10)); outlined(fitText(k.name, 88), 211, 40, '#fff');
    rect(251, 122, 10, 2, '#5a5a6a');
    g.save(); g.beginPath(); g.rect(208, 52, 96, 68); g.clip();
    let y = 118;
    bubbles.slice().reverse().forEach(b => {
      const ls = wrap(b.s, 82), h = ls.length * 11 + 3, w = Math.max(...ls.map(l => textW(l))) + 8;
      y -= h; const x = b.me ? 302 - w : 210;
      rect(x + 1, y, w - 2, h, b.me ? '#c8a838' : '#b8b8c8'); rect(x, y + 1, w, h - 2, b.me ? '#c8a838' : '#b8b8c8');
      rect(x + 1, y + 1, w - 2, h - 2, b.me ? '#ffe08a' : '#ffffff');
      ls.forEach((l, i) => text(l, x + 4, y + 2 + i * 11, '#2a2238'));
      y -= 4;
    });
    g.restore();
  }

  // ───────── 타이틀 ─────────
  function drawTitle() {
    ['#0e0a28', '#141034', '#1a1442', '#211a50', '#29205c', '#322868'].forEach((c, i) => rect(0, i * 24, W, 24, c));
    rect(0, 144, W, 36, '#322868');
    stars(46, 120);
    disc(268, 34, 11, '#f4f0d0'); disc(264, 31, 2, '#e0dcb8'); disc(272, 38, 3, '#e0dcb8'); glow(268, 34, 30, '#f4f0d0', .12);
    // 도시 실루엣과 불 켜진 창
    [[0, 128, 26], [24, 114, 20], [42, 132, 30], [70, 108, 22], [90, 122, 34], [122, 112, 18], [138, 130, 26], [162, 118, 30], [190, 104, 20], [208, 126, 28], [234, 112, 24], [256, 132, 30], [284, 108, 36]]
      .forEach(([x, y, w], i) => {
        rect(x, y, w, H - y, '#120c2e');
        for (let yy = y + 5; yy < 172; yy += 8) for (let xx = x + 3; xx < x + w - 3; xx += 6)
          if ((xx * 7 + yy * 13 + i) % 11 < 3) rect(xx, yy, 2, 3, (xx + yy + Math.floor(ui.t / 1500)) % 19 === 0 ? '#fff4c0' : '#e8b85a');
      });
    rect(0, 166, W, 14, PAL.ink);
    // 두 사람 (저장된 판이 있으면 그 주인공)
    const sv = loadSave(), pro = KEY[(sv && sv.pro) || 'gasoline'] || KEY.gasoline, other = KEY[pro.id === 'badlove' ? 'angel' : 'badlove'];
    bigSprite(40, 166, pro, 1, false); bigSprite(280, 166, other, 1, true);
    // 로고: 글자마다 살짝 출렁임
    const logo = 'KEY:VERSE', lw = textW(logo, BIG);
    let lx = W / 2 - lw / 2;
    for (let i = 0; i < logo.length; i++) {
      const ch = logo[i], cw = textW(ch, BIG), oy = Math.round(Math.sin(ui.t / 320 + i * .7) * 1.5);
      text(ch, lx + 2, 30 + oy + 2, '#5a3a9a', 'left', BIG);
      outlined(ch, lx, 30 + oy, i === 3 ? '#ff8aa8' : PAL.gold, 'left', BIG);
      lx += cw;
    }
    outlined('만난 키와 함께 지내는 1년', W / 2, 56, PAL.sub, 'center');
    let y = 80;
    panel(96, 74, 128, sv && sv.phase !== 'ending' ? 52 : 30);
    if (sv && sv.phase !== 'ending') {
      const sd = (sv.day - 1) % D.seasonDays + 1, sn = D.seasons[Math.min(3, Math.floor((sv.day - 1) / D.seasonDays))].name;
      button(102, y, 116, 18, '이어하기', () => { S = sv; ui.screen = 'home'; ui.panel = 'main'; ui.seenDay = null; }, { right: sn + ' ' + sd + '일', left: true, icon: 'door' });
      y += 22;
    }
    button(102, y, 116, 18, '새로 하기', () => { ui.screen = 'pick'; ui.pickSel = null; }, { left: true, icon: 'star' });
    if (window.Sfx) iconButton(300, 6, window.Sfx.on ? 'spk' : 'spkOff', () => { window.Sfx.toggle(); }, { sfx: false });
    fullButton(285, 6);
    text('시제품 · 키메이커 도감을 읽어 주인공을 고릅니다', W / 2, 168, PAL.dim, 'center');
  }

  // ───────── 주인공 고르기 ─────────
  function drawPick() {
    bg(); stars(24, 20);
    const dex = dexIds();
    const open = id => ui.allOpen || dex.includes(id);
    outlined('누구로 지낼까요?', 6, 4, PAL.gold);
    text('도감 ' + dex.length + ' / ' + D.keys.length, 202, 4, PAL.sub, 'right');
    const cw = 66, ch = 15;
    let hov = null;
    D.keys.forEach((k, i) => {
      const x = 4 + (i % 3) * (cw + 2), y = 19 + Math.floor(i / 3) * (ch + 2), o = open(k.id);
      const b = button(x, y, cw, ch, o ? fitText(k.name.replace(' 키', ''), 50) : '???', () => { ui.pickSel = k.id; }, { off: !o, left: true, on: ui.pickSel === k.id, sfx: 'tab' });
      if (o) rect(x + cw - 7, y + 4, 3, 7, k.color);
      if (o && hit(b, ui.mouse.x, ui.mouse.y)) hov = k.id;
    });
    // 오른쪽: 고른 키 미리 보기
    const id = hov || ui.pickSel;
    panel(208, 2, 108, 154);
    if (id) {
      const k = KEY[id];
      glow(262, 70, 40, k.color, .25);
      rect(238, 112, 48, 3, '#00000050');
      bigSprite(262, 113 + Math.round(Math.sin(ui.t / 400)), k, 2, false);
      outlined(fitText(k.name, 100), 262, 118, '#fff', 'center');
      if (k.abil.length <= 2) {
        const ws = k.abil.map(s => textW(D.abilities[s]) + 8), total = ws.reduce((a, b) => a + b, 0) + (ws.length - 1) * 3;
        let x = Math.round(262 - total / 2);
        k.abil.forEach((s, i) => { x += ws[i]; abilTag(s, x, 134); x += 3; });
      } else k.abil.forEach((s, i) => styleChip(236 + i * 9, 137, s));
    } else {
      text('키를 골라 주세요', 262, 70, PAL.dim, 'center');
      text(ui.allOpen ? '지금은 모두 고를 수 있어요' : dex.length ? '도감에 있는 키만 고를 수 있어요' : '도감이 비었어요', 262, 84, PAL.dim, 'center');
    }
    button(208, 160, 108, 17, '이 키로 시작', () => { newGame(ui.pickSel); ui.screen = 'home'; ui.panel = 'main'; ui.seenDay = null; save(); }, { off: !ui.pickSel, icon: 'star', sfx: 'go' });
    button(4, 160, 132, 17, ui.allOpen ? '시험용 전체 열기: 켬' : '시험용 전체 열기: 끔', () => { ui.allOpen = !ui.allOpen; }, { on: ui.allOpen });
    button(140, 160, 64, 17, '뒤로', () => { ui.screen = 'title'; }, { icon: 'back' });
    if (!dex.length && !ui.allOpen) text('시험용을 켜면 모두 고를 수 있어요', 106, 148, '#e0a0a0', 'center');
  }

  // ───────── 집 ─────────
  function drawHome() {
    bg(); drawRoom(charsHome()); sidePanel();
    let hint = null;
    if (S.pendingVisit) {   // 초인종: 맞이할지 돌려보낼지
      const t = S.pendingVisit, k = KEY[t];
      cue('visit' + S.day + t, 'bell');
      noticeHead('bell', '딩동!', t);
      wrap('문 앞에 서 있어요. 방 분위기가 마음에 들어서 찾아왔대요.', 108).forEach((l, i) => text(l, 202, 68 + i * 11, PAL.sub));
      noticeButtons([['맞이하기', () => startTalk(t, 'visit'), { icon: 'heart' }],
        ['돌려보내기', () => {
          S.aff[t] = Math.max(0, S.aff[t] - 1); (S.last = S.last || {})[t] = S.day;
          S.msg = josa(k.name, '을/를') + ' 돌려보냈다. 호감도 -1'; S.pendingVisit = null; save();
        }, { sfx: 'down' }]]);
      msgBox(['손님이 찾아오면 행동을 쓰지 않아요.']);
      return;
    }
    if (EV && S.notices && S.notices.length) { drawNotice(S.notices[0]); return; }
    if (S.pendingFest) {   // 계절 행사 날: 누구와 갈지
      const f = festById(S.pendingFest), asked = S.festAsked || [];
      cue('fest' + S.day, 'go');
      outlined('오늘은 ' + f.name + '!', 256, 34, PAL.gold, 'center');
      targets().forEach((t, i) => {
        const y = 48 + i * 17;
        button(200, y, 112, 15, KEY[t].name, () => {
          if (S.aff[t] >= D.festMinAff) startTalk(t, 'fest', f.id);
          else { (S.festAsked = asked).push(t); S.msg = josa(KEY[t].name, '은/는') + ' 선약이 있다고 했다.'; sfx('down'); save(); }
        }, { left: true, off: asked.includes(t), sfx: false, right: asked.includes(t) ? '선약' : '' });
        rect(205, y + 12, 102, 1, '#00000060'); rect(205, y + 12, Math.round(102 * S.aff[t] / 100), 1, KEY[t].color);
      });
      button(200, 158, 112, 16, '이번엔 안 가기', () => { S.pendingFest = null; S.msg = '축제 소리가 멀리서 들린다.'; save(); }, { icon: 'back' });
      msgBox(wrap(S.msg && asked.length ? S.msg : '누구와 같이 갈까요? 하루를 씁니다.', 176));
      return;
    }
    if (S.pendingOut) {   // 깜짝 외출 연락
      const o = S.pendingOut, k = KEY[o.tid], P = D.places[o.place];
      cue('out' + S.day + o.tid, 'phone');
      drawPhone(o.tid, [{ s: P.ask + ' 갈래? 오늘 하루 비워 둬!' }]);
      noticeButtons([['같이 가기', () => startTalk(o.tid, 'out', o.place), { right: '하루', sfx: 'go', icon: 'heart' }],
        ['다음에', () => { S.msg = k.name + '에게 다음에 가자고 답했다.'; S.pendingOut = null; save(); }]]);
      msgBox(['휴대폰에 메시지가 왔다.', '같이 가면 오늘 하루를 다 써요.']);
      return;
    }
    if (ui.panel === 'invite' || ui.panel === 'goto') {
      const go = ui.panel === 'goto';
      text(go ? '누구네 집에 갈까요?' : '누구를 부를까요?', 202, 34, '#fff');
      targets().forEach((t, i) => {
        const y = 47 + i * 18, a = S.aff[t], night = !canMeet(t), bd = bdayOn(S.day) === t && !S.bday[t];
        button(200, y, 112, 16, KEY[t].name, () => startTalk(t, go ? 'goto' : 'invite'), { left: true, sfx: go ? 'go' : 'bell', off: night, right: night ? '밤에만' : '' });
        if (night && hit({ x: 200, y, w: 112, h: 16 }, ui.mouse.x, ui.mouse.y)) hint = josa(KEY[t].name, '은/는') + ' ' + D.targets[t].nightOnly + ' 만날 수 있다.';
        if (bd && !night) icon('cake', 298, y + 3);
        else if (S.known[t] && !night) KEY[t].abil.forEach((s, j) => styleChip(302 - j * 7, y + 4, s));   // 놀러 가서 본 취향
        rect(205, y + 13, 102, 1, '#00000060'); rect(205, y + 13, Math.round(102 * a / 100), 1, KEY[t].color);
      });
      button(200, 158, 112, 16, '뒤로', () => { ui.panel = 'main'; }, { icon: 'back' });
      if (!hint) hint = go ? '친구 방에 가면 그 친구의 취향(분위기)을 알 수 있어요.' : '방에 좋아하는 분위기와 물건이 있으면 더 즐거워해요.';
    } else {
      const sale = EV && S.sale === S.day, gig = EV && S.gig === S.day, next = S.slot ? '하루가 끝나요.' : '저녁이 돼요.';
      const menu = [
        ['방 꾸미기', () => { ui.screen = 'decor'; ui.sel = null; }, { icon: 'sofa' }, '가구를 놓고 옮겨요. 행동을 쓰지 않아요.'],
        ['상점', () => { ui.screen = 'shop'; }, { icon: 'bag', right: sale ? '세일' : '' }, '가구를 사요. 스타일마다 쌓이는 분위기가 달라요.'],
        ['일하기', () => doWork(), { icon: 'work', right: '+' + D.workCoins[S.slot] * (gig ? 2 : 1), sfx: 'coin' }, '코인을 벌어요. ' + next],
        ['초대하기', () => { ui.panel = 'invite'; }, { icon: 'letter' }, '친구를 내 방에 불러요. ' + next],
        ['놀러 가기', () => { ui.panel = 'goto'; }, { icon: 'door' }, '친구 방에 가서 취향을 알아요. ' + next]];
      menu.forEach((m, i) => {
        const y = 34 + i * 15;
        button(200, y, 112, 14, m[0], m[1], Object.assign({ left: true }, m[2]));
        if (hit({ x: 200, y, w: 112, h: 14 }, ui.mouse.x, ui.mouse.y)) hint = m[3];
      });
      rect(200, 111, 112, 1, PAL.line);
      targets().forEach((t, i) => { const h = affRow(t, 114 + i * 10); if (h) hint = h; });
      if (window.Sfx) iconButton(177, 4, window.Sfx.on ? 'spk' : 'spkOff', () => { window.Sfx.toggle(); }, { sfx: false });
      fullButton(162, 4);
    }
    msgBox(wrap(hint || S.msg || '', 176));
  }
  // 아침 알림 (편지, 생일, 오늘의 일, 문자)
  function drawNotice(n) {
    const key = n.k + S.day + (n.tid || n.id);
    if (n.k === 'letter') {
      cue(key, 'pop');
      noticeHead('letter', '편지가 왔다', n.tid);
      wrap('계절이 바뀌는 아침, 우편함에 편지 한 통이 들어 있었다.', 108).forEach((l, i) => text(l, 202, 68 + i * 11, PAL.sub));
      noticeButtons([['읽기', () => resolveNotice(n, 0), { icon: 'letter', sfx: false }]]);
      msgBox([josa(season().name, '이/가') + ' 왔다.', '편지를 읽으면 호감도 +' + EV.letterAff]);
    } else if (n.k === 'bday') {
      cue(key, 'go');
      noticeHead('cake', '생일!', n.tid);
      wrap('오늘은 ' + KEY[n.tid].name + '의 생일이다. 축하하러 갈까?', 108).forEach((l, i) => text(l, 202, 68 + i * 11, PAL.sub));
      const night = !canMeet(n.tid);
      noticeButtons([['축하하러 가기', () => resolveNotice(n, 0), { icon: 'heart', sfx: 'go', off: night, right: night ? '밤에만' : '' }],
        ['나중에', () => resolveNotice(n, 1)]]);
      msgBox(['생일에 가면 특별한 장면이 있어요.', night ? '해가 진 뒤에만 만날 수 있어요.' : '행동을 하나 써요.']);
    } else if (n.k === 'daily') {
      const E = EV.daily[n.id];
      cue(key, n.id === 'cat' ? 'meow' : 'pop');
      noticeHead(E.icon, E.title, n.id === 'lost' ? n.tid : null);
      const body = n.id === 'lost' ? josa(KEY[n.tid].name, '이/가') + ' 두고 간 ' + josa(EV.lost[n.tid], '을/를') + ' 발견했다.'
        : Array.isArray(E.text) ? E.text[Math.min(S.cat, E.text.length - 1)] : E.text;
      wrap(body, 108).slice(0, 6).forEach((l, i) => text(l, 202, (n.id === 'lost' ? 68 : 56) + i * 11, PAL.sub));
      noticeButtons(E.choices.map((label, i) => {
        const o = { sfx: false };
        if (n.id === 'cat' && i === 0) { o.right = '-' + EV.catMilk; o.off = S.coins < EV.catMilk; o.icon = 'heart'; }
        if (n.id === 'lost' && i === 0) o.icon = 'heart';
        return [label, () => resolveNotice(n, i), o];
      }));
      const m2 = n.id === 'cat' && S.cat ? '고양이에게 우유를 준 날: ' + S.cat + ' / ' + EV.catFeeds : n.id === 'lost' ? '돌려주러 가면 행동을 하나 써요.' : '';
      msgBox(['오늘의 일', m2]);
    } else if (n.k === 'text') {
      const T = EV.texts[n.tid][n.i];
      cue(key, 'phone');
      const bub = [{ s: T.m }];
      if (n.rep != null) { bub.push({ me: true, s: T.c[n.rep].t }, { s: T.c[n.rep].r }); }
      drawPhone(n.tid, bub);
      if (n.rep == null) noticeButtons(T.c.map((c, i) => [c.t, () => resolveNotice(n, i), { wrap: true, sfx: false }]), 20);
      else noticeButtons([['닫기', () => resolveNotice(n, 'close'), { icon: 'back' }]]);
      msgBox(n.rep == null ? ['문자가 왔다. 답장을 골라요.', '행동을 쓰지 않아요.'] : wrap(S.msg || '', 176));
    }
  }
  function drawLetter() {
    const n = ui.letter, k = KEY[n.tid];
    bg(); drawRoom(charsHome()); sidePanel();
    g.globalAlpha = .7; rect(0, 0, W, H, '#0e0a28'); g.globalAlpha = 1;
    panel(44, 8, 232, 164, 'paper');
    for (let y = 47; y < 132; y += 13) rect(56, y + 11, 208, 1, '#e4d6b8');
    disc(258, 24, 7, '#c83a5a'); icon('heart', 255, 21);
    text('To. ' + KEY[S.pro].name, 56, 20, '#8a6a4a');
    wrap(EV.letters[n.tid][n.lv], 204).slice(0, 6).forEach((s, i) => text(s, 56, 47 + i * 13, '#4a3020'));
    text('From. ' + k.name, 264, 132, '#8a6a4a', 'right');
    button(120, 150, 80, 16, '서랍에 넣기', () => resolveNotice(n, 'close'), { sfx: false });
  }

  function doWork() {
    const w = D.workCoins[S.slot] * (EV && S.gig === S.day ? 2 : 1);
    S.coins += w;
    S.msg = (S.slot ? '밤늦게까지 일했다. ' : '낮에 일했다. ') + w + ' 코인을 벌었다.';
    spendSlot();
  }

  // ───────── 방 꾸미기, 상점 ─────────
  // 스타일 고르는 칸 6개
  function styleTabs(y) {
    D.styleOrder.forEach((s, i) => {
      const x = 199 + i * 19, on = ui.style === s, b = { x, y, w: 18, h: 12, fn: () => { ui.style = s; }, off: false, sfx: 'tab' };
      ui.buttons.push(b);
      rect(x, y, 18, 12, PAL.ink);
      rect(x + 1, y + 1, 16, 10, STY[s].color); rect(x + 1, y + 1, 16, 1, shade(STY[s].color, 40)); rect(x + 7, y + 4, 4, 4, STY[s].acc);
      if (on) { rect(x, y - 1, 18, 1, PAL.gold); rect(x, y + 12, 18, 1, PAL.gold); rect(x - 1, y, 1, 12, PAL.gold); rect(x + 18, y, 1, 12, PAL.gold); }
    });
  }
  function drawDecor() {
    bg(); drawRoom(charsHome(), true); sidePanel();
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
    styleTabs(34);
    ui.hoverItem = null;
    D.items.forEach((it, i) => {
      const x = 200 + (i % 3) * 38, y = 50 + Math.floor(i / 3) * 34, r = remaining(it.id, ui.style), on = ui.sel && ui.sel.id === it.id && ui.sel.st === ui.style;
      itemTile(it, ui.style, x, y, { fn: () => { ui.sel = on ? null : { id: it.id, st: ui.style }; }, off: r <= 0, on, label: r > 0 ? '×' + r : '' });
    });
    button(200, 156, 112, 18, '완료', () => { ui.screen = 'home'; ui.sel = null; save(); }, { icon: 'star' });
    const hv = ui.hoverItem;
    const l1 = ui.sel ? STY[ui.sel.st].name + ' ' + ITEM[ui.sel.id].name + ': 바닥을 눌러 놓으세요.'
      : hv ? STY[ui.style].name + ' ' + ITEM[hv].name + ' · 분위기 +' + ITEM[hv].pt + ' · ' + (remaining(hv, ui.style) > 0 ? '남은 수 ' + remaining(hv, ui.style) : '없음 (상점에서)')
      : '가구를 고른 뒤 바닥을 누르세요. 놓인 가구를 누르면 집어요.';
    msgBox([fitText(l1, 176), moodLine()]);
    drawToast();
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
    bg(); drawRoom(charsHome()); sidePanel();
    styleTabs(34);
    ui.hoverItem = null;
    const sale = EV && S.sale === S.day;
    D.items.forEach((it, i) => {
      const x = 200 + (i % 3) * 38, y = 50 + Math.floor(i / 3) * 34, k = okey(it.id, ui.style), own = S.owned[k] || 0, p = priceOf(it);
      itemTile(it, ui.style, x, y, { fn: () => {
        if (S.coins < p) { toast('코인이 모자라요.'); sfx('no'); return; }
        S.coins -= p; S.owned[k] = own + 1; save(); sfx('coin');
        toast(STY[ui.style].name + ' ' + it.name + ' 구입!');
      }, off: S.coins < p, label: p + '', labelColor: sale ? '#9aff9a' : PAL.gold, sfx: false });
    });
    button(200, 156, 112, 18, '닫기', () => { ui.screen = 'home'; }, { icon: 'back' });
    const hv = ui.hoverItem, st = STY[ui.style];
    const l1 = hv ? st.name + ' ' + ITEM[hv].name + ' · ' + priceOf(ITEM[hv]) + '코인 · 분위기 +' + ITEM[hv].pt + ' · 가진 수 ' + (S.owned[okey(hv, ui.style)] || 0)
      : st.name + ' 가구 · ' + D.abilities[ui.style] + ' 분위기가 쌓여요.';
    msgBox([l1, sale ? '오늘은 벼룩시장! 모두 30% 싸요.' : hv ? '좋아하는 친구: ' + likersOf(hv) : '가구를 가리키면 자세히 보여요.']);
    drawToast();
  }
  // 이 가구를 좋아하는 상대 (방에 가 본 적이 있거나 만나 본 상대만)
  function likersOf(id) {
    if (!id) return '가구에 마우스를 올려 보세요';
    const who = targets().filter(t => D.targets[t].likes.includes(id) && (S.known[t] || (S.visits[t] || 0) > 0));
    return who.length ? who.map(short).join(', ') : '아직 모름';
  }

  // ───────── 대화 ─────────
  // mode: invite(내가 부름), visit(찾아옴), goto(친구 집), out(깜짝 외출), fest(계절 행사)
  // 집에서 만날 때는 생일 > 특별한 장면(호감도 eventAt) > 정해진 장면 차례 > 평범한 만남. 초대하면 가끔 다른 친구도 옴(겹친 약속)
  function pickCasual() {
    const ok = D.casual.filter(s => (!s.weather || weather() === s.weather) && (s.slot == null || s.slot === S.slot) && (!s.pet || S.pet));
    const special = ok.filter(s => s.weather || s.pet || s.slot != null);
    let pool = special.length && Math.random() < .4 ? special : ok;
    if (pool.length > 1) pool = pool.filter(s => s.title !== S.lastCasual);
    const s = pool[rnd(pool.length)];
    S.lastCasual = s.title;
    return s;
  }
  function doubleScene(t, u) {
    const U = KEY[u].name, A = EV.doubleAff;
    return { title: '겹친 약속',
      lines: [['n', '초인종이 한 번 더 울렸다. 문 앞에 ' + josa(U, '이/가') + ' 서 있다.'], ['u', '어? ' + josa(short(t), '이/가') + ' 먼저 와 있었네?'], ['t', '...둘이 아는 사이였어?']],
      choices: [{ t: '셋이 같이 놀자!', a: A[0][0], b: A[0][1], r: '셋이 둘러앉으니 방이 꽉 찼다. 생각보다 셋이 잘 맞았다.' },
        { t: '둘을 서로 소개해 줄게.', a: A[1][0], b: A[1][1], need: A[1][2], r: '금세 둘이 친해져서, 조금 서운할 정도였다.' },
        { t: short(u) + '에게 다음에 오라고 한다.', a: A[2][0], b: A[2][1], r: josa(U, '은/는') + ' 조금 서운한 얼굴로 돌아갔다. 둘만 남은 방이 조용해졌다.' }] };
  }
  // 외출·행사 장면의 배경: [장소 종류, 옵션]
  function placeLook(mode, place, scene) {
    if (mode === 'out') return [place, { time: scene.time, season: season().id }];
    return { blossom: ['park', { season: 'spring', lanterns: true }], maple: ['park', { season: 'autumn', lanterns: true }],
      fireworks: ['fireworks', {}], christmas: ['christmas', {}] }[place] || ['park', { season: season().id }];
  }
  function startTalk(tid, mode, place) {
    const T = D.targets[tid], name = KEY[tid].name, home = mode === 'invite' || mode === 'visit';
    let scene, ev = false, bd = false, extra = null;
    const lines = [];
    if (mode === 'out') scene = T.outings[place];
    else if (mode === 'fest') scene = T.fests[place];
    else if (EV && EV.bdayScenes[tid] && bdayOn(S.day) === tid && !S.bday[tid]) { scene = EV.bdayScenes[tid]; bd = true; }
    else {
      const done = S.evDone[tid] || 0, e = T.events && T.events[done];
      if (e && S.aff[tid] >= D.eventAt[done]) { scene = e; ev = true; }
      else {
        scene = T.scenes[S.visits[tid] || 0] || pickCasual();
        if (mode === 'invite' && EV && Math.random() < EV.doubleChance) {
          const us = targets().filter(u => u !== tid && S.aff[u] >= EV.doubleMinAff && canMeet(u) && (S.last || {})[u] !== S.day);
          if (us.length) { extra = us[rnd(us.length)]; scene = doubleScene(tid, extra); }
        }
      }
    }
    if (mode === 'visit') lines.push(['n', '딩동! 문을 열자 ' + name + '의 모습이 보였다. 방이 궁금해서 찾아왔다고 한다.']);
    else if (mode === 'invite') lines.push(['n', '초인종이 울렸다. 문 앞에 ' + name + '의 모습이 보인다.']);
    else if (mode === 'goto') lines.push(['n', name + '의 집에 놀러 갔다.'], ['t', T.homeLine]);
    else if (mode === 'fest') lines.push(['n', festById(place).name + '. ' + josa(name, '과/와') + ' 함께 왔다.']);
    else lines.push(['n', josa(name, '과/와') + ' ' + D.places[place].name + '에 왔다.']);
    const lp = likedPresent(tid);
    if (home && lp.length && !ev && !bd) lines.push(['t', T.likeLines[lp[0]]]);
    if (home && EV && S.pet && !S.catSeen[tid] && EV.catLines[tid]) { lines.push(['t', EV.catLines[tid]]); S.catSeen[tid] = true; }
    scene.lines.forEach(l => lines.push(l));
    ui.talk = { tid, scene, lines, i: 0, stage: 'lines', reply: '', mode, place, ev, bd, extra, bonus: home ? talkBonus(tid) : 0, t0: ui.t };
    S.pendingVisit = null; S.pendingOut = null; S.pendingFest = null;
    ui.screen = 'talk';
  }
  function addFloat(who, a) {
    ui.floats.push({ s: sign(a), t: ui.t, who });
    if (a >= 8) for (let k = 0; k < 4; k++) ui.floats.push({ heart: true, who, t: ui.t + 120 + k * 110, dx: [-10, 8, -4, 12][k] });
  }
  function choose(c) {
    const tk = ui.talk, name = KEY[tk.tid].name, last = S.last = S.last || {};
    let a = c.a + (c.need ? D.gatedBonus : 0);
    if (c.a > 0) a += tk.bonus;
    S.aff[tk.tid] = clamp(S.aff[tk.tid] + a);
    if (tk.mode === 'out') (S.outs[tk.tid] = S.outs[tk.tid] || []).push(season().id + ':' + tk.place);
    else if (tk.bd) S.bday[tk.tid] = true;
    else if (tk.ev) S.evDone[tk.tid] = (S.evDone[tk.tid] || 0) + 1;
    else if (tk.extra) { /* 겹친 약속은 정해진 장면 차례를 넘기지 않음 */ }
    else if (tk.mode !== 'fest') S.visits[tk.tid] = (S.visits[tk.tid] || 0) + 1;
    last[tk.tid] = S.day;
    tk.reply = c.r; tk.delta = a; tk.stage = 'reply'; tk.t0 = ui.t;
    sfx(a >= 8 ? 'upBig' : a > 0 ? 'up' : 'down');
    addFloat('t', a);
    let d = ' 호감도 ' + sign(a);
    if (tk.extra && c.b != null) {
      S.aff[tk.extra] = clamp(S.aff[tk.extra] + c.b); last[tk.extra] = S.day;
      addFloat('u', c.b); d += ' · ' + short(tk.extra) + ' ' + sign(c.b);
    }
    if (tk.mode === 'out') S.msg = josa(name, '과/와') + ' ' + D.places[tk.place].name + '에 다녀왔다.' + d;
    else if (tk.mode === 'fest') S.msg = josa(name, '과/와') + ' ' + festById(tk.place).name + '에 다녀왔다.' + d;
    else if (tk.bd) S.msg = name + '의 생일을 축하했다.' + d;
    else if (tk.extra) S.msg = name + ', ' + josa(KEY[tk.extra].name, '과/와') + ' 셋이서 시간을 보냈다.' + d;
    else if (tk.mode === 'goto') {
      S.known[tk.tid] = true;
      S.msg = name + '의 방은 ' + KEY[tk.tid].abil.map(s => STY[s].name).join(', ') + ' 가구로 가득했다.' + d;
    } else S.msg = josa(name, '과/와') + ' 시간을 보냈다.' + d;
  }
  function speakerOf(tk, ch) { return ch === 't' ? KEY[tk.tid] : ch === 'p' ? KEY[S.pro] : ch === 'u' && tk.extra ? KEY[tk.extra] : null; }
  function curText(tk) { return tk.stage === 'lines' ? tk.lines[tk.i][1] : tk.stage === 'reply' ? tk.reply : ''; }
  function typedAll(tk) { return ui.fast || Math.floor((ui.t - tk.t0) / TYPE_MS) >= curText(tk).length; }
  function drawTalk() {
    const tk = ui.talk, key = KEY[tk.tid], T = D.targets[tk.tid], choice = tk.stage === 'choice';
    bg();
    const pos = {};
    if (tk.mode === 'out' || tk.mode === 'fest') {
      const [kind, opt] = placeLook(tk.mode, tk.place, tk.scene);
      drawPlace(kind, opt, KEY[S.pro], key);
      pos.t = [kind === 'christmas' ? 136 : 106, 112];
    } else {
      const items = tk.mode === 'goto' ? T.room.items : S.room, look = tk.mode === 'goto' ? T.room : null;
      const ps = freeSpot([[3, 2], [3, 3], [2, 2], [2, 3], [4, 3], [1, 2]], null, items);
      const ts = freeSpot([[5, 2], [5, 3], [6, 2], [6, 3], [4, 2], [7, 2]], [ps], items);
      pos.t = fp(ts[0] + .5, ts[1] + .8);
      const chars = [person(KEY[S.pro], ps[0] + .5, ps[1] + .8, false), person(key, ts[0] + .5, ts[1] + .8, true)];
      if (tk.extra) {
        const us = freeSpot([[6, 3], [7, 3], [5, 3], [6, 4], [4, 4], [2, 4]], [ps, ts], items);
        pos.u = fp(us[0] + .5, us[1] + .8); chars.push(person(KEY[tk.extra], us[0] + .5, us[1] + .8, true));
      }
      drawRoom(chars, false, look, items);
    }
    // 오른쪽 창: 상대, 호감도, 장소
    sidePanel(choice ? 92 : 116);
    rect(201, 35, 3, 8, key.color);
    text(fitText(key.name, 104), 207, 34, '#fff');
    const a = S.aff[tk.tid];
    icon('heart', 201, 47);
    rect(211, 48, 80, 5, '#00000070'); rect(211, 48, Math.round(80 * a / 100), 5, key.color); rect(211, 48, Math.round(80 * a / 100), 1, shade(key.color, 50));
    text(a + '', 312, 45, PAL.gold, 'right');
    text(levelOf(a).name, 202, 57, PAL.sub);
    const where = tk.mode === 'out' ? D.places[tk.place].name : tk.mode === 'fest' ? festById(tk.place).name
      : tk.mode === 'goto' ? short(tk.tid) + '의 방' : tk.bonus ? '방 분위기 보너스 +' + tk.bonus : '';
    if (where) text(where, 202, 69, PAL.dim);
    if (tk.ev || tk.bd || tk.extra) { icon('star', 202, 82); text(fitText(tk.scene.title, 96), 212, 80, PAL.gold); }
    if (tk.extra && !choice) { rect(201, 95, 3, 8, KEY[tk.extra].color); text(short(tk.extra) + ' ' + S.aff[tk.extra], 207, 94, PAL.sub); }
    // 호감도 숫자와 하트가 머리 위로 떠오름
    ui.floats = ui.floats.filter(f => ui.t - f.t < 1500);
    ui.floats.forEach(f => {
      const p = pos[f.who] || pos.t, k = ui.t - f.t;
      if (!p || k < 0) return;
      const y = p[1] - CH - 12 - k / 40;
      if (f.heart) { icon('heart', p[0] + f.dx - 3 + Math.round(Math.sin(k / 150 + f.dx) * 2), y - 6); return; }
      const neg = f.s[0] === '-';
      if (!neg) icon('heart', p[0] - 14, y + 2);
      outlined(f.s, p[0] + 3, y, neg ? '#ff9a9a' : PAL.gold, 'center');
    });
    // 답을 듣는 동안 상대 머리 위 말풍선: 많이 좋으면 하트, 좋으면 음표, 아니면 땀방울
    if (tk.stage === 'reply' && pos.t) emote(pos.t[0] + 7, pos.t[1] - CH - 4, tk.delta >= 8 ? 'heart' : tk.delta > 0 ? 'note' : 'sweat');
    const next = () => { ui.buttons.push({ x: 0, y: 0, w: W, h: H, fn: advance, off: false, sfx: 'next' }); };
    if (choice) {   // 마지막 대사를 위에 남기고 선택지
      panel(4, 96, 312, 81, 'dark');
      const l = tk.lines[tk.lines.length - 1], sp = speakerOf(tk, l[0]);
      const ls = wrap((sp ? sp.name.replace(' 키', '') + ': ' : '') + l[1], 298);
      ls.slice(0, 2).forEach((s, i) => text(s, 10, 100 + i * 11, sp ? PAL.sub : PAL.dim));
      tk.scene.choices.forEach((c, i) => {
        const y = 124 + i * 17, locked = c.need && !abilities().includes(c.need);
        button(8, y, 304, 15, (i + 1) + '. ' + (locked ? '???' : c.t), () => choose(c), { off: locked, left: true, sfx: false });
        if (c.need) { const x = abilTag(c.need, 308, y + 2, locked); if (locked) icon('lock', x - 10, y + 4); }
      });
    } else {
      panel(4, 120, 312, 57, 'dark');
      const ch = tk.stage === 'reply' ? 't' : tk.lines[tk.i][0], sp = speakerOf(tk, ch);
      const full = curText(tk), n = ui.fast ? full.length : Math.floor((ui.t - tk.t0) / TYPE_MS);
      let tx = 12, tw = 296;
      if (sp) { portrait(sp, 10, 129); nameplate(sp, 8, 113); tx = 57; tw = 251; }
      let left = n;
      wrap(full, tw).slice(0, 3).forEach((s, i) => { if (left > 0) text(s.slice(0, left), tx, 130 + i * 12, sp ? '#fff' : PAL.sub); left -= s.length; });
      if (n >= full.length) icon('star', 302, 166 + (Math.floor(ui.t / 300) % 2));
      else if (n % 3 === 0 && n !== tk.blip) { tk.blip = n; sfx('blip'); }
      next();
    }
  }
  function advance() {
    const tk = ui.talk;
    if (!typedAll(tk)) { tk.t0 = -1e9; return; }   // 글자가 다 찍히기 전에 누르면 한 번에 보여 줌
    if (tk.stage === 'lines') { tk.i++; tk.t0 = ui.t; if (tk.i >= tk.lines.length) tk.stage = 'choice'; }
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
    const ts = targets().slice().sort((a, b) => S.aff[b] - S.aff[a]);
    const best = ts[0], lv = levelOf(S.aff[best]), key = KEY[best];
    cue('ending' + S.pro + best, 'ending');
    ['#0e0a28', '#141034', '#1a1442', '#211a50', '#29205c'].forEach((c, i) => rect(0, i * 22, W, 22, c));
    rect(0, 110, W, 70, '#29205c');
    stars(40, 100);
    bursts([60, 160, 262, 110, 220], [40, 22, 36, 60, 64], 20);
    rect(0, 100, W, 80, '#120c2e'); rect(0, 100, W, 1, '#3a2a6a');
    text('1년이 지났다', W / 2, 6, PAL.sub, 'center');
    outlined(lv.name, W / 2, 18, PAL.gold, 'center', BIG);
    bigSprite(138, 100, KEY[S.pro], 1, false); bigSprite(182, 100, key, 1, true);
    icon('heart', 157, 66 + Math.round(Math.sin(ui.t / 300) * 2));
    text(KEY[S.pro].name + ' · ' + key.name, W / 2, 104, '#fff', 'center');
    panel(14, 115, 292, 35, 'dark');
    wrap(D.targets[best].endings[lv.id], 278).slice(0, 2).forEach((s, i) => text(s, W / 2, 121 + i * 12, '#fff', 'center'));
    ts.slice(1, 4).forEach((t, i) => {
      const x = 14 + i * 74;
      rect(x, 154, 3, 8, KEY[t].color); text(fitText(short(t), 44) + ' ' + S.aff[t], x + 6, 153, PAL.dim);
    });
    const outs = Object.keys(S.outs).reduce((a, t) => a + S.outs[t].length, 0), evs = Object.keys(S.evDone).reduce((a, t) => a + S.evDone[t], 0);
    const bds = Object.keys(S.bday || {}).length;
    text('외출 ' + outs + '번 · 특별한 장면 ' + evs + '개' + (EV ? ' · 생일 ' + bds + '번' + (S.pet ? ' · 고양이와 함께' : '') : ''), 14, 166, PAL.dim);
    button(236, 160, 78, 17, '처음으로', () => { S = null; ui.screen = 'title'; try { localStorage.removeItem(SAVE_KEY); } catch (e) {} }, { icon: 'back' });
  }

  // ───────── 날짜 카드, 저녁 띠, 화면 전환 ─────────
  const SEASON_COLOR = { spring: '#f4b8d0', summer: '#6ac8ff', autumn: '#e08a3a', winter: '#e8eef4' };
  function drawOverlays() {
    if (S && ui.screen === 'home') {
      if (ui.seenDay !== S.day) { ui.seenDay = S.day; ui.seenSlot = S.slot; ui.card = { t: ui.t }; sfx('day'); }
      else if (ui.seenSlot !== S.slot) { ui.seenSlot = S.slot; if (S.slot === 1) ui.banner = { t: ui.t, s: '저녁이 되었다' }; }
    }
    if (ui.banner) {
      const k = ui.t - ui.banner.t;
      if (k > 1700) ui.banner = null;
      else {
        const y = Math.round(-16 + Math.min(1, k / 200) * 22 - Math.max(0, (k - 1400) / 300) * 22);
        panel(48, y, 100, 15); icon('moon', 55, y + 4); text(ui.banner.s, 102, y + 2, '#fff', 'center');
      }
    }
    if (ui.card && S) {
      const k = ui.t - ui.card.t, DUR = 1700;
      if (k > DUR && !ui.cardHold) ui.card = null;
      else {
        const a = ui.cardHold ? 1 : Math.max(0, Math.min(1, k / 150, (DUR - k) / 250));
        g.globalAlpha = a * .75; rect(0, 0, W, H, '#0e0a28'); g.globalAlpha = a;
        panel(80, 50, 160, 74);
        rect(82, 52, 156, 3, SEASON_COLOR[season().id]);
        const f = festToday(), wt = weather(), b = bdayOn(S.day);
        text('1년 중 ' + S.day + '일째', 160, 58, PAL.dim, 'center');
        outlined(season().name + ' ' + dayIn() + '일', 160, 72, PAL.gold, 'center', BIG);
        const sub = f ? '오늘은 ' + f.name + '!' : b ? '오늘은 ' + short(b) + '의 생일' : wt === 'rain' ? '비가 내린다' : wt === 'snow' ? '눈이 내린다' : '맑음';
        icon(f ? 'star' : b ? 'cake' : wt === 'clear' ? 'sun' : wt, 160 - textW(sub) / 2 - 11, 107);
        text(sub, 160 + 0, 105, '#fff', 'center');
        g.globalAlpha = 1;
      }
    }
    if (ui.screen !== ui.prev) { ui.prev = ui.screen; ui.fade = ui.t; }
    const fk = (ui.t - ui.fade) / 200;
    if (fk < 1 && !ui.fast) { g.globalAlpha = Math.max(0, 1 - fk) * .9; rect(0, 0, W, H, '#0e0a28'); g.globalAlpha = 1; }
  }

  // ───────── 입력과 반복 ─────────
  function toPoint(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
  }
  // 누른 곳과 뗀 곳이 같은 버튼일 때 실행 (누르는 동안 버튼이 눌린 모양)
  function onDown(e) { const p = toPoint(e); ui.mouse = p; ui.down = true; ui.press = p; }
  function onUp(e) {
    const p = toPoint(e), q = ui.press; ui.mouse = p; ui.down = false; ui.press = null;
    if (!q) return;
    if (ui.card) { if (!ui.cardHold) ui.card = null; return; }
    for (let i = ui.buttons.length - 1; i >= 0; i--) {
      const b = ui.buttons[i];
      if (hit(b, p.x, p.y)) {
        if (!hit(b, q.x, q.y)) return;
        if (b.off) sfx('no');
        else { if (b.sfx) sfx(b.sfx); b.fn(); }
        return;
      }
    }
    if (ui.screen === 'decor') floorClick(p.x, p.y);
  }
  // 키보드: Enter/Space 대사 넘기기, 1~3 선택지, Esc 뒤로
  function onKey(e) {
    if (ui.card) { if (!ui.cardHold) ui.card = null; return; }
    const k = e.key;
    if (ui.screen === 'talk' && ui.talk) {
      const tk = ui.talk;
      if ((k === 'Enter' || k === ' ') && tk.stage !== 'choice') { e.preventDefault(); sfx('next'); advance(); }
      else if (tk.stage === 'choice' && /^[1-3]$/.test(k)) {
        const c = tk.scene.choices[+k - 1];
        if (c && !(c.need && !abilities().includes(c.need))) { sfx('tap'); choose(c); }
      }
      return;
    }
    if (k === 'Escape') {
      if (ui.screen === 'decor' || ui.screen === 'shop') { ui.screen = 'home'; ui.sel = null; save(); }
      else if (ui.screen === 'home') ui.panel = 'main';
      else if (ui.screen === 'pick') ui.screen = 'title';
    }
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
    else if (ui.screen === 'letter') drawLetter();
    else if (ui.screen === 'ending') drawEnding();
    drawOverlays();
    requestAnimationFrame(frame);
  }
  function fit() {
    const s = Math.max(1, Math.floor(Math.min(innerWidth / W, innerHeight / H)));
    cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px';
  }

  // 화면 찍기용 바로가기: index.html?shot=home 등 (저장하지 않음)
  // home decor shop talk talk2 visit phone goto evening invite event ending pick title + 장소·행사 이름
  // 추가: card letter text text2 bday daily(=cat) lost double rain snow pet night
  function shot(name) {
    ui.noSave = true; ui.fast = true;   // 화면 찍기: 글자를 한 번에, 전환 없이, 소리 없이
    const q = new URLSearchParams(location.search);
    newGame(q.get('pro') || 'gasoline');
    S.day = 5; S.coins = 80;
    const add = (id, st, x, y) => { S.owned[okey(id, st)] = (S.owned[okey(id, st)] || 0) + 1; if (x != null) S.room.push({ id, st, x, y }); };
    add('sofa', 'cute', 0, 1); add('shelf', 'myst', 4, 0); add('lamp', 'perf', 5, 0); add('lp', 'scary', 1, 4);
    add('flower', 'humor', 8, 0); add('speaker', 'perf', 8, 3); add('mirror', 'myst', 7, 4); add('flower', 'cute');
    const t0 = q.get('t') || targets()[0], t1 = targets().find(t => t !== t0);
    S.aff[t0] = 42; S.aff[t1] = 35;
    ui.screen = name;
    if (name === 'title') S = null;
    if (name === 'pick') { S = null; ui.allOpen = true; ui.pickSel = 'gasoline'; }
    if (name === 'talk') startTalk(t0, 'invite');
    if (name === 'talk2') { startTalk(t0, 'invite'); ui.talk.stage = 'choice'; }
    if (name === 'reply') { startTalk(t0, 'invite'); choose(ui.talk.scene.choices[0]); ui.floats = []; }
    if (name === 'decor') { ui.sel = { id: 'flower', st: 'cute' }; ui.style = 'cute'; }
    if (name === 'shop') ui.style = 'myst';
    if (name === 'visit') { S.slot = 1; S.pendingVisit = t0; ui.screen = 'home'; }
    if (name === 'phone') { S.pendingOut = { tid: t0, place: 'sea' }; ui.screen = 'home'; }
    if (name === 'goto') { startTalk(t0, 'goto'); ui.talk.i = 1; }
    if (name === 'evening' || name === 'night') { S.slot = 1; ui.screen = 'home'; }
    if (name === 'invite') { ui.screen = 'home'; ui.panel = 'invite'; ui.mouse = { x: 250, y: 90 }; }
    if (name === 'event') { S.aff[t0] = 35; startTalk(t0, 'invite'); ui.talk.i = 1; }
    // 외출과 행사: 그 계절의 날로 옮겨서 보여 줌
    const dayOf = { park: 5, sea: 26, amusement: 47, skate: 68, movie: 5, blossom: 14, fireworks: 35, maple: 56, christmas: 84 };
    if (D.places[name]) { S.day = dayOf[name]; startTalk(t0, 'out', name); ui.talk.i = 1; }
    if (festById(name)) { S.day = dayOf[name]; startTalk(t0, 'fest', name); ui.talk.i = 1; }
    if (name === 'fest') { S.day = 14; S.pendingFest = 'blossom'; ui.screen = 'home'; }
    if (name === 'ending') { S.aff[t0] = 63; S.aff[t1] = 30; S.outs[t0] = ['spring:park', 'summer:sea']; S.evDone[t0] = 2; }
    if (EV) {
      if (name === 'card') { ui.screen = 'home'; S.day = 22; ui.cardHold = true; }
      if (name === 'letter') { ui.screen = 'letter'; ui.letter = { k: 'letter', tid: t0, lv: 'friend' }; S.notices = [ui.letter]; }
      if (name === 'text' || name === 'text2') { ui.screen = 'home'; S.notices = [{ k: 'text', tid: t0, i: 0, rep: name === 'text2' ? 0 : null }]; }
      if (name === 'bday') { ui.screen = 'home'; S.day = EV.birthdays[t0] || 9; S.notices = [{ k: 'bday', tid: t0 }]; }
      if (name === 'daily') { ui.screen = 'home'; S.cat = 1; S.notices = [{ k: 'daily', id: 'cat' }]; }
      if (name === 'lost') { ui.screen = 'home'; S.notices = [{ k: 'daily', id: 'lost', tid: t0 }]; }
      if (name === 'double') {
        S.aff[t1] = 40; S.evDone[t0] = 1; const keep = EV.doubleChance; EV.doubleChance = 1; S.visits[t0] = 1;
        startTalk(t0, 'invite'); EV.doubleChance = keep; ui.talk.i = 2;
      }
      if (name === 'rain') { ui.screen = 'home'; for (let d = 1; d < 63; d++) if (weather(d) === 'rain') { S.day = d; break; } }
      if (name === 'snow') { ui.screen = 'home'; for (let d = 64; d <= 84; d++) if (weather(d) === 'snow') { S.day = d; break; } }
      if (name === 'pet') { ui.screen = 'home'; S.pet = true; }
    }
    if (S) { ui.seenDay = S.day; ui.seenSlot = S.slot; }
    if (name === 'card') ui.seenDay = null;
  }

  window.KV = {
    // 개발용: 지금 상태 보기 (시험 페이지에서 씀)
    debug() { return { S, screen: ui.screen, panel: ui.panel, stage: ui.talk && ui.talk.stage, card: !!ui.card }; },
    // 개발용: 아무렇게나 골라 한 판을 끝까지 돌려 보고 숫자를 돌려줌 (저장하지 않음). 화면은 그리지 않음
    sim(runs, pro) {
      const res = [];
      ui.fast = true;
      for (let r = 0; r < (runs || 1); r++) {
        ui.noSave = true; newGame(pro || 'gasoline'); ui.screen = 'home';
        const n = { talks: 0, lines: 0, works: 0, events: 0, outs: 0, fests: 0, casual: 0, visits: 0, bdays: 0, doubles: 0, notices: 0, letters: 0, texts: 0, rainDays: 0 };
        let guard = 0, lastDay = 0;
        while (S.phase !== 'ending' && guard++ < 4000) {
          if (S.day !== lastDay) { lastDay = S.day; if (weather() === 'rain') n.rainDays++; }
          if (S.pendingVisit) { startTalk(S.pendingVisit, 'visit'); n.visits++; }
          else if (S.notices && S.notices.length) {
            const nn = S.notices[0]; n.notices++;
            if (nn.k === 'letter') { n.letters++; resolveNotice(nn, 0); resolveNotice(nn, 'close'); }
            else if (nn.k === 'bday') resolveNotice(nn, canMeet(nn.tid) ? 0 : 1);
            else if (nn.k === 'text') { n.texts++; resolveNotice(nn, rnd(2)); resolveNotice(nn, 'close'); }
            else resolveNotice(nn, nn.id === 'cat' && S.coins < EV.catMilk ? 1 : 0);
          }
          else if (S.pendingOut) startTalk(S.pendingOut.tid, 'out', S.pendingOut.place);
          else if (S.pendingFest) {
            const t = targets().slice().sort((a, b) => S.aff[b] - S.aff[a])[0];
            if (S.aff[t] >= D.festMinAff) startTalk(t, 'fest', S.pendingFest); else S.pendingFest = null;
          } else {
            const x = Math.random();
            if (x < .3) { doWork(); n.works++; continue; }
            const ts = targets().filter(canMeet), t = ts[rnd(ts.length)];
            startTalk(t, x < .75 ? 'invite' : 'goto');
          }
          if (ui.screen !== 'talk') continue;
          const tk = ui.talk;
          n.talks++; n.lines += tk.lines.length + 2;
          if (tk.ev) n.events++; if (tk.mode === 'out') n.outs++; if (tk.mode === 'fest') n.fests++;
          if (tk.bd) n.bdays++; if (tk.extra) n.doubles++;
          if (D.casual.includes(tk.scene)) n.casual++;
          tk.stage = 'choice';
          const ok = tk.scene.choices.filter(c => !c.need || abilities().includes(c.need));
          choose(ok[rnd(ok.length)]); advance();
        }
        n.day = S.day; n.ended = S.phase === 'ending'; n.pet = !!S.pet; n.coins = S.coins; n.aff = Object.assign({}, S.aff);
        res.push(n);
      }
      ui.fast = false;
      return res;
    },
    init(canvas) {
      cv = canvas; g = cv.getContext('2d');
      cv.addEventListener('pointerdown', onDown);
      cv.addEventListener('pointerup', onUp);
      cv.addEventListener('pointercancel', () => { ui.down = false; ui.press = null; });
      cv.addEventListener('pointerleave', () => { ui.down = false; });
      cv.addEventListener('pointermove', e => { ui.mouse = toPoint(e); cv.style.cursor = ui.buttons.some(b => !b.off && hit(b, ui.mouse.x, ui.mouse.y)) ? 'pointer' : 'default'; });
      addEventListener('keydown', onKey);
      addEventListener('resize', fit); fit();
      const s = new URLSearchParams(location.search).get('shot');
      if (s) shot(s);
      requestAnimationFrame(frame);
    }
  };
})();
