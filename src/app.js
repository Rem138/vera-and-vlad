import { GAME_CONFIG, CHAPTERS } from './data.js';
import { PixelWorld } from './world.js';
import { SoundManager, VoicePlayer } from './audio.js';
import { PixelFireworks } from './fireworks.js';
import { PixelStoryGame } from './story-game.js';
import { WeatherTransition, getWeatherThemeForSeason, getWeatherKicker } from './transitions.js';

// ============================================================================
// СОБИРАЕМ ВСЕ МОМЕНТЫ ДЛЯ КАЖДОГО МЕСЯЦА, СТАТИСТИКИ И ФИНАЛЬНОГО КОЛЛАЖА
// ============================================================================
function getChapterItems(ch) {
  if (Array.isArray(ch.items)) return ch.items;
  const list = [];
  if (ch.days) {
    for (const [dayStr, arr] of Object.entries(ch.days)) {
      for (const item of arr) {
        list.push({
          ...item,
          tag: item.tag || `${ch.name} ${GAME_CONFIG.year}`,
          day: Number(dayStr),
        });
      }
    }
  }
  return list;
}

const allMemories = [];
for (const ch of CHAPTERS) {
  for (const it of getChapterItems(ch)) {
    allMemories.push({ chapterId: ch.id, ...it });
  }
}
const allPhotos = allMemories.filter((m) => m.type === 'image');
const likedMemories = new Set(JSON.parse(localStorage.getItem('pixel-year-likes') || '[]'));
let aprilKissPlayed = false;

const sound = new SoundManager(GAME_CONFIG.playlist);
const fireworks = new PixelFireworks(document.getElementById('fireworks-canvas'));

const screens = {
  gift: document.getElementById('screen-gift'),
  title: document.getElementById('screen-title'),
  map: document.getElementById('screen-map'),
  story: document.getElementById('screen-story'),
  finale: document.getElementById('screen-finale'),
};

const modals = {
  deck: document.getElementById('modal-deck'),
  lock: document.getElementById('modal-lock'),
  coupon: document.getElementById('modal-coupon'),
  pricing: document.getElementById('modal-pricing'),
};

document.getElementById('gift-tag-to').textContent = GAME_CONFIG.giftTag.to;
document.getElementById('gift-tag-from').textContent = GAME_CONFIG.giftTag.from;
const tName1 = document.getElementById('title-name-1');
const tName2 = document.getElementById('title-name-2');
if (tName1) tName1.textContent = GAME_CONFIG.couple.partner1.name.toUpperCase();
if (tName2) tName2.textContent = GAME_CONFIG.couple.partner2.name.toUpperCase();
document.getElementById('title-subtitle').textContent = GAME_CONFIG.titleSubtitle;
document.getElementById('hud-couple-label').textContent = `${GAME_CONFIG.couple.partner1.name} • ${GAME_CONFIG.couple.partner2.name}`;
document.getElementById('title-meta').textContent = `загружено ${allMemories.length} воспоминаний • ${CHAPTERS.length} глав`;

// Subtle demo order links + 3-Tier Pricing Modal (hidden automatically for paid client builds when isDemo === false)
function openPricingModal(e) {
  if (GAME_CONFIG.pricing && GAME_CONFIG.pricing.length > 0 && modals.pricing) {
    if (e) e.preventDefault();
    sound.playClick();
    const grid = document.getElementById('pricing-grid');
    if (grid) {
      grid.innerHTML = '';
      GAME_CONFIG.pricing.forEach((tier) => {
        const card = document.createElement('div');
        card.className = 'tier-card' + (tier.popular ? ' tier-card--popular' : '');
        const feats = (tier.features || []).map((f) => `<li>✓ ${f}</li>`).join('');
        card.innerHTML = `
          <div>
            <div class="tier-card__badge">${tier.badge || ''}</div>
            <div class="tier-card__name">${tier.name || ''}</div>
            <div class="tier-card__price">${tier.price || ''}</div>
            <ul class="tier-card__list">${feats}</ul>
          </div>
        `;
        grid.appendChild(card);
      });
    }
    const igBtn = document.getElementById('pricing-ig-btn');
    const tgBtn = document.getElementById('pricing-tg-btn');
    if (igBtn) igBtn.href = GAME_CONFIG.orderLink || 'https://instagram.com/';
    if (tgBtn) {
      tgBtn.href = GAME_CONFIG.telegramLink || GAME_CONFIG.orderLink || 'https://t.me/';
      tgBtn.hidden = !GAME_CONFIG.telegramLink && !GAME_CONFIG.orderLink;
    }
    modals.pricing.hidden = false;
  }
}

if (GAME_CONFIG.isDemo) {
  const titleOrderBtn = document.getElementById('title-order-btn');
  if (titleOrderBtn) {
    titleOrderBtn.hidden = false;
    titleOrderBtn.href = GAME_CONFIG.orderLink || '#';
    titleOrderBtn.textContent = GAME_CONFIG.orderButtonText || '💌 Хочу такую игру';
    titleOrderBtn.addEventListener('click', openPricingModal);
  }
  const ctaCard = document.getElementById('credits-order-cta');
  if (ctaCard) {
    ctaCard.hidden = false;
    document.getElementById('order-cta-title').textContent = GAME_CONFIG.orderCtaTitle || 'Хочешь такую же игру про вашу пару?';
    document.getElementById('order-cta-desc').textContent = GAME_CONFIG.orderCtaDesc || '';
    const ctaLink = document.getElementById('order-cta-link');
    ctaLink.href = GAME_CONFIG.orderLink || '#';
    ctaLink.addEventListener('click', openPricingModal);
  }
}

const deckVoicePlayer = new VoicePlayer(
  document.getElementById('deck-voice-bar'),
  document.getElementById('deck-voice-play'),
  document.getElementById('deck-voice-wave'),
  document.getElementById('deck-voice-time')
);

const letterVoicePlayer = new VoicePlayer(
  document.getElementById('letter-voice-bar'),
  document.getElementById('letter-voice-play'),
  document.getElementById('letter-voice-wave'),
  document.getElementById('letter-voice-time')
);

