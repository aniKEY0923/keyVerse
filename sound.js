// 효과음. 키메이커 sound.js 와 같은 방식: 소리 파일 없이 브라우저에서 8비트 소리를 바로 만듭니다(Web Audio).
// 브라우저는 사람이 화면을 누르기 전에는 소리를 막으므로, 처음 누를 때 켭니다.
// 끄고 켜기는 타이틀의 '소리' 버튼. 저장 키 keyverse-sound
(function () {
  const KEY = 'keyverse-sound';
  let ctx = null, master = null;
  let on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch (e) {}

  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }
  document.addEventListener('pointerdown', unlock, true);
  document.addEventListener('keydown', unlock, true);

  // 음 하나. at: 지금부터 몇 초 뒤, dur: 길이(초), slide: 끝 음높이
  function tone(freq, at, dur, type, vol, slide) {
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(), v = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.linearRampToValueAtTime(slide, t + dur);
    v.gain.setValueAtTime(0, t);
    v.gain.linearRampToValueAtTime(vol || 0.2, t + 0.008);
    v.gain.setValueAtTime(vol || 0.2, t + dur * 0.6);
    v.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(v); v.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  let noiseBuf = null;
  function noise(at, dur, vol, cut) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime + at;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'lowpass'; f.frequency.value = cut || 1500;
    v.gain.setValueAtTime(vol, t);
    v.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(f); f.connect(v); v.connect(master);
    s.start(t); s.stop(t + dur + 0.02);
  }

  // 음 여러 개를 차례로. notes: [주파수, 길이] 목록
  function seq(notes, type, vol, gap) {
    let at = 0;
    for (const [f, d] of notes) { if (f) tone(f, at, d, type, vol); at += d + (gap || 0); }
  }

  const N = { G3: 196, C4: 262, D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, B4: 494, C5: 523, D5: 587, E5: 659, F5: 698, G5: 784, A5: 880, B5: 988, C6: 1047, E6: 1319, G6: 1568 };

  const SOUNDS = {
    tap() { tone(N.A5, 0, 0.035, 'square', 0.07); },
    next() { noise(0, 0.03, 0.05, 900); },                                       // 대사 넘기기
    tab() { tone(N.E6, 0, 0.03, 'triangle', 0.12); },
    coin() { seq([[N.B5, 0.05], [N.E6, 0.14]], 'square', 0.09); },                // 사기, 일하기
    no() { tone(N.C4, 0, 0.12, 'square', 0.08, N.G3); },                          // 안 됨
    place() { noise(0, 0.05, 0.12, 600); tone(N.G3, 0, 0.06, 'triangle', 0.2); }, // 가구 놓기
    pickup() { tone(N.C5, 0, 0.07, 'triangle', 0.16, N.G5); },                    // 가구 집기
    bell() { tone(N.E5, 0, 0.32, 'triangle', 0.24); tone(N.C5, 0.34, 0.5, 'triangle', 0.22); },   // 딩동
    phone() {                                                                     // 띠링 띠링
      [0, 0.26].forEach(a => { tone(N.E6, a, 0.05, 'square', 0.06); tone(N.G6, a + 0.06, 0.05, 'square', 0.06); tone(N.E6, a + 0.12, 0.06, 'square', 0.06); });
    },
    up() { seq([[N.E5, 0.06], [N.A5, 0.09]], 'square', 0.1); },                  // 호감도 오름
    upBig() {                                                                     // 많이 오름
      seq([[N.C5, 0.06], [N.E5, 0.06], [N.G5, 0.06], [N.C6, 0.16]], 'square', 0.11);
      tone(N.G6, 0.26, 0.08, 'triangle', 0.12);
    },
    down() { seq([[N.G4, 0.12], [N.F4, 0.24]], 'triangle', 0.18); },              // 호감도 내림
    go() { seq([[N.C5, 0.07], [N.G5, 0.07], [N.C6, 0.12]], 'triangle', 0.18); },  // 놀러 가기, 외출 시작
    blip() { tone(N.A5 + Math.random() * 60, 0, 0.018, 'square', 0.025); },       // 글자가 찍힐 때 (아주 작게)
    day() { seq([[N.G5, 0.08], [N.C6, 0.18]], 'triangle', 0.13); },              // 새 날
    paper() { noise(0, 0.08, 0.1, 3000); noise(0.11, 0.07, 0.08, 2400); },        // 편지 펼치기
    meow() { tone(N.A5, 0, 0.09, 'triangle', 0.12, N.E6); tone(N.E6, 0.09, 0.2, 'triangle', 0.1, N.G5); },   // 고양이
    pop() { tone(N.C6, 0, 0.05, 'square', 0.07, N.G6); },                         // 알림
    ending() {
      seq([[N.G4, 0.14], [N.C5, 0.14], [N.E5, 0.14], [N.G5, 0.28], [N.E5, 0.14], [N.G5, 0.14], [N.C6, 0.6]], 'triangle', 0.2);
      seq([[N.C4, 0.56], [N.G4, 0.42], [N.C5, 0.6]], 'square', 0.05);
    }
  };

  window.Sfx = {
    play(name, arg) {
      if (!on || !ctx || ctx.state !== 'running' || !SOUNDS[name]) return;
      try { SOUNDS[name](arg); } catch (e) {}
    },
    get on() { return on; },
    toggle() {
      on = !on;
      try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) {}
      if (on) { unlock(); setTimeout(() => window.Sfx.play('up'), 30); }
      return on;
    }
  };
})();
