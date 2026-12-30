// ============================================================================
// ПИКСЕЛЬНЫЕ ЗВУКИ, МИНИ-ПЛЕЕР ПЛЕЙЛИСТА И ПЛЕЕР ГОЛОСОВЫХ СООБЩЕНИЙ
// ============================================================================

// Романтичные полифонические Lo-Fi / Rhodes мелодии (бас + аккорд + верхняя нота)
const COZY_TRACKS = [
  // 1. Весенний Lo-Fi (Fmaj7 -> Em7 -> Dm7 -> Cmaj7)
  {
    tempoMs: 460,
    steps: [
      { bass: 174.61, chord: [261.63, 329.63, 440.0], mel: 523.25 },
      { mel: 659.25 },
      { mel: 587.33 },
      { mel: 523.25 },
      { bass: 164.81, chord: [246.94, 329.63, 392.0], mel: 493.88 },
      { mel: 587.33 },
      { mel: 659.25 },
      { mel: 493.88 },
      { bass: 146.83, chord: [220.0, 261.63, 349.23], mel: 440.0 },
      { mel: 523.25 },
      { mel: 587.33 },
      { mel: 440.0 },
      { bass: 130.81, chord: [246.94, 329.63, 392.0], mel: 392.0 },
      { mel: 493.88 },
      { mel: 523.25 },
      { mel: 659.25 },
    ],
  },
  // 2. Тёплый закат (Am7 -> Fmaj7 -> Cmaj7 -> G6)
  {
    tempoMs: 480,
    steps: [
      { bass: 110.0, chord: [220.0, 261.63, 329.63], mel: 523.25 },
      { mel: 493.88 },
      { mel: 440.0 },
      { mel: 392.0 },
      { bass: 174.61, chord: [220.0, 261.63, 329.63], mel: 440.0 },
      { mel: 523.25 },
      { mel: 659.25 },
      { mel: 587.33 },
      { bass: 130.81, chord: [196.0, 246.94, 329.63], mel: 523.25 },
      { mel: 587.33 },
      { mel: 659.25 },
      { mel: 783.99 },
      { bass: 196.0, chord: [246.94, 293.66, 392.0], mel: 659.25 },
      { mel: 587.33 },
      { mel: 493.88 },
      { mel: 440.0 },
    ],
  },
  // 3. Новогодняя шкатулка (Cmaj7 -> Am7 -> Dm7 -> G7)
  {
    tempoMs: 430,
    steps: [
      { bass: 130.81, chord: [261.63, 329.63, 392.0], mel: 783.99 },
      { mel: 659.25 },
      { mel: 523.25 },
      { mel: 659.25 },
      { bass: 110.0, chord: [220.0, 261.63, 329.63], mel: 880.0 },
      { mel: 783.99 },
      { mel: 659.25 },
      { mel: 523.25 },
      { bass: 146.83, chord: [220.0, 293.66, 349.23], mel: 698.46 },
      { mel: 659.25 },
      { mel: 587.33 },
      { mel: 523.25 },
      { bass: 196.0, chord: [246.94, 293.66, 392.0], mel: 587.33 },
      { mel: 659.25 },
      { mel: 783.99 },
      { mel: 987.77 },
    ],
  },
];

export class SoundManager {
  constructor(playlist = []) {
    this.enabled = true;
    this._resumeOnEnable = false;
    this.ctx = null;
    this.playlist = playlist;
    this.trackIndex = 0;
    this.musicPlaying = false;
    this.bgAudio = null;
    this._synthTimer = null;
    this._synthStep = 0;
    this._onTrackChange = null;
    this._suspendedByMedia = false;
  }

  onTrackChange(cb) {
    this._onTrackChange = cb;
  }

  getCurrentTrack() {
    if (!this.playlist || this.playlist.length === 0) {
      return { title: 'Уютная мелодия', artist: '', url: null };
    }
    return this.playlist[this.trackIndex % this.playlist.length];
  }