const canvas = document.getElementById('world-canvas');
const transitionCanvas = document.getElementById('transition-canvas');
const weatherTransition = new WeatherTransition(transitionCanvas);
const storyStage = document.getElementById('story-stage');
const storyCanvas = document.getElementById('story-canvas');

let activeChapterIdx = 0;
let activeStoryIdx = 0;
let activeWeatherTheme = 'petals';
let portalBusy = false;
let deckItems = [];
let deckOrder = [];
let deckCursor = 0;
let bannerTimer = null;
let countdownTimer = null;
let letterTypingTimer = null;

const storyGame = new PixelStoryGame(storyCanvas, storyStage, GAME_CONFIG.couple, {
  onComplete: () => returnFromStory(true),
  onExit: () => returnFromStory(false),
});

const world = new PixelWorld(canvas, GAME_CONFIG, CHAPTERS, {
  onArriveStop: (stopIdx) => {
    updateMapHud();
    if (stopIdx >= 1 && stopIdx <= CHAPTERS.length) {
      const ch = CHAPTERS[stopIdx - 1];
      showChapterBanner(stopIdx - 1);
      // Unexpected surprise 03.04 first kiss animation when arriving in April!
      if (ch.hasKissScene && !aprilKissPlayed) {
        aprilKissPlayed = true;
        setTimeout(() => {
          sound.playKissChime();
          world.triggerKissScene();
        }, 700);
      }
    }
  },
  onOpenChapter: (chIdx) => openMonthExperience(chIdx),
  onOpenFinale: () => tryOpenFinale(),
  onFlyoverTick: (progress) => handleFlyoverTick(progress),
  onEasterEgg: (type) => sound.playEasterEgg(type),
  onStep: (season) => sound.playStep(season),
  onPetTap: (petType) => sound.playPetSound(petType),
  onSecretCoupon: () => openSecretCoupon(),
});

let scratchBound = false;
let scratchDrawing = false;
let scratchRevealed = false;
let scratchMoveCount = 0;

function initCouponScratchCard() {
  const cvs = document.getElementById('coupon-scratch-canvas');
  if (!cvs) return;
  scratchRevealed = false;
  scratchMoveCount = 0;
  cvs.classList.remove('coupon-scratch-canvas--revealed');

  const W = 360;
  const H = 200;
  cvs.width = W;
  cvs.height = H;
  const ctx = cvs.getContext('2d');
  ctx.globalCompositeOperation = 'source-over';

  // Shimmering gold metallic scratch-off foil
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#e3a72f');
  grad.addColorStop(0.35, '#ffe07d');
  grad.addColorStop(0.65, '#d49420');
  grad.addColorStop(1, '#f7cd5e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle pixel glitter texture
  for (let i = 0; i < 95; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.34)' : 'rgba(130,78,8,0.18)';
    ctx.fillRect((i * 73) % W, (i * 47) % H, 5, 5);
  }

  ctx.strokeStyle = 'rgba(115, 70, 10, 0.45)';
  ctx.lineWidth = 3;
  ctx.strokeRect(8, 8, W - 16, H - 16);

  ctx.fillStyle = '#261708';
  ctx.textAlign = 'center';
  ctx.font = '700 17px "Pixelify Sans", sans-serif';
  ctx.fillText('✨ ПОТРИ ПАЛЬЦЕМ / МЫШКОЙ ✨', W / 2, H / 2 - 4);
  ctx.font = '600 13px "Pixelify Sans", sans-serif';
  ctx.fillStyle = 'rgba(38, 23, 8, 0.78)';
  ctx.fillText('чтобы стереть защитный слой 🎟️', W / 2, H / 2 + 20);

  if (scratchBound) return;
  scratchBound = true;

  const scratchAt = (clientX, clientY) => {
    if (scratchRevealed) return;
    const r = cvs.getBoundingClientRect();
    const x = ((clientX - r.left) / Math.max(1, r.width)) * cvs.width;
    const y = ((clientY - r.top) / Math.max(1, r.height)) * cvs.height;
    const c = cvs.getContext('2d');
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.arc(x, y, 26, 0, Math.PI * 2);
    c.fill();

    scratchMoveCount++;
    if (scratchMoveCount % 4 === 0) {
      sound.playScratchTick();
      try { if (navigator.vibrate) navigator.vibrate(8); } catch (_) {}
    }
    if (scratchMoveCount % 10 === 0) {
      const data = c.getImageData(0, 0, cvs.width, cvs.height).data;
      let cleared = 0;
      const step = 32;
      let total = 0;
      for (let i = 3; i < data.length; i += 4 * step) {
        total++;
        if (data[i] < 128) cleared++;
      }
      if (cleared / Math.max(1, total) > 0.36) {
        scratchRevealed = true;
        cvs.classList.add('coupon-scratch-canvas--revealed');
        sound.playSecretUnlock();
        try { if (navigator.vibrate) navigator.vibrate([25, 40, 35]); } catch (_) {}
      }
    }
  };

  cvs.addEventListener('pointerdown', (e) => {
    scratchDrawing = true;
    cvs.setPointerCapture?.(e.pointerId);
    scratchAt(e.clientX, e.clientY);
  });
  cvs.addEventListener('pointermove', (e) => {
    if (!scratchDrawing) return;
    scratchAt(e.clientX, e.clientY);
  });
  window.addEventListener('pointerup', () => { scratchDrawing = false; });
}

