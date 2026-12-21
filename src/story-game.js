// ============================================================================
// ВНУТРЕННЯЯ ПИКСЕЛЬНАЯ ИГРА-ИСТОРИЯ (ДЕМО ДЛЯ ЗАКАЗЧИКОВ)
// 6 уникальных пиксельных локаций + 6 разнообразных мини-игр +
// кинематографичное проявление Polaroid-фотографий каждого месяца.
// ============================================================================

const W = 270;
const H = 480;
const FONT = '"Press Start 2P", monospace';

const DEFAULT_CFG = {
  A: 'АЛЕКС',
  B: 'ЛИЗА',
  letter: [
    'Привет, любимая!',
    'Спасибо за каждый день этого невероятного года.',
    'От самого первого вечера и до сегодняшнего дня — каждый момент рядом с тобой бесценен.',
    'Это демо-письмо: сюда мы добавим ваше настоящее личное поздравление.',
    'Я люблю тебя.',
    'Твой Алекс',
  ],
};

const QUIZ_QUESTIONS = [
  {
    q: 'С чего началась наша история?',
    opts: ['Знакомство на улице', 'Случайный звонок', 'Общий чат'],
    ans: 0,
    ok: 'Точно! И за углом сразу нашлась та самая кофейня.',
    bad: 'С того самого вечера на улице! Как такое забыть.',
  },
  {
    q: 'Идеальный осенний вечер — это...',
    opts: ['Кофейня и дождь', 'Стоять в пробке', 'Делать отчёты'],
    ans: 0,
    ok: 'Да! Тёплый кофе, дождь за окном и мы вдвоём.',
    bad: 'Конечно кофейня с кофе и дождём за окном!',
  },
  {
    q: 'Главное правило в любую погоду?',
    opts: ['Быть рядом!', 'Сидеть по домам', 'Ждать лета'],
    ans: 0,
    ok: 'Идеальный ответ! (Сюда добавим ваши личные вопросы)',
    bad: 'Правильный ответ — быть рядом! (Вопросы делаются под вашу пару)',
  },
];

const FULL_DEMO_SCENES = [];

function pickBgForChapter(chapter) {
  const map = {
    mar: 0, // Концерт
    apr: 1, // Парк сакуры
    may: 2, // Дача и костёр
    jun: 2, // Летний вечер у озера
    jul: 3, // Закат и колесо обозрения
    aug: 3, // Остров мечты / парк аттракционов
    sep: 4, // Осенняя кофейня с дождём
    oct: 4, // Уютная кофейня
    nov: 5, // Первый снег и ночной город
    dec: 5, // Новогодний город и ёлка
  };
  return map[chapter.id] ?? 1;
}

function buildMonthEpisode(chapter, items) {
  const bg = pickBgForChapter(chapter);
  const photoItems = items.filter((it) => it.type === 'image');

  // Март — живое знакомство на улице + мини-игра «Собери смелость!»
  if (chapter.id === 'mar') {
    const marSteps = [
      ['say', '', 'Март. Тёплая вечерняя улица и свет уличных фонарей...'],
      ['walk', 95, -40],
      ['say', 'M', 'Вот это встреча... Если не подойду сейчас — потом точно пожалею.'],
      ['emo', 'M', '!'],
      ['say', 'M', 'Ладно, главное — не растеряться. Соберись!'],
      ['catch', 'СОБЕРИ СМЕЛОСТЬ!'],
      ['walk', 95, 170],
      ['say', 'M', 'Привет! Извини, что вот так сразу... Можно на пару слов?'],
      ['emo', 'A', '?'],
      ['say', 'A', 'Привет! Удивил, конечно. Ну давай — что за срочный разговор?'],
      ['say', 'M', 'Я просто шёл мимо и понял: если не познакомлюсь сейчас, буду вспоминать об этом весь вечер.'],
      ['emo', 'A', '♥'],
      ['say', 'A', 'Звучит честно. Кстати, за углом открылась классная кофейня — нам по пути?'],
      [
        'ask',
        'Что ответишь?',
        [
          ['Конечно, пойдём!', 'Отлично, тогда показываю дорогу!'],
          ['Только если кофе с меня', 'Договорились! Хорошее начало вечера.'],
        ],
      ],
      ['save'],
    ];
    if (photoItems.length > 0) marSteps.push(['photoDeck']);
    marSteps.push(
      ['walk', 120, 150],
      ['say', '', 'Так и началась их история — с одного смелого шага и чашки кофе ❤️'],
      ['finish']
    );
    return {
      scenes: [{ bg: 0, n: chapter.name, d: chapter.signLabel || chapter.title, s: marSteps }],
      photoItems,
    };
  }

  const steps = [
    ['say', '', `${chapter.name}. ${chapter.title}...`],
    ['walk', 102, 166],
    ['say', 'M', chapter.dialogue || `Помнишь этот момент в ${chapter.name.toLowerCase()}?`],
    ['emo', 'A', '♥'],
    ['say', 'A', chapter.note || 'Конечно помню! Такие вечера не забываются.'],
    [
      'ask',
      `Сохранить ${chapter.name.toLowerCase()} в воспоминания?`,
      [
        ['Да, навсегда!', 'Сохранено! Смотрим кадры этого месяца.'],
        ['Он уже в сердце', 'Тогда проявим наши фотографии!'],
      ],
    ],
    ['save'],
  ];

  // Показываем только фото текущего месяца!
  if (photoItems.length > 0) {
    steps.push(['photoDeck']);
  }

  // Уникальная мини-игра для каждого месяца/сезона
  if (chapter.id === 'dec25' || chapter.id === 'jan26' || chapter.id === 'feb26') {
    steps.push(
      ['say', 'A', 'Зимние огоньки такие красивые! Помоги зажечь всю гирлянду!'],
      ['lights'],
      ['hug'],
      ['say', 'M', 'Теперь на улице совсем тепло и волшебно!'],
      ['finish']
    );
  } else if (chapter.id === 'apr') {
    steps.push(
      ['say', 'M', 'Цветущий парк и особенный момент... Поймай ритм сердца!'],
      ['rhythm'],
      ['hug'],
      ['kiss'],
      ['say', 'A', 'Самый тёплый день апреля...'],
      ['finish']
    );
  } else if (chapter.id === 'may' || chapter.id === 'jun') {
    steps.push(
      ['hug'],
      ['say', 'A', 'У костра так здорово! Налей нам горячего чая?'],
      ['pour']
    );
  } else if (chapter.id === 'jul') {
    steps.push(
      ['say', 'M', 'Смотри, сколько ярких воспоминаний! Найдём все пары?'],
      ['memory'],
      ['hug'],
      ['say', 'A', 'Мы помним каждую мелочь!'],
      ['finish']
    );
  } else if (chapter.id === 'aug') {
    steps.push(
      ['say', 'M', 'Смотри, падают звёзды! Поймай наши желания!'],
      ['catch', 'ЛОВИ ЖЕЛАНИЯ!'],
      ['hug'],
      ['say', 'A', 'Поймали все до одного!'],
      ['finish']
    );
  } else if (chapter.id === 'sep' || chapter.id === 'oct') {
    steps.push(
      ['say', 'A', 'За окном дождь, в кружках какао... Сыграем в квиз о нас?'],
      ['quiz'],
      ['hug'],
      ['say', 'M', 'Мы идеальная команда!'],
      ['finish']
    );
  } else if (chapter.id === 'nov') {
    steps.push(
      ['say', 'A', 'Первый снег! Помоги зажечь все огоньки на гирлянде!'],
      ['lights'],
      ['hug'],
      ['say', 'M', 'Теперь на улице совсем тепло и празднично!'],
      ['finish']
    );
  } else if (chapter.id === 'dec') {
    steps.push(
      ['hug'],
      ['kiss'],
      ['say', 'M', 'Год подходит к концу. У меня для тебя письмо...'],
      ['letter']
    );
  } else {
    steps.push(['hug'], ['finish']);
  }

  const scenes = [
    {
      bg,
      n: chapter.name,
      d: chapter.signLabel || chapter.title,
      s: steps,
    },
  ];

  if (chapter.id === 'may' || chapter.id === 'jun') {
    scenes.push({
      bg,
      n: chapter.name,
      d: 'чай готов!',
      s: [
        ['walk', 110, 160],
        ['emo', 'A', '♥'],
        ['say', 'A', 'Идеальный чай! Возвращаемся на нашу дорогу.'],
        ['finish'],
      ],
    });
  }

  return { scenes, photoItems };
}

// ============================================================================
// ПИКСЕЛЬНЫЕ СПРАЙТЫ (ЧИБИ 16×24), СИНХРОНИЗИРОВАННЫЕ С ПАЛИТРОЙ ДОРОГИ
// ============================================================================
function buildChibiPalette(coupleConfig) {
  const p1 = coupleConfig?.partner1 || {};
  const p2 = coupleConfig?.partner2 || {};
  return {
    M: {
      o: '#120f1c',
      s: p1.skinColor || '#f5d2b8',
      h: p1.hairColor || '#161620',
      H: p1.hairHighlight || '#36364a',
      e: '#161321',
      b: '#f48fa0',
      m: '#a85a60',
      c: p1.shirtColor || '#1b1b26',
      d: p1.shirtAccent || '#323244',
      p: p1.pantsColor || '#15151f',
      W: '#eef2f9',
      sc: p1.scarfColor || '#d9485f',
      scH: p1.scarfHighlight || '#ff7b89',
      curly: p1.hairStyle === 'curly-voluminous',
    },
    A: {
      o: '#120f1c',
      s: p2.skinColor || '#f8d8c0',
      h: p2.hairColor || '#15141e',
      H: p2.hairHighlight || '#343248',
      e: '#161321',
      b: '#f48fa0',
      m: '#b25c68',
      c: p2.shirtColor || '#1d1b28',
      d: p2.shirtAccent || '#363148',
      p: p2.pantsColor || '#14141e',
      W: '#eef2f9',
      sc: p2.scarfColor || '#f7a8b8',
      scH: p2.scarfHighlight || '#ffd6e0',
      curly: false,
    },
  };
}