  _ensureCtx() {
    if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this._resumeOnEnable = this.musicPlaying;
      this.pauseMusic();
    } else if (this._resumeOnEnable) {
      this.playMusic();
    }
    return this.enabled;
  }

  toggleMusic() {
    this._suspendedByMedia = false;
    if (this.musicPlaying) {
      this.pauseMusic();
    } else {
      this.enabled = true;
      this.playMusic();
    }
    this._onTrackChange?.(this.getCurrentTrack(), this.musicPlaying);
    return this.musicPlaying;
  }

  suspendForMedia() {
    if (this.musicPlaying) {
      this._suspendedByMedia = true;
      this.musicPlaying = false;
      if (this.bgAudio) this.bgAudio.pause();
      if (this._synthTimer) {
        clearInterval(this._synthTimer);
        this._synthTimer = null;
      }
      this._onTrackChange?.(this.getCurrentTrack(), this.musicPlaying);
    }
  }

  resumeAfterMedia() {
    if (!this._suspendedByMedia || !this.enabled) return;
    this._suspendedByMedia = false;
    this.musicPlaying = true;
    if (this.bgAudio) {
      this.bgAudio.play().catch(() => {});
    } else {
      this.playMusic();
    }
    this._onTrackChange?.(this.getCurrentTrack(), this.musicPlaying);
  }

  changeTrack(direction) {
    if (!this.playlist || this.playlist.length === 0) return;
    this.trackIndex = (this.trackIndex + direction + this.playlist.length) % this.playlist.length;
    this._synthStep = 0;
    this.bgAudio?.pause();
    this.bgAudio = null;
    if (this.musicPlaying) {
      this.playMusic();
    }
    this._onTrackChange?.(this.getCurrentTrack(), this.musicPlaying);
  }

  startMusic() {
    if (!this.enabled) return;
    this.playMusic();
    this._onTrackChange?.(this.getCurrentTrack(), this.musicPlaying);
  }

  playMusic() {
    if (!this.enabled) return;
    if (this.bgAudio) {
      this.musicPlaying = true;
      this.bgAudio.play().catch(() => {});
      return;
    }
    this.pauseMusic();
    this.musicPlaying = true;
    const track = this.getCurrentTrack();

    if (track && track.url) {
      this.bgAudio = new Audio(track.url);
      this.bgAudio.loop = !!track.loop;
      this.bgAudio.volume = 0.36;
      this.bgAudio.addEventListener('ended', () => this.changeTrack(1));
      this.bgAudio.play().catch(() => {});
    } else {
      // Warm polyphonic Lo-Fi electric piano / music-box loop
      const song = COZY_TRACKS[(track.synthIndex ?? this.trackIndex) % COZY_TRACKS.length];
      const playStep = () => {
        if (!this.enabled || !this.musicPlaying) return;
        const st = song.steps[this._synthStep % song.steps.length];
        if (st.bass) this._warmNote(st.bass, 1.5, 0.042, 0);
        if (st.chord) {
          st.chord.forEach((f, idx) => this._warmNote(f, 1.35, 0.02, idx * 0.025));
        }
        if (st.mel) {
          this._warmNote(st.mel, 0.72, 0.028, 0.01);
          this._warmNote(st.mel * 2, 0.32, 0.008, 0.015);
        }
        this._synthStep++;
      };
      playStep();
      this._synthTimer = setInterval(playStep, song.tempoMs);
    }
  }

  _warmNote(freq, duration, gainVal = 0.03, delay = 0) {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.028);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  pauseMusic() {
    this.musicPlaying = false;
    if (this.bgAudio) {
      this.bgAudio.pause();
    }
    if (this._synthTimer) {
      clearInterval(this._synthTimer);
      this._synthTimer = null;
    }
  }

  _tone(freq, duration, type = 'triangle', gainVal = 0.08, delay = 0) {
    if (!this.enabled) return;
    const ctx = this._ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._tone(540, 0.07, 'square', 0.035);
  }

  playGiftOpen() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this._tone(n, 0.28, 'triangle', 0.08, i * 0.09));
  }

  playChestOpen() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => this._tone(n, 0.2, 'triangle', 0.065, i * 0.07));
  }

  playPageFlip() {
    this._tone(380, 0.06, 'sine', 0.045);
    this._tone(520, 0.06, 'sine', 0.04, 0.04);
  }

  playHeartPop() {
    this._tone(660, 0.09, 'sine', 0.06);
    this._tone(880, 0.14, 'triangle', 0.06, 0.05);
  }

  playKissChime() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((n, i) => this._tone(n, 0.45, 'sine', 0.075, i * 0.12));
  }

  playPortalIn(theme = 'petals') {
    if (theme === 'snowball') {
      // Свист летящего снежка + хрустящий шлепок!
      this._tone(680, 0.18, 'sine', 0.06, 0);
      this._tone(440, 0.18, 'sine', 0.06, 0.12);
      this._tone(160, 0.14, 'square', 0.08, 0.28);
      this._tone(110, 0.22, 'triangle', 0.09, 0.31);
    } else if (theme === 'flash') {
      // Щелчок затвора камеры + тёплый блеск
      this._tone(1200, 0.04, 'square', 0.07, 0.12);
      this._tone(880, 0.06, 'square', 0.05, 0.17);
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => this._tone(n, 0.24, 'sine', 0.06, 0.22 + i * 0.06));
    } else if (theme === 'leaves') {
      // Осенний порыв и уютные аккорды
      [587.33, 493.88, 440, 392, 329.63].forEach((n, i) => this._tone(n, 0.25, 'triangle', 0.065, i * 0.075));
    } else {
      // Весенний перезвон лепестков
      [523.25, 659.25, 783.99, 987.77, 1174.66].forEach((n, i) => this._tone(n, 0.24, 'sine', 0.06, i * 0.065));
    }
  }

  playPortalOut() {
    const notes = [349.23, 440, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this._tone(n, 0.24, 'triangle', 0.075, i * 0.07));
  }

  playEasterEgg(type) {
    if (type === 'cat') {
      // Cute soft meow chime
      this._tone(740, 0.12, 'sine', 0.055);
      this._tone(920, 0.16, 'sine', 0.05, 0.09);
      this._tone(680, 0.18, 'sine', 0.04, 0.2);
    } else if (type === 'campfire') {
      // Cozy warm crackle pops
      this._tone(240, 0.05, 'triangle', 0.05);
      this._tone(360, 0.06, 'triangle', 0.045, 0.06);
      this._tone(520, 0.07, 'sine', 0.04, 0.13);
    } else {
      // Winter snowman jingle
      this._tone(880, 0.1, 'triangle', 0.05);
      this._tone(1046.5, 0.14, 'triangle', 0.05, 0.08);
    }
  }

  playStep(season = 'spring') {
    if (!this.enabled) return;
    const freq = season === 'winter' ? 210 : season.startsWith('autumn') ? 165 : 140;
    this._tone(freq + Math.random() * 25, 0.045, 'triangle', 0.018);
  }

  playPaperRustle() {
    if (!this.enabled) return;
    this._tone(320, 0.06, 'sine', 0.032);
    this._tone(480, 0.08, 'triangle', 0.026, 0.045);
    this._tone(640, 0.09, 'sine', 0.02, 0.09);
  }

  playSecretUnlock() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((n, i) => this._warmNote(n, 0.45, 0.075, i * 0.085));
  }

  playScratchTick() {
    if (!this.enabled) return;
    this._tone(240 + Math.random() * 140, 0.03, 'triangle', 0.015);
  }

  playPetSound(petType = 'corgi') {
    if (!this.enabled) return;
    if (petType === 'cat') {
      this._tone(740, 0.11, 'sine', 0.055);
      this._tone(960, 0.15, 'sine', 0.05, 0.08);
    } else {
      // Cute happy puppy yip-yip!
      this._tone(520, 0.07, 'triangle', 0.06);
      this._tone(680, 0.09, 'triangle', 0.065, 0.09);
    }
  }

  playCombo(combo = 1) {
    const base = 523.25 * Math.pow(1.06, Math.min(10, combo));
    this._tone(base, 0.12, 'triangle', 0.055);
    this._tone(base * 1.25, 0.14, 'sine', 0.04, 0.045);
  }
}