function openSecretCoupon(skipScratch = false) {
  const c = GAME_CONFIG.secretCoupon;
  if (!c || !modals.coupon) return;
  sound.playChestOpen();
  try { if (navigator.vibrate) navigator.vibrate(22); } catch (_) {}
  document.getElementById('coupon-badge').textContent = c.badge || 'СЕКРЕТНАЯ ПАСХАЛКА 🎟️';
  document.getElementById('coupon-title').textContent = c.title || 'ТЫ НАШЛА ТАЙНЫЙ КУПОН!';
  document.getElementById('coupon-headline').textContent = c.headline || '';
  document.getElementById('coupon-body').textContent = c.body || '';
  document.getElementById('coupon-code').textContent = c.code || 'LOVE-VIP';
  const hintEl = document.getElementById('coupon-hint');
  if (hintEl) {
    hintEl.textContent = GAME_CONFIG.isDemo ? (c.hint || '') : '';
    hintEl.hidden = !GAME_CONFIG.isDemo;
  }
  modals.coupon.hidden = false;
  initCouponScratchCard();
  if (skipScratch) {
    const cvs = document.getElementById('coupon-scratch-canvas');
    if (cvs) cvs.classList.add('coupon-scratch-canvas--revealed');
  }
}
world.start();

// Сезонное кинематографичное раскрытие альбома месяца (без мини-игр и проваливаний!)
function openMonthExperience(chIdx) {
  if (portalBusy) return;
  portalBusy = true;
  activeStoryIdx = chIdx;
  const ch = CHAPTERS[chIdx];
  const theme = getWeatherThemeForSeason(ch.season);
  activeWeatherTheme = theme;

  sound.playPortalIn(theme);

  // 1. Радостный подпрыг пары + сезонный эффект точно под погоду этого месяца
  world.triggerPortalDive(theme, () => {
    weatherTransition.play(theme, {
      kicker: getWeatherKicker(theme, false),
      title: ch.name,
      reverse: false,
      onMidpoint: () => {
        world.portalState = null;
        openMonthDeck(chIdx);
      },
      onDone: () => {
        portalBusy = false;
      },
    });
  });
}

function showReturnBanner(ch) {
  document.getElementById('chapter-banner-num').textContent = 'ВОСПОМИНАНИЯ ОТКРЫТЫ ✨';
  document.getElementById('chapter-banner-month').textContent = ch.name;
  document.getElementById('chapter-banner-sub').textContent = 'Идём дальше по нашему году ❤️';

  chapterBanner.classList.add('chapter-banner--show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => chapterBanner.classList.remove('chapter-banner--show'), 2600);
}

function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => el.classList.toggle('screen--active', key === name));
}

// ============================================================================
// ЭКРАН 1: ПОДАРОК
// ============================================================================
const giftBtn = document.getElementById('gift-box-btn');
const pixelGift = document.getElementById('pixel-gift');
const giftRays = document.getElementById('gift-rays');
const giftHint = document.getElementById('gift-hint');

let giftOpened = false;
giftBtn.addEventListener('click', () => {
  if (giftOpened) return;
  giftOpened = true;
  sound.playGiftOpen();
  sound.startMusic();
  giftHint.textContent = 'открываем...';
  pixelGift.classList.add('pixel-gift--opening');
  giftRays.classList.add('gift-rays--burst');

  setTimeout(() => pixelGift.classList.add('pixel-gift--opened'), 360);
  setTimeout(() => {
    world.setMode('title');
    showScreen('title');
  }, 1050);
});

// ============================================================================
// ЭКРАН 2: ГЛАВНЫЙ ЭКРАН И МИНИ-ПЛЕЕР
// ============================================================================
const btnSoundTitle = document.getElementById('btn-sound-title');
const btnSoundMap = document.getElementById('btn-sound-map');
const btnMusicToggle = document.getElementById('btn-music-toggle');
const btnMusicNext = document.getElementById('btn-music-next');
const miniPlayerTitle = document.getElementById('mini-player-title');

function syncSoundButtons() {
  btnSoundTitle.textContent = sound.enabled ? '🔊 ЗВУК: ВКЛ' : '🔇 ЗВУК: ВЫКЛ';
  btnSoundMap.textContent = sound.enabled ? '🔊' : '🔇';
  btnMusicToggle.textContent = sound.musicPlaying ? '❚❚' : '▶';
  const track = sound.getCurrentTrack();
  miniPlayerTitle.textContent = track ? track.title : 'Музыка';
}

sound.onTrackChange(() => syncSoundButtons());
syncSoundButtons();

btnSoundTitle.addEventListener('click', () => { sound.toggle(); syncSoundButtons(); });
btnSoundMap.addEventListener('click', () => { sound.toggle(); syncSoundButtons(); });
btnMusicToggle.addEventListener('click', () => { sound.toggleMusic(); syncSoundButtons(); });
btnMusicNext.addEventListener('click', () => { sound.playClick(); sound.nextTrack(); syncSoundButtons(); });

document.getElementById('btn-start').addEventListener('click', () => {
  sound.playClick();
  world.setMode('map');
  showScreen('map');
  buildHudChapters();
  updateMapHud();
  if (window.innerWidth < 680) {
    document.getElementById('hud-progress').classList.add('hud-progress--collapsed');
  }
});

// ============================================================================
// ЭКРАН 3: HUD КАРТЫ
// ============================================================================
const hudProgress = document.getElementById('hud-progress');
const hudMonthsGrid = document.getElementById('hud-months-grid');
const hudChaptersCount = document.getElementById('hud-chapters-count');
const btnPrevStop = document.getElementById('btn-prev-stop');
const btnOpenChest = document.getElementById('btn-open-chest');
const btnOpenAlbum = document.getElementById('btn-open-album');
const btnNextStop = document.getElementById('btn-next-stop');
const chapterBanner = document.getElementById('chapter-banner');

document.getElementById('hud-progress-toggle').addEventListener('click', () => {
  sound.playClick();
  hudProgress.classList.toggle('hud-progress--collapsed');
});

function buildHudChapters() {
  hudMonthsGrid.innerHTML = '';
  CHAPTERS.forEach((ch, idx) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'hud-month-chip';
    chip.textContent = ch.shortName;
    chip.addEventListener('click', () => {
      sound.playClick();
      world.goToStop(idx + 1, false);
      updateMapHud();
      if (window.innerWidth < 680) hudProgress.classList.add('hud-progress--collapsed');
    });
    hudMonthsGrid.appendChild(chip);
  });
}