function makeChibiSprite(pal, key, frame, closedEyes) {
  const p = pal[key];
  const isGirl = key === 'A';
  const k = document.createElement('canvas');
  k.width = 16;
  k.height = 24;
  const x = k.getContext('2d');
  const r = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const a = frame ? 1 : 0;

  // Legs & crisp white-sole sneakers
  r(p.o, 4, 19, 3, 3); r(p.o, 9, 19, 3, 3);
  r(p.p, 5, 19, 1, 2); r(p.p, 10, 19, 1, 2);
  r(p.o, 3 - a, 21, 5, 3); r(p.o, 9 + a, 21, 5, 3);
  r(p.W, 4 - a, 22, 3, 1); r(p.W, 10 + a, 22, 3, 1);

  // Torso + outfit details matching map characters
  r(p.o, 3, 12, 10, 8); r(p.c, 4, 13, 8, 6); r(p.d, 4, 17, 8, 2);
  if (isGirl) {
    // Cozy cream sweater + golden buttons
    r('#f6efe8', 6, 13, 4, 5);
    r('#f2c14e', 5, 15, 1, 1); r('#f2c14e', 10, 15, 1, 1);
    r('#f2c14e', 5, 17, 1, 1); r('#f2c14e', 10, 17, 1, 1);
  } else {
    // Hoodie drawstrings + white tee hem
    r('#eceef4', 4, 18, 8, 1);
    r('#dde3ee', 6, 14, 1, 3); r('#dde3ee', 9, 14, 1, 3);
    r(p.d, 5, 16, 6, 2);
  }

  // Arms & hands
  r(p.o, 1, 13, 3, 7); r(p.c, 2, 14, 1, 4); r(p.s, 2, 18, 1, 1);
  r(p.o, 12, 13, 3, 7); r(p.c, 13, 14, 1, 4); r(p.s, 13, 18, 1, 1);

  // Cozy scarf matching map!
  r(p.sc, 4, 12, 8, 2);
  r(p.scH, 5, 12, 4, 1);
  r(p.sc, isGirl ? 11 : 3, 14, 2, 2);

  // Chibi head + hair + sparkle eyes
  r(p.o, 2, 1, 12, 11); r(p.s, 3, 2, 10, 10);
  r(p.h, 2, 1, 12, 5); r(p.h, 2, 6, 2, 4); r(p.h, 12, 6, 2, 4);
  r(p.h, 3, 6, 4, 1); r(p.H, 5, 2, 3, 1);
  if (isGirl) {
    r(p.h, 2, 10, 2, 7); r(p.h, 12, 10, 2, 7);
    r(p.h, 14, 4, 2, 12); r(p.H, 14, 5, 1, 4);
    r('#ff6b9d', 12, 3, 3, 2);
    r('#ffd6e0', 13, 3, 1, 1);
  } else {
    r(p.h, 1, 2, 1, 4); r(p.h, 14, 2, 1, 4);
    if (p.curly) {
      r(p.h, 3, 0, 10, 2);
      r(p.H, 4, 1, 2, 1);
      r(p.H, 9, 1, 3, 1);
    }
  }

  if (closedEyes) {
    r(p.e, 5, 8, 2, 1); r(p.e, 9, 8, 2, 1);
  } else {
    r(p.e, 5, 7, 2, 3); r(p.e, 9, 7, 2, 3);
    r('#fff', 5, 7, 1, 1); r('#fff', 9, 7, 1, 1);
  }
  r(p.b, 3, 10, 2, 1); r(p.b, 11, 10, 2, 1); r(p.m, 7, 11, 2, 1);
  if (!p.curly) { x.clearRect(2, 1, 1, 1); x.clearRect(13, 1, 1, 1); }
  return k;
}

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (A, B, t) => `rgb(${A.map((v, i) => lerp(v, B[i], t) | 0)})`;
const SKY_SUNSET = [[43, 26, 77], [196, 64, 90], [255, 176, 90]];
const SKY_SPRING = [[124, 162, 232], [238, 186, 214], [255, 224, 210]];
const SKY_LAKE = [[34, 42, 88], [148, 72, 98], [248, 164, 94]];
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

function wrapText(str, maxLen = 24) {
  const out = [];
  let line = '';
  String(str || '').split(' ').forEach((word) => {
    if ((line + ' ' + word).trim().length > maxLen) {
      if (line) out.push(line);
      line = word;
    } else {
      line = (line + ' ' + word).trim();
    }
  });
  out.push(line);
  return out;
}

export class PixelStoryGame {
  constructor(canvas, containerEl, coupleConfig = null, callbacks = {}) {
    this.canvas = canvas;
    this.containerEl = containerEl;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.callbacks = callbacks;

    this.isOpen = false;
    this.rafId = null;
    this.musicTimer = null;
    this.lastTs = 0;
    this.shakeT = 0;
    this.shakeMag = 0;
    this.popups = [];
    this.combo = 0;

    let sd = 7;
    const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    this.STARS = Array.from({ length: 50 }, () => [rn() * W, rn() * 220, rn()]);
    this.CITY = [];
    for (let x = -6; x < W;) {
      const w = (26 + rn() * 20) | 0;
      const h = (70 + rn() * 100) | 0;
      const win = [];
      for (let yy = 12; yy < h - 8; yy += 12) {
        for (let xx = 5; xx < w - 8; xx += 9) win.push([xx, yy, rn() < 0.45]);
      }
      this.CITY.push({ x, w, h, win });
      x += w + 2;
    }

    const pal = buildChibiPalette(coupleConfig);
    this.SPR = {
      M: [makeChibiSprite(pal, 'M', 0, 0), makeChibiSprite(pal, 'M', 1, 0), makeChibiSprite(pal, 'M', 0, 1)],
      A: [makeChibiSprite(pal, 'A', 0, 0), makeChibiSprite(pal, 'A', 1, 0), makeChibiSprite(pal, 'A', 0, 1)],
    };

    this.VIG = document.createElement('canvas');
    this.VIG.width = W;
    this.VIG.height = H;
    const vx = this.VIG.getContext('2d');
    const gr = vx.createRadialGradient(W / 2, H * 0.42, H * 0.25, W / 2, H * 0.42, H * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(0,0,0,.46)');
    vx.fillStyle = gr;
    vx.fillRect(0, 0, W, H);
    vx.fillStyle = 'rgba(0,0,0,.06)';
    for (let y = 0; y < H; y += 2) vx.fillRect(0, y, W, 1);

    this.AC = null;
    this.mus = false;
    this.nextT = 0;
    this.stp = 0;

    this.SC = FULL_DEMO_SCENES;
    this.photoItems = [];
    this.IM = [];
    this.chapterMeta = null;
    this.isFullDemo = true;
    this.prog = 2;

    this._keys = { left: false, right: false };
    this._pointerDragX = null;

    this._resetRuntimeState();
    this._bindEvents();
  }

  _resetRuntimeState() {
    this.fl = [];
    this.mode = 'title';
    this.cur = 0;
    this.script = [];
    this.si = 0;
    this.cs = null;
    this.dlg = null;
    this.toast = 0;
    this.toastLabel = '';
    this.hug = 0;
    this.KS = 0;
    this.EM = null;
    this.ph = null;
    this.fa = 1;
    this.fto = 0;
    this.pend = null;
    this.card = null;
    this.t = 0;
    this.lvl = 0;
    this.pour = null;
    this.pouring = false;
    this.catchGame = null;
    this.rhythmGame = null;
    this.memoryGame = null;
    this.quizGame = null;
    this.lightsGame = null;
    this.lt = 0;
    this.op = 0;
    this.PS = [];
    this.btns = [];
    this.M = { x: -90, tx: -90, dir: 1, w: 0 };
    this.A = { x: -40, tx: -40, dir: 1, w: 0 };
    this.LL = [];
    this.LTOT = 0;
  }

  _loadPhotoItems(items) {
    this.photoItems = items;
    this.IM = items.map((it) => {
      const img = new Image();
      img.src = it.src;
      return img;
    });
  }

  fit() {
    if (!this.containerEl) return;
    const padW = Math.max(240, this.containerEl.clientWidth - 20);
    const padH = Math.max(360, this.containerEl.clientHeight - 36);
    const k = Math.min(padW / W, padH / H);
    this.canvas.style.width = `${Math.floor(W * k)}px`;
    this.canvas.style.height = `${Math.floor(H * k)}px`;
  }

  open(chapter, chapterItems = [], options = {}) {
    this.chapterMeta = chapter;
    this.isFullDemo = false;
    this._resetRuntimeState();

    const ep = buildMonthEpisode(chapter, chapterItems);
    this.SC = ep.scenes;
    this._loadPhotoItems(ep.photoItems);
    this.mode = 'card';
    this.cur = 0;
    this.card = { i: 0, t: 0, d: 0 };
    this.fa = 1;
    this.fto = 0;

    this.isOpen = true;
    this.lastTs = performance.now();
    this.fit();
    this._setMus(options.soundEnabled !== false);
    this._startLoop();
  }

  close(completed = false) {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._keys.left = false;
    this._keys.right = false;
    this._pointerDragX = null;
    this._setMus(false);
    this._stopLoop();
    if (completed) this.callbacks.onComplete?.(this.chapterMeta);
    else this.callbacks.onExit?.(this.chapterMeta);
  }

  _startLoop() {
    this._stopLoop();
    this.musicTimer = setInterval(() => this._tickMusic(), 120);
    const frame = (ts) => {
      if (!this.isOpen) return;
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000 || 0);
      this.lastTs = ts;
      this.t += dt;
      this._update(dt);
      this._draw();
      this.rafId = requestAnimationFrame(frame);
    };
    this.rafId = requestAnimationFrame(frame);
  }