export class VoicePlayer {
  constructor(barEl, playBtn, waveEl, timeEl) {
    this.barEl = barEl;
    this.playBtn = playBtn;
    this.waveEl = waveEl;
    this.timeEl = timeEl;
    this.audio = null;
    this.isPlaying = false;
    this.demoTimer = null;
    this.demoProgress = 0;
    this.bars = [];

    this._buildWaveBars();
    this.playBtn.addEventListener('click', () => this.toggle());
  }

  _buildWaveBars() {
    this.waveEl.innerHTML = '';
    this.bars = [];
    const heights = [30, 55, 80, 45, 95, 65, 40, 85, 100, 60, 35, 75, 90, 50, 70, 85, 40, 60, 80, 45, 65, 35, 55, 75];
    for (const h of heights) {
      const span = document.createElement('span');
      span.className = 'voice-bar__bar';
      span.style.height = `${h}%`;
      this.waveEl.appendChild(span);
      this.bars.push(span);
    }
  }

  load(voiceConfig) {
    this.stop();
    if (!voiceConfig || !voiceConfig.enabled) {
      this.barEl.hidden = true;
      return;
    }
    this.barEl.hidden = false;
    this.voiceConfig = voiceConfig;
    this.timeEl.textContent = voiceConfig.duration || '0:15';
    const labelEl = this.barEl.querySelector('.voice-bar__label');
    if (labelEl && voiceConfig.label) labelEl.textContent = voiceConfig.label;
    let trEl = this.barEl.parentElement?.querySelector('.voice-transcript');
    if (voiceConfig.transcript) {
      if (!trEl && this.barEl.parentElement) {
        trEl = document.createElement('div');
        trEl.className = 'voice-transcript';
        this.barEl.insertAdjacentElement('afterend', trEl);
      }
      if (trEl) {
        trEl.textContent = `🎙️ ${voiceConfig.transcript}`;
        trEl.hidden = true;
      }
    } else if (trEl) {
      trEl.hidden = true;
    }
    this.transcriptEl = trEl;
    this.audio = voiceConfig.url ? new Audio(voiceConfig.url) : null;
    if (this.audio) {
      this.audio.preload = 'metadata';
      this.audio.addEventListener('timeupdate', () => {
        if (!this.audio.duration) return;
        this._paintProgress(this.audio.currentTime / this.audio.duration);
        const cur = Math.floor(this.audio.currentTime);
        const m = Math.floor(cur / 60);
        const s = String(cur % 60).padStart(2, '0');
        this.timeEl.textContent = `${m}:${s} / ${this.voiceConfig?.duration || '0:00'}`;
      });
      this.audio.addEventListener('ended', () => {
        this.stop();
        this.onStateChange?.(false);
      });
    }
  }