function updateMapHud() {
  const stop = world.currentStop;
  const totalChapters = CHAPTERS.length;

  let doneCount = 0;
  Array.from(hudMonthsGrid.children).forEach((chip, idx) => {
    const isDone = world.completedChapters.has(idx);
    if (isDone) doneCount++;
    chip.classList.toggle('hud-month-chip--done', isDone);
    chip.classList.toggle('hud-month-chip--current', stop === idx + 1);
  });
  hudChaptersCount.textContent = `${doneCount}/${totalChapters}`;

  btnPrevStop.hidden = stop <= 0;

  if (stop === 0) {
    btnOpenChest.hidden = true;
    btnOpenAlbum.hidden = true;
    btnNextStop.hidden = false;
    btnNextStop.textContent = `▶ В ПУТЬ: ${CHAPTERS[0].name}`;
  } else if (stop >= 1 && stop <= totalChapters) {
    const ch = CHAPTERS[stop - 1];
    btnOpenChest.hidden = false;
    btnOpenChest.textContent = `📸 ${ch.name}`;
    btnOpenAlbum.hidden = true;
    btnNextStop.hidden = false;
    btnNextStop.textContent = stop < totalChapters ? `${CHAPTERS[stop].shortName} ▶` : '🎁 ФИНАЛ ▶';
  } else {
    btnOpenChest.hidden = false;
    btnOpenChest.textContent = '🎁 ОТКРЫТЬ ФИНАЛ';
    btnOpenAlbum.hidden = true;
    btnNextStop.hidden = true;
  }
}

function showChapterBanner(chIdx) {
  const ch = CHAPTERS[chIdx];
  document.getElementById('chapter-banner-num').textContent = `ГЛАВА ${chIdx + 1}`;
  document.getElementById('chapter-banner-month').textContent = ch.name;
  document.getElementById('chapter-banner-sub').textContent = ch.title;

  chapterBanner.classList.add('chapter-banner--show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => chapterBanner.classList.remove('chapter-banner--show'), 2400);
}

btnPrevStop.addEventListener('click', () => { sound.playClick(); world.goToStop(world.currentStop - 1, false); updateMapHud(); });
btnNextStop.addEventListener('click', () => { sound.playClick(); world.goToStop(world.currentStop + 1, false); updateMapHud(); });
btnOpenChest.addEventListener('click', () => {
  const stop = world.currentStop;
  if (stop >= 1 && stop <= CHAPTERS.length) openMonthExperience(stop - 1);
  else if (stop === CHAPTERS.length + 1) tryOpenFinale();
});
btnOpenAlbum.addEventListener('click', () => {
  const stop = world.currentStop;
  if (stop >= 1 && stop <= CHAPTERS.length) openMonthDeck(stop - 1);
});
document.getElementById('btn-overview').addEventListener('click', () => {
  sound.playClick();
  hudProgress.classList.toggle('hud-progress--collapsed');
});

// ============================================================================
// МОДАЛКА: АНИМИРОВАННАЯ СТОПКА ФОТО И ВИДЕО ПО МЕСЯЦАМ (БЕЗ КАЛЕНДАРЯ)
// ============================================================================
const polaroidCard = document.getElementById('polaroid-card');
const polaroidMedia = document.getElementById('polaroid-media');
const polaroidCaption = document.getElementById('polaroid-caption');
const polaroidDate = document.getElementById('polaroid-date');
const polaroidCounter = document.getElementById('polaroid-counter');
const deckDots = document.getElementById('deck-dots');
const btnDeckPrev = document.getElementById('btn-deck-prev');
const btnDeckNext = document.getElementById('btn-deck-next');
const btnDeckShuffle = document.getElementById('btn-deck-shuffle');
const btnPolaroidHeart = document.getElementById('btn-polaroid-heart');
const polaroidHeartIcon = document.getElementById('polaroid-heart-icon');

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getActiveMemoryKey() {
  const ch = CHAPTERS[activeChapterIdx];
  return `${ch.id}-${deckOrder[deckCursor]}`;
}

function updatePolaroidHeartUI() {
  const liked = likedMemories.has(getActiveMemoryKey());
  polaroidHeartIcon.textContent = liked ? '❤️' : '🤍';
  btnPolaroidHeart.classList.toggle('polaroid-heart-btn--liked', liked);
}

function spawnHeartBurst(originEl) {
  const rect = originEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const icons = ['❤️', '💖', '✨', '🖤', '💗'];
  for (let i = 0; i < 11; i++) {
    const el = document.createElement('span');
    el.className = 'floating-heart';
    el.textContent = icons[i % icons.length];
    el.style.left = `${cx}px`;
    el.style.top = `${cy}px`;
    el.style.setProperty('--dx', `${(Math.random() - 0.5) * 120}px`);
    el.style.setProperty('--dy', `${-60 - Math.random() * 85}px`);
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 980);
  }
}

btnPolaroidHeart.addEventListener('click', () => {
  const key = getActiveMemoryKey();
  if (likedMemories.has(key)) {
    likedMemories.delete(key);
    sound.playClick();
  } else {
    likedMemories.add(key);
    sound.playHeartPop();
    spawnHeartBurst(btnPolaroidHeart);
  }
  localStorage.setItem('pixel-year-likes', JSON.stringify([...likedMemories]));
  updatePolaroidHeartUI();
});

function openMonthDeck(chIdx) {
  activeChapterIdx = chIdx;
  const ch = CHAPTERS[chIdx];
  sound.playChestOpen();
  world.markChapterDone(chIdx);
  updateMapHud();

  document.getElementById('deck-month-title').textContent = ch.name.replace(/\s*2025$/, '');
  document.getElementById('deck-year').textContent = ch.id === 'dec25' ? 2025 : GAME_CONFIG.year;
  document.getElementById('deck-note').textContent = ch.note;

  deckVoicePlayer.load(ch.voice);

  deckItems = getChapterItems(ch);
  deckOrder = deckItems.map((_, i) => i);
  deckCursor = 0;

  btnDeckShuffle.hidden = deckItems.length <= 1;
  btnDeckPrev.hidden = deckItems.length <= 1;
  btnDeckNext.hidden = deckItems.length <= 1;

  modals.deck.hidden = false;
  renderDeckCard('shuffle');
}