  _stopLoop() {
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = null; }
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }

  // ===== Звук =====
  _audioOn() {
    try {
      if (!this.AC) {
        const ACtx = window.AudioContext || window.webkitAudioContext;
        this.AC = new ACtx();
        this.nextT = this.AC.currentTime + 0.1;
      }
      if (this.AC.state === 'suspended') this.AC.resume();
    } catch (e) {}
  }

  _setMus(v) {
    if (v) this._audioOn();
    this.mus = v;
    if (this.AC && v) this.nextT = this.AC.currentTime + 0.1;
  }

  _note(f, tm, d, ty, v) {
    if (!this.AC) return;
    const o = this.AC.createOscillator();
    const gn = this.AC.createGain();
    o.type = ty;
    o.frequency.value = f;
    gn.gain.setValueAtTime(v, tm);
    gn.gain.exponentialRampToValueAtTime(0.0001, tm + d);
    o.connect(gn);
    gn.connect(this.AC.destination);
    o.start(tm);
    o.stop(tm + d);
  }

  _tickMusic() {
    if (!this.isOpen || !this.AC || !this.mus) return;
    while (this.nextT < this.AC.currentTime + 0.4) {
      const ch = CHORDS[(this.stp >> 3) % 4];
      this._note(hz(ch[[0, 1, 2, 1][this.stp % 4]] + 12), this.nextT, 0.4, 'triangle', 0.045);
      if (this.stp % 8 === 0) this._note(hz(ch[0] - 12), this.nextT, 1, 'square', 0.022);
      this.nextT += 0.19;
      this.stp++;
    }
  }

  _sfx(arr) {
    if (this.AC && this.mus) {
      arr.forEach((f, i) => this._note(f, this.AC.currentTime + i * 0.08, 0.22, 'square', 0.05));
    }
  }

  _blip() {
    if (this.AC && this.mus) {
      this._note(520 + Math.random() * 80, this.AC.currentTime, 0.04, 'square', 0.015);
    }
  }

  // ===== Примитивы рисования =====
  _R(x, y, w, h, col) {
    this.ctx.fillStyle = col;
    this.ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  }

  _disc(x, y, r, col) {
    this.ctx.fillStyle = col;
    for (let d = -r; d <= r; d++) {
      const w = Math.sqrt(r * r - d * d);
      this.ctx.fillRect((x - w) | 0, y + d, (w * 2) | 0, 1);
    }
  }

  _T(s, x, y, col, sz = 8, al = 'left') {
    this.ctx.font = `${sz}px ${FONT}`;
    this.ctx.textAlign = al;
    this.ctx.textBaseline = 'top';
    this.ctx.fillStyle = col;
    this.ctx.fillText(s, x, y);
  }

  _heart(x, y, col, s) {
    ['.#.#.', '#####', '#####', '.###.', '..#..'].forEach((row, j) => {
      [...row].forEach((ch, i) => {
        if (ch === '#') this._R(x + i * s, y + j * s, s, s, col);
      });
    });
  }

  _ticket(x, y) {
    this._R(x - 10, y - 6, 20, 12, '#000');
    this._R(x - 9, y - 5, 18, 10, '#ffd34d');
    this._R(x - 7, y - 3, 14, 6, '#fff2b2');
    this._R(x - 3, y - 2, 6, 4, '#ff6a8a');
  }

  _B(x, y, w, h, label, cb, col = '#ffd34d', tc = '#14102a') {
    this._R(x - 2, y - 2, w + 4, h + 4, '#000');
    this._R(x, y, w, h, col);
    this._R(x, y + h - 3, w, 3, 'rgba(0,0,0,.25)');
    this._T(label, x + w / 2, y + (h - 8) / 2, tc, 8, 'center');
    this.btns.push([x, y, w, h, cb]);
  }

  _boom(x, y, n, cols) {
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n;
      const v = 40 + Math.random() * 50;
      this.PS.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        g: 60,
        l: 1.2 + Math.random() * 0.6,
        col: cols[i % cols.length],
        z: 2,
      });
    }
  }

  // ===== 6 УНИКАЛЬНЫХ ПИКСЕЛЬНЫХ ЛОКАЦИЙ =====
  // 0: Вечерняя городская улица (Март — знакомство на улице)
  _bg0(t) {
    // Тёплое закатное небо над улицей
    for (let i = 0; i < 26; i++) {
      const k = i / 25;
      this._R(0, i * 8, W, 8, k < 0.55 ? mix([48, 42, 92], [164, 88, 126], k / 0.55) : mix([164, 88, 126], [248, 186, 132], (k - 0.55) / 0.45));
    }
    // Плывущие облачка
    const cx = ((t * 5) % (W + 90)) - 45;
    this._R(cx, 38, 42, 9, 'rgba(255,235,220,.45)');
    this._R(cx + 10, 32, 22, 7, 'rgba(255,240,228,.55)');

    // Уютные городские домики вдоль улицы
    const houses = [
      { x: 0, w: 78, h: 158, col: '#4a3248', roof: '#2d1c2e', awning: '#d6456c' },
      { x: 80, w: 94, h: 174, col: '#5c3c46', roof: '#36202a', awning: '#e08b3a' },
      { x: 176, w: 94, h: 150, col: '#3d3354', roof: '#241d36', awning: '#3d9970' },
    ];
    houses.forEach((b) => {
      const y0 = 286 - b.h;
      this._R(b.x, y0, b.w, b.h, b.col);
      this._R(b.x, y0, b.w, 8, b.roof);
      // Тёплые светящиеся окна
      for (let wy = y0 + 18; wy < 224; wy += 28) {
        for (let wx = b.x + 12; wx < b.x + b.w - 18; wx += 26) {
          this._R(wx - 1, wy - 1, 14, 18, '#231624');
          this._R(wx, wy, 12, 16, ((wx + wy) % 3) ? '#ffd98a' : '#7b6888');
        }
      }
      // Витрина и полосатый козырёк кафе/цветочного на 1 этаже
      this._R(b.x + 8, 240, b.w - 16, 42, '#241828');
      this._R(b.x + 11, 244, b.w - 22, 34, '#ffe19e');
      for (let sx = b.x + 6; sx < b.x + b.w - 6; sx += 8) {
        this._R(sx, 232, 4, 10, b.awning);
        this._R(sx + 4, 232, 4, 10, '#fff4e6');
      }
    });

    // Вывеска «КОФЕ» над средним домом
    this._R(106, 214, 42, 14, '#1c1224');
    this._T('КОФЕ', 127, 218, '#ffd34d', 6, 'center');

    // Тротуар и бордюр
    this._R(0, 286, W, 82, '#3d384f');
    this._R(0, 286, W, 5, '#686082');
    for (let x = 0; x < W; x += 24) this._R(x, 291, 2, 74, '#322d42');

    // Тёплые уличные фонари
    [42, 228].forEach((lx) => {
      this._R(lx, 206, 3, 86, '#1e192b');
      this._R(lx - 4, 204, 11, 4, '#1e192b');
      this._disc(lx + 1, 210, 24, 'rgba(255, 218, 130, 0.22)');
      this._disc(lx + 1, 210, 5, '#ffe696');
    });

    // Проезжая часть с редкими огнями внизу
    this._R(0, 354, W, 20, '#231f30');
    const carX = ((t * 48) % (W + 60)) - 30;
    this._R(carX, 358, 12, 3, 'rgba(255, 220, 140, 0.7)');
  }

  // 1: Весенняя аллея сакуры (Апрель — первый поцелуй)
  _bg1(t) {
    for (let i = 0; i < 30; i++) {
      const k = i / 29;
      this._R(0, i * 8, W, 8, k < 0.55 ? mix(SKY_SPRING[0], SKY_SPRING[1], k / 0.55) : mix(SKY_SPRING[1], SKY_SPRING[2], (k - 0.55) / 0.45));
    }
    // Облачка
    const cx = ((t * 6) % (W + 80)) - 40;
    this._R(cx, 54, 38, 10, 'rgba(255,255,255,.75)');
    this._R(cx + 8, 48, 22, 8, 'rgba(255,255,255,.85)');
    // Речка вдали
    this._R(0, 228, W, 38, '#7ab8e8');
    for (let i = 0; i < 6; i++) {
      this._R(30 + i * 42 + Math.sin(t * 2 + i) * 6, 236 + (i % 3) * 8, 20, 2, 'rgba(255,255,255,.65)');
    }
    // Холм и дорожка
    this._R(0, 266, W, 104, '#5fa35b');
    this._R(0, 266, W, 6, '#7bc474');
    this._R(0, 306, W, 56, '#d9c5a7');
    this._R(0, 304, W, 4, '#ede0cc');
    // Скамья
    this._R(94, 286, 82, 6, '#7a4b2a');
    this._R(94, 296, 82, 5, '#8f5a34');
    this._R(100, 286, 4, 20, '#4a2b16');
    this._R(166, 286, 4, 20, '#4a2b16');
    // Деревья сакуры по бокам
    [24, 246].forEach((tx, idx) => {
      this._R(tx - 6, 178, 12, 132, '#5c3828');
      this._disc(tx, 146, 42, '#ff8eb8');
      this._disc(tx + (idx ? -22 : 22), 162, 30, '#ffb4d2');
      this._disc(tx + (idx ? 14 : -14), 130, 26, '#ffd6e7');
    });
    // Парковый фонарь
    this._R(202, 210, 4, 96, '#2d293e');
    this._disc(204, 208, 22, 'rgba(255,230,150,.22)');
    this._disc(204, 208, 6, '#ffe696');
  }

  _pine(x, b, h) {
    this._R(x - 4, b - 30, 8, 30, '#4a2a1a');
    for (let y = b - h, k = 0; y < b - 24; y += 5, k++) {
      const w = 4 + ((y - (b - h)) / (h - 24)) * 46;
      this._R(x - w / 2, y, w, 5, k % 2 ? '#1f3d2c' : '#2a5238');
    }
  }

  // 2: Дача у озера и живой костёр (Май, Июнь)
  _bg2(t) {
    for (let i = 0; i < 30; i++) {
      const k = i / 29;
      this._R(0, i * 8, W, 8, k < 0.55 ? mix(SKY_LAKE[0], SKY_LAKE[1], k / 0.55) : mix(SKY_LAKE[1], SKY_LAKE[2], (k - 0.55) / 0.45));
    }
    this._disc(196, 196, 20, '#ffd382');
    // Озеро
    this._R(0, 214, W, 72, '#2d3f6b');
    for (let i = 0; i < 7; i++) {
      this._R(178 + Math.sin(t * 2 + i) * 6, 220 + i * 7, 36 - i * 3, 2, 'rgba(255,211,130,.65)');
    }
    // Лес и дачный домик
    this._pine(22, 292, 180);
    this._pine(58, 292, 130);
    this._pine(252, 292, 170);
    // Домик справа
    this._R(188, 232, 54, 48, '#6e4228');
    this._R(182, 224, 66, 12, '#3d2218');
    this._R(202, 246, 16, 16, '#ffcf6e');
    this._R(209, 246, 2, 16, '#52301b');
    this._R(202, 253, 16, 2, '#52301b');
    // Берег
    this._R(0, 286, W, 84, '#2d4d2c');
    this._R(0, 286, W, 5, '#467342');
    // Живой костёр в центре!
    const fl = Math.sin(t * 14) * 3;
    this._disc(135, 296, 28, 'rgba(255,140,40,.2)');
    this._R(124, 304, 22, 5, '#4a2a18');
    this._R(128, 290 - fl * 0.5, 14, 15 + fl * 0.5, '#ff6b2b');
    this._R(131, 294 - fl, 8, 10 + fl, '#ffd34d');
  }

  // 3: Закат на скале + колесо обозрения (Июль, Август — Остров мечты)
  _bg3(t) {
    for (let i = 0; i < 30; i++) {
      const k = i / 29;
      this._R(0, i * 8, W, 8, k < 0.6 ? mix(SKY_SUNSET[0], SKY_SUNSET[1], k / 0.6) : mix(SKY_SUNSET[1], SKY_SUNSET[2], (k - 0.6) / 0.4));
    }
    this._disc(135, 214, 30, 'rgba(255,217,138,.25)');
    this._disc(135, 214, 22, '#ffd98a');
    // Вращающееся колесо обозрения вдали!
    const fx = 212, fy = 178, fr = 42;
    this.ctx.strokeStyle = 'rgba(42, 22, 68, 0.78)';
    this.ctx.lineWidth = 2;
    this.ctx.beginPath();
    this.ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    this.ctx.stroke();
    this._R(fx - 2, fy, 4, 62, '#2a1644');
    for (let i = 0; i < 8; i++) {
      const a = t * 0.45 + (i * Math.PI) / 4;
      const gx = fx + Math.cos(a) * fr;
      const gy = fy + Math.sin(a) * fr;
      this._R(gx - 3, gy - 3, 6, 6, i % 2 ? '#ffd34d' : '#ff6a8a');
    }
    this._R(0, 236, W, 70, '#3d2a63');
    for (let i = 0; i < 8; i++) {
      const w = 34 - i * 3;
      this._R(135 - w / 2 + Math.sin(t * 2 + i) * 4, 240 + i * 5, w, 2, 'rgba(255,217,138,.7)');
    }
    this._pine(28, 312, 230);
    this._pine(64, 312, 150);
    this._R(0, 304, W, 64, '#c8642a');
    for (let y = 316; y < 364; y += 12) this._R(0, y, W, 3, '#a84e20');
    this._R(0, 300, W, 6, '#6b8f2a');
    this._R(0, 300, W, 2, '#9bbf3a');
  }

  // 4: Уютная осенняя кофейня с дождём за окном (Сентябрь, Октябрь)
  _bg4(t) {
    // Стены кофейни
    this._R(0, 0, W, H, '#3a221c');
    for (let x = 0; x < W; x += 24) this._R(x, 0, 2, 300, '#2e1a15');
    // Большое окно в центре
    this._R(28, 44, 214, 174, '#1b1312');
    this._R(34, 50, 202, 162, '#48526e');
    // Осенние деревья за окном
    this._disc(78, 170, 34, '#d96b27');
    this._disc(142, 160, 38, '#e89b2d');
    this._disc(200, 174, 30, '#c2412c');
    // Капли дождя по стеклу!
    for (let i = 0; i < 24; i++) {
      const rx = 38 + ((i * 37) % 192);
      const ry = 54 + (((i * 29 + t * 90) | 0) % 150);
      this._R(rx, ry, 2, 8, 'rgba(200, 228, 255, 0.55)');
    }
    // Переплёт окна
    this._R(133, 50, 4, 162, '#2b1915');
    this._R(34, 130, 202, 4, '#2b1915');
    // Висящие тёплые лампочки Эдисона
    [68, 135, 202].forEach((lx, i) => {
      const sw = Math.sin(t * 2 + i) * 2;
      this._R(lx, 0, 2, 34, '#140c0a');
      this._disc(lx + sw, 38, 18, 'rgba(255,205,110,.2)');
      this._disc(lx + sw, 38, 5, '#ffd98a');
    });
    // Подоконник, пол и столик с дымящимися кружками
    this._R(0, 298, W, 70, '#593424');
    this._R(0, 298, W, 5, '#7a4a33');
    this._R(112, 278, 46, 6, '#8f593c');
    this._R(132, 284, 6, 22, '#5c3622');
    // Две кружки какао с паром
    [120, 142].forEach((cx, i) => {
      this._R(cx, 268, 10, 10, i ? '#ff8ab8' : '#ffd34d');
      const sy = ((t * 14 + i * 7) % 12) | 0;
      this._R(cx + 4, 262 - sy, 2, 4, 'rgba(255,255,255,.55)');
    });
  }

  // 5: Зимний ночной город со снегом и новогодней ёлкой (Ноябрь, Декабрь)
  _bg5(t) {
    for (let i = 0; i < 30; i++) this._R(0, i * 12, W, 12, mix([10, 12, 40], [52, 50, 110], i / 29));
    this.STARS.forEach((s) => {
      if (((t * 2 + s[2] * 9) | 0) % 3) this._R(s[0], s[1], 1.5, 1.5, '#fff');
    });
    this._disc(210, 70, 22, 'rgba(240,236,208,.15)');
    this._disc(210, 70, 14, '#f1ecd0');
    this.CITY.forEach((b) => {
      const y0 = 330 - b.h;
      this._R(b.x, y0, b.w, b.h, '#141838');
      b.win.forEach((w) => this._R(b.x + w[0], y0 + w[1], 4, 6, w[2] ? '#ffc65a' : '#1d2250'));
    });
    // Новогодняя ёлка слева с мигающей гирляндой!
    this._pine(46, 330, 128);
    this._R(44, 196, 5, 5, '#ffd34d');
    const gCols = ['#ff6a8a', '#ffd34d', '#74dca5', '#8ad0ff'];
    for (let i = 0; i < 8; i++) {
      const gx = 30 + (i % 3) * 14 + (i % 2) * 4;
      const gy = 224 + i * 11;
      const lit = (((t * 3) | 0) + i) % 2 === 0;
      this._R(gx, gy, 4, 4, lit ? gCols[i % gCols.length] : '#1c3326');
    }
    this._R(0, 330, W, 40, '#1a1d44');
    this._R(0, 330, W, 4, '#e8ecff');
    this._R(204, 270, 3, 60, '#333');
    this._disc(205, 268, 30, 'rgba(255,200,100,.12)');
    this._disc(205, 268, 5, '#ffd98a');
  }

  // ===== Логика сцен =====
  _mkLetter() {
    this.LL = DEFAULT_CFG.letter.flatMap((p) => [...wrapText(typeof p === 'function' ? p() : p, 26), '']);
    this.LTOT = this.LL.reduce((a, l) => a + l.length, 0);
  }

  _go(fn) {
    this.pend = fn;
    this.fto = 1;
  }

  _startScene(i) {
    this._go(() => {
      this.mode = 'card';
      this.card = { i, t: 0, d: 0 };
      this.fto = 0;
    });
  }

  _load(i) {
    if (!i) this.fl = [];
    this.cur = i;
    this.script = this.SC[i].s.map((step) => (Array.isArray(step) ? [...step] : step));
    this.si = 0;
    this.cs = null;
    this.dlg = null;
    this.hug = 0;
    this.KS = 0;
    this.ph = null;
    this.EM = null;
    this.PS = [];
    this.M.x = this.M.tx = -90;
    this.A.x = this.A.tx = -40;
    this.mode = 'scene';
  }

  _adv() {
    this.si++;
    this.cs = null;
    this.dlg = null;
  }

  _setDlg(who, text) {
    const L = wrapText(text, 24);
    this.dlg = { who, L, n: 0, len: L.reduce((a, l) => a + l.length, 0) };
  }

  _openPhotoReveal(indices) {
    if (!this.IM.length) {
      this._adv();
      return;
    }
    this._sfx([980, 660]);
    this.ph = {
      list: indices,
      cursor: 0,
      t: 0,
      flash: 1,
    };
  }

  _initStep(s) {
    const k = s[0];
    if (k === 'walk') {
      this.M.tx = s[1];
      this.A.tx = s[2];
    } else if (k === 'hug') {
      this.hug = 1;
      this.M.tx = 112;
      this.A.tx = 152;
    } else if (k === 'say') {
      this._setDlg(s[1], s[2]);
    } else if (k === 'ask') {
      this._setDlg('', s[1]);
    } else if (k === 'emo') {
      this.EM = { w: s[1], k: s[2], t: 1.4 };
      this._adv();
    } else if (k === 'photo') {
      const idx = Math.min(s[1] || 0, Math.max(0, this.IM.length - 1));
      this._openPhotoReveal([idx]);
    } else if (k === 'photoDeck') {
      const allIdx = this.IM.map((_, idx) => idx);
      this._openPhotoReveal(allIdx);
    } else if (k === 'kiss') {
      this.hug = 1;
      this.M.tx = 116;
      this.A.tx = 154;
    } else if (k === 'save') {
      this.toast = 2.4;
      this.toastLabel = this.isFullDemo
        ? `СОХРАНЕНО: СЛОТ 0${this.cur + 1}`
        : `СОХРАНЕНО: ${this.chapterMeta?.shortName || 'СЛОТ'}`;
      this._sfx([523, 659, 784]);
      this._adv();
    } else if (k === 'next') {
      if (this.cur + 1 < this.SC.length) this._startScene(this.cur + 1);
      else this._enterFinish();
    } else if (k === 'pour') {
      this._go(() => {
        this.mode = 'pour';
        this.lvl = 0;
        this.pour = null;
        this.pouring = false;
        this.fto = 0;
      });
    } else if (k === 'catch') {
      this._go(() => {
        this.mode = 'catch';
        this.catchGame = {
          title: s[1] || 'ПОЙМАЙ БИЛЕТ!',
          px: W / 2,
          score: 0,
          goal: 5,
          spawnT: 0.4,
          items: [],
          won: false,
          wonT: 0,
        };
        this.PS = [];
        this.fto = 0;
      });
    } else if (k === 'rhythm') {
      this._go(() => {
        this.mode = 'rhythm';
        this.rhythmGame = {
          hits: 0,
          goal: 3,
          ring: 1,
          speed: 0.72,
          msg: '',
          msgT: 0,
          msgCol: '#74dca5',
          won: false,
          wonT: 0,
        };
        this.PS = [];
        this.fto = 0;
      });
    } else if (k === 'memory') {
      const syms = ['♥', '♥', '★', '★', '☀', '☀'];
      for (let i = syms.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [syms[i], syms[j]] = [syms[j], syms[i]];
      }
      this._go(() => {
        this.mode = 'memory';
        this.memoryGame = {
          cards: syms.map((sym) => ({ sym, open: false, matched: false })),
          picked: [],
          lockT: 0,
          won: false,
          wonT: 0,
        };
        this.PS = [];
        this.fto = 0;
      });
    } else if (k === 'quiz') {
      this._go(() => {
        this.mode = 'quiz';
        this.quizGame = { idx: 0, score: 0, feedback: null, fbT: 0, ok: false };
        this.PS = [];
        this.fto = 0;
      });
    } else if (k === 'lights') {
      this._go(() => {
        this.mode = 'lights';
        this.lightsGame = {
          bulbs: [
            { x: 52, y: 170, lit: false, col: '#ff6a8a' },
            { x: 135, y: 145, lit: false, col: '#ffd34d' },
            { x: 218, y: 170, lit: false, col: '#74dca5' },
            { x: 74, y: 268, lit: false, col: '#8ad0ff' },
            { x: 196, y: 268, lit: false, col: '#ff9ec4' },
            { x: 135, y: 318, lit: false, col: '#ffd34d' },
          ],
          won: false,
          wonT: 0,
        };
        this.PS = [];
        this.fto = 0;
      });
    } else if (k === 'letter') {
      this._go(() => {
        this.mode = 'letter';
        this.lt = 0;
        this.op = 0;
        this.PS = [];
        this._mkLetter();
        this.fto = 0;
      });
    } else if (k === 'finish') {
      this._enterFinish();
    }
  }

  _enterFinish() {
    this._go(() => {
      this.mode = 'done';
      this.PS = [];
      this._sfx([523, 659, 784, 1046]);
      this._boom(135, 160, 28, ['#ffd36a', '#ff6a8a', '#74dca5', '#fff']);
      this.fto = 0;
    });
  }

  _stepLogic(s) {
    const k = s[0];
    const near = Math.abs(this.M.x - this.M.tx) < 1 && Math.abs(this.A.x - this.A.tx) < 1;
    if ((k === 'walk' || k === 'hug') && near) {
      this._adv();
    } else if (k === 'kiss' && near) {
      if (!s.b) {
        s.b = this.t;
        this.KS = 1;
        this._sfx([523, 659, 784, 1046]);
        for (let i = 0; i < 14; i++) {
          this.PS.push({
            h: 1,
            x: 128 + Math.random() * 20,
            y: 250,
            vx: (Math.random() - 0.5) * 50,
            vy: -20 - Math.random() * 40,
            l: 2.4,
            col: ['#ff6a8a', '#ff9ac0', '#ffd0e0'][i % 3],
          });
        }
        this._boom(135, 225, 26, ['#ffd36a', '#ff6a8a', '#fff']);
      } else if (this.t - s.b > 2) {
        this.KS = 0;
        this._adv();
      }
    }
  }

  _moveActor(a, dt) {
    const d = a.tx - a.x;
    if (Math.abs(d) > 1) {
      a.x += Math.sign(d) * Math.min(Math.abs(d), 55 * dt);
      a.dir = Math.sign(d);
      a.w = 1;
    } else {
      a.w = 0;
    }
  }

  _pick(option) {
    const n = this.script[this.si + 1] && this.script[this.si + 1][0] === 'save' ? 2 : 1;
    this.script.splice(this.si + n, 0, ['say', 'A', option[1]]);
    this.fl.push(option[2] || 0);
    this._adv();
  }

  _juice(x, y, text = '', col = '#ffd34d', shake = 3.2, vib = 18) {
    this.shakeT = 0.22;
    this.shakeMag = shake;
    if (text) {
      this.popups.push({ x, y, text, col, life: 0.85, maxLife: 0.85 });
    }
    try {
      if (navigator.vibrate) navigator.vibrate(vib);
    } catch (_) {}
  }

  _hitRhythm() {
    const rg = this.rhythmGame;
    if (!rg || rg.won) return;
    // Зелёная зона попадания: ring от 0.14 до 0.46
    if (rg.ring >= 0.14 && rg.ring <= 0.46) {
      rg.hits++;
      this.combo++;
      rg.msg = rg.hits >= rg.goal ? 'В САМОЕ СЕРДЦЕ!' : 'ТОЧНО В РИТМ! ♥';
      rg.msgCol = '#3ddc84';
      rg.msgT = 0.85;
      rg.ring = 1;
      rg.speed += 0.12;
      this._sfx([587, 784, 1046]);
      this._boom(W / 2, 224, 24, ['#ff6a8a', '#ffd34d', '#fff']);
      this._juice(W / 2, 196, this.combo > 1 ? `x${this.combo} ИДЕАЛЬНО! ♥` : '+1 В РИТМ!', '#ffd34d', 4, 22);
      if (rg.hits >= rg.goal) {
        rg.won = true;
        rg.wonT = 1.4;
      }
    } else {
      this.combo = 0;
      rg.msg = 'ПОЧТИ! ЕЩЁ РАЗ';
      rg.msgCol = '#ff6a6a';
      rg.msgT = 0.7;
      rg.ring = 1;
      this._sfx([280, 240]);
      this._juice(W / 2, 196, '', '#ff6a6a', 2.5, 10);
    }
  }

  _flipMemoryCard(idx) {
    const mg = this.memoryGame;
    if (!mg || mg.won || mg.lockT > 0) return;
    const card = mg.cards[idx];
    if (card.open || card.matched) return;
    card.open = true;
    mg.picked.push(idx);
    this._sfx([520]);

    if (mg.picked.length === 2) {
      const [a, b] = mg.picked;
      if (mg.cards[a].sym === mg.cards[b].sym) {
        mg.cards[a].matched = true;
        mg.cards[b].matched = true;
        mg.picked = [];
        this._sfx([659, 880]);
        this._boom(W / 2, 230, 18, ['#ffd36a', '#ff6a8a', '#74dca5']);
        this._juice(W / 2, 200, 'ПАРА! ♥', '#74dca5', 3.2, 20);
        if (mg.cards.every((c) => c.matched)) {
          mg.won = true;
          mg.wonT = 1.3;
          this._sfx([523, 659, 784, 1046]);
        }
      } else {
        mg.lockT = 0.7;
      }
    }
  }

  _lightBulb(idx) {
    const lg = this.lightsGame;
    if (!lg || lg.won) return;
    const b = lg.bulbs[idx];
    if (b.lit) return;
    b.lit = true;
    this._sfx([523 + idx * 75, 784 + idx * 60]);
    this._boom(b.x, b.y, 14, [b.col, '#ffffff', '#ffd34d']);
    this._juice(b.x, b.y - 12, '✨', b.col, 2.5, 16);
    if (lg.bulbs.every((it) => it.lit)) {
      lg.won = true;
      lg.wonT = 1.35;
      this._sfx([523, 659, 784, 1046]);
      this._boom(W / 2, 200, 32, ['#ffd34d', '#ff6a8a', '#74dca5', '#fff']);
    }
  }

  _answerQuiz(optIdx) {
    const qg = this.quizGame;
    if (!qg || qg.feedback) return;
    const item = QUIZ_QUESTIONS[qg.idx];
    const ok = optIdx === item.ans;
    if (ok) {
      qg.score++;
      this._sfx([523, 659, 784]);
      this._boom(W / 2, 160, 20, ['#ffd36a', '#ff6a8a', '#74dca5']);
      this._juice(W / 2, 150, 'ВЕРНО! ♥', '#74dca5', 3.5, 22);
    } else {
      this._sfx([330, 294]);
      this._juice(W / 2, 150, '', '#ff6a6a', 2.5, 10);
    }
    qg.ok = ok;
    qg.feedback = ok ? item.ok : item.bad;
    qg.fbT = 1.5;
  }

  _releasePour() {
    if (this.pouring && !this.pour) {
      this.pouring = false;
      const ok = Math.abs(this.lvl - 0.8) <= 0.065;
      this.pour = {
        ok,
        t: ok ? 1.8 : 1,
        msg: ok ? 'ИДЕАЛЬНО!' : this.lvl < 0.8 ? 'МАЛОВАТО!' : 'ПЕРЕЛИЛ!',
      };
      if (ok) {
        this._sfx([660, 880, 1100]);
        for (let i = 0; i < 40; i++) {
          this.PS.push({
            x: W / 2, y: 200,
            vx: (Math.random() - 0.5) * 160,
            vy: -Math.random() * 130,
            l: 1.6,
            col: ['#ffd36a', '#ff6a8a', '#8ad0ff', '#3ddc84'][i % 4],
            z: 3,
          });
        }
      }
    }
  }

  _tap() {
    if (this.mode === 'scene' && this.ph) {
      if (this.ph.t > 0.65) {
        if (this.ph.cursor + 1 < this.ph.list.length) {
          this.ph.cursor++;
          this.ph.t = 0;
          this.ph.flash = 0.85;
          this._sfx([980, 660]);
        } else {
          this.ph = null;
          this._adv();
        }
      }
      return;
    }
    if (this.mode === 'scene' && this.cs && this.cs[0] === 'say' && this.dlg) {
      if (this.dlg.n < this.dlg.len) this.dlg.n = this.dlg.len;
      else this._adv();
    } else if (this.mode === 'pour' && !this.pour) {
      this.pouring = true;
    } else if (this.mode === 'rhythm') {
      this._hitRhythm();
    } else if (this.mode === 'letter' && !this.op) {
      this.op = 1;
      this._sfx([392, 523]);
    }
  }

  _update(dt) {
    this.fa += Math.sign(this.fto - this.fa) * Math.min(Math.abs(this.fto - this.fa), dt * 2.6);
    if (this.pend && this.fa >= 1) {
      const f = this.pend;
      this.pend = null;
      f();
    }
    if (this.toast > 0) this.toast -= dt;
    if (this.shakeT > 0) this.shakeT = Math.max(0, this.shakeT - dt);
    this.popups = this.popups.filter((p) => {
      p.y -= 26 * dt;
      p.life -= dt;
      return p.life > 0;
    });

    // Атмосферные частицы под каждую из 6 локаций
    if (this.mode === 'title' || this.mode === 'scene' || this.mode === 'letter' || this.mode === 'done') {
      const bgIdx = this.mode === 'scene' ? (this.SC[this.cur]?.bg ?? 0) : 5;
      if (bgIdx === 5 && Math.random() < dt * 26) {
        this.PS.push({ x: Math.random() * W, y: -4, vx: -8, vy: 25 + Math.random() * 20, l: 14, col: '#fff', z: 2 });
      } else if (bgIdx === 1 && Math.random() < dt * 14) {
        this.PS.push({ x: Math.random() * W, y: -4, vx: -16, vy: 18 + Math.random() * 14, l: 14, col: Math.random() < 0.5 ? '#ff9ec4' : '#ffd6e7', z: 3 });
      } else if (bgIdx === 2 && Math.random() < dt * 12) {
        this.PS.push({ x: 126 + Math.random() * 18, y: 292, vx: (Math.random() - 0.5) * 16, vy: -26 - Math.random() * 18, l: 2.2, col: '#ffd34d', z: 2 });
      } else if (bgIdx === 3 && Math.random() < dt * 6) {
        this.PS.push({ x: Math.random() * W, y: -4, vx: -20, vy: 20 + Math.random() * 10, l: 14, col: '#ffd36a', z: 2 });
      } else if (bgIdx === 0 && Math.random() < dt * 10) {
        this.PS.push({ x: Math.random() * W, y: 340, vx: 0, vy: -30, l: 3, col: ['#ffd36a', '#ff6a8a', '#8ad0ff'][(Math.random() * 3) | 0], z: 2 });
      }
    }

    this.PS = this.PS.filter((p) => {
      p.vy += (p.g || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.l -= dt;
      return p.l > 0 && p.y < H + 5;
    });

    if (this.mode === 'card') {
      this.card.t += dt;
      if (this.card.t > 1.45 && !this.card.d) {
        this.card.d = 1;
        this._go(() => { this._load(this.card.i); this.fto = 0; });
      }
    }

    if (this.mode === 'scene') {
      const bgIdx = this.SC[this.cur]?.bg ?? 0;
      if (this.ph) {
        this.ph.t += dt;
        if (this.ph.flash > 0) this.ph.flash = Math.max(0, this.ph.flash - dt * 3.4);
      }
      if (this.EM && (this.EM.t -= dt) <= 0) this.EM = null;
      if (bgIdx === 5 && Math.random() < dt * 0.35) {
        this.PS.push({ x: W * 0.8, y: 20, vx: -130, vy: 55, l: 0.7, col: '#fff', z: 2 });
      }
      this._moveActor(this.M, dt);
      this._moveActor(this.A, dt);
      if (!this.M.w) this.M.dir = 1;
      if (!this.A.w) this.A.dir = -1;

      if (!this.cs) {
        this.cs = this.script[this.si];
        if (this.cs) this._initStep(this.cs);
      } else {
        this._stepLogic(this.cs);
      }

      if (this.dlg && this.dlg.n < this.dlg.len) {
        const prev = this.dlg.n | 0;
        this.dlg.n = Math.min(this.dlg.len, this.dlg.n + dt * 32);
        if ((this.dlg.n | 0) !== prev && (this.dlg.n | 0) % 3 === 0) this._blip();
      }
      if (this.hug && Math.abs(this.M.x - this.M.tx) < 1 && Math.random() < dt * 2) {
        this.PS.push({ h: 1, x: 130 + Math.random() * 20, y: 260, vx: 0, vy: -20, l: 2.5, col: '#ff6a8a' });
      }
    }

    if (this.mode === 'pour') {
      if (this.pour && this.pour.t > 0) {
        this.pour.t -= dt;
        if (this.pour.t <= 0) {
          if (this.pour.ok) {
            if (this.cur + 1 < this.SC.length) this._startScene(this.cur + 1);
            else this._enterFinish();
          } else {
            this.lvl = 0;
            this.pour = null;
          }
        }
      } else if (this.pouring) {
        this.lvl += 0.4 * dt;
        if (this.lvl >= 1) {
          this.lvl = 1;
          this.pouring = false;
          this.pour = { ok: 0, t: 1, msg: 'ПЕРЕЛИЛ!' };
        }
      }
    }

    if (this.mode === 'catch' && this.catchGame) {
      const cg = this.catchGame;
      if (cg.won) {
        cg.wonT -= dt;
        if (cg.wonT <= 0) this._go(() => { this.mode = 'scene'; this._adv(); this.fto = 0; });
      } else {
        const spd = 155;
        if (this._keys.left) cg.px -= spd * dt;
        if (this._keys.right) cg.px += spd * dt;
        if (this._pointerDragX !== null) cg.px = lerp(cg.px, this._pointerDragX, Math.min(1, dt * 14));
        cg.px = Math.max(28, Math.min(W - 28, cg.px));

        cg.spawnT -= dt;
        if (cg.spawnT <= 0) {
          cg.spawnT = 0.65;
          const isTicket = cg.score >= cg.goal - 1 || Math.random() < 0.35;
          cg.items.push({ x: 28 + Math.random() * (W - 56), y: 78, vy: 82 + Math.random() * 48, kind: isTicket ? 'ticket' : 'heart' });
        }
        cg.items = cg.items.filter((it) => {
          it.y += it.vy * dt;
          if (it.y >= 340 && it.y <= 398 && Math.abs(it.x - cg.px) < 30) {
            cg.score++;
            this._sfx(it.kind === 'ticket' ? [659, 880, 1046] : [587, 784]);
            this._boom(it.x, it.y, 12, ['#ffd36a', '#ff6a8a', '#fff']);
            this._juice(it.x, it.y - 10, cg.score > 1 ? `x${cg.score} ♥` : '+1 ♥', '#ffd36a', 3.0, 16);
            if (cg.score >= cg.goal) {
              cg.won = true;
              cg.wonT = 1.4;
              this._sfx([523, 659, 784, 1046]);
              this._boom(W / 2, 240, 32, ['#ffd36a', '#ff6a8a', '#74dca5', '#fff']);
            }
            return false;
          }
          return it.y < 430;
        });
      }
    }

    if (this.mode === 'rhythm' && this.rhythmGame) {
      const rg = this.rhythmGame;
      if (rg.msgT > 0) rg.msgT -= dt;
      if (rg.won) {
        rg.wonT -= dt;
        if (rg.wonT <= 0) this._go(() => { this.mode = 'scene'; this._adv(); this.fto = 0; });
      } else {
        rg.ring -= rg.speed * dt;
        if (rg.ring <= 0.05) rg.ring = 1;
      }
    }

    if (this.mode === 'memory' && this.memoryGame) {
      const mg = this.memoryGame;
      if (mg.lockT > 0) {
        mg.lockT -= dt;
        if (mg.lockT <= 0) {
          mg.picked.forEach((i) => { mg.cards[i].open = false; });
          mg.picked = [];
        }
      }
      if (mg.won) {
        mg.wonT -= dt;
        if (mg.wonT <= 0) this._go(() => { this.mode = 'scene'; this._adv(); this.fto = 0; });
      }
    }

    if (this.mode === 'quiz' && this.quizGame) {
      const qg = this.quizGame;
      if (qg.feedback) {
        qg.fbT -= dt;
        if (qg.fbT <= 0) {
          qg.feedback = null;
          qg.idx++;
          if (qg.idx >= QUIZ_QUESTIONS.length) {
            this._go(() => { this.mode = 'scene'; this._adv(); this.fto = 0; });
          }
        }
      }
    }

    if (this.mode === 'lights' && this.lightsGame) {
      const lg = this.lightsGame;
      if (lg.won) {
        lg.wonT -= dt;
        if (lg.wonT <= 0) this._go(() => { this.mode = 'scene'; this._adv(); this.fto = 0; });
      }
    }

    if ((this.mode === 'letter' && this.op) || this.mode === 'done') {
      if (this.mode === 'letter') this.lt += dt * 22;
      if (Math.random() < dt * 0.9) {
        this._boom(
          40 + Math.random() * 190,
          60 + Math.random() * 120,
          22,
          [['#ffd36a', '#ff6a8a', '#fff'], ['#8ad0ff', '#fff', '#ff9ac0']][(Math.random() * 2) | 0]
        );
      }
    }
  }

  // ===== Отрисовка =====
  _drawBg(idx) {
    const fns = [this._bg0, this._bg1, this._bg2, this._bg3, this._bg4, this._bg5];
    (fns[idx] || this._bg0).call(this, this.t);
  }

  _drawParts() {
    this.PS.forEach((p) => {
      if (p.h) this._heart(p.x, p.y, p.col, 2);
      else this._R(p.x, p.y, p.z, p.z, p.col);
    });
  }

  _drawActor(o, key, gy, sc) {
    const st = o.w && (((this.t * 8) | 0) % 2);
    const cl = this.KS || this.hug || (this.t % 3.4) < 0.12;
    const sp = this.dlg && this.dlg.who === key && this.dlg.n < this.dlg.len && ((this.t * 14) % 2 < 1);
    const w = 16 * sc;
    const h = 24 * sc;
    const br = o.w ? 0 : Math.round(Math.sin(this.t * 2.5 + o.x));
    this._R(o.x - w / 2 + 8, gy - 4, w - 16, 5, 'rgba(0,0,0,.3)');
    this.ctx.save();
    this.ctx.translate(o.x, gy - h - (st ? 3 : 0) - (sp ? 3 : 0) - br);
    if (o.dir < 0) this.ctx.scale(-1, 1);
    this.ctx.drawImage(this.SPR[key][cl ? 2 : st ? 1 : 0], -w / 2, 0, w, h);
    this.ctx.restore();
  }

  // 📸 КИНЕМАТОГРАФИЧНОЕ ПРОЯВЛЕНИЕ РЕАЛЬНОЙ ФОТОГРАФИИ ЗАКАЗЧИКА
  _drawPh() {
    if (!this.ph) return;
    const photoIdx = this.ph.list[this.ph.cursor];
    const item = this.photoItems[photoIdx] || {};
    const im = this.IM[photoIdx];

    const e = Math.min(1, this.ph.t / 0.65);
    // Пружинистый вылет снизу-вверх как из настоящего Polaroid-фотоаппарата!
    const bounce = 1 - Math.pow(1 - e, 3);
    const y = lerp(H + 140, 214, bounce) + Math.sin(this.t * 1.8) * 3;
    const tilt = lerp(0.18, -0.045, bounce) + Math.sin(this.t * 1.2) * 0.015;
    const develop = Math.min(1, Math.max(0, (this.ph.t - 0.12) / 0.75));

    this._R(0, 0, W, H, `rgba(10, 6, 22, ${0.72 * bounce})`);

    // Задняя карточка стопки, если фото в месяце больше одного
    if (this.ph.list.length > 1) {
      this.ctx.save();
      this.ctx.translate(W / 2 + 6, y + 6);
      this.ctx.rotate(0.05);
      this.ctx.fillStyle = '#ddd5c5';
      this.ctx.fillRect(-84, -126, 168, 252);
      this.ctx.restore();
    }

    this.ctx.save();
    this.ctx.translate(W / 2, y);
    this.ctx.rotate(tilt);

    // Тень и рамка Polaroid
    this.ctx.fillStyle = 'rgba(0,0,0,.45)';
    this.ctx.fillRect(-88, -126, 176, 260);
    this.ctx.fillStyle = '#faf6ee';
    this.ctx.fillRect(-84, -130, 168, 256);

    // Область фото (148×178)
    const boxW = 148, boxH = 178, bx = -74, by = -118;
    this.ctx.fillStyle = '#1b1628';
    this.ctx.fillRect(bx, by, boxW, boxH);

    if (im && im.complete && im.naturalWidth) {
      const ir = im.naturalWidth / im.naturalHeight;
      const br = boxW / boxH;
      let sx = 0, sy = 0, sw = im.naturalWidth, sh = im.naturalHeight;
      if (ir > br) {
        sw = im.naturalHeight * br;
        sx = (im.naturalWidth - sw) / 2;
      } else {
        sh = im.naturalWidth / br;
        sy = (im.naturalHeight - sh) / 2;
      }
      this.ctx.drawImage(im, sx, sy, sw, sh, bx, by, boxW, boxH);
    }

    // Эффект «проявления» Polaroid + глянцевый блик
    if (develop < 1) {
      this.ctx.fillStyle = `rgba(255, 246, 232, ${(1 - develop) * 0.88})`;
      this.ctx.fillRect(bx, by, boxW, boxH);
    }
    const sheenX = lerp(-120, 140, Math.min(1, this.ph.t / 1.1));
    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    this.ctx.fillRect(sheenX, by, 18, boxH);

    // Скотч сверху + штамп даты
    this.ctx.fillStyle = 'rgba(255, 224, 140, 0.85)';
    this.ctx.fillRect(-26, -138, 52, 14);
    const dateTag = item.tag || `${this.chapterMeta?.name || '2026'}`;
    this._R(-72, -114, Math.min(116, dateTag.length * 7 + 12), 14, 'rgba(20,16,42,0.82)');
    this._T(dateTag.slice(0, 15), -66, -111, '#ffd34d', 6, 'left');

    // Подпись заказчика (аккуратный перенос до 2 строк)
    const capLines = wrapText(item.caption || 'Наш момент ♥', 18).slice(0, 2);
    capLines.forEach((line, idx) => {
      this._T(line, 0, 72 + idx * 14, '#2d2024', 7, 'center');
    });

    // Счётчик фото, если их несколько в месяце
    if (this.ph.list.length > 1) {
      this._T(`${this.ph.cursor + 1}/${this.ph.list.length}`, 70, 108, '#9a8b86', 6, 'right');
    }
    this.ctx.restore();

    // Белая вспышка фотоаппарата при вылете кадра!
    if (this.ph.flash > 0) {
      this._R(0, 0, W, H, `rgba(255, 252, 240, ${this.ph.flash * 0.85})`);
    }

    if (this.ph.t > 0.65 && (((this.t * 2) | 0) % 2)) {
      const hint = this.ph.cursor + 1 < this.ph.list.length ? 'нажми — следующее фото' : 'нажми, чтобы продолжить';
      this._T(hint, W / 2, 444, '#ffd34d', 8, 'center');
    }
    if (Math.random() < 0.22) {
      this.PS.push({ h: 1, x: 40 + Math.random() * 190, y: 420, vx: 0, vy: -30, l: 3, col: '#ff6a8a' });
    }
  }

  _drawHud() {
    this._B(6, 6, 76, 16, '◀ ДОРОГА', () => this.close(false), '#2a2540', '#ffd34d');
    this._B(W - 54, 6, 48, 16, this.mus ? 'ЗВУК' : 'ТИХО', () => this._setMus(!this.mus), '#2a2540', '#fff');
    if (this.mus) {
      for (let i = 0; i < 4; i++) {
        const h = (2 + Math.abs(Math.sin(this.t * 5 + i * 1.7)) * 8) | 0;
        this._R(90 + i * 5, 20 - h, 3, h, '#ffd34d');
      }
    }
  }

  _drawTitle() {
    this._bg5(this.t);
    this._R(0, 0, W, H, 'rgba(8,6,20,.4)');
    this._R(0, 352, W, 130, '#0b0a14');
    this._R(0, 350, W, 2, '#e8ecff');
    this._drawParts();
    this._T('МАКС', 70, 74, '#fff', 16, 'center');
    this._heart(124, 76, '#ff6a8a', 4);
    this._T('АНЯ', 206, 74, '#fff', 16, 'center');
    this._T('ИГРА О НАС', W / 2, 110, '#ffd34d', 8, 'center');
    this._T('история в трёх слотах', W / 2, 128, '#9a93c8', 8, 'center');

    this._drawActor({ x: 92, dir: 1, w: 0 }, 'M', 350, 5);
    this._drawActor({ x: 178, dir: -1, w: 0 }, 'A', 350, 5);
    if (((this.t * 2) | 0) % 2) this._heart(127, 250, '#ff6a8a', 4);

    this._B(60, 366, 150, 26, 'НАЧАТЬ', () => {
      this._setMus(true);
      this._startScene(0);
    });
    this.SC.forEach((s, i) => {
      this._B(
        20, 402 + i * 22, 230, 18,
        `СЛОТ 0${i + 1}  ${s.n}`,
        () => { this._setMus(true); this._startScene(i); },
        '#3a3560', '#fff'
      );
    });
    this._drawHud();
  }

  _drawScene() {
    const bgIdx = this.SC[this.cur]?.bg ?? 0;
    this._drawBg(bgIdx);
    const gy = [352, 332, 336, 304, 338, 334][bgIdx] || 334;
    this._drawParts();
    this._drawActor(this.M, 'M', gy, 4);
    this._drawActor(this.A, 'A', gy, 4);

    if (this.EM) {
      const o = this.EM.w === 'M' ? this.M : this.A;
      const bx = o.x;
      const by = gy - 124;
      this._R(bx - 9, by - 2, 18, 16, '#fff');
      this._R(bx - 2, by + 14, 4, 3, '#fff');
      if (this.EM.k === '♥') this._heart(bx - 5, by + 1, '#ff4f7a', 2);
      else this._T(this.EM.k, bx, by + 2, '#ff4f7a', 8, 'center');
    }

    this._R(8, 362, 254, 110, '#ffd34d');
    this._R(6, 364, 258, 106, '#ffd34d');
    this._R(10, 365, 250, 104, '#1a1535');
    this._R(10, 365, 250, 3, '#2e2757');

    if (this.dlg) {
      const nm = this.dlg.who === 'M' ? DEFAULT_CFG.A : this.dlg.who === 'A' ? DEFAULT_CFG.B : '';
      if (nm) {
        this._R(14, 352, nm.length * 8 + 10, 14, '#ffd34d');
        this._T(nm, 19, 356, '#14102a');
        this._R(212, 370, 44, 32, '#0e0b20');
        this.ctx.drawImage(this.SPR[this.dlg.who][0], 0, 0, 10, 7, 214, 372, 40, 28);
      }
      let left = this.dlg.n | 0;
      this.dlg.L.forEach((l, i) => {
        this._T(l.slice(0, Math.max(0, left)), 16, 376 + i * 14, this.dlg.who ? '#fff' : '#ffd9a0');
        left -= l.length;
      });
      if (this.dlg.n >= this.dlg.len && this.cs && this.cs[0] === 'say' && (((this.t * 2) | 0) % 2)) {
        this._R(W - 26, 454, 8, 6, '#ffd34d');
      }
    }

    if (this.cs && this.cs[0] === 'ask') {
      this.cs[2].forEach((o, i) => this._B(16, 408 + i * 28, 238, 20, o[0], () => this._pick(o)));
    }
    if (this.toast > 0) {
      this._R(W / 2 - 96, 30, 192, 22, '#000');
      this._R(W / 2 - 94, 32, 188, 18, '#ffd34d');
      this._T(this.toastLabel || `СОХРАНЕНО: СЛОТ 0${this.cur + 1}`, W / 2, 37, '#14102a', 8, 'center');
    }
    this._drawHud();
  }

  _drawPour() {
    this._bg2(this.t);
    this._R(0, 0, W, H, 'rgba(18, 12, 24, 0.78)');
    this._T('НАЛЕЙ ЧАЙ', W / 2, 44, '#ffd34d', 12, 'center');
    this._T('держи, чтобы налить', W / 2, 70, '#fff', 8, 'center');
    this._T('отпусти на зелёной линии', W / 2, 84, '#b8b0d8', 8, 'center');
    const gx = 95, gy = 128, gw = 80, gh = 180;
    this._R(gx - 4, gy - 4, gw + 8, gh + 8, '#9ab4c8');
    this._R(gx, gy, gw, gh, '#17101c');
    this._R(gx, gy + gh - gh * this.lvl, gw, gh * this.lvl, '#d98a2b');
    for (let x = 0; x < gw; x += 8) this._R(gx + x, gy + gh - gh * 0.8, 4, 1, '#3ddc84');
    this._R(gx + gw + 10, gy + gh - gh * 0.85, 10, gh * 0.1, '#3ddc84');
    if (this.pouring) this._R(gx + gw / 2 - 2, gy - 30, 4, gh * (1 - this.lvl) + 30, '#d98a2b');
    this._R(70, gy + gh + 4, 130, 10, '#5b3a22');
    if (this.pour) this._T(this.pour.msg, W / 2, 348, this.pour.ok ? '#3ddc84' : '#ff6a6a', 14, 'center');
    this._drawParts();
    this._drawHud();
  }

  _drawCatch() {
    const cg = this.catchGame;
    this._bg0(this.t);
    this._R(0, 0, W, H, 'rgba(14, 8, 24, 0.72)');
    this._T(cg.title, W / 2, 40, '#ffd34d', 10, 'center');
    this._T('води пальцем или ◀ ▶', W / 2, 58, '#d4cce8', 8, 'center');
    this._T(`ПОЙМАНО: ${cg.score}/${cg.goal}`, W / 2, 76, '#74dca5', 8, 'center');

    this._R(0, 404, W, 76, '#120b1d');
    this._R(0, 402, W, 3, '#ffd34d');

    cg.items.forEach((it) => {
      if (it.kind === 'ticket') this._ticket(it.x, it.y);
      else this._heart(it.x - 7, it.y - 6, '#ff6a8a', 3);
    });

    const moving = this._keys.left || this._keys.right || this._pointerDragX !== null;
    this._drawActor({ x: cg.px, dir: this._keys.left ? -1 : 1, w: moving ? 1 : 0 }, 'M', 404, 3);

    if (cg.won) {
      this._R(24, 186, 222, 48, '#000');
      this._R(26, 188, 218, 44, '#ffd34d');
      this._T('ПОЙМАЛ!', W / 2, 204, '#14102a', 14, 'center');
    }
    this._drawParts();
    this._drawHud();
  }

  // 💓 МИНИ-ИГРА: ПОЙМАЙ РИТМ СЕРДЦА (Апрель — 03.04)
  _drawRhythm() {
    const rg = this.rhythmGame;
    this._bg1(this.t);
    this._R(0, 0, W, H, 'rgba(24, 12, 34, 0.74)');
    this._T('РИТМ СЕРДЦА', W / 2, 44, '#ff8ab8', 12, 'center');
    this._T('нажми, когда кольцо', W / 2, 70, '#fff', 8, 'center');
    this._T('войдёт в зелёную зону', W / 2, 84, '#74dca5', 8, 'center');
    this._T(`ПОПАДАНИЙ: ${rg.hits}/${rg.goal}`, W / 2, 108, '#ffd34d', 8, 'center');

    const cx = W / 2, cy = 228;
    // Зелёная целевая зона
    this.ctx.strokeStyle = '#3ddc84';
    this.ctx.lineWidth = 6;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    this.ctx.stroke();

    // Сжимающееся кольцо ритма
    const curR = 16 + rg.ring * 78;
    const inZone = rg.ring >= 0.14 && rg.ring <= 0.46;
    this.ctx.strokeStyle = inZone ? '#ffd34d' : '#ff6a8a';
    this.ctx.lineWidth = 4;
    this.ctx.beginPath();
    this.ctx.arc(cx, cy, curR, 0, Math.PI * 2);
    this.ctx.stroke();

    // Пульсирующее сердце в центре
    const hs = inZone ? 7 : 6;
    this._heart(cx - hs * 2.5, cy - hs * 2.5, '#ff4f7a', hs);

    this._drawActor({ x: 80, dir: 1, w: 0 }, 'M', 428, 3);
    this._drawActor({ x: 190, dir: -1, w: 0 }, 'A', 428, 3);

    if (rg.msgT > 0) {
      this._T(rg.msg, W / 2, 336, rg.msgCol, 10, 'center');
    } else {
      this._B(55, 348, 160, 28, 'ПОЙМАТЬ ♥', () => this._hitRhythm(), '#ff6a8a', '#fff');
    }
    this._drawParts();
    this._drawHud();
  }

  // 🃏 МИНИ-ИГРА: НАЙДИ ПАРЫ МОМЕНТОВ (Июль, Август)
  _drawMemory() {
    const mg = this.memoryGame;
    this._bg3(this.t);
    this._R(0, 0, W, H, 'rgba(18, 12, 36, 0.78)');
    this._T('НАЙДИ ПАРЫ', W / 2, 44, '#ffd34d', 12, 'center');
    this._T('открой 3 пары символов', W / 2, 70, '#d4cce8', 8, 'center');

    const startX = 24, startY = 114, cw = 68, ch = 84, gap = 9;
    mg.cards.forEach((card, i) => {
      const col = i % 3;
      const row = (i / 3) | 0;
      const x = startX + col * (cw + gap);
      const y = startY + row * (ch + gap);
      const shown = card.open || card.matched;
      const bgCol = card.matched ? '#3ddc84' : shown ? '#faf6ee' : '#3a3560';
      const txtCol = card.matched ? '#14102a' : shown ? '#ff4f7a' : '#ffd34d';
      this._B(x, y, cw, ch, shown ? card.sym : '?', () => this._flipMemoryCard(i), bgCol, txtCol);
    });

    if (mg.won) {
      this._R(24, 316, 222, 44, '#000');
      this._R(26, 318, 218, 40, '#74dca5');
      this._T('ВСЕ ПАРЫ НАЙДЕНЫ!', W / 2, 334, '#14102a', 9, 'center');
    }
    this._drawParts();
    this._drawHud();
  }

  // ❓ МИНИ-ИГРА: КВИЗ О НАС (Сентябрь, Октябрь)
  _drawQuiz() {
    const qg = this.quizGame;
    this._bg4(this.t);
    this._R(0, 0, W, H, 'rgba(20, 12, 18, 0.78)');
    this._T('КВИЗ О НАС', W / 2, 42, '#ffd34d', 12, 'center');
    this._T(`ВОПРОС ${Math.min(qg.idx + 1, QUIZ_QUESTIONS.length)}/${QUIZ_QUESTIONS.length}`, W / 2, 66, '#74dca5', 8, 'center');

    const item = QUIZ_QUESTIONS[Math.min(qg.idx, QUIZ_QUESTIONS.length - 1)];
    this._R(14, 96, 242, 86, '#ffd34d');
    this._R(16, 98, 238, 82, '#1f1940');
    const lines = wrapText(item.q, 22);
    lines.forEach((l, i) => this._T(l, W / 2, 118 + i * 16, '#fff', 8, 'center'));

    this._drawActor({ x: 88, dir: 1, w: 0 }, 'M', 284, 3);
    this._drawActor({ x: 182, dir: -1, w: 0 }, 'A', 284, 3);

    if (qg.feedback) {
      this._R(14, 304, 242, 88, qg.ok ? '#3ddc84' : '#ff6a8a');
      this._R(16, 306, 238, 84, '#1a1535');
      const fbLines = wrapText(qg.feedback, 22);
      fbLines.forEach((l, i) => this._T(l, W / 2, 326 + i * 16, '#fff', 8, 'center'));
    } else {
      item.opts.forEach((opt, i) => {
        this._B(20, 306 + i * 38, 230, 28, opt, () => this._answerQuiz(i), '#3a3560', '#fff');
      });
    }
    this._drawParts();
    this._drawHud();
  }

  // ✨ МИНИ-ИГРА: ЗАЖГИ НОВОГОДНЮЮ ГИРЛЯНДУ (Ноябрь)
  _drawLights() {
    const lg = this.lightsGame;
    this._bg5(this.t);
    this._R(0, 0, W, H, 'rgba(10, 12, 32, 0.72)');
    const litCount = lg.bulbs.filter((b) => b.lit).length;
    this._T('ЗАЖГИ ГИРЛЯНДУ', W / 2, 42, '#ffd34d', 11, 'center');
    this._T(`нажми на огоньки: ${litCount}/${lg.bulbs.length}`, W / 2, 68, '#74dca5', 8, 'center');

    // Провод гирлянды
    this.ctx.strokeStyle = '#3a3560';
    this.ctx.lineWidth = 3;
    this.ctx.beginPath();
    lg.bulbs.forEach((b, i) => {
      if (i === 0) this.ctx.moveTo(b.x, b.y);
      else this.ctx.lineTo(b.x, b.y);
    });
    this.ctx.stroke();

    lg.bulbs.forEach((b, i) => {
      if (b.lit) this._disc(b.x, b.y, 26, 'rgba(255, 224, 140, 0.25)');
      const pulse = !b.lit && (((this.t * 3 + i) | 0) % 2 === 0);
      this._B(
        b.x - 18, b.y - 18, 36, 36,
        b.lit ? '★' : '•',
        () => this._lightBulb(i),
        b.lit ? b.col : pulse ? '#494270' : '#252140',
        b.lit ? '#14102a' : '#fff'
      );
    });

    if (lg.won) {
      this._R(24, 378, 222, 44, '#000');
      this._R(26, 380, 218, 40, '#ffd34d');
      this._T('ГОРИТ! ✨', W / 2, 394, '#14102a', 12, 'center');
    }
    this._drawParts();
    this._drawHud();
  }

  _drawLetter() {
    this._bg5(this.t);
    this._R(0, 0, W, H, 'rgba(8,6,20,.55)');
    this._drawParts();
    if (!this.op) {
      this._R(60, 200, 150, 100, '#e9d9b5');
      for (let i = 0; i < 50; i++) this._R(60 + i * 1.5, 200 + i, 150 - i * 3, 1, '#d6c293');
      this._heart(126, 236, '#d33', 4);
      if (((this.t * 2) | 0) % 2) this._T('нажми, чтобы открыть', W / 2, 330, '#fff', 8, 'center');
    } else {
      this._R(18, 36, 234, 344, '#d6c293');
      this._R(20, 38, 230, 340, '#f4ead0');
      let left = this.lt | 0;
      this.LL.forEach((l, i) => {
        this._T(l.slice(0, Math.max(0, left)), 32, 54 + i * 14, '#3a2a1a');
        left -= l.length;
      });
      if (this.lt > this.LTOT) {
        this._T('УРОВНИ ПРОЙДЕНЫ!', W / 2, 392, '#3ddc84', 8, 'center');
        this._B(28, 412, 214, 26, 'НА ДОРОГУ ▶', () => this.close(true), '#74dca5', '#14102a');
        this._B(75, 446, 120, 20, 'ЗАНОВО', () => {
          this._go(() => {
            this.mode = this.isFullDemo ? 'title' : 'card';
            this.cur = this.isFullDemo ? 5 : 0;
            if (!this.isFullDemo) this.card = { i: 0, t: 0, d: 0 };
            this.hug = 0;
            this.KS = 0;
            this.PS = [];
            this.fto = 0;
          });
        }, '#3a3560', '#fff');
      }
    }
    this._drawParts();
    this._drawHud();
  }

  _drawDone() {
    this._bg5(this.t);
    this._R(0, 0, W, H, 'rgba(8,6,20,.55)');
    this._drawParts();
    this._heart(124, 120, '#ff6a8a', 5);
    this._T('ГЛАВА ПРОЙДЕНА!', W / 2, 174, '#ffd34d', 12, 'center');
    this._T(this.chapterMeta?.name || 'ВОСПОМИНАНИЕ', W / 2, 204, '#fff', 10, 'center');
    this._drawActor({ x: 102, dir: 1, w: 0 }, 'M', 332, 4);
    this._drawActor({ x: 168, dir: -1, w: 0 }, 'A', 332, 4);
    this._B(28, 366, 214, 28, 'НА ДОРОГУ ▶', () => this.close(true), '#74dca5', '#14102a');
    this._B(65, 406, 140, 20, 'ЕЩЁ РАЗ', () => this._startScene(0), '#3a3560', '#fff');
    this._drawHud();
  }

  _draw() {
    this.btns = [];
    const sh = this.shakeT > 0 ? (this.shakeT / 0.22) * this.shakeMag : 0;
    this.ctx.save();
    if (sh > 0.2) {
      this.ctx.translate((Math.random() - 0.5) * sh * 2, (Math.random() - 0.5) * sh * 2);
    }
    if (this.mode === 'title') {
      this._drawTitle();
    } else if (this.mode === 'card') {
      const scene = this.SC[this.card.i];
      this._drawBg(scene.bg ?? 0);
      this._R(0, 0, W, H, 'rgba(10, 8, 22, 0.76)');
      this._T(this.isFullDemo ? `СЛОТ 0${this.card.i + 1}` : 'ВОСПОМИНАНИЕ', W / 2, 186, '#ffd34d', 12, 'center');
      this._T(scene.n, W / 2, 218, '#fff', 15, 'center');
      this._T(scene.d, W / 2, 252, '#74dca5', 8, 'center');
    } else if (this.mode === 'scene') {
      this._drawScene();
      this._drawPh();
    } else if (this.mode === 'pour') {
      this._drawPour();
    } else if (this.mode === 'catch') {
      this._drawCatch();
    } else if (this.mode === 'rhythm') {
      this._drawRhythm();
    } else if (this.mode === 'memory') {
      this._drawMemory();
    } else if (this.mode === 'quiz') {
      this._drawQuiz();
    } else if (this.mode === 'lights') {
      this._drawLights();
    } else if (this.mode === 'letter') {
      this._drawLetter();
    } else {
      this._drawDone();
    }

    // Floating juicy combo popups
    for (const p of this.popups) {
      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0, Math.min(1, p.life / 0.35));
      this._T(p.text, p.x, p.y, p.col, 9, 'center');
      this.ctx.restore();
    }
    this.ctx.restore();

    if (this.mode !== 'card') this.ctx.drawImage(this.VIG, 0, 0);
    if (this.fa > 0) this._R(0, 0, W, H, `rgba(0,0,0,${this.fa})`);
  }

  // ===== События ввода =====
  _canvasX(clientX) {
    const r = this.canvas.getBoundingClientRect();
    return ((clientX - r.left) * W) / r.width;
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.isOpen) return;
      const r = this.canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) * W) / r.width;
      const y = ((e.clientY - r.top) * H) / r.height;
      this._audioOn();
      for (const b of this.btns) {
        if (x >= b[0] && x <= b[0] + b[2] && y >= b[1] && y <= b[1] + b[3]) {
          b[4]();
          return;
        }
      }
      if (this.mode === 'catch') {
        this._pointerDragX = x;
        return;
      }
      this._tap();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isOpen || this.mode !== 'catch') return;
      if (e.buttons > 0 || e.pointerType === 'touch') {
        this._pointerDragX = this._canvasX(e.clientX);
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('pointerup', () => {
      if (!this.isOpen) return;
      this._pointerDragX = null;
      this._releasePour();
    });
    window.addEventListener('pointercancel', () => {
      if (!this.isOpen) return;
      this._pointerDragX = null;
      this._releasePour();
    });
    window.addEventListener('resize', () => { if (this.isOpen) this.fit(); });

    window.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      const k = e.code;
      if (k === 'ArrowLeft' || k === 'KeyA') this._keys.left = true;
      if (k === 'ArrowRight' || k === 'KeyD') this._keys.right = true;
      if (k === 'Escape') { e.preventDefault(); this.close(false); return; }
      if (k === 'KeyM') { this._setMus(!this.mus); return; }
      this._audioOn();
      if (this.mode === 'title' && (k === 'Space' || k === 'Enter')) {
        e.preventDefault();
        this._setMus(true);
        this._startScene(0);
        return;
      }
      if (this.mode === 'scene' && this.cs && this.cs[0] === 'ask' && (k === 'Digit1' || k === 'Digit2')) {
        this._pick(this.cs[2][k === 'Digit1' ? 0 : 1]);
        return;
      }
      if (this.mode === 'quiz' && (k === 'Digit1' || k === 'Digit2' || k === 'Digit3')) {
        this._answerQuiz(Number(k.slice(-1)) - 1);
        return;
      }
      if (k === 'Space' || k === 'Enter') {
        e.preventDefault();
        if (this.mode === 'pour') {
          if (!this.pour && !e.repeat) this.pouring = true;
        } else if (this.mode === 'lights' && !e.repeat) {
          const nextIdx = this.lightsGame?.bulbs.findIndex((b) => !b.lit);
          if (nextIdx >= 0) this._lightBulb(nextIdx);
        } else if (this.mode === 'done' && !e.repeat) {
          this.close(true);
        } else if (!e.repeat) {
          this._tap();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (!this.isOpen) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this._keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this._keys.right = false;
      if (e.code === 'Space') this._releasePour();
    });
  }
}