  _paintProgress(ratio) {
    const activeCount = Math.floor(ratio * this.bars.length);
    this.bars.forEach((b, idx) => {
      b.classList.toggle('voice-bar__bar--active', idx <= activeCount && ratio > 0);
    });
  }

  toggle() {
    if (this.isPlaying) {
      if (this.audio) {
        this.isPlaying = false;
        this.playBtn.textContent = '▶';
        this.audio.pause();
        this.onStateChange?.(false);
      } else {
        this.stop();
      }
    } else {
      this.play();
    }
  }

  play() {
    this.isPlaying = true;
    this.playBtn.textContent = '❚❚';
    this.onStateChange?.(true);
    if (this.audio) {
      this.audio.play().catch(() => {});
    } else {
      if (this.transcriptEl && this.voiceConfig?.transcript) {
        this.transcriptEl.hidden = false;
      }
      this.demoProgress = 0;
      let tick = 0;
      const AC = window.AudioContext || window.webkitAudioContext;
      const demoCtx = AC ? new AC() : null;
      const softNotes = [392, 440, 523.25, 493.88, 440, 392, 349.23, 392];
      clearInterval(this.demoTimer);
      this.demoTimer = setInterval(() => {
        this.demoProgress += 0.04;
        this._paintProgress(this.demoProgress);
        const secs = Math.min(12, Math.floor(this.demoProgress * 12));
        this.timeEl.textContent = `0:${String(secs).padStart(2, '0')}`;
        if (demoCtx && tick % 3 === 0) {
          const now = demoCtx.currentTime;
          const osc = demoCtx.createOscillator();
          const g = demoCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(softNotes[(tick / 3) % softNotes.length], now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(0.022, now + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
          osc.connect(g);
          g.connect(demoCtx.destination);
          osc.start(now);
          osc.stop(now + 0.36);
        }
        tick++;
        if (this.demoProgress >= 1) {
          if (demoCtx) demoCtx.close().catch(() => {});
          this.stop();
        }
      }, 150);
    }
  }

  stop() {
    const wasPlaying = this.isPlaying;
    this.isPlaying = false;
    this.playBtn.textContent = '▶';
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
    }
    clearInterval(this.demoTimer);
    if (this.voiceConfig?.duration) this.timeEl.textContent = this.voiceConfig.duration;
    this._paintProgress(0);
    if (wasPlaying) this.onStateChange?.(false);
  }
}