function renderDeckCard(animType = 'next') {
  const ch = CHAPTERS[activeChapterIdx];
  const item = deckItems[deckOrder[deckCursor]];

  polaroidCard.classList.remove('polaroid-card--fly-next', 'polaroid-card--fly-prev', 'polaroid-card--shuffle');
  void polaroidCard.offsetWidth;
  polaroidCard.classList.add(
    animType === 'prev' ? 'polaroid-card--fly-prev'
    : animType === 'shuffle' ? 'polaroid-card--shuffle'
    : 'polaroid-card--fly-next'
  );

  const oldVid = polaroidMedia.querySelector('video');
  if (oldVid) oldVid.pause();

  polaroidMedia.classList.remove('polaroid-media--circle', 'polaroid-media--developing');
  void polaroidMedia.offsetWidth;
  polaroidMedia.innerHTML = '';

  if (item.type === 'video') {
    const vid = document.createElement('video');
    vid.src = item.src;
    vid.controls = true;
    vid.playsInline = true;
    vid.preload = 'metadata';
    vid.addEventListener('play', () => sound.suspendForMedia());
    vid.addEventListener('pause', () => sound.resumeAfterMedia());
    vid.addEventListener('ended', () => sound.resumeAfterMedia());
    vid.addEventListener('loadedmetadata', () => {
      if (vid.videoWidth && vid.videoHeight && Math.abs(vid.videoWidth - vid.videoHeight) < 40) {
        polaroidMedia.classList.add('polaroid-media--circle');
      }
    });
    polaroidMedia.appendChild(vid);
  } else {
    const img = document.createElement('img');
    img.src = item.src;
    img.alt = item.caption || '';
    polaroidMedia.appendChild(img);
    if (item.isCircleNote) {
      polaroidMedia.classList.add('polaroid-media--circle');
    }
    polaroidMedia.classList.add('polaroid-media--developing');
    sound.playPaperRustle();
  }

  polaroidCaption.textContent = item.caption || '';
  polaroidDate.textContent = item.tag || `${ch.name} ${GAME_CONFIG.year}`;
  polaroidCounter.textContent = `${deckCursor + 1} / ${deckOrder.length}`;
  updatePolaroidHeartUI();

  deckDots.innerHTML = '';
  if (deckOrder.length > 1) {
    deckOrder.forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'deck-dot' + (idx === deckCursor ? ' deck-dot--active' : '');
      dot.addEventListener('click', () => {
        const dir = idx >= deckCursor ? 'next' : 'prev';
        deckCursor = idx;
        sound.playPageFlip();
        renderDeckCard(dir);
      });
      deckDots.appendChild(dot);
    });
  }
}

btnDeckNext.addEventListener('click', () => {
  deckCursor = (deckCursor + 1) % deckOrder.length;
  sound.playPageFlip();
  renderDeckCard('next');
});

btnDeckPrev.addEventListener('click', () => {
  deckCursor = (deckCursor - 1 + deckOrder.length) % deckOrder.length;
  sound.playPageFlip();
  renderDeckCard('prev');
});

btnDeckShuffle.addEventListener('click', () => {
  deckOrder = shuffleArray(deckOrder);
  deckCursor = 0;
  sound.playPageFlip();
  renderDeckCard('shuffle');
});

document.getElementById('btn-deck-to-map').addEventListener('click', () => closeModal('deck'));

// Touch swipe on Polaroid card for mobile
let touchStartX = 0;
polaroidCard.addEventListener('touchstart', (e) => { touchStartX = e.changedTouches[0].clientX; }, { passive: true });
polaroidCard.addEventListener('touchend', (e) => {
  if (deckOrder.length <= 1) return;
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 45) {
    if (dx < 0) btnDeckNext.click();
    else btnDeckPrev.click();
  }
}, { passive: true });

function closeModal(name) {
  sound.playClick();
  modals[name].hidden = true;
  if (name === 'deck') {
    deckVoicePlayer.stop();
    const v = polaroidMedia.querySelector('video');
    if (v) v.pause();
    sound.resumeAfterMedia();
    const ch = CHAPTERS[activeChapterIdx];
    if (ch) {
      showReturnBanner(ch);
      if (btnOpenChest && !btnOpenChest.hidden) spawnHeartBurst(btnOpenChest);
    }
  } else if (name === 'lock') {
    clearInterval(countdownTimer);
  }
}

document.querySelectorAll('[data-close-modal]').forEach((el) => {
  el.addEventListener('click', () => closeModal(el.dataset.closeModal));
});

const btnDemoFinale = document.getElementById('btn-demo-finale');
if (btnDemoFinale) {
  btnDemoFinale.addEventListener('click', () => {
    closeModal('lock');
    startFinaleSequence();
  });
}

// ============================================================================
// ФИНАЛ И ТАЙМЕР ДО 01.01.2027 00:00 (БЕЗ ПРЕДПРОСМОТРА)
// ============================================================================
const lockCountdownEl = document.getElementById('lock-countdown');

function isFinaleUnlocked() {
  return Date.now() >= new Date(GAME_CONFIG.unlockDateISO).getTime();
}

