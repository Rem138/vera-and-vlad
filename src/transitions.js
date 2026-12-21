// ============================================================================
// ПОГОДНЫЕ КИНЕМАТОГРАФИЧНЫЕ ПЕРЕХОДЫ ВМЕСТО ПРОСТОГО ПОРТАЛА
// - 'snowball' : Макс кидает снежок прямо в экран — шлепок снега и мороз!
// - 'petals'   : Весенний вихрь лепестков сакуры через весь экран
// - 'flash'    : Вспышка ретро-фотоаппарата, видоискатель и солнечный блик
// - 'leaves'   : Осенний ветер с кленовыми листьями и каплями дождя на стекле
// ============================================================================

export function getWeatherThemeForSeason(season) {
  if (season === 'winter' || season === 'autumn-late') return 'snowball';
  if (season === 'autumn') return 'leaves';
  if (season === 'summer' || season === 'summer-late') return 'flash';
  return 'petals';
}

export function getWeatherKicker(theme, reverse = false) {
  if (reverse) return 'ВОЗВРАЩАЕМСЯ НА ДОРОГУ';
  if (theme === 'snowball') return 'СНЕЖОК ПРЯМО В ЭКРАН! ❄️';
  if (theme === 'flash') return 'ВСПОМИНАЕМ КАДР 📸';
  if (theme === 'leaves') return 'ОСЕННИЙ ПОРЫВ ВЕТРА 🍂';
  return 'ВИХРЬ ЛЕПЕСТКОВ 🌸';
}

