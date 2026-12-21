// ============================================================================
// ПИКСЕЛЬНЫЕ НОВОГОДНИЕ САЛЮТЫ ДЛЯ ФИНАЛА
// ============================================================================

const COLORS = ['#ffd166', '#ff758f', '#74dca5', '#8ecae6', '#ffb703', '#f4a261', '#fff3b0'];

export class PixelFireworks {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.running = false;
    this.rockets = [];
    this.sparks = [];
    this._raf = null;
    this._lastTs = 0;
    this._spawnTimer = 0;

    window.addEventListener('resize', () => {
      if (this.running) this.resize();
    });
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.resize();
    this.rockets = [];
    this.sparks = [];
    // Immediate festive burst
    this._spawnBurst(this.w * 0.28, this.h * 0.28);
    this._spawnBurst(this.w * 0.72, this.h * 0.24);
    this._lastTs = performance.now();

    const loop = (ts) => {
      if (!this.running) return;
      const dt = Math.min((ts - this._lastTs) / 1000, 0.05);
      this._lastTs = ts;
      this._update(dt);
      this._render();
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
    if (this.ctx && this.w && this.h) {
      this.ctx.clearRect(0, 0, this.w, this.h);
    }
  }

  _launchRocket() {
    const x = this.w * (0.14 + Math.random() * 0.72);
    const targetY = this.h * (0.14 + Math.random() * 0.32);
    this.rockets.push({
      x,
      y: this.h + 10,
      vy: -(340 + Math.random() * 140),
      targetY,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
  }

  _spawnBurst(x, y, baseColor) {
    const color = baseColor || COLORS[Math.floor(Math.random() * COLORS.length)];
    const color2 = COLORS[Math.floor(Math.random() * COLORS.length)];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
      const speed = 55 + Math.random() * 115;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.9 + Math.random() * 0.55,
        maxLife: 1.45,
        size: Math.random() > 0.45 ? 4 : 3,
        color: i % 3 === 0 ? color2 : color,
      });
    }
  }

  _update(dt) {
    this._spawnTimer -= dt;
    if (this._spawnTimer <= 0) {
      this._launchRocket();
      this._spawnTimer = 0.75 + Math.random() * 0.85;
    }

    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.y += r.vy * dt;
      if (r.y <= r.targetY) {
        this._spawnBurst(r.x, r.y, r.color);
        this.rockets.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 95 * dt; // gravity
      s.vx *= 0.985;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  _render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);

    for (const r of this.rockets) {
      ctx.fillStyle = r.color;
      ctx.fillRect(Math.round(r.x - 2), Math.round(r.y), 4, 10);
    }

    for (const s of this.sparks) {
      const alpha = Math.max(0, Math.min(1, s.life / 0.6));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }
}