function updateCountdownText() {
  const diff = Math.max(0, new Date(GAME_CONFIG.unlockDateISO).getTime() - Date.now());
  if (diff === 0) {
    closeModal('lock');
    startFinaleSequence();
    return;
  }
  const days = Math.floor(diff / 86400000);
  const hrs = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  const pad = (n) => String(n).padStart(2, '0');
  lockCountdownEl.textContent = `${days} ДН ${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

function tryOpenFinale() {
  sound.playGiftOpen();
  if (isFinaleUnlocked()) {
    startFinaleSequence();
  } else {
    updateCountdownText();
    clearInterval(countdownTimer);
    countdownTimer = setInterval(updateCountdownText, 1000);
    modals.lock.hidden = false;
  }
}

// ============================================================================
// ПОСЛЕДОВАТЕЛЬНОСТЬ ФИНАЛА (5 ЭТАПОВ)
// ============================================================================
const finaleStages = {
  flyover: document.getElementById('finale-flyover'),
  heart: document.getElementById('finale-heart'),
  stats: document.getElementById('finale-stats'),
  letter: document.getElementById('finale-letter'),
  capsule: document.getElementById('finale-capsule'),
  credits: document.getElementById('finale-credits'),
};

function showFinaleStage(stageName) {
  Object.entries(finaleStages).forEach(([k, el]) => { el.hidden = k !== stageName; });
}

function startFinaleSequence() {
  showScreen('finale');
  fireworks.start();
  startFlyoverStage();
}

const flyoverPolaroid = document.getElementById('flyover-polaroid');
let lastFlyoverIdx = -1;

function startFlyoverStage() {
  document.getElementById('flyover-title').textContent = GAME_CONFIG.finale.flyoverTitle;
  lastFlyoverIdx = -1;
  flyoverPolaroid.hidden = true;
  showFinaleStage('flyover');
  world.setMode('flyover');
}

function handleFlyoverTick(progress) {
  if (allPhotos.length === 0) return;
  const idx = Math.min(allPhotos.length - 1, Math.floor(progress * allPhotos.length));
  if (idx !== lastFlyoverIdx) {
    lastFlyoverIdx = idx;
    const mem = allPhotos[idx];
    flyoverPolaroid.innerHTML = `<img src="${mem.src}" alt="" />`;
    flyoverPolaroid.hidden = false;
    flyoverPolaroid.style.transform = `rotate(${idx % 2 === 0 ? -4 : 4}deg)`;
  }
}

document.getElementById('btn-flyover-next').addEventListener('click', () => { sound.playClick(); startHeartStage(); });

function startHeartStage() {
  showFinaleStage('heart');
  const container = document.getElementById('heart-container');
  container.innerHTML = '';

  const pointsCount = 24;
  for (let i = 0; i < pointsCount; i++) {
    const t = (i / pointsCount) * Math.PI * 2;
    const hx = 16 * Math.pow(Math.sin(t), 3);
    const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    const leftPct = 50 + hx * 2.55;
    const topPct = 48 + hy * 2.55;

    const mem = allPhotos[i % allPhotos.length];
    const card = document.createElement('div');
    card.className = 'heart-photo';
    card.style.left = `${leftPct}%`;
    card.style.top = `${topPct}%`;
    card.style.setProperty('--rot', `${((i * 17) % 18) - 9}deg`);
    card.innerHTML = `<img src="${mem.src}" alt="" />`;
    container.appendChild(card);

    setTimeout(() => card.classList.add('heart-photo--in'), 70 * i);
  }
}

document.getElementById('btn-heart-next').addEventListener('click', () => { sound.playClick(); startStatsStage(); });

function startStatsStage() {
  showFinaleStage('stats');
  const grid = document.getElementById('stats-grid');
  grid.innerHTML = '';

  const items = [
    { num: GAME_CONFIG.finale.stats.daysCount, label: GAME_CONFIG.finale.stats.daysTogetherLabel },
    { num: allMemories.length, label: 'воспоминаний' },
    { num: CHAPTERS.length, label: GAME_CONFIG.finale.stats.monthsLabel },
    { num: 1, label: GAME_CONFIG.finale.stats.storyLabel },
  ];

  items.forEach((it, idx) => {
    const div = document.createElement('div');
    div.className = 'stat-item';
    div.innerHTML = `<div class="stat-item__num">${it.num}</div><div class="stat-item__label">${it.label}</div>`;
    grid.appendChild(div);
    setTimeout(() => div.classList.add('stat-item--in'), 260 * idx);
  });
}

document.getElementById('btn-stats-next').addEventListener('click', () => { sound.playClick(); startLetterStage(); });

function startLetterStage() {
  showFinaleStage('letter');
  sound.playPaperRustle();
  document.getElementById('letter-title').textContent = GAME_CONFIG.finale.letterTitle;
  letterVoicePlayer.load(GAME_CONFIG.finale.letterVoice);

  const textEl = document.getElementById('letter-text');
  textEl.textContent = '';
  const fullText = GAME_CONFIG.finale.letterText;
  let pos = 0;
  clearInterval(letterTypingTimer);
  letterTypingTimer = setInterval(() => {
    pos += 2;
    textEl.textContent = fullText.slice(0, pos);
    if (pos >= fullText.length) clearInterval(letterTypingTimer);
  }, 30);
}

document.getElementById('btn-letter-next').addEventListener('click', () => {
  sound.playClick();
  letterVoicePlayer.stop();
  clearInterval(letterTypingTimer);
  startCapsuleStage();
});

// ============================================================================
// STAGE 4.5: КАПСУЛА ВРЕМЕНИ И ОТВЕТНОЕ ЖЕЛАНИЕ НА БУДУЩИЙ ГОД
// ============================================================================
function startCapsuleStage() {
  if (!finaleStages.capsule) {
    startCreditsStage();
    return;
  }
  showFinaleStage('capsule');
  const capCfg = GAME_CONFIG.capsule || {};
  const nextYear = (Number(GAME_CONFIG.year) || 2026) + 1;
  document.getElementById('capsule-title').textContent = capCfg.title || `Капсула времени на ${nextYear} 💌`;
  document.getElementById('capsule-subtitle').textContent =
    capCfg.subtitle || 'Загадай желание для вас двоих или напиши ответ на письмо ✨';

  const input = document.getElementById('capsule-input');
  const saved = localStorage.getItem('pixel-year-capsule') || '';
  if (saved && !input.value) input.value = saved;

  const chipsBox = document.getElementById('capsule-chips');
  chipsBox.innerHTML = '';
  const suggestions = capCfg.suggestions || [
    'Уехать вдвоём к морю 🌊',
    'Ещё 365 счастливых дней рядом ❤️',
    'Исполнить нашу главную мечту ✨',
  ];
  suggestions.forEach((s) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'capsule-chip';
    btn.textContent = s;
    btn.addEventListener('click', () => {
      sound.playHeartPop();
      input.value = s;
      localStorage.setItem('pixel-year-capsule', s);
    });
    chipsBox.appendChild(btn);
  });
}

document.getElementById('btn-capsule-save')?.addEventListener('click', () => {
  const input = document.getElementById('capsule-input');
  const wish = (input?.value || '').trim() || 'Ещё 365 счастливых дней рядом ❤️';
  localStorage.setItem('pixel-year-capsule', wish);
  sound.playSecretUnlock();

  const nextYear = (Number(GAME_CONFIG.year) || 2026) + 1;
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#24173d');
  bg.addColorStop(1, '#0f0b1c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#74dca5';
  ctx.lineWidth = 6;
  ctx.strokeRect(54, 54, W - 108, H - 108);

  ctx.fillStyle = '#74dca5';
  ctx.textAlign = 'center';
  ctx.font = '700 32px "Pixelify Sans", sans-serif';
  ctx.fillText(`КАПСУЛА ВРЕМЕНИ • ${nextYear}`, W / 2, 180);

  const p1 = GAME_CONFIG.couple.partner1.name.toUpperCase();
  const p2 = GAME_CONFIG.couple.partner2.name.toUpperCase();
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 68px "Pixelify Sans", sans-serif';
  ctx.fillText(`${p1} ♥ ${p2}`, W / 2, 280);

  ctx.fillStyle = '#fff9ec';
  ctx.fillRect(110, 370, W - 220, 620);
  ctx.strokeStyle = '#d99b26';
  ctx.lineWidth = 5;
  ctx.setLineDash([16, 12]);
  ctx.strokeRect(126, 386, W - 252, 588);
  ctx.setLineDash([]);

  ctx.fillStyle = '#a82848';
  ctx.font = '700 36px "Pixelify Sans", sans-serif';
  ctx.fillText('НАШЕ ОБЕЩАНИЕ И МЕЧТА:', W / 2, 490);

  // Word-wrap wish inside card
  ctx.fillStyle = '#241936';
  ctx.font = '700 46px "Caveat", cursive';
  const words = wish.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > 28) {
      lines.push(cur);
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (cur) lines.push(cur);
  lines.slice(0, 6).forEach((ln, idx) => {
    ctx.fillText(`«${idx === 0 ? '' : ''}${ln}»`.replace(/^«|»$/g, ''), W / 2, 595 + idx * 64);
  });

  ctx.fillStyle = 'rgba(255, 240, 215, 0.72)';
  ctx.font = '600 26px "Pixelify Sans", sans-serif';
  ctx.fillText(`Запечатано с любовью • Открыть в конце ${nextYear} года ❤️`, W / 2, 1150);

  c.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Капсула_${nextYear}_${GAME_CONFIG.couple.partner1.name}_${GAME_CONFIG.couple.partner2.name}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }, 'image/png');

  const btn = document.getElementById('btn-capsule-save');
  if (btn) {
    const old = btn.textContent;
    btn.textContent = '✅ БИЛЕТ СОХРАНЁН!';
    setTimeout(() => { btn.textContent = old; }, 2200);
  }
});

document.getElementById('btn-capsule-tg')?.addEventListener('click', () => {
  sound.playClick();
  const input = document.getElementById('capsule-input');
  const wish = (input?.value || '').trim() || 'Спасибо за этот невероятный подарок! ❤️';
  localStorage.setItem('pixel-year-capsule', wish);
  const text = encodeURIComponent(`💌 Мой ответ в нашу капсулу времени: «${wish}» ❤️`);
  window.open(`https://t.me/share/url?url=${encodeURIComponent(window.location.href)}&text=${text}`, '_blank', 'noopener');
});