export class WeatherTransition {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.active = false;
    this.rafId = null;
  }

  play(theme, { kicker = '', title = '', reverse = false, onMidpoint = null, onDone = null } = {}) {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.active = true;
    this.canvas.hidden = false;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth;
    const H = window.innerHeight;
    this.canvas.width = Math.floor(W * dpr);
    this.canvas.height = Math.floor(H * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;

    const duration = theme === 'snowball' ? 1.25 : theme === 'flash' ? 1.05 : 1.18;
    const midpointT = theme === 'snowball' ? 0.56 : theme === 'flash' ? 0.44 : 0.52;
    let midpointFired = false;

    // Генерируем частицы под выбранную погоду
    const particles = this._createParticles(theme, W, H);
    const splatBlobs = Array.from({ length: 26 }, (_, i) => {
      const ang = (Math.PI * 2 * i) / 26 + (Math.random() - 0.5) * 0.25;
      const dist = 45 + Math.random() * Math.min(W, H) * 0.42;
      return {
        x: W / 2 + Math.cos(ang) * dist,
        y: H / 2 + Math.sin(ang) * dist,
        r: 22 + Math.random() * 54,
        slide: 0.4 + Math.random() * 0.9,
      };
    });

    const startTs = performance.now();

    const tick = (now) => {
      const t = (now - startTs) / 1000;
      const p = Math.min(1, t / duration);

      if (!midpointFired && p >= midpointT) {
        midpointFired = true;
        onMidpoint?.();
      }

      this.ctx.clearRect(0, 0, W, H);

      if (theme === 'snowball') {
        this._drawSnowball(W, H, p, particles, splatBlobs, kicker, title, reverse);
      } else if (theme === 'flash') {
        this._drawCameraFlash(W, H, p, particles, kicker, title);
      } else if (theme === 'leaves') {
        this._drawAutumnLeaves(W, H, p, particles, kicker, title);
      } else {
        this._drawSakuraPetals(W, H, p, particles, kicker, title);
      }

      if (p < 1) {
        this.rafId = requestAnimationFrame(tick);
      } else {
        this.active = false;
        this.canvas.hidden = true;
        this.rafId = null;
        onDone?.();
      }
    };

    this.rafId = requestAnimationFrame(tick);
  }

  _createParticles(theme, W, H) {
    const count = theme === 'flash' ? 40 : 95;
    const list = [];
    for (let i = 0; i < count; i++) {
      if (theme === 'snowball') {
        list.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * 260,
          vy: 70 + Math.random() * 210,
          size: 4 + Math.floor(Math.random() * 7),
          col: i % 3 === 0 ? '#dbeafe' : '#ffffff',
        });
      } else if (theme === 'petals') {
        const cols = ['#ff9ec4', '#ffc2dc', '#ff6b9d', '#fff0f6', '#ffd36a'];
        list.push({
          x: -120 - Math.random() * W * 0.7,
          y: Math.random() * H * 1.1 - H * 0.1,
          speed: W * (1.25 + Math.random() * 0.9),
          vy: 30 + Math.random() * 90,
          size: 10 + Math.floor(Math.random() * 14),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 7,
          col: cols[i % cols.length],
        });
      } else if (theme === 'leaves') {
        const cols = ['#f59e0b', '#ea580c', '#dc2626', '#fbbf24', '#b45309'];
        list.push({
          x: W + 80 + Math.random() * W * 0.65,
          y: Math.random() * H * 1.1 - H * 0.1,
          speed: W * (1.25 + Math.random() * 0.85),
          vy: 40 + Math.random() * 100,
          size: 12 + Math.floor(Math.random() * 14),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 8,
          col: cols[i % cols.length],
          isRain: i % 4 === 0,
        });
      } else {
        list.push({
          x: W / 2,
          y: H / 2,
          ang: Math.random() * Math.PI * 2,
          spd: 140 + Math.random() * Math.max(W, H) * 0.6,
          size: 4 + Math.floor(Math.random() * 6),
          col: i % 2 === 0 ? '#ffd34d' : '#ffffff',
        });
      }
    }
    return list;
  }

  _drawCenterBadge(W, H, kicker, title, alpha, borderColor = '#ffd34d') {
    if (alpha <= 0.02 || !title) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bw = Math.min(W - 36, 360);
    const bh = 74;
    const bx = Math.round((W - bw) / 2);
    const by = Math.round((H - bh) / 2);

    ctx.fillStyle = '#0e0a1e';
    ctx.fillRect(bx - 4, by - 4, bw + 8, bh + 8);
    ctx.fillStyle = borderColor;
    ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
    ctx.fillStyle = 'rgba(20, 16, 42, 0.94)';
    ctx.fillRect(bx, by, bw, bh);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#74dca5';
    ctx.fillText(kicker, W / 2, by + 23);

    ctx.font = '16px "Press Start 2P", monospace';
    ctx.fillStyle = '#ffd34d';
    ctx.fillText(title, W / 2, by + 50);
    ctx.restore();
  }

  // ❄️ СНЕЖОК ЛЕТИТ В ЭКРАН И ШЛЁПАЕТСЯ НА СТЕКЛО!
  _drawSnowball(W, H, p, particles, splatBlobs, kicker, title, reverse) {
    const ctx = this.ctx;
    const hitP = 0.36;

    if (!reverse && p < hitP) {
      // Снежок летит от Макса прямо в камеру!
      const k = p / hitP;
      const ease = k * k;
      const sx = W * 0.5 + Math.sin(k * Math.PI) * 28;
      const sy = H * 0.72 - Math.sin(k * Math.PI) * (H * 0.28) - ease * (H * 0.22);
      const r = 10 + ease * Math.min(W, H) * 0.32;

      // Лёгкое затемнение краёв
      ctx.fillStyle = `rgba(14, 18, 44, ${ease * 0.35})`;
      ctx.fillRect(0, 0, W, H);

      // Пиксельный снежок с тенью и бликом
      ctx.save();
      ctx.translate(sx, sy);
      ctx.fillStyle = '#cbd5e1';
      this._pixelCircle(0, 4, r);
      ctx.fillStyle = '#f8fafc';
      this._pixelCircle(0, 0, r);
      ctx.fillStyle = '#ffffff';
      this._pixelCircle(-r * 0.25, -r * 0.25, r * 0.45);
      ctx.restore();
      return;
    }

    // После попадания — шлепок снега по всему экрану, потом снег сползает/тает!
    const after = reverse ? p : (p - hitP) / (1 - hitP);
    const shake = !reverse && after < 0.18 ? (1 - after / 0.18) * 10 : 0;
    const ox = shake ? (Math.random() - 0.5) * shake : 0;
    const oy = shake ? (Math.random() - 0.5) * shake : 0;

    const coverAlpha = after < 0.45
      ? Math.min(1, after / 0.12)
      : Math.max(0, 1 - (after - 0.45) / 0.55);

    const meltY = after > 0.45 ? Math.pow((after - 0.45) / 0.55, 2) * H * 0.42 : 0;

    ctx.save();
    ctx.translate(ox, oy);

    // Морозная вуаль на стекле
    ctx.fillStyle = `rgba(226, 240, 255, ${coverAlpha * 0.92})`;
    ctx.fillRect(0, 0, W, H);

    // Пиксельный «шлепок» снежка в центре
    ctx.fillStyle = `rgba(255, 255, 255, ${coverAlpha})`;
    this._pixelCircle(W / 2, H / 2 + meltY * 0.4, Math.min(W, H) * 0.34);
    splatBlobs.forEach((b) => {
      this._pixelCircle(b.x, b.y + meltY * b.slide, b.r * (0.7 + 0.3 * coverAlpha));
    });

    // Пиксельные снежинки разлетаются
    particles.forEach((pt) => {
      const px = (pt.x + pt.vx * after * 0.5 + W) % W;
      const py = (pt.y + pt.vy * after * 1.4) % H;
      ctx.fillStyle = pt.col;
      ctx.globalAlpha = coverAlpha;
      ctx.fillRect(Math.round(px), Math.round(py), pt.size, pt.size);
    });
    ctx.restore();

    const badgeAlpha = after > 0.08 && after < 0.72
      ? Math.sin(((after - 0.08) / 0.64) * Math.PI)
      : 0;
    this._drawCenterBadge(W, H, kicker, title, badgeAlpha, '#93c5fd');
  }

  // 🌸 ВЕСЕННИЙ ВИХРЬ ЛЕПЕСТКОВ САКУРЫ
  _drawSakuraPetals(W, H, p, particles, kicker, title) {
    const ctx = this.ctx;
    const veil = Math.sin(p * Math.PI);
    ctx.fillStyle = `rgba(42, 18, 48, ${veil * 0.88})`;
    ctx.fillRect(0, 0, W, H);

    // Мягкий розовый поток
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, `rgba(255, 138, 184, ${veil * 0.45})`);
    grad.addColorStop(0.5, `rgba(255, 211, 106, ${veil * 0.25})`);
    grad.addColorStop(1, `rgba(183, 148, 244, ${veil * 0.45})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    particles.forEach((pt) => {
      const x = pt.x + pt.speed * p * 1.65;
      const y = pt.y + Math.sin(p * 8 + pt.rot) * 28 + pt.vy * p;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(pt.rot + pt.vrot * p);
      ctx.fillStyle = pt.col;
      ctx.fillRect(-pt.size / 2, -pt.size / 3, pt.size, pt.size * 0.65);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(-pt.size / 4, -pt.size / 5, pt.size * 0.35, pt.size * 0.25);
      ctx.restore();
    });

    const badgeAlpha = p > 0.16 && p < 0.84 ? Math.sin(((p - 0.16) / 0.68) * Math.PI) : 0;
    this._drawCenterBadge(W, H, kicker, title, badgeAlpha, '#ff8ab8');
  }

  // 📸 ВСПЫШКА ФОТОАППАРАТА И ВИДОИСКАТЕЛЬ (ЛЕТО)
  _drawCameraFlash(W, H, p, particles, kicker, title) {
    const ctx = this.ctx;
    const snapP = 0.38;

    // Шторки затвора камеры
    const shutter = p < snapP
      ? Math.pow(p / snapP, 2)
      : Math.max(0, 1 - (p - snapP) / (1 - snapP));

    // Яркая вспышка в момент щелчка!
    const flash = Math.max(0, 1 - Math.abs(p - snapP) * 4.2);
    ctx.fillStyle = `rgba(255, 250, 232, ${flash})`;
    ctx.fillRect(0, 0, W, H);

    // Чёрные шторки сверху и снизу
    const barH = Math.round((H * 0.52) * shutter);
    ctx.fillStyle = '#0e0a1a';
    ctx.fillRect(0, 0, W, barH);
    ctx.fillRect(0, H - barH, W, barH);

    // Уголки видоискателя камеры
    const frameA = Math.sin(p * Math.PI);
    ctx.save();
    ctx.globalAlpha = frameA;
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 4;
    const m = 24, len = 28;
    // Top-left, Top-right, Bottom-left, Bottom-right
    ctx.beginPath();
    ctx.moveTo(m, m + len); ctx.lineTo(m, m); ctx.lineTo(m + len, m);
    ctx.moveTo(W - m - len, m); ctx.lineTo(W - m, m); ctx.lineTo(W - m, m + len);
    ctx.moveTo(m, H - m - len); ctx.lineTo(m, H - m); ctx.lineTo(m + len, H - m);
    ctx.moveTo(W - m - len, H - m); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m, H - m - len);
    ctx.stroke();

    ctx.font = '10px "Press Start 2P", monospace';
    ctx.fillStyle = '#ff5c7a';
    ctx.fillText('● REC  2026', m + 12, m + 22);

    // Солнечные искорки от вспышки
    particles.forEach((pt) => {
      const dist = pt.spd * Math.max(0, p - snapP * 0.6);
      const px = pt.x + Math.cos(pt.ang) * dist;
      const py = pt.y + Math.sin(pt.ang) * dist;
      ctx.fillStyle = pt.col;
      ctx.fillRect(Math.round(px), Math.round(py), pt.size, pt.size);
    });
    ctx.restore();

    const badgeAlpha = p > 0.2 && p < 0.85 ? Math.sin(((p - 0.2) / 0.65) * Math.PI) : 0;
    this._drawCenterBadge(W, H, kicker, title, badgeAlpha, '#ffd34d');
  }

  // 🍂 ОСЕННИЙ ПОРЫВ ВЕТРА С ЛИСТЬЯМИ И ДОЖДЁМ
  _drawAutumnLeaves(W, H, p, particles, kicker, title) {
    const ctx = this.ctx;
    const veil = Math.sin(p * Math.PI);
    ctx.fillStyle = `rgba(38, 20, 14, ${veil * 0.9})`;
    ctx.fillRect(0, 0, W, H);

    particles.forEach((pt) => {
      const x = pt.x - pt.speed * p * 1.65;
      const y = pt.y + Math.sin(p * 7 + pt.rot) * 26 + pt.vy * p;
      ctx.save();
      ctx.translate(x, y);
      if (pt.isRain) {
        ctx.fillStyle = 'rgba(180, 215, 255, 0.65)';
        ctx.rotate(-0.35);
        ctx.fillRect(-1, -12, 3, 24);
      } else {
        ctx.rotate(pt.rot + pt.vrot * p);
        ctx.fillStyle = pt.col;
        ctx.fillRect(-pt.size / 2, -pt.size / 2, pt.size, pt.size);
        ctx.fillStyle = 'rgba(255, 240, 190, 0.35)';
        ctx.fillRect(-pt.size / 4, -pt.size / 4, pt.size / 2, pt.size / 2);
      }
      ctx.restore();
    });

    const badgeAlpha = p > 0.16 && p < 0.84 ? Math.sin(((p - 0.16) / 0.68) * Math.PI) : 0;
    this._drawCenterBadge(W, H, kicker, title, badgeAlpha, '#f59e0b');
  }

  _pixelCircle(cx, cy, r) {
    const step = 6;
    const ri = Math.round(r);
    for (let dy = -ri; dy <= ri; dy += step) {
      const w = Math.sqrt(Math.max(0, ri * ri - dy * dy));
      this.ctx.fillRect(Math.round(cx - w), Math.round(cy + dy), Math.round(w * 2), step);
    }
  }
}
