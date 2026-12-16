// KEY:VERSE 시제품: 수치와 글은 모두 이 파일에 모읍니다. 대사는 전부 [임시]입니다.
window.DATA = {
  // 1년 = 계절 4개 x 21일 = 84일. 하루는 낮과 저녁, 행동 두 번
  seasons: [
    { id: 'spring', name: '봄',   place: 'park',      fest: { day: 14, id: 'blossom',   name: '벚꽃 축제' } },
    { id: 'summer', name: '여름', place: 'sea',       fest: { day: 14, id: 'fireworks', name: '불꽃놀이' } },
    { id: 'autumn', name: '가을', place: 'amusement', fest: { day: 14, id: 'maple',     name: '단풍 축제' } },
    { id: 'winter', name: '겨울', place: 'skate',     fest: { day: 21, id: 'christmas', name: '크리스마스' } }
  ],
  seasonDays: 21,
  days: 84,
  slots: ['낮', '저녁'],
  startCoins: 60,
  workCoins: [30, 20],      // 낮, 저녁
  startAffinity: 10,
  festMinAff: 20,           // 축제에 같이 가자고 하면 호감도 20부터 받아 줌
  missDays: 7,              // 그리움: 일주일마다, 7일 넘게 못 만난 상대는 호감도 -missLoss (시작 값 아래로는 안 내려감)
  missLoss: 2,
  eventAt: [30, 60, 80],    // 호감도가 여기에 닿으면 다음 만남에 특별한 장면 (story.js 의 events)
  gatedBonus: 4,            // 능력 선택지를 고르면 같은 선택지의 호감도에 더해짐
  likedBonus: 1,            // 방에 좋아하는 물건 하나당 대화 호감도 +1 (최대 2개)
  moodPerBonus: 4,          // 상대가 좋아하는 분위기 점수 4마다 대화 호감도 +1
  moodBonusMax: 2,
  visitMood: 4,             // 찾아오는 기준: 좋아하는 분위기 점수 + 좋아하는 물건 하나당 2
  outMinAff: 25,            // 깜짝 외출은 호감도 25(편한 사이)부터
  outChance: 0.3,           // 아침에 외출 연락이 올 확률 (손님은 저녁에 옴)

  abilities: { perf: '퍼포먼스', myst: '신비', soc: '사교성', cute: '귀여움', scary: '스캐어리', humor: '유머' },

  // 가구 스타일: 키메이커 능력과 같음. 같은 가구도 스타일마다 색이 다르고, 놓으면 그 분위기 점수가 쌓임.
  // 상대 키는 자기 능력(keys 의 abil)과 같은 분위기를 좋아함
  styleOrder: ['cute', 'soc', 'myst', 'perf', 'humor', 'scary'],
  styles: {
    cute:  { name: '귀여운',   color: '#f0a0c0', acc: '#ffffff' },
    soc:   { name: '아늑한',   color: '#b07a4a', acc: '#f0d8a0' },
    myst:  { name: '신비로운', color: '#5a4a9a', acc: '#9ad8ff' },
    perf:  { name: '화려한',   color: '#d8a838', acc: '#ff5a8a' },
    humor: { name: '유쾌한',   color: '#58b858', acc: '#ffe04a' },
    scary: { name: '으스스한', color: '#34303e', acc: '#d83a3a' }
  },

  homeRoom: { wall: '#8a7ab8', stripe: '#8274b0', base: '#5a4a88', floorA: '#caa977', floorB: '#c4a26f', seam: '#a8875a' },

  // 깜짝 외출 장소. 영화관은 계절마다, 나머지는 그 계절에만(seasons 의 place). 계절마다 친구 한 명과 한 곳에 한 번
  places: {
    movie:     { name: '영화관',   ask: '영화 보러' },
    park:      { name: '공원',     ask: '공원에 소풍' },
    sea:       { name: '바다',     ask: '바다 보러' },
    amusement: { name: '놀이공원', ask: '놀이공원에' },
    skate:     { name: '스케이트장', ask: '스케이트 타러' }
  },

  // 키메이커 data.js 의 엔딩 카드에서 가져온 것(읽기만 함). 도감 기록 id 와 같아야 합니다.
  // abil: 이 키가 가진 능력. 일반 엔딩은 main+sub, 특별 엔딩은 임시로 정함.
  keys: [
    { id: 'gasoline', name: '가솔린 키', color: '#c8402a', abil: ['perf', 'soc'] },
    { id: 'badlove', name: '배드러브 키', color: '#5a3a9a', abil: ['perf', 'myst'] },
    { id: 'freak', name: '프릭키', color: '#d86a1a', abil: ['perf', 'humor'] },
    { id: 'unreal', name: '언릴키', color: '#3a4a8a', abil: ['myst', 'perf'] },
    { id: 'occult', name: '오컬트키', color: '#4a2a5a', abil: ['myst', 'cute'] },
    { id: 'count', name: '백작 키', color: '#6a1a2a', abil: ['myst', 'soc'] },
    { id: 'creature', name: '크리쳐 키', color: '#2a5a4a', abil: ['myst', 'scary'] },
    { id: 'intern', name: '굿앤그 인턴 키', color: '#2a7a6a', abil: ['soc', 'perf'] },
    { id: 'dad', name: '꼼가 아빠 키', color: '#5a6a7a', abil: ['soc', 'cute'] },
    { id: 'beom', name: '범동이 키', color: '#c89a3a', abil: ['soc', 'humor'] },
    { id: 'alien', name: '왹져공주 키', color: '#5ac8a0', abil: ['cute', 'myst'] },
    { id: 'angel', name: '천사 키', color: '#a8c8e8', abil: ['cute', 'soc'] },
    { id: 'mochi', name: '말랑콩떡 키', color: '#e8a0b0', abil: ['cute', 'humor'] },
    { id: 'hunter', name: '헌터 키', color: '#7a2a1a', abil: ['scary', 'perf'] },
    { id: 'blackhunter', name: '헌터 검정키', color: '#1a1a24', abil: ['scary', 'myst'] },
    { id: 'villain', name: '빌런 키', color: '#5a1a6a', abil: ['scary', 'soc'] },
    { id: 'killer', name: '킬러 키', color: '#8a1a1a', abil: ['scary', 'humor'] },
    { id: 'itbeom', name: '잇범 키', color: '#e8b82a', abil: ['humor', 'cute'] },
    { id: 'allround', name: '만능 엔터테이너', color: '#c89a2a', abil: ['perf', 'myst', 'soc', 'cute', 'scary', 'humor'] },
    { id: 'rest', name: '쉬어 가는 해', color: '#4a8aa8', abil: ['myst', 'soc'] },
    { id: 'chubby', name: '뚱키', color: '#d87a3a', abil: ['humor', 'cute'] },
    { id: 'preparing', name: '다음 앨범 준비 중', color: '#6a6a7a', abil: ['perf', 'myst'] }
  ],

  targetPool: ['badlove', 'gasoline', 'angel', 'count', 'mochi', 'killer'],   // 주인공이 이 중 하나면 그 키는 빠짐

  // 가구. flat: 바닥에 깔리는 것(다른 가구와 겹쳐도 됨). pt: 놓았을 때 쌓이는 분위기 점수. 색은 스타일에서 옴
  items: [
    { id: 'rug',     name: '러그',        w: 2, h: 2, ht: 1,  price: 25, pt: 2, flat: true },
    { id: 'table',   name: '탁자',        w: 1, h: 1, ht: 8,  price: 20, pt: 1 },
    { id: 'sofa',    name: '소파',        w: 2, h: 1, ht: 10, price: 40, pt: 3 },
    { id: 'lamp',    name: '조명',        w: 1, h: 1, ht: 18, price: 15, pt: 1 },
    { id: 'flower',  name: '화분',        w: 1, h: 1, ht: 11, price: 15, pt: 1 },
    { id: 'lp',      name: 'LP플레이어',  w: 1, h: 1, ht: 8,  price: 30, pt: 2 },
    { id: 'mirror',  name: '미러볼',      w: 1, h: 1, ht: 16, price: 40, pt: 2 },
    { id: 'speaker', name: '스피커',      w: 1, h: 1, ht: 14, price: 35, pt: 2 },
    { id: 'shelf',   name: '책장',        w: 1, h: 1, ht: 24, price: 30, pt: 2 }
  ],
  // 가진 가구는 '가구id:스타일' 로 셈
  startRoom: [{ id: 'rug', st: 'soc', x: 3, y: 2 }, { id: 'table', st: 'soc', x: 4, y: 2 }],
  startOwned: { 'rug:soc': 1, 'table:soc': 1 },

  targets: {
    badlove: {
      likes: ['lp', 'lamp'],
      likeLines: { lp: '...이 LP플레이어, 네 거야? 틀어 봐도 돼?', lamp: '조명이 낮아서 좋다. 꼭 밤 같아.' },
      homeLine: '어두워도 괜찮지? 불을 다 켜면 생각이 흩어져서.',
      room: { wall: '#3e3458', stripe: '#382e50', base: '#241c38', floorA: '#6a5a5a', floorB: '#625252', seam: '#4a3c3e',
        items: [{ id: 'shelf', st: 'myst', x: 0, y: 0 }, { id: 'lamp', st: 'perf', x: 2, y: 0 }, { id: 'lp', st: 'myst', x: 5, y: 0 },
          { id: 'lamp', st: 'myst', x: 6, y: 0 }, { id: 'speaker', st: 'perf', x: 8, y: 1 }, { id: 'sofa', st: 'myst', x: 0, y: 3 },
          { id: 'rug', st: 'myst', x: 3, y: 2 }] },
      outings: {
        movie: { lines: [['n', '늦은 밤, 사람이 거의 없는 상영관.'], ['t', '심야 영화 좋아해? 이 시간엔 우리 둘뿐이야.']],
          choices: [
            { t: '팝콘 같이 먹자.', a: 6, r: '...반 나눠. 소금 많은 쪽 줄게.' },
            { t: '영화보다 네 옆얼굴을 봤어.', a: 6, need: 'myst', r: '...들켰네. 사실 나도 그랬어.' },
            { t: '졸려...', a: 1, r: '어깨 빌려줄게. 끝나면 깨울게.' }] },
        sea: { time: 'night', lines: [['n', '새벽 바다. 파도 소리만 들린다.'], ['t', '여기서 가사가 제일 잘 써져. 너한테만 알려주는 곳이야.']],
          choices: [
            { t: '여기는 비밀로 할게.', a: 7, r: '...고마워. 다음에 또 오자.' },
            { t: '파도 소리에 맞춰 흥얼거려 볼까?', a: 6, need: 'perf', r: '파도 박자에 맞춰 흥얼거리자, 그가 처음으로 크게 웃었다.' },
            { t: '추워, 이제 가자.', a: -1, r: '...그래. 따뜻한 거 사 줄게.' }] }
      },
      scenes: [
        { title: '한밤의 첫 방문',
          lines: [['t', '늦게 와서 미안. 이 시간이 편해서.']],
          choices: [
            { t: '괜찮아, 나도 밤이 좋아.', a: 5, r: '...다행이다. 낮은 좀 시끄럽거든.' },
            { t: '왜 항상 밤이야?', a: 2, r: '조용하니까. 생각이 정리돼.' },
            { t: '어둠 속에서 보이는 게 더 많지.', a: 6, need: 'myst', r: '...방금 그 말, 오래 기억할게.' }] },
        { title: '가사 노트',
          lines: [['t', '요즘 가사를 쓰고 있어. 한 줄이 안 풀려.']],
          choices: [
            { t: '같이 읽어 봐도 돼?', a: 5, r: '창피한데... 줄게. 천천히 읽어.' },
            { t: '억지로 하지 말고 쉬어.', a: 3, r: '쉬면 더 안 쓰게 되는데... 근데 맞는 말이야.' },
            { t: '몸으로 박자를 타 보자.', a: 6, need: 'perf', r: '일어서서 박자를 타 보니, 막혀 있던 한 줄이 풀렸다.' }] },
        { title: '비 오는 밤',
          lines: [['t', '비 소리 좋아해? 창문 열어도 돼?']],
          choices: [
            { t: '우산 같이 쓸래?', a: 5, r: '...좋아. 어깨가 좀 젖어도 괜찮아.' },
            { t: '말없이 같이 있어 주는 것도 대화지.', a: 6, need: 'soc', r: '그래. 오늘은 아무 말도 안 해도 되겠다.' },
            { t: '난 비가 싫어.', a: -2, r: '...그래도 오늘은 같이 있자.' }] },
        { title: '이름 없는 노래',
          lines: [['t', '너한테 처음 들려주는 노래야. 아직 제목이 없어.']],
          choices: [
            { t: '제목은 우리가 같이 짓자.', a: 7, r: '...같이. 좋다, 그 말.' },
            { t: '소름 돋았어. 좋은 뜻으로.', a: 6, need: 'scary', r: '큭, 그거 최고의 칭찬이야.' },
            { t: '잘 모르겠어.', a: -1, r: '솔직해서 좋아. 다시 들려줄게.' }] }
      ],
      endings: {
        special: '긴 밤의 끝에서 그는 제목이 생긴 노래를 들려주었다. 제목은 둘만 아는 말이었다.',
        precious: '밤마다 불이 켜진 창문 하나. 서로에게 가장 소중한 안부가 되었다.',
        friend: '늦은 시간에도 편하게 찾아갈 수 있는 사이가 되었다.',
        none: '그의 노래는 아직 제목이 없다. 어쩌면 다음 계절에.'
      } },
    gasoline: {
      likes: ['mirror', 'speaker'],
      likeLines: { mirror: '미러볼이다! 불 끄고 같이 돌려 보자!', speaker: '스피커 빵빵하네! 한 곡만 틀자!' },
      homeLine: '어서 와! 여기서 밤새 춤춘 적도 있어!',
      room: { wall: '#e08a5a', stripe: '#d88050', base: '#a04a30', floorA: '#caa977', floorB: '#c4a26f', seam: '#a8875a',
        items: [{ id: 'speaker', st: 'perf', x: 1, y: 0 }, { id: 'mirror', st: 'perf', x: 4, y: 0 }, { id: 'lamp', st: 'soc', x: 6, y: 0 },
          { id: 'speaker', st: 'perf', x: 8, y: 1 }, { id: 'sofa', st: 'soc', x: 0, y: 3 }, { id: 'rug', st: 'perf', x: 5, y: 3 },
          { id: 'table', st: 'soc', x: 2, y: 3 }] },
      outings: {
        movie: { lines: [['t', '액션 영화 예매했어! 맨 앞줄로!']],
          choices: [
            { t: '맨 앞줄 최고지!', a: 6, r: '역시! 목 아파도 후회 없어!' },
            { t: '나가서 주인공 흉내 내 보자.', a: 6, need: 'humor', r: '영화관을 나오자마자 둘이 주인공 흉내를 냈다. 지나가던 사람들도 웃었다.' },
            { t: '로맨스 보고 싶었는데.', a: 2, r: '어... 그럼 다음엔 네가 골라! 약속!' }] },
        sea: { time: 'day', lines: [['n', '한낮의 바다. 모래가 뜨겁다.'], ['t', '바다다아아! 누가 먼저 물에 닿나 내기!']],
          choices: [
            { t: '간다!', a: 7, r: '헉헉... 비겼다! 아니, 내가 이겼어!' },
            { t: '파도 앞에서 춤 한판?', a: 6, need: 'perf', r: '모래사장이 무대가 됐다. 파도가 박수를 쳐 줬다.' },
            { t: '난 여기 앉아 있을게.', a: 1, r: '그럼 내가 조개 주워 올게! 기다려!' }] }
      },
      scenes: [
        { title: '불붙은 하루',
          lines: [['t', '오늘도 불 붙었어! 너도 에너지 좀 충전해 갈래?']],
          choices: [
            { t: '좋아, 같이 달려 보자!', a: 5, r: '그래, 그 표정이야!' },
            { t: '좀 천천히 가면 안 돼?', a: 1, r: '천천히...? 해 볼게. 너랑이라면.' },
            { t: '지금 바로 춤 대결?', a: 6, need: 'perf', r: '콜! 거실이 무대가 됐다.' }] },
        { title: '무대 위 실수',
          lines: [['t', '어제 무대에서 실수했어. 근데 관객이 웃어 줬어.']],
          choices: [
            { t: '그게 네 매력이야.', a: 5, r: '...그렇게 말해 주니까 힘난다.' },
            { t: '다음엔 일부러 실수해서 웃기자.', a: 6, need: 'humor', r: '푸하하! 그거 진짜 해 보자!' },
            { t: '조심했어야지.', a: -2, r: '...맞는 말인데, 좀 아프네.' }] },
        { title: '야식 시간',
          lines: [['t', '배고파! 뭐 먹을까? 라면? 치킨?']],
          choices: [
            { t: '라면 끓여 줄게.', a: 6, r: '진짜? 네 라면은 왜 이렇게 맛있지!' },
            { t: '둘 중 하나만 골라 줘, 눈빛 쏘기!', a: 6, need: 'cute', r: '크윽, 그 눈빛 반칙이야. 둘 다 시키자!' },
            { t: '밤에 먹으면 안 돼.', a: -1, r: '엥, 오늘만! 오늘만이라니까!' }] },
        { title: '옥상의 불꽃',
          lines: [['t', '옥상에서 불꽃 같이 볼래? 네 생각이 났어.']],
          choices: [
            { t: '당연하지.', a: 7, r: '...헤헤. 가자, 담요 챙겨!' },
            { t: '소원은 말하면 안 돼, 비밀로.', a: 6, need: 'myst', r: '비밀이라... 그래, 우리 둘만 알자.' },
            { t: '추운데 그냥 집에 있자.', a: -1, r: '그럼 창문으로라도 같이 보자!' }] }
      ],
      endings: {
        special: '터지는 불꽃 아래, 서로의 이름을 부른 밤. 둘은 누구보다 특별한 사이가 되었다.',
        precious: '무대 뒤에서 가장 먼저 찾는 얼굴. 서로에게 소중한 사이가 되었다.',
        friend: '언제든 웃으며 달려올 수 있는 편한 사이가 되었다.',
        none: '아직은 불씨 하나. 다음 계절에 다시 불이 붙을지도 모른다.'
      } },
    angel: {
      likes: ['flower', 'sofa'],
      likeLines: { flower: '꽃이다... 물은 내가 줄까?', sofa: '소파 푹신하다. 여기서 낮잠 자고 싶어.' },
      homeLine: '어서 와... 화분들한테도 인사해 줘.',
      room: { wall: '#ecdcf0', stripe: '#e4d0ea', base: '#c8b0d8', floorA: '#e8d4b8', floorB: '#e0ccb0', seam: '#c8b090',
        items: [{ id: 'flower', st: 'cute', x: 0, y: 0 }, { id: 'flower', st: 'soc', x: 1, y: 0 }, { id: 'sofa', st: 'cute', x: 2, y: 1 },
          { id: 'flower', st: 'cute', x: 8, y: 0 }, { id: 'rug', st: 'cute', x: 5, y: 2 }, { id: 'table', st: 'soc', x: 7, y: 3 },
          { id: 'lamp', st: 'cute', x: 8, y: 2 }] },
      outings: {
        movie: { lines: [['t', '이 영화, 슬프대... 울면 어떡하지.']],
          choices: [
            { t: '손수건 챙겨 왔어.', a: 7, r: '...준비성 최고야. 고마워.' },
            { t: '울어도 괜찮아. 나도 울 거야.', a: 6, need: 'soc', r: '영화가 끝나고, 둘 다 눈이 빨개진 채로 웃었다.' },
            { t: '안 슬플걸?', a: 0, r: '...그럼 다행이고.' }] },
        sea: { time: 'dusk', lines: [['n', '해 질 녘 바다.'], ['t', '바다 색이 하늘이랑 똑같아. 경계가 안 보여.']],
          choices: [
            { t: '같이 조개 줍자.', a: 6, r: '예쁜 거 찾으면 너 줄게.' },
            { t: '모래에 네 이름 써 줄게.', a: 6, need: 'cute', r: '파도가 이름을 지우기 전에, 그가 얼른 사진을 찍었다.' },
            { t: '햇볕 뜨거워.', a: -1, r: '앗, 그늘로 가자. 모자 같이 쓸래?' }] }
      },
      scenes: [
        { title: '차 한 잔',
          lines: [['t', '안녕... 차 한 잔 마셔도 될까? 아무 데나 앉아도 돼?']],
          choices: [
            { t: '편하게 있어.', a: 5, r: '고마워. 마음이 놓여.' },
            { t: '내 쿠션 줄게. 푹신해.', a: 6, need: 'cute', r: '와... 이거 안고 있으면 하루 종일 있겠다.' },
            { t: '나 지금 좀 바빠.', a: -3, r: '아... 그럼 조용히 있을게.' }] },
        { title: '잠 못 드는 밤',
          lines: [['t', '요즘 잠을 못 잤어. 괜히 걱정이 많아져.']],
          choices: [
            { t: '내가 들어 줄게.', a: 6, r: '고마워... 말하고 나니 좀 가벼워졌어.' },
            { t: '내일 같이 산책하자, 약속.', a: 6, need: 'soc', r: '약속이야. 새끼손가락 걸자.' },
            { t: '다들 그래.', a: -1, r: '...그렇긴 하지. 그래도 고마워.' }] },
        { title: '시드는 화분',
          lines: [['t', '작은 화분이 시들까 봐 매일 들여다보게 돼.']],
          choices: [
            { t: '같이 물 줘 볼까?', a: 6, r: '응! 우리 둘이 키우면 잘 자랄 거야.' },
            { t: '식물은 마음을 알아본대.', a: 6, need: 'myst', r: '정말? 그럼 매일 말 걸어 줘야겠다.' },
            { t: '그냥 새로 사.', a: -3, r: '...이 아이는 이 아이인데.' }] },
        { title: '쓰다 만 편지',
          lines: [['t', '이거, 쓰다 만 편지야. 네게 주려고 했어.']],
          choices: [
            { t: '지금 읽어도 돼?', a: 7, r: '아, 부끄러워... 응, 읽어 줘.' },
            { t: '맞춤법 검사해 줄게!', a: 5, need: 'humor', r: '풋, 고마워. 오히려 긴장이 풀렸어.' },
            { t: '나중에 읽을게.', a: 1, r: '그래. 천천히, 나중에 읽어 줘.' }] }
      ],
      endings: {
        special: '마지막 장까지 쓴 편지를 건네받았다. 이제는 서로가 서로에게 특별한 사이.',
        precious: '아무 말 없이도 곁에 있어 주는, 서로에게 소중한 사이가 되었다.',
        friend: '차 한 잔을 같이 마실 수 있는 편한 사이가 되었다.',
        none: '편지는 서랍에 남았다. 다음 계절에는 부칠 수 있기를.'
      } }
  },

  // 정해진 장면을 다 본 뒤의 평범한 만남. 누구와도 쓸 수 있는 말투로. 같은 것이 연달아 나오지 않게 고름
  casual: [
    { title: '평범한 하루', lines: [['t', '오늘도 만나서 좋다.']],
      choices: [
        { t: '나도 보고 싶었어.', a: 3, r: '...그렇게 말해 주니까 좋다.' },
        { t: '조금만 더 있다 갈래.', a: 2, r: '그럼 한 시간만 더 있자.' },
        { t: '오늘은 좀 피곤해.', a: 0, r: '그럼 조용히 같이 있자.' }] },
    { title: '야식', lines: [['n', '배에서 꼬르륵 소리가 났다.'], ['t', '방금 그거... 너지?']],
      choices: [
        { t: '같이 뭐 시켜 먹자.', a: 3, r: '좋아. 메뉴는 내가 고를게.' },
        { t: '라면 끓여 줄게.', a: 3, r: '네가 끓이는 라면은 이상하게 맛있어.' },
        { t: '아닌데?', a: 1, r: '거짓말. 다 들렸어.' }] },
    { title: '노래 한 곡', lines: [['t', '요즘 자꾸 듣는 노래가 있어. 들어 볼래?']],
      choices: [
        { t: '이어폰 한쪽 줘.', a: 4, r: '...한쪽씩 나눠 끼니까 좀 가깝네.' },
        { t: '스피커로 크게 틀자.', a: 2, r: '이웃집에서 뭐라 하면 네가 책임져.' },
        { t: '춤 붙여 볼까?', a: 3, need: 'perf', r: '즉석 안무가 생각보다 멋져서 둘 다 놀랐다.' }] },
    { title: '사진', lines: [['t', '휴대폰 사진첩 정리하다가 우리 사진 찾았어.']],
      choices: [
        { t: '나도 보여 줘!', a: 3, r: '여기... 이때 너 표정 진짜 웃기다.' },
        { t: '그거 나한테도 보내 줘.', a: 3, r: '보냈어. 배경 화면 하면 안 돼, 부끄러우니까.' },
        { t: '이건 지워야 해. 내 흑역사야.', a: 3, need: 'humor', r: '절대 안 지워. 평생 간직할 거야.' }] },
    { title: '비 오는 날', lines: [['n', '창밖으로 비가 쏟아진다.'], ['t', '우산 안 가져왔는데... 그칠 때까지 있어도 돼?']],
      choices: [
        { t: '그럼. 천천히 가.', a: 3, r: '고마워. 비 덕분이네.' },
        { t: '우산 빌려줄게.', a: 1, r: '아... 응. 고마워. 다음에 돌려주러 올게.' },
        { t: '비 그칠 때까지 보드게임 하자.', a: 3, need: 'soc', r: '세 판 내리 졌다. 비는 진작 그쳤는데 아무도 말하지 않았다.' }] },
    { title: '고민', lines: [['t', '요즘 이상하게 잠이 안 와. 너는 잘 자?']],
      choices: [
        { t: '잠 안 올 때 전화해.', a: 4, r: '...진짜 한다? 새벽 세 시에도.' },
        { t: '따뜻한 우유 마셔 봐.', a: 2, r: '고전적인 방법이네. 해 볼게.' },
        { t: '잠이 안 오는 밤엔 다 이유가 있대.', a: 3, need: 'myst', r: '그 이유가... 너였으면 좋겠다.' }] },
    { title: '간식 내기', lines: [['t', '가위바위보 해서 지는 사람이 편의점 다녀오기!']],
      choices: [
        { t: '좋아, 덤벼!', a: 3, r: '...졌다. 다녀올게. 뭐 먹을래?' },
        { t: '그냥 같이 가자.', a: 3, r: '그래, 그게 더 재밌겠다.' },
        { t: '나 대신 가 주면 안 돼...?', a: 3, need: 'cute', r: '그 눈빛 반칙이야. 갔다 올게.' }] },
    { title: '창밖 구경', lines: [['n', '둘이 나란히 창밖을 보고 있다.'], ['t', '이렇게 아무것도 안 하는 것도 좋다.']],
      choices: [
        { t: '응. 너랑이라 좋아.', a: 4, r: '...갑자기 그런 말 하면 반칙이야.' },
        { t: '심심하지 않아?', a: 1, r: '전혀. 너는 심심해?' },
        { t: '저기 저 그림자, 아까부터 안 움직여...', a: 3, need: 'scary', r: '으악! ...장난이지? 장난이라고 해 줘.' }] }
  ],

  levels: [   // 호감도가 이 이상이면 (큰 것부터 확인)
    { min: 80, id: 'special', name: '특별한 사이' },
    { min: 50, id: 'precious', name: '소중한 사이' },
    { min: 25, id: 'friend', name: '편한 사이' },
    { min: 0,  id: 'none', name: '스쳐 간 사이' }
  ]
};