document.getElementById('btn-capsule-next')?.addEventListener('click', () => {
  sound.playClick();
  startCreditsStage();
});

function startCreditsStage() {
  showFinaleStage('credits');
  const box = document.getElementById('credits-box');
  box.innerHTML = '';

  GAME_CONFIG.finale.credits.forEach((c, idx) => {
    const row = document.createElement('div');
    row.className = 'credit-row';
    row.innerHTML = `<div class="credit-row__role">${c.role}</div><div class="credit-row__value">${c.value}</div>`;
    box.appendChild(row);
    setTimeout(() => row.classList.add('credit-row--in'), 320 * idx);
  });
}

// ============================================================================
// ГЕНЕРАТОР ОТКРЫТКИ 9:16 ДЛЯ INSTAGRAM STORIES (1080×1920 PNG)
// ============================================================================
async function downloadStoriesPostcard(btnEl) {
  sound.playClick();
  const prevLabel = btnEl ? btnEl.textContent : '';
  if (btnEl) btnEl.textContent = '⏳ СОБИРАЕМ...';

  try {
    const W = 1080;
    const H = 1920;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');

    // Deep starry gradient background
    const bg = ctx.createRadialGradient(W / 2, H * 0.44, 80, W / 2, H * 0.44, H * 0.65);
    bg.addColorStop(0, '#2c1d45');
    bg.addColorStop(0.6, '#151026');
    bg.addColorStop(1, '#0b0816');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle twinkling stars & fireworks bursts
    for (let i = 0; i < 70; i++) {
      const sx = ((i * 197 + 43) % 1000) * 1.08;
      const sy = ((i * 313 + 71) % 1800) + 40;
      const sz = i % 4 === 0 ? 5 : 3;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 224, 130, 0.7)' : 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(sx, sy, sz, sz);
    }

    const bursts = [
      { x: 200, y: 310, r: 90, col: '#ffd166' },
      { x: 880, y: 360, r: 80, col: '#ff6b9d' },
      { x: 860, y: 1480, r: 72, col: '#74dca5' },
    ];
    for (const b of bursts) {
      for (let k = 0; k < 14; k++) {
        const ang = (k / 14) * Math.PI * 2;
        ctx.fillStyle = b.col;
        ctx.globalAlpha = 0.65;
        ctx.fillRect(b.x + Math.cos(ang) * b.r, b.y + Math.sin(ang) * b.r, 8, 8);
        ctx.fillRect(b.x + Math.cos(ang) * (b.r * 0.55), b.y + Math.sin(ang) * (b.r * 0.55), 5, 5);
      }
    }
    ctx.globalAlpha = 1;

    // Gold inner frame
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.32)';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    // Header
    const p1 = GAME_CONFIG.couple.partner1.name.toUpperCase();
    const p2 = GAME_CONFIG.couple.partner2.name.toUpperCase();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 72px "Pixelify Sans", sans-serif';
    ctx.fillText(`${p1} ♥ ${p2}`, W / 2, 230);

    ctx.fillStyle = 'rgba(255, 240, 220, 0.86)';
    ctx.font = '600 34px "Pixelify Sans", sans-serif';
    ctx.fillText(`НАША ИГРА О ${GAME_CONFIG.year} ГОДЕ`, W / 2, 296);

    // Load photos for heart collage
    const loadedImgs = await Promise.all(
      allPhotos.slice(0, 12).map(
        (m) =>
          new Promise((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = m.src;
          })
      )
    );
    const validImgs = loadedImgs.filter(Boolean);

    // Draw 18 Polaroid cards in a glowing heart shape!
    const count = 18;
    for (let i = 0; i < count; i++) {
      const t = (i / count) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      const cx = W / 2 + hx * 25.5;
      const cy = 910 + hy * 25.5;
      const rot = (((i * 19) % 20) - 10) * (Math.PI / 180);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fillRect(-66, -78, 136, 162);
      ctx.fillStyle = '#fff9f0';
      ctx.fillRect(-68, -82, 136, 162);

      const im = validImgs.length ? validImgs[i % validImgs.length] : null;
      if (im) {
        ctx.drawImage(im, -58, -72, 116, 116);
      } else {
        ctx.fillStyle = '#ff6b9d';
        ctx.fillRect(-58, -72, 116, 116);
      }
      ctx.restore();
    }

    // Stats pill bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
    ctx.lineWidth = 3;
    ctx.fillRect(110, 1460, W - 220, 140);
    ctx.strokeRect(110, 1460, W - 220, 140);

    const stats = [
      { n: String(GAME_CONFIG.finale.stats.daysCount), l: GAME_CONFIG.finale.stats.daysTogetherLabel },
      { n: String(CHAPTERS.length), l: GAME_CONFIG.finale.stats.monthsLabel },
      { n: '∞', l: 'тёплых моментов' },
    ];
    stats.forEach((st, idx) => {
      const sx = 250 + idx * 290;
      ctx.fillStyle = '#ffd166';
      ctx.font = '700 52px "Pixelify Sans", sans-serif';
      ctx.fillText(st.n, sx, 1525);
      ctx.fillStyle = 'rgba(255, 245, 232, 0.85)';
      ctx.font = '600 24px "Pixelify Sans", sans-serif';
      ctx.fillText(st.l, sx, 1568);
    });

    // Footer caption
    ctx.fillStyle = '#ff9ebb';
    ctx.font = '700 44px "Caveat", cursive';
    ctx.fillText('Спасибо за каждый день этого года ❤️', W / 2, 1715);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.font = '600 24px "Pixelify Sans", sans-serif';
    ctx.fillText(`Сделано с любовью • ${GAME_CONFIG.year}`, W / 2, 1795);

    const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
    const filename = `${GAME_CONFIG.couple.partner1.name}_${GAME_CONFIG.couple.partner2.name}_Stories_${GAME_CONFIG.year}.png`;

    if (blob && navigator.canShare && navigator.canShare({ files: [new File([blob], filename, { type: 'image/png' })] })) {
      await navigator.share({
        files: [new File([blob], filename, { type: 'image/png' })],
        title: `${GAME_CONFIG.couple.partner1.name} ♥ ${GAME_CONFIG.couple.partner2.name}`,
      });
    } else if (blob) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }

    if (btnEl) {
      btnEl.textContent = '✅ ОТКРЫТКА СОХРАНЕНА!';
      setTimeout(() => { btnEl.textContent = prevLabel; }, 2200);
    }
  } catch (err) {
    console.error(err);
    if (btnEl) btnEl.textContent = prevLabel;
  }
}

const btnShareStory = document.getElementById('btn-share-story');
const btnShareStoryCredits = document.getElementById('btn-share-story-credits');
if (btnShareStory) btnShareStory.addEventListener('click', () => downloadStoriesPostcard(btnShareStory));
if (btnShareStoryCredits) btnShareStoryCredits.addEventListener('click', () => downloadStoriesPostcard(btnShareStoryCredits));

document.getElementById('btn-replay').addEventListener('click', () => {
  sound.playClick();
  fireworks.stop();
  world.setMode('map');
  showScreen('map');
  updateMapHud();
});

window.addEventListener('keydown', (e) => {
  if (storyGame.isOpen || portalBusy) return;
  if (modals.pricing && !modals.pricing.hidden) {
    if (e.key === 'Escape') closeModal('pricing');
    return;
  }
  if (modals.coupon && !modals.coupon.hidden) {
    if (e.key === 'Escape') closeModal('coupon');
    return;
  }
  if (!modals.deck.hidden) {
    if (e.key === 'Escape') closeModal('deck');
    if (e.key === 'ArrowRight' && !btnDeckNext.hidden) btnDeckNext.click();
    if (e.key === 'ArrowLeft' && !btnDeckPrev.hidden) btnDeckPrev.click();
    return;
  }
  if (!modals.lock.hidden) {
    if (e.key === 'Escape') closeModal('lock');
    return;
  }
  if (screens.map.classList.contains('screen--active')) {
    if (e.key === 'ArrowRight') btnNextStop.click();
    if (e.key === 'ArrowLeft' && !btnPrevStop.hidden) btnPrevStop.click();
    if (e.key === 'Enter' && !btnOpenChest.hidden) btnOpenChest.click();
  }
});
