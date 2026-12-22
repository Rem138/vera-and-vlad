// ============================================================================
// УЮТНЫЙ, НАСЫЩЕННЫЙ И ЖИВОЙ ПИКСЕЛЬНЫЙ МИР (МАРТ — ДЕКАБРЬ 2026)
// ============================================================================

const SEASON_PALETTES = {
  'spring-early': {
    ground1: '#c4d0c8',
    ground2: '#b6c5bc',
    patch: '#d3ded7',
    path: '#c4b199',
    pathBorder: '#857462',
    tree1: '#4c7559',
    tree2: '#355741',
    bush: '#436b4f',
    ambientTint: 'rgba(255, 214, 158, 0.08)',
    particle: 'snow-light',
  },
  spring: {
    ground1: '#85b876',
    ground2: '#78ab69',
    patch: '#96c987',
    path: '#dec7a0',
    pathBorder: '#9c8462',
    tree1: '#4a9456',
    tree2: '#32703d',
    bush: '#3d8247',
    ambientTint: 'rgba(255, 224, 170, 0.09)',
    particle: 'petals',
  },
  'spring-bloom': {
    ground1: '#7ebd73',
    ground2: '#70b065',
    patch: '#92cf87',
    path: '#e3cca4',
    pathBorder: '#9f8760',
    tree1: '#f0a2b8',
    tree2: '#d47492',
    bush: '#4c9154',
    ambientTint: 'rgba(255, 205, 180, 0.11)',
    particle: 'petals',
  },
  summer: {
    ground1: '#68b05d',
    ground2: '#5ca351',
    patch: '#7bc26f',
    path: '#e5cd9a',
    pathBorder: '#a88e5d',
    tree1: '#378742',
    tree2: '#25662f',
    bush: '#2d7538',
    ambientTint: 'rgba(255, 212, 130, 0.12)',
    particle: 'fireflies',
  },
  'summer-late': {
    ground1: '#84ad57',
    ground2: '#779f4b',
    patch: '#96bd68',
    path: '#e0c08b',
    pathBorder: '#9e8252',
    tree1: '#598a3b',
    tree2: '#3c6626',
    bush: '#497831',
    ambientTint: 'rgba(255, 188, 110, 0.14)',
    particle: 'fireflies',
  },
  autumn: {
    ground1: '#bd9251',
    ground2: '#af8445',
    patch: '#cc9f5c',
    path: '#c9a982',
    pathBorder: '#85694b',
    tree1: '#d96e2c',
    tree2: '#a34419',
    bush: '#b85a24',
    ambientTint: 'rgba(255, 168, 92, 0.15)',
    particle: 'leaves',
  },
  'autumn-late': {
    ground1: '#9b968d',
    ground2: '#8d8980',
    patch: '#aba59b',
    path: '#b09e88',
    pathBorder: '#736455',
    tree1: '#8f5938',
    tree2: '#633b24',
    bush: '#784c32',
    ambientTint: 'rgba(255, 185, 128, 0.12)',
    particle: 'snow-light',
  },
  winter: {
    ground1: '#cdd9e6',
    ground2: '#c0cedd',
    patch: '#dfe8f2',
    path: '#b5bac7',
    pathBorder: '#7b8394',
    tree1: '#2b5e47',
    tree2: '#1b4030',
    bush: '#366952',
    ambientTint: 'rgba(255, 200, 140, 0.11)',
    particle: 'snow',
  },
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerpColor(c1, c2, t) {
  const [r1, g1, b1] = hexToRgb(c1);
  const [r2, g2, b2] = hexToRgb(c2);
  return `rgb(${Math.round(lerp(r1, r2, t))},${Math.round(lerp(g1, g2, t))},${Math.round(lerp(b1, b2, t))})`;
}

export class PixelWorld {
  constructor(canvas, config, chapters, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.config = config;
    this.chapters = chapters;
    this.callbacks = callbacks;

    this.stopSpacing = 360;
    this.startX = 220;
    this.baseY = 260;

    // 0 = start, 1..N = chapters, N+1 = finale gift
    this.stops = [];
    const totalNodes = chapters.length + 2;
    for (let i = 0; i < totalNodes; i++) {
      const x = this.startX + i * this.stopSpacing;
      const wave = i === 0 ? 0 : Math.sin(i * 1.05) * 56;
      const y = this.baseY + wave;
      this.stops.push({ x, y, index: i });
    }

    this.worldWidth = this.stops[this.stops.length - 1].x + 360;
    this.worldHeight = 620;
    this.riverX = this.startX + 5.5 * this.stopSpacing;

    this.mode = 'title'; // 'title' | 'map' | 'flyover'
    this.currentStop = 0;
    this.targetStop = 0;
    this.pathProgress = 0;
    this.playerX = this.stops[0].x;
    this.playerY = this.stops[0].y;
    this.isWalking = false;
    this.walkDir = 1;
    this.walkPhase = 0;
    this.walkSpeed = 0;
    this.walkDistanceTotal = 0;
    this.arriveBounce = 0;
    this._walkHeartTimer = 0.5;
    this._stepSoundFlip = false;
    this.secretEggTaps = 0;
    this.secretUnlocked = false;
    this.petJump = 0;
    this.lastPetPos = { x: this.stops[0].x - 34, y: this.stops[0].y + 5 };
    this.cameraX = this.playerX;
    this.cameraY = this.playerY;
    this.zoom = 1;

    this.dialogueText = config.introDialogue;
    this.completedChapters = new Set();
    this.flyoverProgress = 0;

    this.groundPatches = this._generateGroundPatches();
    this.props = this._generateProps();
    this.garlands = this._generateGarlands();
    this.particles = this._generateParticles(95);
    this.birds = this._generateBirds(9);
    this.butterflies = this._generateButterflies(18);
    this.clouds = this._generateClouds(8);

    // Interactive easter eggs, sparks, footsteps & 03.04 kiss scene
    this.eggBubbles = [];
    this.burstSparks = [];
    this.portalState = null;
    this.footsteps = [];
    this._stepTimer = 0;
    this.eggCounters = { cat: 0, campfire: 0, snowman: 0 };
    this.kissTimer = 0;
    this.kissDuration = 4.6;
    this.kissHearts = [];
    this._kissDoneCb = null;

    this._time = 0;
    this._lastTs = 0;
    this._raf = null;

    this._bindEvents();
    this.resize();
  }

  _seeded(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  _roadYAt(x) {
    if (x <= this.stops[0].x) return this.stops[0].y;
    const last = this.stops[this.stops.length - 1];
    if (x >= last.x) return last.y;
    const f = (x - this.startX) / this.stopSpacing;
    const i = Math.max(0, Math.min(this.stops.length - 2, Math.floor(f)));
    const t = f - i;
    return lerp(this.stops[i].y, this.stops[i + 1].y, t);
  }

  _seasonAtX(x) {
    const idx = Math.max(0, Math.min(this.stops.length - 1, Math.round((x - this.startX) / this.stopSpacing)));
    return this._seasonForStop(idx);
  }

  _isInFinaleClearing(x, y, pad = 0) {
    const fin = this.stops[this.stops.length - 1];
    const dx = (x - (fin.x + 56)) / (175 + pad);
    const dy = (y - (fin.y - 6)) / (135 + pad);
    return dx * dx + dy * dy < 1;
  }

  _isNearPond(x, y, pad = 18) {
    if (!this.groundPatches) return false;
    for (const gp of this.groundPatches) {
      if (gp.type !== 'pond' && gp.type !== 'lake') continue;
      const dx = (x - gp.x) / (gp.rx + pad);
      const dy = (y - gp.y) / (gp.ry + pad);
      if (dx * dx + dy * dy < 1) return true;
    }
    return false;
  }

  _generateGroundPatches() {
    // Organic rolling hills, meadow glades, cozy ponds & scenic outer lakes
    const list = [];
    const minX = this.startX - 640;
    const maxX = this.stops[this.stops.length - 1].x + 680;

    // 1. Broad rolling meadow hills across upper & lower desktop vistas
    for (let hx = minX; hx <= maxX; hx += 210) {
      const idx = Math.round((hx - minX) / 210);
      const r1 = this._seeded(idx * 23 + 7);
      const r2 = this._seeded(idx * 23 + 11);
      const r3 = this._seeded(idx * 23 + 19);
      const roadY = this._roadYAt(hx);
      const season = this._seasonAtX(hx);
      if (Math.abs(hx - this.riverX) < 110) continue;

      // Upper rolling hill
      list.push({
        type: 'hill',
        x: hx + (r1 - 0.5) * 80,
        y: roadY - 210 - r2 * 180,
        rx: 95 + r3 * 85,
        ry: 38 + r1 * 28,
        season,
      });
      // Lower rolling hill
      list.push({
        type: 'hill',
        x: hx + (r2 - 0.5) * 90,
        y: roadY + 215 + r3 * 185,
        rx: 95 + r1 * 85,
        ry: 38 + r2 * 28,
        season,
      });
    }

    // 2. Meadow patches & near-road ponds around every stop
    for (let i = 0; i < this.stops.length; i++) {
      const s = this.stops[i];
      const season = this._seasonForStop(i);
      for (let p = 0; p < 7; p++) {
        const r1 = this._seeded(i * 41 + p * 13 + 1);
        const r2 = this._seeded(i * 41 + p * 13 + 2);
        const r3 = this._seeded(i * 41 + p * 13 + 3);
        list.push({
          type: 'meadow',
          x: s.x - 190 + r1 * 380,
          y: s.y + (r2 > 0.5 ? 68 + r3 * 220 : -72 - r3 * 220),
          rx: 44 + r1 * 56,
          ry: 20 + r3 * 26,
          season,
        });
      }
      // Small cozy pond near select stops
      if (i === 2 || i === 4 || i === 7 || i === 10) {
        const px = s.x + (i === 4 || i === 10 ? -120 : 132);
        const py = s.y + (i === 2 || i === 10 ? 128 : -128);
        if (Math.abs(px - this.riverX) > 95) {
          list.push({
            type: 'pond',
            x: px,
            y: py,
            rx: 54,
            ry: 27,
            season,
            seed: i * 17,
          });
        }
      }
      // Scenic larger lakes in the outer desktop landscape (above or below the road)
      if (i === 0 || i === 3 || i === 6 || i === 9 || i === 12) {
        const above = i % 2 === 0;
        const lx = s.x + (above ? 65 : -70);
        const ly = s.y + (above ? -248 : 252);
        if (Math.abs(lx - this.riverX) > 125 && !this._isInFinaleClearing(lx, ly, 45)) {
          list.push({
            type: 'lake',
            x: lx,
            y: ly,
            rx: 86,
            ry: 40,
            season,
            seed: i * 31 + 5,
          });
        }
      }
    }
    return list;
  }

  _generateProps() {
    const props = [];
    for (let i = 0; i < this.stops.length; i++) {
      const s = this.stops[i];
      const season = this._seasonForStop(i);
      const isFinale = i === this.stops.length - 1;

      // Cozy cottages with smoking chimneys & roof lights
      if (i === 0 || i === 2 || i === 5 || i === 8 || i === 11 || isFinale) {
        props.push({
          type: 'house',
          x: s.x - 112,
          y: s.y - 115,
          season,
          seed: i * 13,
        });
        // Cozy wooden fence next to cottage
        props.push({
          type: 'fence',
          x: s.x - 172,
          y: s.y - 84,
          len: 3,
          season,
        });
        // Black cat sitting near cottage
        if (i === 0 || i === 2 || i === 5 || i === 11 || isFinale) {
          props.push({
            type: 'cat',
            x: s.x - 62,
            y: s.y - 78,
            season,
            seed: i * 19,
          });
        }
      }

      // Cozy seasonal mini-scenes between & around stops!
      if (i === 1) {
        props.push({ type: 'coffee-table', x: s.x - 95, y: s.y + 56, season });
      }
      if (i === 3) {
        props.push({ type: 'fence', x: s.x - 130, y: s.y - 74, len: 4, season });
        props.push({ type: 'picnic', x: s.x + 120, y: s.y + 82, season });
      }
      if (i === 4) {
        props.push({ type: 'tent', x: s.x + 110, y: s.y - 102, season });
        props.push({ type: 'campfire', x: s.x + 148, y: s.y - 68, season, seed: 44 });
      }
      if (i === 6) {
        props.push({ type: 'picnic', x: s.x - 96, y: s.y + 74, season });
      }
      if (i === 7 || i === 8) {
        props.push({ type: 'pumpkins', x: s.x + 122, y: s.y + 58, season });
        props.push({ type: 'stump', x: s.x - 118, y: s.y + 72, season });
      }
      if (i === 9 || i === 10) {
        props.push({ type: 'sled', x: s.x - 104, y: s.y + 62, season });
      }

      // Cute hopping bunny near forest edge
      if (i === 1 || i === 3 || i === 6 || i === 9 || i === 11) {
        props.push({
          type: 'bunny',
          x: s.x + 146,
          y: s.y - 74,
          season,
          seed: i * 37,
        });
      }

      // Street lamps (two per stop for warm cozy glow!)
      props.push({ type: 'lamp', x: s.x - 64, y: s.y - 30, season });
      if (!isFinale) {
        props.push({ type: 'lamp', x: s.x + 152, y: s.y + 26, season });
      }

      // Wooden benches & campfires along the path
      if (i % 2 === 1 && !isFinale) {
        props.push({ type: 'bench', x: s.x - 18, y: s.y + 44, season });
      } else if (i > 0 && i % 2 === 0 && !isFinale) {
        props.push({ type: 'campfire', x: s.x - 36, y: s.y + 52, season, seed: i * 29 });
      }

      // Snowmen in winter zones (outside finale heart clearing)
      if ((season === 'winter' || season === 'spring-early') && !isFinale) {
        props.push({ type: 'snowman', x: s.x + 88, y: s.y + 46, season });
      }

      // Mid-ground trees framing the road (kept clear of cottages, ponds & river)
      const treeCount = isFinale ? 6 : 16;
      for (let t = 0; t < treeCount; t++) {
        const r1 = this._seeded(i * 31 + t * 7 + 1);
        const r2 = this._seeded(i * 31 + t * 7 + 2);
        const r3 = this._seeded(i * 31 + t * 7 + 3);
        const tx = isFinale ? s.x - 210 + r1 * 95 : s.x - 175 + r1 * 355;
        const above = t % 2 === 0;
        const ty = above ? s.y - 86 - r3 * 145 : s.y + 76 + r3 * 145;
        if (Math.abs(tx - this.riverX) < 56) continue;
        if (this._isNearPond(tx, ty, 20)) continue;
        if (this._isInFinaleClearing(tx, ty, 0)) continue;
        // Don't overlap the stop's cottage
        if ((i === 0 || i === 2 || i === 5 || i === 8 || i === 11 || isFinale) && Math.hypot(tx - (s.x - 112), ty - (s.y - 115)) < 68) continue;

        let tType = 'tree';
        if (season === 'winter') tType = r2 > 0.25 ? 'pine' : 'birch';
        else if (r2 > 0.56) tType = 'pine';
        else if (r2 > 0.34) tType = 'birch';

        props.push({
          type: tType,
          x: tx,
          y: ty,
          scale: 0.84 + r1 * 0.44,
          season,
          decorated: season === 'winter' && t % 3 === 0,
          seed: i * 17 + t,
        });
      }

      // Cozy berry bushes, mossy rocks & wildflower beds along the meadow
      const bushCount = isFinale ? 4 : 10;
      for (let b = 0; b < bushCount; b++) {
        const r1 = this._seeded(i * 61 + b * 9 + 2);
        const r2 = this._seeded(i * 61 + b * 9 + 3);
        const bx = isFinale ? s.x - 195 + r1 * 80 : s.x - 175 + r1 * 350;
        const by = s.y + (b % 2 === 0 ? 54 + r2 * 150 : -58 - r2 * 150);
        if (Math.abs(bx - this.riverX) < 48 || this._isNearPond(bx, by, 10)) continue;
        props.push({
          type: b % 4 === 3 ? 'rock' : b % 4 === 2 ? 'flower-bed' : 'bush',
          x: bx,
          y: by,
          season,
          hasFlowers: b % 2 === 0,
          seed: i * 11 + b,
        });
      }

      // Dense grass tufts, flowers, mushrooms, fallen leaves, pebbles
      for (let f = 0; f < 22; f++) {
        const r1 = this._seeded(i * 53 + f * 11 + 4);
        const r2 = this._seeded(i * 53 + f * 11 + 5);
        const r3 = this._seeded(i * 53 + f * 11 + 6);
        const fx = s.x - 180 + r1 * 360;
        const fy = s.y + (r2 > 0.5 ? 42 + r3 * 220 : -46 - r3 * 220);
        if (Math.abs(fx - this.riverX) < 42 || this._isNearPond(fx, fy, 6)) continue;
        props.push({
          type: 'detail',
          x: fx,
          y: fy,
          season,
          variant: f % 5,
          seed: i * 7 + f,
        });
      }

      // Secret golden Easter-egg star hidden beside select stops!
      if (i === 1 || i === 5 || i === 8) {
        props.push({
          type: 'secret-star',
          x: s.x - 68,
          y: s.y + 52,
          season,
          seed: i * 91,
        });
      }

      // Heart made of glowing Christmas trees around the final 2027 gift!
      if (isFinale) {
        const cx = s.x + 56;
        const cy = s.y - 6;
        const heartCount = 18;
        for (let k = 0; k < heartCount; k++) {
          const angle = (k / heartCount) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(angle), 3);
          const hy = -(13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle));
          const tx = cx + hx * 8.2;
          const ty = cy + hy * 6.4;
          if (tx < cx - 80 && Math.abs(ty - s.y) < 34) continue;
          props.push({
            type: 'pine',
            x: tx,
            y: ty,
            scale: 0.78,
            season: 'winter',
            decorated: true,
            starTop: true,
            seed: 500 + k * 13,
          });
        }
      }
    }

    // === DEEP SURROUNDING WOODLAND & OUTER NATURE (fills desktop screens richly!) ===
    const worldMinX = this.startX - 720;
    const worldMaxX = this.stops[this.stops.length - 1].x + 760;
    const worldMinY = -360;
    const worldMaxY = 860;
    const cellW = 74;
    const cellH = 66;

    let cellIdx = 0;
    for (let gx = worldMinX; gx <= worldMaxX; gx += cellW) {
      for (let gy = worldMinY; gy <= worldMaxY; gy += cellH) {
        cellIdx++;
        const r1 = this._seeded(cellIdx * 17 + 3);
        const r2 = this._seeded(cellIdx * 17 + 7);
        const r3 = this._seeded(cellIdx * 17 + 13);
        const r4 = this._seeded(cellIdx * 17 + 29);

        const px = gx + (r1 - 0.5) * cellW * 0.85;
        const py = gy + (r2 - 0.5) * cellH * 0.82;
        const roadY = this._roadYAt(px);
        const distFromRoad = Math.abs(py - roadY);
        const pastLeft = px < this.startX - 95;
        const pastRight = px > this.stops[this.stops.length - 1].x + 175;

        // Keep road corridor, river, lakes & finale heart clearing open
        if (!pastLeft && !pastRight && distFromRoad < 175) continue;
        if (Math.abs(px - this.riverX) < 58) continue;
        if (this._isNearPond(px, py, 24)) continue;
        if (this._isInFinaleClearing(px, py, 16)) continue;

        const season = this._seasonAtX(px);
        // Denser forest further from the road; cozy natural glades closer in
        const density = (pastLeft || pastRight || distFromRoad > 280) ? 0.78 : 0.56;
        if (r3 > density) {
          // Open forest glade: sprinkle wildflowers, mossy boulders, fallen logs or wildlife!
          if (r4 < 0.28) {
            props.push({ type: 'flower-bed', x: px, y: py, season, seed: cellIdx * 5 });
          } else if (r4 < 0.44) {
            props.push({ type: 'rock', x: px, y: py, season, seed: cellIdx * 7 });
          } else if (r4 < 0.54) {
            props.push({ type: 'log', x: px, y: py, season, seed: cellIdx * 11 });
          } else if (r4 < 0.66) {
            props.push({ type: 'bush', x: px, y: py, season, hasFlowers: r1 > 0.4, seed: cellIdx * 13 });
          } else if (r4 < 0.705 && distFromRoad > 195 && distFromRoad < 340) {
            props.push({ type: r1 > 0.45 ? 'deer' : 'fox', x: px, y: py, season, seed: cellIdx * 23 });
          }
          continue;
        }

        // Occasional distant cozy woodland cabin tucked into the forest!
        if (r4 > 0.985 && distFromRoad > 240 && distFromRoad < 420 && !pastLeft && !pastRight) {
          props.push({ type: 'cabin-small', x: px, y: py, season, seed: cellIdx * 19 });
          continue;
        }

        // Choose rich tree variety based on season
        let treeType = 'pine';
        if (season === 'winter') {
          treeType = r4 > 0.22 ? 'pine' : 'birch';
        } else if (season === 'spring-bloom') {
          treeType = r4 < 0.44 ? 'tree' : r4 < 0.72 ? 'pine' : 'birch';
        } else if (season === 'autumn' || season === 'autumn-late') {
          treeType = r4 < 0.38 ? 'tree' : r4 < 0.68 ? 'birch' : 'pine';
        } else {
          treeType = r4 < 0.42 ? 'pine' : r4 < 0.74 ? 'tree' : 'birch';
        }

        const scaleBoost = distFromRoad > 310 ? 0.16 : 0;
        props.push({
          type: treeType,
          x: px,
          y: py,
          scale: 0.85 + r1 * 0.52 + scaleBoost,
          season,
          decorated: season === 'winter' && r4 > 0.72,
          seed: cellIdx * 13 + Math.floor(r2 * 100),
        });
      }
    }

    // Moored wooden rowboat & riverbank reeds near the bridge
    const bridgeY = this.baseY + Math.sin(5.5 * 1.05) * 56;
    props.push({
      type: 'boat',
      x: this.riverX - 6,
      y: bridgeY + 76,
      season: this._seasonAtX(this.riverX),
      seed: 777,
    });

    // Sort props by Y for crisp painter's depth order
    props.sort((a, b) => a.y - b.y);
    return props;
  }

  _generateGarlands() {
    const list = [];
    for (let i = 0; i < this.stops.length; i++) {
      const s = this.stops[i];
      if (i % 2 === 0 || i >= this.stops.length - 2) {
        list.push({
          x1: s.x - 64,
          y1: s.y - 64,
          x2: s.x + 108,
          y2: s.y - 54,
          festive: i >= this.stops.length - 2,
        });
      }
    }
    return list;
  }

  _generateParticles(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random(),
        y: Math.random(),
        vx: -0.014 + Math.random() * 0.028,
        vy: 0.032 + Math.random() * 0.075,
        size: 2 + Math.floor(Math.random() * 3),
        phase: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }

  _generateBirds(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * this.worldWidth,
        y: -160 + Math.random() * 680,
        speed: 22 + Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }

  _generateButterflies(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const stop = this.stops[1 + (i % 7)];
      arr.push({
        baseX: stop.x - 130 + this._seeded(i * 19) * 260,
        baseY: stop.y - 80 + this._seeded(i * 23) * 160,
        color: i % 3 === 0 ? '#ffd166' : i % 3 === 1 ? '#ff9ebb' : '#c7f9cc',
        phase: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }

  _generateClouds(count) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        x: Math.random() * this.worldWidth,
        y: -180 + Math.random() * 760,
        rx: 75 + Math.random() * 70,
        ry: 30 + Math.random() * 24,
        speed: 8 + Math.random() * 9,
      });
    }
    return arr;
  }

  _seasonForStop(stopIndex) {
    if (stopIndex <= 0) return 'spring-early';
    if (stopIndex > this.chapters.length) return 'winter';
    return this.chapters[stopIndex - 1].season;
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());

    this.canvas.addEventListener('click', (e) => {
      if (this.mode !== 'map' || this.isWalking) return;
      const rect = this.canvas.getBoundingClientRect();
      const worldPt = this.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);

      for (let i = 1; i <= this.chapters.length; i++) {
        const stop = this.stops[i];
        const chestX = stop.x + 48;
        const chestY = stop.y - 26;
        if (Math.hypot(worldPt.x - chestX, worldPt.y - chestY) < 48) {
          if (this.currentStop === i) this.callbacks.onOpenChapter?.(i - 1);
          else this.goToStop(i, true);
          return;
        }
      }

      const fin = this.stops[this.stops.length - 1];
      if (Math.hypot(worldPt.x - (fin.x + 56), worldPt.y - (fin.y - 16)) < 62) {
        if (this.currentStop === this.stops.length - 1) this.callbacks.onOpenFinale?.();
        else this.goToStop(this.stops.length - 1, true);
        return;
      }

      // Interactive couple's pet companion!
      if (this.config.pet && this.config.pet.enabled && this.config.pet.type !== 'none') {
        if (Math.hypot(worldPt.x - this.lastPetPos.x, worldPt.y - this.lastPetPos.y) < 28) {
          this.petJump = 0.48;
          const pet = this.config.pet;
          const petSay = pet.type === 'cat'
            ? `${pet.name || 'Котик'}: Мурр~ я всегда рядом! 🐾`
            : `${pet.name || 'Пёсик'}: Гав-гав! Люблю вас! 🐾`;
          this.eggBubbles.push({
            x: this.lastPetPos.x,
            y: this.lastPetPos.y - 26,
            text: petSay,
            life: 2.6,
            maxLife: 2.6,
          });
          for (let k = 0; k < 10; k++) {
            const ang = -Math.PI * (0.15 + Math.random() * 0.7);
            const spd = 25 + Math.random() * 45;
            this.burstSparks.push({
              x: this.lastPetPos.x,
              y: this.lastPetPos.y - 6,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              life: 0.7 + Math.random() * 0.3,
              color: k % 2 === 0 ? '#ff6b9d' : '#ffd166',
              size: 3.5,
            });
          }
          this.callbacks.onPetTap?.(pet.type);
          return;
        }
      }

      // Interactive easter eggs: cat, campfire, snowman, bunny, deer, fox, secret-star
      for (const prop of this.props) {
        if (
          prop.type !== 'cat' &&
          prop.type !== 'campfire' &&
          prop.type !== 'snowman' &&
          prop.type !== 'bunny' &&
          prop.type !== 'deer' &&
          prop.type !== 'fox' &&
          prop.type !== 'secret-star'
        ) {
          continue;
        }
        if (Math.hypot(worldPt.x - prop.x, worldPt.y - prop.y) < 38) {
          this._triggerEasterEgg(prop);
          return;
        }
      }
    });
  }

  _triggerEasterEgg(prop) {
    if (prop.type === 'secret-star') {
      prop.bounceUntil = this._time + 0.6;
      for (let i = 0; i < 22; i++) {
        const ang = (i / 22) * Math.PI * 2;
        const spd = 35 + Math.random() * 60;
        this.burstSparks.push({
          x: prop.x,
          y: prop.y - 6,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 12,
          life: 0.9 + Math.random() * 0.4,
          color: i % 2 === 0 ? '#ffd166' : '#ff6b9d',
          size: 4,
        });
      }
      this.secretUnlocked = true;
      this.callbacks.onSecretCoupon?.();
      return;
    }

    const key = (prop.type === 'bunny' || prop.type === 'deer' || prop.type === 'fox') ? 'cat' : prop.type;
    this.secretEggTaps++;
    const phrases = prop.type === 'bunny'
      ? ['Прыг-скок! Удачного пути ✨', 'Зайчик передаёт привет 🐇']
      : prop.type === 'deer'
      ? ['Оленёнок любуется вами 🦌✨', 'Волшебный лес хранит ваши моменты 🌲']
      : prop.type === 'fox'
      ? ['Лисичка машет хвостиком! 🦊💛', 'Фыр-фыр! Самая милая пара ✨']
      : (this.config.easterEggs?.[key] || ['✨']);
    const idx = (this.eggCounters[key] || 0) % phrases.length;
    this.eggCounters[key] = idx + 1;
    let text = phrases[idx];
    if (!this.secretUnlocked && this.secretEggTaps === 2) {
      text = 'Ещё один клик — откроется секрет! 🎟️';
    }

    prop.bounceUntil = this._time + 0.45;
    this.eggBubbles.push({
      x: prop.x,
      y: prop.y - 34,
      text,
      life: 2.8,
      maxLife: 2.8,
    });

    const colors = prop.type === 'cat' || prop.type === 'bunny'
      ? ['#ff758f', '#ffb3c6', '#ffe066']
      : prop.type === 'campfire'
      ? ['#ff6b35', '#ffd166', '#fff3b0']
      : ['#ffffff', '#bde0fe', '#ffe066'];

    for (let i = 0; i < 12; i++) {
      const ang = -Math.PI * (0.15 + Math.random() * 0.7);
      const spd = 28 + Math.random() * 55;
      this.burstSparks.push({
        x: prop.x,
        y: prop.y - 8,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.75 + Math.random() * 0.4,
        color: colors[i % colors.length],
        size: prop.type === 'cat' ? 4 : 3,
      });
    }

    if (this.secretEggTaps >= 3 && !this.secretUnlocked) {
      this.secretUnlocked = true;
      setTimeout(() => this.callbacks.onSecretCoupon?.(), 320);
      return;
    }

    this.callbacks.onEasterEgg?.(key);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.viewW = w;
    this.viewH = h;
    this.zoom = w < 600 ? 0.96 : w < 1024 ? 1.12 : 1.25;
  }

  screenToWorld(sx, sy) {
    const z = this.mode === 'flyover' ? this.flyoverZoom : this.zoom;
    return {
      x: (sx - this.viewW / 2) / z + this.cameraX,
      y: (sy - this.viewH / 2) / z + this.cameraY,
    };
  }

  start() {
    if (this._raf) return;
    this._lastTs = performance.now();
    const loop = (ts) => {
      const dt = Math.min((ts - this._lastTs) / 1000, 0.05);
      this._lastTs = ts;
      this.update(dt);
      this.render();
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'title') {
      this.currentStop = 0;
      this.targetStop = 0;
      this.pathProgress = 0;
      this.walkSpeed = 0;
      this.arriveBounce = 0;
      this.isWalking = false;
      this.playerX = this.stops[0].x;
      this.playerY = this.stops[0].y;
      this.cameraX = this.playerX + 10;
      this.cameraY = this.playerY - 12;
    } else if (mode === 'flyover') {
      this.flyoverProgress = 0;
    }
  }

  markChapterDone(chapterIndex) {
    this.completedChapters.add(chapterIndex);
  }

  triggerKissScene(onDone = null) {
    this.kissTimer = this.kissDuration;
    this._kissDoneCb = onDone;
    this.kissHearts = [];
    this.dialogueText = '';
  }

  triggerPortalDive(theme = 'petals', onDone = null) {
    this.dialogueText = '';
    this.portalState = {
      mode: 'dive',
      theme,
      t: 0,
      duration: theme === 'snowball' ? 0.42 : theme === 'flash' ? 0.36 : 0.56,
      x: this.playerX,
      y: this.playerY,
      onDone,
      doneCalled: false,
    };
    this._spawnWeatherSparks(this.playerX, this.playerY - 10, theme, 24);
  }

  triggerPortalReturn(theme = 'petals') {
    this.portalState = {
      mode: 'return',
      theme,
      t: 0,
      duration: 0.65,
      x: this.playerX,
      y: this.playerY,
      onDone: null,
      doneCalled: false,
    };
    this._spawnWeatherSparks(this.playerX, this.playerY - 8, theme, 26);
  }

  _spawnWeatherSparks(cx, cy, theme, count) {
    const palettes = {
      snowball: ['#ffffff', '#dbeafe', '#93c5fd', '#e0f2fe'],
      petals: ['#ff8ab8', '#ffc2dc', '#fff0f6', '#ffd36a'],
      flash: ['#fffbeb', '#ffd34d', '#ffffff', '#ff9ec4'],
      leaves: ['#f59e0b', '#ea580c', '#dc2626', '#fbbf24'],
    };
    const colors = palettes[theme] || palettes.petals;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 28 + Math.random() * 58;
      this.burstSparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 22,
        life: 0.75 + Math.random() * 0.45,
        color: colors[i % colors.length],
        size: 3 + (i % 3),
      });
    }
  }

  _getPointOnRoad(progress) {
    const maxIdx = this.stops.length - 1;
    const clamped = Math.max(0, Math.min(maxIdx, progress));
    const i = Math.min(maxIdx - 1, Math.floor(clamped));
    const t = clamped - i;
    const a = this.stops[i];
    const b = this.stops[i + 1];
    return {
      x: lerp(a.x, b.x, t),
      y: lerp(a.y, b.y, t),
      angle: Math.atan2(b.y - a.y, b.x - a.x),
    };
  }

  _spawnWalkDust(x, y, isRunning) {
    const season = this._seasonForStop(Math.round(this.pathProgress));
    let palette = ['#fff1d6', '#e8d9be'];
    if (season.startsWith('spring')) palette = ['#ffb7c5', '#fff0f5', '#e8dfcc'];
    else if (season.startsWith('summer')) palette = ['#ffe58f', '#f4e3b8', '#b8e0a8'];
    else if (season.startsWith('autumn')) palette = ['#f4a261', '#e76f51', '#f6d186'];
    else if (season === 'winter') palette = ['#ffffff', '#dbeafe', '#cbd5e1'];

    const count = isRunning ? 3 : 1;
    for (let i = 0; i < count; i++) {
      this.burstSparks.push({
        x: x - this.walkDir * (6 + Math.random() * 10) + (Math.random() - 0.5) * 14,
        y: y + 9 + (Math.random() - 0.5) * 4,
        vx: -this.walkDir * (14 + Math.random() * 24) + (Math.random() - 0.5) * 12,
        vy: -(16 + Math.random() * (isRunning ? 28 : 14)),
        life: 0.42 + Math.random() * 0.25,
        color: palette[Math.floor(Math.random() * palette.length)],
        size: isRunning ? (2.5 + Math.random() * 2) : 2.5,
      });
    }
  }

  goToStop(stopIndex, autoOpen = false) {
    const clamped = Math.max(0, Math.min(this.stops.length - 1, stopIndex));
    if (clamped === this.currentStop && !this.isWalking) {
      if (autoOpen && clamped >= 1 && clamped <= this.chapters.length) {
        this.callbacks.onOpenChapter?.(clamped - 1);
      } else if (autoOpen && clamped === this.stops.length - 1) {
        this.callbacks.onOpenFinale?.();
      }
      return;
    }
    this.targetStop = clamped;
    this.autoOpenOnArrive = autoOpen;
    this.walkDistanceTotal = Math.abs(clamped - this.pathProgress);
    this.isWalking = true;
    this.walkDir = clamped >= this.pathProgress ? 1 : -1;
    this.arriveBounce = 0;
    this.dialogueText = '';
  }

  update(dt) {
    this._time += dt;

    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > 1.05) { p.y = -0.05; p.x = Math.random(); }
      if (p.x < -0.05) p.x = 1.05;
      if (p.x > 1.05) p.x = -0.05;
    }

    for (const b of this.birds) {
      b.x += b.speed * dt;
      if (b.x > this.worldWidth) b.x = -60;
    }

    for (const c of this.clouds) {
      c.x += c.speed * dt;
      if (c.x > this.worldWidth + 150) c.x = -150;
    }

    for (let i = this.eggBubbles.length - 1; i >= 0; i--) {
      this.eggBubbles[i].life -= dt;
      if (this.eggBubbles[i].life <= 0) this.eggBubbles.splice(i, 1);
    }
    for (let i = this.burstSparks.length - 1; i >= 0; i--) {
      const s = this.burstSparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 40 * dt;
      s.life -= dt;
      if (s.life <= 0) this.burstSparks.splice(i, 1);
    }
    for (let i = this.footsteps.length - 1; i >= 0; i--) {
      this.footsteps[i].life -= dt;
      if (this.footsteps[i].life <= 0) this.footsteps.splice(i, 1);
    }

    // Update 03.04 romantic kiss scene
    if (this.kissTimer > 0) {
      this.kissTimer = Math.max(0, this.kissTimer - dt);
      const elapsed = this.kissDuration - this.kissTimer;
      if (elapsed > 0.65 && elapsed < 3.6 && Math.random() < dt * 11) {
        this.kissHearts.push({
          x: this.playerX + (Math.random() - 0.5) * 34,
          y: this.playerY - 34 + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 18,
          vy: -(24 + Math.random() * 28),
          life: 1.5,
          maxLife: 1.5,
          color: Math.random() > 0.35 ? '#ff5d8f' : '#ffd166',
          scale: Math.random() > 0.5 ? 1.2 : 0.85,
        });
      }
      if (this.kissTimer === 0 && this._kissDoneCb) {
        const cb = this._kissDoneCb;
        this._kissDoneCb = null;
        cb();
      }
    }
    for (let i = this.kissHearts.length - 1; i >= 0; i--) {
      const h = this.kissHearts[i];
      h.x += h.vx * dt;
      h.y += h.vy * dt;
      h.life -= dt;
      if (h.life <= 0) this.kissHearts.splice(i, 1);
    }

    if (this.mode === 'flyover') {
      this.flyoverProgress = Math.min(1, this.flyoverProgress + dt * 0.12);
      const startX = this.stops[0].x;
      const endX = this.stops[this.stops.length - 1].x;
      this.cameraX = lerp(startX, endX, this.flyoverProgress);
      this.cameraY = this.baseY;
      this.flyoverZoom = this.viewW < 640 ? 0.52 : 0.72;
      this.callbacks.onFlyoverTick?.(this.flyoverProgress);
      return;
    }

    if (this.arriveBounce > 0) {
      this.arriveBounce = Math.max(0, this.arriveBounce - dt);
    }
    if (this.petJump > 0) {
      this.petJump = Math.max(0, this.petJump - dt);
    }

    if (this.isWalking) {
      const diff = this.targetStop - this.pathProgress;
      const absDiff = Math.abs(diff);
      const dir = diff >= 0 ? 1 : -1;
      this.walkDir = dir;

      // Adaptively jog/run along the road when jumping across multiple months!
      const isLongTrip = this.walkDistanceTotal > 1.35 && absDiff > 0.35;
      const targetSpeed = isLongTrip ? Math.min(540, 270 + this.walkDistanceTotal * 48) : 245;
      // Smooth ease-out when approaching the destination stop
      const slowDown = absDiff < 0.32 ? Math.max(0.42, absDiff / 0.32) : 1;
      const desiredSpeed = targetSpeed * slowDown;
      this.walkSpeed = lerp(this.walkSpeed, desiredSpeed, Math.min(1, dt * 8.5));

      const segIdx = Math.max(0, Math.min(this.stops.length - 2, Math.floor(dir > 0 ? this.pathProgress : Math.max(0, this.pathProgress - 0.0001))));
      const segA = this.stops[segIdx];
      const segB = this.stops[segIdx + 1];
      const segLen = Math.max(1, Math.hypot(segB.x - segA.x, segB.y - segA.y));
      const deltaProgress = (this.walkSpeed * dt) / segLen;

      // Leave soft glowing footsteps + seasonal dust/petals/snow puffs behind them
      this._stepTimer -= dt;
      if (this._stepTimer <= 0) {
        this._stepTimer = isLongTrip ? 0.075 : 0.11;
        this.footsteps.push({
          x: this.playerX + (Math.random() - 0.5) * 16,
          y: this.playerY + 10 + (Math.random() - 0.5) * 4,
          life: 1.15,
        });
        this._spawnWalkDust(this.playerX, this.playerY, isLongTrip);
        this._stepSoundFlip = !this._stepSoundFlip;
        if (this._stepSoundFlip) {
          this.callbacks.onStep?.(this._seasonForStop(Math.round(this.pathProgress)));
        }
      }

      // Occasional floating mini-heart while walking together
      this._walkHeartTimer -= dt;
      if (this._walkHeartTimer <= 0) {
        this._walkHeartTimer = isLongTrip ? 0.55 : 0.95;
        this.kissHearts.push({
          x: this.playerX + (Math.random() - 0.5) * 18,
          y: this.playerY - 38,
          vx: -dir * (8 + Math.random() * 10),
          vy: -(22 + Math.random() * 16),
          life: 1.0,
          maxLife: 1.0,
          color: Math.random() > 0.3 ? '#ff6b9d' : '#ffd166',
          scale: 0.78,
        });
      }

      if (absDiff <= deltaProgress + 0.002) {
        this.pathProgress = this.targetStop;
        const target = this.stops[this.targetStop];
        this.playerX = target.x;
        this.playerY = target.y;
        this.currentStop = this.targetStop;
        this.isWalking = false;
        this.walkSpeed = 0;
        this.walkPhase = 0;
        this.arriveBounce = 0.42;

        // Happy arrival sparkle burst!
        this._spawnWalkDust(this.playerX, this.playerY, true);
        this._spawnWalkDust(this.playerX + 10, this.playerY, true);

        if (this.currentStop === 0) {
          this.dialogueText = this.config.introDialogue;
        } else if (this.currentStop <= this.chapters.length) {
          const ch = this.chapters[this.currentStop - 1];
          this.dialogueText = ch.dialogue;
          this.callbacks.onArriveStop?.(this.currentStop);
          if (this.autoOpenOnArrive) {
            this.autoOpenOnArrive = false;
            setTimeout(() => this.callbacks.onOpenChapter?.(this.currentStop - 1), 350);
          }
        } else {
          this.dialogueText = 'А вот и главный подарок! 🎁';
          this.callbacks.onArriveStop?.(this.currentStop);
          if (this.autoOpenOnArrive) {
            this.autoOpenOnArrive = false;
            setTimeout(() => this.callbacks.onOpenFinale?.(), 350);
          }
        }
      } else {
        this.pathProgress = Math.max(0, Math.min(this.stops.length - 1, this.pathProgress + dir * deltaProgress));
        const pt = this._getPointOnRoad(this.pathProgress);
        this.playerX = pt.x;
        this.playerY = pt.y;
        this.walkPhase += dt * (isLongTrip ? 16.5 : 11.5);
      }
    }

    if (this.portalState) {
      this.portalState.t += dt;
      if (this.portalState.mode === 'dive' && !this.portalState.doneCalled && this.portalState.t >= this.portalState.duration) {
        this.portalState.doneCalled = true;
        this.portalState.onDone?.();
      } else if (this.portalState.mode === 'return' && this.portalState.t >= this.portalState.duration) {
        this.portalState = null;
      }
    }

    const lookAhead = this.isWalking ? this.walkDir * 32 : 18;
    const camTargetX = this.mode === 'title' ? this.stops[0].x + 12 : this.playerX + lookAhead;
    const camTargetY = this.mode === 'title' ? this.stops[0].y - 16 : this.playerY - 8;
    this.cameraX = lerp(this.cameraX, camTargetX, Math.min(1, dt * 6.2));
    this.cameraY = lerp(this.cameraY, camTargetY, Math.min(1, dt * 6.2));
  }

  render() {
    const ctx = this.ctx;
    const w = this.viewW;
    const h = this.viewH;
    // Gentle romantic zoom-in during the 03.04 kiss scene
    let kissFactor = 0;
    if (this.kissTimer > 0) {
      const elapsed = this.kissDuration - this.kissTimer;
      if (elapsed < 0.7) kissFactor = elapsed / 0.7;
      else if (elapsed < 3.7) kissFactor = 1;
      else kissFactor = Math.max(0, (this.kissDuration - elapsed) / 0.9);
    }
    let portalZoom = 0;
    if (this.portalState) {
      const p = Math.min(1, this.portalState.t / this.portalState.duration);
      portalZoom = this.portalState.mode === 'dive' ? p * 0.24 : (1 - p) * 0.22;
    }
    const z = this.mode === 'flyover' ? this.flyoverZoom : this.zoom * (1 + kissFactor * 0.28 + portalZoom);

    const stopFloat = Math.max(0, Math.min(this.stops.length - 1, (this.cameraX - this.startX) / this.stopSpacing));
    const idxA = Math.floor(stopFloat);
    const idxB = Math.min(this.stops.length - 1, idxA + 1);
    const frac = stopFloat - idxA;
    const palA = SEASON_PALETTES[this._seasonForStop(idxA)];
    const palB = SEASON_PALETTES[this._seasonForStop(idxB)];

    const bgColor = lerpColor(palA.ground1, palB.ground1, frac);
    const tileColor = lerpColor(palA.ground2, palB.ground2, frac);

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(Math.round(w / 2), Math.round(h / 2));
    ctx.scale(z, z);
    ctx.translate(-Math.round(this.cameraX), -Math.round(this.cameraY));

    // Soft organic pixel ground tiles with subtle grass/snow stipples
    const tileSize = 48;
    const halfW = w / (2 * z);
    const halfH = h / (2 * z);
    const left = Math.floor((this.cameraX - halfW) / tileSize) * tileSize - tileSize;
    const right = this.cameraX + halfW + tileSize;
    const top = Math.floor((this.cameraY - halfH) / tileSize) * tileSize - tileSize;
    const bottom = this.cameraY + halfH + tileSize;

    ctx.fillStyle = tileColor;
    for (let x = left; x < right; x += tileSize) {
      for (let y = top; y < bottom; y += tileSize) {
        const gx = Math.floor(x / tileSize);
        const gy = Math.floor(y / tileSize);
        if (((gx + gy) & 1) === 0) {
          ctx.fillRect(x, y, tileSize, tileSize);
        }
      }
    }
    // Subtle deterministic terrain stipples so ground feels hand-textured
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    for (let x = left; x < right; x += tileSize) {
      for (let y = top; y < bottom; y += tileSize) {
        const hVal = Math.abs(Math.sin(x * 0.13 + y * 0.37) * 43758.5453) % 1;
        if (hVal > 0.55) {
          ctx.fillRect(x + Math.floor(hVal * 28), y + Math.floor((hVal * 19) % 30), 6, 3);
        }
      }
    }

    // Organic rolling hills, meadow patches & scenic lakes/ponds
    this._drawGroundPatches(ctx, halfW + 180, halfH + 140);

    // River & wooden bridge
    this._drawRiver(ctx);

    // Winding path & footsteps
    this._drawPath(ctx, palA, palB, frac);
    for (const fs of this.footsteps) {
      ctx.fillStyle = `rgba(255, 244, 210, ${Math.min(1, fs.life) * 0.55})`;
      ctx.fillRect(Math.round(fs.x - 2), Math.round(fs.y - 1), 4, 3);
    }

    const cullX = halfW + 150;
    const cullY = halfH + 170;

    // Props behind characters
    for (const prop of this.props) {
      if (Math.abs(prop.x - this.cameraX) > cullX || Math.abs(prop.y - this.cameraY) > cullY) continue;
      if (prop.y <= this.playerY + 12) this._drawProp(ctx, prop);
    }

    // Chapter chests & signposts
    for (let i = 1; i <= this.chapters.length; i++) {
      const s = this.stops[i];
      if (Math.abs(s.x - this.cameraX) > cullX + 60) continue;
      const ch = this.chapters[i - 1];
      this._drawChestAndSign(ctx, s.x, s.y, ch, this.completedChapters.has(i - 1), this.currentStop === i);
    }

    // Finale giant gift
    const finStop = this.stops[this.stops.length - 1];
    if (Math.abs(finStop.x - this.cameraX) < cullX + 120) {
      this._drawFinaleGift(ctx, finStop.x + 56, finStop.y - 16);
    }

    // Ground portal vortex behind couple when diving into or returning from a month
    if (this.portalState && this.mode !== 'flyover') {
      this._drawGroundPortal(ctx, this.portalState);
    }

    // Characters or flyover trail
    if (this.mode !== 'flyover') {
      this._drawCouple(ctx, this.playerX, this.playerY);
    } else {
      this._drawFlyoverTrail(ctx);
    }

    // Props in front of characters
    for (const prop of this.props) {
      if (Math.abs(prop.x - this.cameraX) > cullX || Math.abs(prop.y - this.cameraY) > cullY) continue;
      if (prop.y > this.playerY + 12) this._drawProp(ctx, prop);
    }

    // Overhead warm fairy-light garlands
    for (const g of this.garlands) {
      if (Math.abs((g.x1 + g.x2) / 2 - this.cameraX) < w / z + 260) {
        this._drawGarland(ctx, g);
      }
    }

    // Drifting soft cloud shadows across the meadow
    for (const c of this.clouds) {
      if (Math.abs(c.x - this.cameraX) > w / z + 200) continue;
      ctx.fillStyle = 'rgba(20, 18, 36, 0.05)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Living creatures: butterflies & birds
    this._drawButterflies(ctx, w / z);
    this._drawBirds(ctx, w / z);

    // Easter egg sparks & bubbles
    for (const s of this.burstSparks) {
      ctx.globalAlpha = Math.max(0, Math.min(1, s.life / 0.5));
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
    }
    // 03.04 kiss scene floating pixel hearts
    for (const kh of this.kissHearts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, kh.life / 0.6));
      this._drawPixelHeart(ctx, kh.x, kh.y, kh.scale, kh.color);
    }
    ctx.globalAlpha = 1;
    for (const eb of this.eggBubbles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, eb.life / 0.45));
      this._drawDialogueBubble(ctx, eb.x, eb.y, eb.text);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    // Romantic rose-gold twilight spotlight during 03.04 kiss scene
    if (kissFactor > 0.01) {
      const spot = ctx.createRadialGradient(w / 2, h / 2, 45, w / 2, h / 2, Math.max(w, h) * 0.62);
      spot.addColorStop(0, `rgba(255, 130, 165, ${0.14 * kissFactor})`);
      spot.addColorStop(1, `rgba(18, 8, 28, ${0.58 * kissFactor})`);
      ctx.fillStyle = spot;
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.globalAlpha = kissFactor;
      ctx.font = '700 30px "Caveat", cursive';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillText('Апрель — Наш первый поцелуй ❤️', w / 2 + 2, h * 0.24 + 2);
      ctx.fillStyle = '#ffe6ee';
      ctx.fillText('Апрель — Наш первый поцелуй ❤️', w / 2, h * 0.24);
      ctx.restore();
    }

    // Weather particles
    this._drawParticles(ctx, palA.particle);

    // Dynamic day-to-night cycle along the year (Morning -> Sunny Day -> Golden Sunset -> Cozy Winter Night)
    this._drawDayNightAtmosphere(ctx, w, h, stopFloat);

    // Cozy warm candlelight / sunset tint + soft vignette
    ctx.fillStyle = palA.ambientTint;
    ctx.fillRect(0, 0, w, h);

    const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.34, w / 2, h / 2, Math.max(w, h) * 0.78);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(18, 12, 24, 0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  _drawDayNightAtmosphere(ctx, w, h, stopFloat) {
    const idx = Math.max(0, Math.min(this.stops.length - 1, Math.round(stopFloat)));
    const season = this._seasonForStop(idx);
    const isFinale = idx >= this.stops.length - 1;

    ctx.save();
    if (season === 'winter' || isFinale) {
      // Cozy starry winter twilight with warm lantern glow around the couple!
      const nightStrength = isFinale ? 1.0 : 0.72;
      const rad = ctx.createRadialGradient(w * 0.5, h * 0.5, 48, w * 0.5, h * 0.5, Math.max(w, h) * 0.68);
      rad.addColorStop(0, `rgba(255, 214, 130, ${0.07 * nightStrength})`);
      rad.addColorStop(0.42, `rgba(20, 28, 72, ${0.22 * nightStrength})`);
      rad.addColorStop(1, `rgba(10, 14, 42, ${0.42 * nightStrength})`);
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);

      for (let i = 0; i < 16; i++) {
        const sx = ((i * 97 + 31) % 100) * 0.01 * w;
        const sy = ((i * 53 + 17) % 45) * 0.01 * h;
        const tw = (0.35 + 0.65 * Math.sin(this._time * 2.8 + i * 1.7)) * nightStrength;
        ctx.fillStyle = `rgba(255, 244, 196, ${tw * 0.85})`;
        ctx.fillRect(Math.round(sx), Math.round(sy), 2.5, 2.5);
      }
    } else if (season.startsWith('spring')) {
      // Fresh spring morning glow
      const g = ctx.createLinearGradient(0, 0, w * 0.7, h * 0.8);
      g.addColorStop(0, 'rgba(255, 224, 236, 0.14)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (season.startsWith('summer')) {
      // Warm bright summer sunbeams
      const g = ctx.createLinearGradient(w * 0.85, 0, w * 0.2, h * 0.85);
      g.addColorStop(0, 'rgba(255, 245, 185, 0.12)');
      g.addColorStop(0.55, 'rgba(255, 235, 150, 0.04)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else {
      // Golden autumn sunset!
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, 'rgba(255, 122, 68, 0.19)');
      g.addColorStop(0.55, 'rgba(255, 178, 92, 0.10)');
      g.addColorStop(1, 'rgba(92, 34, 62, 0.13)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
  }

  _drawGroundPatches(ctx, cullX, cullY = 500) {
    for (const gp of this.groundPatches) {
      if (Math.abs(gp.x - this.cameraX) > cullX || Math.abs(gp.y - this.cameraY) > cullY) continue;
      const pal = SEASON_PALETTES[gp.season] || SEASON_PALETTES.winter;

      if (gp.type === 'hill') {
        // Soft elevated meadow plateau / rolling hill with subtle 3D rim
        ctx.fillStyle = 'rgba(20, 24, 34, 0.10)';
        ctx.beginPath();
        ctx.ellipse(gp.x, gp.y + 7, gp.rx, gp.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pal.patch;
        ctx.globalAlpha = 0.52;
        ctx.beginPath();
        ctx.ellipse(gp.x, gp.y, gp.rx, gp.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(gp.x - gp.rx * 0.14, gp.y - gp.ry * 0.18, gp.rx * 0.58, gp.ry * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (gp.type === 'meadow') {
        ctx.fillStyle = pal.patch;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        ctx.ellipse(gp.x, gp.y, gp.rx, gp.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (gp.type === 'pond' || gp.type === 'lake') {
        const isLake = gp.type === 'lake';
        const isWinter = gp.season === 'winter';
        // Sandy / mossy shore rim
        ctx.fillStyle = isWinter ? '#e8f1fa' : '#7b9968';
        ctx.beginPath();
        ctx.ellipse(gp.x, gp.y, gp.rx + 5, gp.ry + 4, 0, 0, Math.PI * 2);
        ctx.fill();
        // Water (or frozen crystalline ice in winter!)
        ctx.fillStyle = isWinter ? '#9bd0f5' : '#3a86c4';
        ctx.beginPath();
        ctx.ellipse(gp.x, gp.y, gp.rx, gp.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        // Deeper inner water tone
        ctx.fillStyle = isWinter ? '#b9e2fc' : '#2e72ad';
        ctx.beginPath();
        ctx.ellipse(gp.x, gp.y + 2, gp.rx * 0.72, gp.ry * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();

        // Shimmering water highlights / ice gleam
        const sh = Math.sin(this._time * 2.2 + gp.seed) * 4;
        ctx.fillStyle = isWinter ? 'rgba(255,255,255,0.75)' : '#8ad0ff';
        ctx.fillRect(gp.x - gp.rx * 0.38 + sh, gp.y - 6, isLake ? 22 : 14, 3);
        ctx.fillRect(gp.x + gp.rx * 0.12 - sh, gp.y + 6, isLake ? 18 : 12, 3);

        if (!isWinter) {
          // Floating lily pads with pink lotus
          ctx.fillStyle = '#3b8c4e';
          ctx.fillRect(gp.x + gp.rx * 0.42, gp.y - 8, 9, 6);
          ctx.fillStyle = '#ffb3c6';
          ctx.fillRect(gp.x + gp.rx * 0.42 + 3, gp.y - 7, 3, 3);
          if (isLake) {
            ctx.fillStyle = '#3b8c4e';
            ctx.fillRect(gp.x - gp.rx * 0.52, gp.y + 8, 10, 6);
            ctx.fillStyle = '#fff0f6';
            ctx.fillRect(gp.x - gp.rx * 0.52 + 3, gp.y + 9, 3, 3);
          }
          // Cute swimming duck
          const dx = gp.x + Math.sin(this._time * 0.65 + gp.seed) * (gp.rx * 0.38);
          const dy = gp.y - 2 + Math.cos(this._time * 1.35 + gp.seed) * 3;
          ctx.fillStyle = '#fff5d6';
          ctx.fillRect(dx - 4, dy, 8, 5);
          ctx.fillRect(dx + 1, dy - 4, 4, 4);
          ctx.fillStyle = '#f28b30';
          ctx.fillRect(dx + 5, dy - 2, 3, 2);
        }

        // Tiny wooden pier on scenic lakes
        if (isLake) {
          const px = gp.x - gp.rx - 4;
          const py = gp.y - 6;
          ctx.fillStyle = '#5c3a21';
          ctx.fillRect(px, py + 9, 3, 6);
          ctx.fillRect(px + 20, py + 9, 3, 6);
          ctx.fillStyle = '#9c683f';
          ctx.fillRect(px - 2, py, 28, 11);
          ctx.fillStyle = '#6e4526';
          for (let k = 0; k < 28; k += 6) ctx.fillRect(px - 2 + k, py, 1.5, 11);
          ctx.strokeStyle = '#18141f';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px - 2, py, 28, 11);
        }

        // Swaying cattail reeds on shore
        ctx.fillStyle = isWinter ? '#94a3b8' : '#3c6e3d';
        ctx.fillRect(gp.x - gp.rx + 4, gp.y - 12, 2, 12);
        ctx.fillRect(gp.x - gp.rx + 9, gp.y - 10, 2, 10);
        ctx.fillRect(gp.x + gp.rx - 10, gp.y + 4, 2, 11);
        ctx.fillStyle = '#6e472b';
        ctx.fillRect(gp.x - gp.rx + 3, gp.y - 14, 4, 4);
      }
    }
  }

  _drawRiver(ctx) {
    const rx = this.riverX;
    // Soft grassy/sandy banks
    ctx.fillStyle = 'rgba(218, 198, 152, 0.45)';
    ctx.fillRect(rx - 37, -520, 74, 1640);
    ctx.fillStyle = '#3c85c4';
    ctx.fillRect(rx - 30, -520, 60, 1640);
    ctx.fillStyle = '#2d6ea8';
    ctx.fillRect(rx - 30, -520, 6, 1640);
    ctx.fillRect(rx + 24, -520, 6, 1640);

    ctx.fillStyle = '#7ac2fa';
    for (let y = -480; y < 1080; y += 34) {
      const shimmer = Math.sin(this._time * 2.2 + y * 0.05) * 4;
      ctx.fillRect(rx - 14 + shimmer, y, 16, 3);
      ctx.fillRect(rx + 4 - shimmer, y + 16, 12, 3);
    }
    for (const ly of [-160, 35, 145, 360, 460, 610]) {
      const bob = Math.sin(this._time * 1.8 + ly) * 2;
      ctx.fillStyle = '#3b8c4e';
      ctx.fillRect(rx - 14, ly + bob, 11, 8);
      ctx.fillStyle = '#ffb3c6';
      ctx.fillRect(rx - 10, ly + 1 + bob, 4, 4);
    }

    const by = this.baseY + Math.sin(5.5 * 1.05) * 56;
    ctx.fillStyle = '#6e4526';
    ctx.fillRect(rx - 40, by - 25, 80, 50);
    ctx.fillStyle = '#9c683f';
    for (let px = rx - 36; px < rx + 36; px += 10) {
      ctx.fillRect(px, by - 21, 7, 42);
    }
    ctx.fillStyle = '#472a16';
    ctx.fillRect(rx - 40, by - 27, 80, 5);
    ctx.fillRect(rx - 40, by + 22, 80, 5);

    for (const [lx, ly] of [[rx - 36, by - 27], [rx + 32, by - 27], [rx - 36, by + 20], [rx + 32, by + 20]]) {
      ctx.fillStyle = '#ffe38a';
      ctx.fillRect(lx, ly - 4, 5, 5);
      const gl = ctx.createRadialGradient(lx + 2, ly - 2, 1, lx + 2, ly - 2, 18);
      gl.addColorStop(0, 'rgba(255, 224, 130, 0.5)');
      gl.addColorStop(1, 'rgba(255, 224, 130, 0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(lx + 2, ly - 2, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawPath(ctx, palA, palB, frac) {
    const pathColor = lerpColor(palA.path, palB.path, frac);
    const borderColor = lerpColor(palA.pathBorder, palB.pathBorder, frac);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 44;
    ctx.beginPath();
    this.stops.forEach((s, i) => (i === 0 ? ctx.moveTo(s.x, s.y) : ctx.lineTo(s.x, s.y)));
    ctx.stroke();

    ctx.strokeStyle = pathColor;
    ctx.lineWidth = 36;
    ctx.stroke();

    ctx.fillStyle = 'rgba(255,248,230,0.42)';
    for (let i = 0; i < this.stops.length - 1; i++) {
      const a = this.stops[i];
      const b = this.stops[i + 1];
      for (let t = 0.12; t < 0.92; t += 0.14) {
        const px = lerp(a.x, b.x, t);
        const py = lerp(a.y, b.y, t);
        ctx.fillRect(Math.round(px - 4), Math.round(py - 2), 8, 4);
      }
    }

    const fin = this.stops[this.stops.length - 1];
    ctx.fillStyle = '#f2f6fc';
    ctx.beginPath();
    ctx.ellipse(fin.x + 56, fin.y - 4, 66, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9aa8bd';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  _drawGarland(ctx, g) {
    ctx.save();
    ctx.strokeStyle = '#241f29';
    ctx.lineWidth = 1.5;
    const midX = (g.x1 + g.x2) / 2;
    const midY = (g.y1 + g.y2) / 2 + 18;
    ctx.beginPath();
    ctx.moveTo(g.x1, g.y1);
    ctx.quadraticCurveTo(midX, midY, g.x2, g.y2);
    ctx.stroke();

    const bulbs = 7;
    const festiveColors = ['#ffd666', '#ff7b89', '#7ae5a8', '#8ecae6'];
    for (let i = 1; i < bulbs; i++) {
      const t = i / bulbs;
      const bx = (1 - t) * (1 - t) * g.x1 + 2 * (1 - t) * t * midX + t * t * g.x2;
      const by = (1 - t) * (1 - t) * g.y1 + 2 * (1 - t) * t * midY + t * t * g.y2;
      const flicker = 0.72 + 0.28 * Math.sin(this._time * 3.5 + i * 1.4);
      const col = g.festive ? festiveColors[i % festiveColors.length] : '#ffe28a';

      const glow = ctx.createRadialGradient(bx, by + 2, 1, bx, by + 2, 14);
      glow.addColorStop(0, `rgba(255, 220, 125, ${0.6 * flicker})`);
      glow.addColorStop(1, 'rgba(255, 220, 125, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by + 2, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = col;
      ctx.fillRect(Math.round(bx - 2), Math.round(by), 4, 4);
    }
    ctx.restore();
  }

  _drawFlyoverTrail(ctx) {
    const startX = this.stops[0].x;
    const endX = this.stops[this.stops.length - 1].x;
    const curX = lerp(startX, endX, this.flyoverProgress);

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 115, 0.9)';
    ctx.lineWidth = 7;
    ctx.shadowColor = '#ffd54f';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    this.stops.forEach((s, i) => {
      if (s.x <= curX) {
        if (i === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      }
    });
    ctx.stroke();
    ctx.restore();
  }

  _drawProp(ctx, prop) {
    const pal = SEASON_PALETTES[prop.season] || SEASON_PALETTES.winter;
    const x = Math.round(prop.x);
    const bounce = prop.bounceUntil && this._time < prop.bounceUntil
      ? -Math.abs(Math.sin((prop.bounceUntil - this._time) * 14)) * 7
      : 0;
    const y = Math.round(prop.y + bounce);
    const sway = Math.sin(this._time * 1.7 + (prop.seed || 0)) * 1.6;

    if (prop.type === 'pine') {
      const s = prop.scale || 1;
      // Soft elliptical ground shadow
      ctx.fillStyle = 'rgba(14, 16, 26, 0.18)';
      ctx.beginPath();
      ctx.ellipse(x, y + 8 * s, 18 * s, 6 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      // Textured trunk
      ctx.fillStyle = '#4e321d';
      ctx.fillRect(x - 4 * s, y - 5 * s, 8 * s, 13 * s);
      ctx.fillStyle = '#6c472b';
      ctx.fillRect(x - 1 * s, y - 4 * s, 3 * s, 11 * s);
      // 3 rich layered boughs with shaded left side & sunlit highlight
      for (let layer = 0; layer < 3; layer++) {
        const ly = y - 10 * s - layer * 13 * s;
        const lw = (25 - layer * 5) * s;
        const sw = sway * (layer + 1) * 0.35;
        ctx.fillStyle = layer === 0 ? pal.tree2 : pal.tree1;
        ctx.beginPath();
        ctx.moveTo(x + sw, ly - 19 * s);
        ctx.lineTo(x - lw + sw * 0.4, ly + 4 * s);
        ctx.lineTo(x + lw + sw * 0.4, ly + 4 * s);
        ctx.closePath();
        ctx.fill();
        // Subtle sunlit right facet
        ctx.fillStyle = 'rgba(255, 255, 220, 0.10)';
        ctx.beginPath();
        ctx.moveTo(x + sw, ly - 19 * s);
        ctx.lineTo(x + sw * 0.4, ly + 4 * s);
        ctx.lineTo(x + lw + sw * 0.4, ly + 4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#18141f';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (prop.season === 'winter') {
          ctx.fillStyle = '#f5f9ff';
          ctx.beginPath();
          ctx.moveTo(x + sw, ly - 19 * s);
          ctx.lineTo(x - lw * 0.52 + sw * 0.6, ly - 6 * s);
          ctx.lineTo(x + lw * 0.52 + sw * 0.6, ly - 6 * s);
          ctx.closePath();
          ctx.fill();
        }
        if (prop.decorated) {
          const blink = 0.65 + 0.35 * Math.sin(this._time * 4 + layer * 2 + prop.seed);
          ctx.fillStyle = layer % 2 === 0 ? `rgba(255, 218, 102, ${blink})` : `rgba(255, 118, 136, ${blink})`;
          ctx.fillRect(x - lw * 0.45 + sw * 0.5, ly - 2 * s, 3, 3);
          ctx.fillRect(x + lw * 0.3 + sw * 0.5, ly - 5 * s, 3, 3);
        }
      }
      if (prop.starTop) {
        const topX = x + sway * 1.05;
        const topY = y - 10 * s - 2 * 13 * s - 19 * s;
        const glow = ctx.createRadialGradient(topX, topY, 1, topX, topY, 10);
        glow.addColorStop(0, 'rgba(255, 226, 112, 0.78)');
        glow.addColorStop(1, 'rgba(255, 226, 112, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(topX, topY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(topX - 2, topY - 2, 4, 4);
      }
    } else if (prop.type === 'tree') {
      // Lush multi-clustered deciduous oak / sakura / autumn maple!
      const s = prop.scale || 1;
      ctx.fillStyle = 'rgba(14, 16, 26, 0.18)';
      ctx.beginPath();
      ctx.ellipse(x, y + 8 * s, 19 * s, 6.5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      // Flared tree trunk with bark highlight
      ctx.fillStyle = '#5a3a22';
      ctx.fillRect(x - 5 * s, y - 14 * s, 10 * s, 22 * s);
      ctx.fillRect(x - 7 * s, y + 4 * s, 14 * s, 4 * s);
      ctx.fillStyle = '#7a5233';
      ctx.fillRect(x - 1 * s, y - 13 * s, 3.5 * s, 19 * s);
      // Dark outline & shaded lower canopy clusters
      const cx = x + sway * 0.7;
      const cy = y - 28 * s;
      ctx.fillStyle = '#18141f';
      for (const [ox, oy, r] of [[-13, 3, 13], [13, 3, 13], [0, -8, 16], [-10, -7, 12], [10, -7, 12]]) {
        ctx.beginPath();
        ctx.arc(cx + ox * s, cy + oy * s, (r + 1.8) * s, 0, Math.PI * 2);
        ctx.fill();
      }
      // Deep foliage shadow layer
      ctx.fillStyle = pal.tree2;
      for (const [ox, oy, r] of [[-13, 3, 12.5], [13, 3, 12.5], [0, 3, 13.5]]) {
        ctx.beginPath();
        ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, Math.PI * 2);
        ctx.fill();
      }
      // Lush main crown puffs
      ctx.fillStyle = pal.tree1;
      for (const [ox, oy, r] of [[0, -8, 15.5], [-10, -6, 11.5], [10, -6, 11.5], [-12, 1, 10], [12, 1, 10]]) {
        ctx.beginPath();
        ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, Math.PI * 2);
        ctx.fill();
      }
      // Sunlit top highlights & seasonal accents (sakura blossoms / golden autumn leaves)
      ctx.fillStyle = prop.season === 'spring-bloom'
        ? '#ffd6e6'
        : prop.season === 'autumn'
        ? '#ffb347'
        : 'rgba(255, 250, 200, 0.22)';
      ctx.beginPath();
      ctx.arc(cx - 4 * s, cy - 13 * s, 7.5 * s, 0, Math.PI * 2);
      ctx.arc(cx + 8 * s, cy - 10 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
      if (prop.season === 'spring-bloom' || prop.season === 'summer') {
        ctx.fillStyle = prop.season === 'spring-bloom' ? '#fff0f6' : '#ffe066';
        ctx.fillRect(cx - 9 * s, cy - 6 * s, 3 * s, 3 * s);
        ctx.fillRect(cx + 6 * s, cy - 12 * s, 3 * s, 3 * s);
        ctx.fillRect(cx + 11 * s, cy + 1 * s, 3 * s, 3 * s);
      }
    } else if (prop.type === 'birch') {
      // Classic Russian white-barked birch tree with black dashes & airy crown!
      const s = prop.scale || 1;
      ctx.fillStyle = 'rgba(14, 16, 26, 0.16)';
      ctx.beginPath();
      ctx.ellipse(x, y + 7 * s, 14 * s, 5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      // White birch trunk + crisp dark bark marks
      ctx.fillStyle = '#18141f';
      ctx.fillRect(x - 4 * s, y - 20 * s, 8 * s, 28 * s);
      ctx.fillStyle = '#f2efe9';
      ctx.fillRect(x - 3 * s, y - 19 * s, 6 * s, 26 * s);
      ctx.fillStyle = '#2d2836';
      ctx.fillRect(x - 3 * s, y - 14 * s, 3 * s, 1.8 * s);
      ctx.fillRect(x + 0.5 * s, y - 8 * s, 2.5 * s, 1.8 * s);
      ctx.fillRect(x - 2.5 * s, y - 2 * s, 3.5 * s, 1.8 * s);
      ctx.fillRect(x, y + 3 * s, 3 * s, 1.5 * s);
      // Airy birch canopy
      const cx = x + sway * 0.85;
      const cy = y - 32 * s;
      const leafMain = prop.season === 'autumn' || prop.season === 'autumn-late'
        ? '#f2be42'
        : prop.season === 'winter'
        ? '#dce8f5'
        : '#6db560';
      const leafDark = prop.season === 'autumn' || prop.season === 'autumn-late'
        ? '#d18d28'
        : prop.season === 'winter'
        ? '#a7bfd9'
        : '#4c8f43';
      ctx.fillStyle = '#18141f';
      for (const [ox, oy, r] of [[-8, 3, 10], [8, 3, 10], [0, -8, 12], [-5, -15, 8], [6, -13, 8]]) {
        ctx.beginPath();
        ctx.arc(cx + ox * s, cy + oy * s, (r + 1.6) * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = leafDark;
      ctx.beginPath();
      ctx.arc(cx - 8 * s, cy + 3 * s, 9.5 * s, 0, Math.PI * 2);
      ctx.arc(cx + 8 * s, cy + 3 * s, 9.5 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = leafMain;
      for (const [ox, oy, r] of [[0, -8, 11.5], [-5, -15, 7.5], [6, -13, 7.5], [-7, 0, 8], [7, 0, 8]]) {
        ctx.beginPath();
        ctx.arc(cx + ox * s, cy + oy * s, r * s, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 255, 225, 0.28)';
      ctx.beginPath();
      ctx.arc(cx - 3 * s, cy - 14 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.type === 'rock') {
      // Mossy / snow-dusted pixel boulder cluster
      ctx.fillStyle = 'rgba(14, 16, 26, 0.16)';
      ctx.beginPath();
      ctx.ellipse(x, y + 5, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#18141f';
      ctx.fillRect(x - 11, y - 6, 17, 11);
      ctx.fillRect(x + 2, y - 3, 10, 8);
      ctx.fillStyle = '#7e8494';
      ctx.fillRect(x - 9.5, y - 4.5, 14, 8);
      ctx.fillRect(x + 3, y - 1.5, 7.5, 5.5);
      ctx.fillStyle = '#a3aab8';
      ctx.fillRect(x - 8, y - 4.5, 10, 3);
      // Moss or winter snow cap
      ctx.fillStyle = prop.season === 'winter' ? '#f4f8ff' : pal.bush;
      ctx.fillRect(x - 8, y - 5.5, 11, 2.5);
    } else if (prop.type === 'log') {
      // Fallen mossy forest log with tiny red toadstools
      ctx.fillStyle = 'rgba(14, 16, 26, 0.16)';
      ctx.fillRect(x - 15, y + 3, 30, 4);
      ctx.fillStyle = '#18141f';
      ctx.fillRect(x - 15, y - 4, 30, 8);
      ctx.fillStyle = '#6e472b';
      ctx.fillRect(x - 14, y - 3, 28, 6);
      ctx.fillStyle = '#8c5d3a';
      ctx.fillRect(x - 13, y - 2.5, 22, 2);
      ctx.fillStyle = '#c49a6c';
      ctx.fillRect(x + 10, y - 2.5, 3.5, 5);
      ctx.fillStyle = prop.season === 'winter' ? '#f4f8ff' : '#4a8c4e';
      ctx.fillRect(x - 9, y - 3.5, 10, 2.5);
      // Tiny mushrooms
      ctx.fillStyle = '#fff5e6';
      ctx.fillRect(x - 3, y - 7, 2.5, 4);
      ctx.fillStyle = '#e03e52';
      ctx.fillRect(x - 5, y - 9, 6.5, 3);
    } else if (prop.type === 'flower-bed') {
      // Lush blooming wildflower glade / autumn fern / winter frost sparkles
      if (prop.season === 'winter') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.beginPath();
        ctx.ellipse(x, y, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        const tw = 0.5 + 0.5 * Math.sin(this._time * 4 + (prop.seed || 0));
        ctx.fillStyle = `rgba(186, 230, 253, ${tw})`;
        ctx.fillRect(x - 6, y - 3, 3, 3);
        ctx.fillRect(x + 5, y, 3, 3);
      } else {
        const cols = prop.season === 'autumn' || prop.season === 'autumn-late'
          ? ['#e87a24', '#f2b84b', '#c94c2c', '#f7d06b']
          : ['#ff85a2', '#ffe066', '#c7a4ff', '#fff7e6', '#ff6b9d'];
        for (let k = 0; k < 6; k++) {
          const ox = ((k * 11) % 24) - 12;
          const oy = ((k * 7) % 12) - 6;
          ctx.fillStyle = pal.bush;
          ctx.fillRect(x + ox + sway * 0.25, y + oy + 2, 2, 4);
          ctx.fillStyle = cols[(k + (prop.seed || 0)) % cols.length];
          ctx.fillRect(x + ox - 1 + sway * 0.35, y + oy - 1, 4, 4);
        }
      }
    } else if (prop.type === 'deer') {
      // Gentle animated forest deer peeking from the woods!
      const bob = Math.sin(this._time * 2.2 + (prop.seed || 0)) * 1.2;
      ctx.fillStyle = 'rgba(14, 16, 26, 0.18)';
      ctx.fillRect(x - 8, y + 6, 17, 4);
      // Legs
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(x - 6, y + 1, 2.5, 7);
      ctx.fillRect(x + 3.5, y + 1, 2.5, 7);
      // Body & white tail
      ctx.fillStyle = '#18141f';
      ctx.fillRect(x - 8, y - 7, 16, 9);
      ctx.fillStyle = '#b57b45';
      ctx.fillRect(x - 7, y - 6, 14, 7);
      ctx.fillStyle = '#f5e8d3';
      ctx.fillRect(x - 9, y - 5, 3, 3);
      // Neck, head & antlers
      ctx.fillStyle = '#b57b45';
      ctx.fillRect(x + 4, y - 15 + bob, 4.5, 10);
      ctx.fillRect(x + 4, y - 16 + bob, 8, 5);
      ctx.fillStyle = '#18141f';
      ctx.fillRect(x + 9, y - 14.5 + bob, 1.8, 1.8);
      // Little antlers
      ctx.fillStyle = '#6e472b';
      ctx.fillRect(x + 5, y - 21 + bob, 1.5, 5);
      ctx.fillRect(x + 8, y - 21 + bob, 1.5, 5);
      ctx.fillRect(x + 3.5, y - 20 + bob, 3, 1.5);
      ctx.fillRect(x + 8, y - 20 + bob, 3, 1.5);
    } else if (prop.type === 'fox') {
      // Cozy red pixel fox with fluffy white-tipped wagging tail!
      const wag = Math.sin(this._time * 4 + (prop.seed || 0)) * 2.2;
      ctx.fillStyle = 'rgba(14, 16, 26, 0.18)';
      ctx.fillRect(x - 8, y + 5, 16, 3.5);
      // Fluffy tail
      ctx.fillStyle = '#e0642b';
      ctx.fillRect(x - 12, y - 3 + wag * 0.5, 7, 4.5);
      ctx.fillStyle = '#fff5e6';
      ctx.fillRect(x - 13, y - 3 + wag * 0.5, 3, 4);
      // Body & head
      ctx.fillStyle = '#18141f';
      ctx.fillRect(x - 6, y - 5, 12, 9);
      ctx.fillStyle = '#e0642b';
      ctx.fillRect(x - 5, y - 4, 10, 7);
      ctx.fillRect(x + 2, y - 10, 8, 7);
      // Pointy ears & white muzzle
      ctx.fillRect(x + 2, y - 13, 2.5, 3);
      ctx.fillRect(x + 7, y - 13, 2.5, 3);
      ctx.fillStyle = '#fff5e6';
      ctx.fillRect(x + 4, y - 6, 5, 3);
      ctx.fillStyle = '#18141f';
      ctx.fillRect(x + 7, y - 8, 1.8, 1.8);
    } else if (prop.type === 'cabin-small') {
      // Distant cozy woodland log cabin with warm glowing window & chimney smoke!
      for (let sm = 0; sm < 2; sm++) {
        const p = (this._time * 0.4 + sm * 0.5 + (prop.seed || 0) * 0.1) % 1;
        ctx.fillStyle = `rgba(255, 250, 244, ${(1 - p) * 0.45})`;
        ctx.beginPath();
        ctx.arc(x + 11 + Math.sin(p * 4) * 3, y - 24 - p * 22, 2.5 + p * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(14, 16, 26, 0.2)';
      ctx.fillRect(x - 20, y + 14, 42, 7);
      ctx.fillStyle = '#9c6844';
      ctx.fillRect(x - 18, y - 4, 36, 20);
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 18, y - 4, 36, 20);
      ctx.fillStyle = prop.season === 'winter' ? '#3d507d' : '#8c3b42';
      ctx.beginPath();
      ctx.moveTo(x - 23, y - 3);
      ctx.lineTo(x, y - 22);
      ctx.lineTo(x + 23, y - 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (prop.season === 'winter') {
        ctx.fillStyle = '#f5f9ff';
        ctx.beginPath();
        ctx.moveTo(x - 16, y - 10);
        ctx.lineTo(x, y - 22);
        ctx.lineTo(x + 16, y - 10);
        ctx.closePath();
        ctx.fill();
      }
      // Warm amber cabin window glow
      const glow = ctx.createRadialGradient(x - 6, y + 5, 2, x - 6, y + 5, 26);
      glow.addColorStop(0, 'rgba(255, 210, 108, 0.45)');
      glow.addColorStop(1, 'rgba(255, 210, 108, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x - 6, y + 5, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd670';
      ctx.fillRect(x - 11, y + 1, 8, 8);
      ctx.fillStyle = '#5c391e';
      ctx.fillRect(x + 3, y + 4, 8, 12);
    } else if (prop.type === 'boat') {
      // Gently bobbing wooden rowboat moored on the river!
      const bob = Math.sin(this._time * 2.1 + (prop.seed || 0)) * 2.2;
      const by = Math.round(y + bob);
      ctx.fillStyle = 'rgba(18, 42, 72, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x, by + 6, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7d4d2a';
      ctx.beginPath();
      ctx.moveTo(x - 14, by);
      ctx.lineTo(x - 9, by + 7);
      ctx.lineTo(x + 9, by + 7);
      ctx.lineTo(x + 14, by);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#b57b4a';
      ctx.fillRect(x - 8, by + 1, 16, 3);
      ctx.fillStyle = '#5c371c';
      ctx.fillRect(x - 2, by, 4, 6);
    } else if (prop.type === 'bush') {
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(x - 12, y + 3, 24, 5);
      ctx.fillStyle = pal.bush;
      ctx.fillRect(x - 12 + sway * 0.3, y - 7, 24, 12);
      ctx.fillRect(x - 8 + sway * 0.4, y - 11, 16, 6);
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 12 + sway * 0.3, y - 7, 24, 12);
      if (prop.hasFlowers && prop.season !== 'winter') {
        ctx.fillStyle = prop.season === 'autumn' ? '#f3b749' : '#ff9ebb';
        ctx.fillRect(x - 6, y - 5, 3, 3);
        ctx.fillRect(x + 4, y - 3, 3, 3);
      } else if (prop.season === 'winter') {
        ctx.fillStyle = '#fff';
        ctx.fillRect(x - 8, y - 11, 16, 4);
      }
    } else if (prop.type === 'fence') {
      const posts = prop.len || 3;
      ctx.fillStyle = '#7d502e';
      ctx.fillRect(x, y - 8, posts * 18, 3);
      ctx.fillRect(x, y - 2, posts * 18, 3);
      for (let p = 0; p <= posts; p++) {
        ctx.fillStyle = '#5c391e';
        ctx.fillRect(x + p * 18 - 2, y - 12, 5, 16);
      }
    } else if (prop.type === 'secret-star') {
      // Twinkling hidden golden star (click to reveal secret VIP coupon!)
      const bob = Math.sin(this._time * 3.8 + prop.seed) * 3.5;
      const pulse = 0.72 + 0.28 * Math.sin(this._time * 5.2 + prop.seed);
      const gl = ctx.createRadialGradient(x, y - 8 + bob, 2, x, y - 8 + bob, 22);
      gl.addColorStop(0, `rgba(255, 215, 90, ${0.65 * pulse})`);
      gl.addColorStop(1, 'rgba(255, 215, 90, 0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(x, y - 8 + bob, 22, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.ellipse(x, y + 6, 7, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();

      const sy = Math.round(y - 8 + bob);
      ctx.fillStyle = '#181422';
      ctx.fillRect(x - 3, sy - 8, 6, 16);
      ctx.fillRect(x - 8, sy - 3, 16, 6);
      ctx.fillRect(x - 6, sy - 6, 12, 12);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x - 2, sy - 7, 4, 14);
      ctx.fillRect(x - 7, sy - 2, 14, 4);
      ctx.fillRect(x - 5, sy - 5, 10, 10);
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(x - 2, sy - 3, 3, 3);
    } else if (prop.type === 'coffee-table') {
      // Cozy outdoor café table with two steaming coffee cups
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x - 14, y + 6, 28, 5);
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(x - 2, y - 4, 4, 11);
      ctx.fillStyle = '#a36c42';
      ctx.fillRect(x - 14, y - 8, 28, 6);
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 14, y - 8, 28, 6);
      // Two warm coffee cups + tiny steam
      ctx.fillStyle = '#fff5e6';
      ctx.fillRect(x - 8, y - 13, 5, 5);
      ctx.fillRect(x + 3, y - 13, 5, 5);
      const st = (this._time * 1.1) % 1;
      ctx.fillStyle = `rgba(255,255,255,${(1 - st) * 0.6})`;
      ctx.fillRect(x - 6, y - 16 - st * 8, 2, 2);
      ctx.fillRect(x + 5, y - 16 - st * 8, 2, 2);
    } else if (prop.type === 'picnic') {
      // Checkered cozy picnic blanket + basket
      ctx.fillStyle = '#d9534f';
      ctx.fillRect(x - 22, y - 12, 44, 24);
      ctx.fillStyle = '#fcf3de';
      for (let gx = 0; gx < 4; gx++) {
        for (let gy = 0; gy < 2; gy++) {
          if ((gx + gy) % 2 === 0) ctx.fillRect(x - 22 + gx * 11, y - 12 + gy * 12, 11, 12);
        }
      }
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 22, y - 12, 44, 24);
      // Picnic basket
      ctx.fillStyle = '#b57b43';
      ctx.fillRect(x + 4, y - 9, 12, 9);
      ctx.strokeRect(x + 4, y - 9, 12, 9);
    } else if (prop.type === 'tent') {
      // Cozy summer A-frame camping tent
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(x - 24, y + 10, 48, 7);
      ctx.fillStyle = '#e07a5f';
      ctx.beginPath();
      ctx.moveTo(x - 22, y + 12);
      ctx.lineTo(x, y - 22);
      ctx.lineTo(x + 22, y + 12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#2d2336';
      ctx.beginPath();
      ctx.moveTo(x - 7, y + 12);
      ctx.lineTo(x, y - 4);
      ctx.lineTo(x + 7, y + 12);
      ctx.closePath();
      ctx.fill();
    } else if (prop.type === 'pumpkins') {
      for (const [ox, oy, r] of [[-10, 0, 6], [2, 3, 7], [12, -1, 5]]) {
        ctx.fillStyle = '#e87a24';
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#18141f';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#3c6e3d';
        ctx.fillRect(x + ox - 1, y + oy - r - 2, 2, 3);
      }
    } else if (prop.type === 'stump') {
      ctx.fillStyle = '#6e472b';
      ctx.fillRect(x - 8, y - 4, 16, 10);
      ctx.fillStyle = '#c49a6c';
      ctx.fillRect(x - 8, y - 6, 16, 4);
      // Tiny red mushroom beside stump
      ctx.fillStyle = '#fff';
      ctx.fillRect(x + 11, y + 1, 3, 5);
      ctx.fillStyle = '#d93848';
      ctx.fillRect(x + 9, y - 2, 7, 4);
    } else if (prop.type === 'sled') {
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(x - 14, y + 4, 28, 3);
      ctx.fillStyle = '#c93b4b';
      ctx.fillRect(x - 12, y - 2, 24, 5);
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 12, y - 2, 24, 5);
    } else if (prop.type === 'bunny') {
      // Cute hopping bunny
      const hop = Math.max(0, Math.sin(this._time * 3 + prop.seed)) * 5;
      const by = y - hop;
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x - 5, y + 4, 10, 3);
      ctx.fillStyle = prop.season === 'winter' ? '#ffffff' : '#d9c5b2';
      ctx.fillRect(x - 5, by - 3, 10, 7);
      ctx.fillRect(x - 3, by - 10, 2.5, 7);
      ctx.fillRect(x + 1, by - 10, 2.5, 7);
      ctx.fillStyle = '#18141f';
      ctx.fillRect(x - 3, by - 1, 2, 2);
    } else if (prop.type === 'house') {
      ctx.fillStyle = '#6e473b';
      ctx.fillRect(x + 12, y - 34, 10, 18);
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 12, y - 34, 10, 18);
      for (let sm = 0; sm < 3; sm++) {
        const p = (this._time * 0.45 + sm / 3 + (prop.seed || 0) * 0.1) % 1;
        const sx = x + 17 + Math.sin(p * 5 + sm) * 5;
        const sy = y - 38 - p * 34;
        const sr = 3.5 + p * 4;
        ctx.fillStyle = `rgba(255, 250, 244, ${(1 - p) * 0.55})`;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(x - 32, y + 26, 68, 10);
      ctx.fillStyle = '#f5e7ce';
      ctx.fillRect(x - 28, y - 6, 56, 34);
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(x - 28, y - 6, 56, 34);

      ctx.fillStyle = prop.season === 'winter' ? '#3d507d' : '#a84448';
      ctx.beginPath();
      ctx.moveTo(x - 36, y - 4);
      ctx.lineTo(x, y - 34);
      ctx.lineTo(x + 36, y - 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      if (prop.season === 'winter') {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(x - 26, y - 14);
        ctx.lineTo(x, y - 34);
        ctx.lineTo(x + 26, y - 14);
        ctx.closePath();
        ctx.fill();
        // Warm roof fairy lights
        for (let lx = -24; lx <= 24; lx += 8) {
          ctx.fillStyle = lx % 16 === 0 ? '#ffd666' : '#ff7b89';
          ctx.fillRect(x + lx, y - 4, 3, 3);
        }
      }

      const flicker = 0.85 + 0.15 * Math.sin(this._time * 4.5 + (prop.seed || 0));
      const winGlow = ctx.createRadialGradient(x, y + 10, 6, x, y + 10, 48);
      winGlow.addColorStop(0, `rgba(255, 206, 102, ${0.34 * flicker})`);
      winGlow.addColorStop(1, 'rgba(255, 206, 102, 0)');
      ctx.fillStyle = winGlow;
      ctx.beginPath();
      ctx.arc(x, y + 10, 48, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffd670';
      ctx.fillRect(x - 20, y + 3, 12, 12);
      ctx.fillRect(x + 8, y + 3, 12, 12);
      ctx.fillStyle = '#6e4228';
      ctx.fillRect(x - 5, y + 10, 10, 18);
    } else if (prop.type === 'cat') {
      const tailWag = Math.sin(this._time * 3.5 + prop.seed) * 3;
      const blink = Math.sin(this._time * 1.3 + prop.seed) > 0.94;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.fillRect(x - 6, y + 5, 13, 3);
      ctx.strokeStyle = '#121218';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 5, y + 3);
      ctx.quadraticCurveTo(x + 11, y - 2 + tailWag, x + 9, y - 7 + tailWag);
      ctx.stroke();
      ctx.fillStyle = '#121218';
      ctx.fillRect(x - 5, y - 2, 10, 8);
      ctx.fillRect(x - 4, y - 9, 8, 7);
      ctx.fillRect(x - 4, y - 12, 2.5, 3);
      ctx.fillRect(x + 1.5, y - 12, 2.5, 3);
      if (!blink) {
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(x - 2.5, y - 7, 2, 2);
        ctx.fillRect(x + 1, y - 7, 2, 2);
      }
    } else if (prop.type === 'lamp') {
      ctx.fillStyle = '#25232e';
      ctx.fillRect(x - 2, y - 34, 4, 38);
      ctx.fillRect(x - 6, y + 2, 12, 4);
      ctx.fillStyle = '#ffe48c';
      ctx.fillRect(x - 5, y - 40, 10, 8);
      const flicker = 0.88 + 0.12 * Math.sin(this._time * 5 + x);
      const glow = ctx.createRadialGradient(x, y - 35, 3, x, y - 35, 44);
      glow.addColorStop(0, `rgba(255, 214, 118, ${0.48 * flicker})`);
      glow.addColorStop(1, 'rgba(255, 214, 118, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 35, 44, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.type === 'bench') {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x - 16, y + 6, 32, 4);
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(x - 13, y, 3, 7);
      ctx.fillRect(x + 10, y, 3, 7);
      ctx.fillStyle = '#8f5d38';
      ctx.fillRect(x - 16, y - 4, 32, 5);
      ctx.fillRect(x - 16, y - 11, 32, 5);
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 16, y - 4, 32, 5);
      ctx.strokeRect(x - 16, y - 11, 32, 5);
    } else if (prop.type === 'campfire') {
      const flick = 0.82 + 0.18 * Math.sin(this._time * 9 + prop.seed);
      const glow = ctx.createRadialGradient(x, y - 4, 4, x, y - 4, 54);
      glow.addColorStop(0, `rgba(255, 160, 64, ${0.52 * flick})`);
      glow.addColorStop(1, 'rgba(255, 160, 64, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 4, 54, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#593722';
      ctx.fillRect(x - 9, y, 18, 4);
      ctx.fillRect(x - 7, y + 2, 14, 4);
      ctx.fillStyle = '#ff6b35';
      ctx.fillRect(x - 5, y - 9 * flick, 10, 10 * flick);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(x - 3, y - 6 * flick, 6, 7 * flick);
      for (let sp = 0; sp < 2; sp++) {
        const p = (this._time * 0.9 + sp * 0.5) % 1;
        ctx.fillStyle = `rgba(255, 224, 120, ${1 - p})`;
        ctx.fillRect(x - 2 + Math.sin(p * 8 + sp) * 4, y - 10 - p * 18, 2, 2);
      }
    } else if (prop.type === 'snowman') {
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#18141f';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y - 14, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#d93848';
      ctx.fillRect(x - 7, y - 9, 14, 3);
      ctx.fillStyle = '#f28b30';
      ctx.fillRect(x + 2, y - 15, 5, 2.5);
      ctx.fillStyle = '#18141f';
      ctx.fillRect(x - 3, y - 16, 2, 2);
      ctx.fillRect(x + 1, y - 16, 2, 2);
    } else if (prop.type === 'detail') {
      if (prop.variant === 0 || prop.variant === 1) {
        // Swaying pixel grass blades / pebbles
        ctx.fillStyle = prop.season === 'winter' ? 'rgba(255,255,255,0.75)' : pal.bush;
        ctx.fillRect(x + sway * 0.4, y - 3, 2, 5);
        ctx.fillRect(x + 4 + sway * 0.3, y - 2, 2, 4);
      } else if (prop.season === 'spring' || prop.season === 'spring-bloom' || prop.season === 'summer' || prop.season === 'summer-late') {
        const colors = ['#ff85a2', '#ffe066', '#fff5d6', '#ffd166', '#b8e0a8'];
        ctx.fillStyle = colors[prop.variant];
        ctx.fillRect(x + sway * 0.4, y, 4, 4);
        ctx.fillRect(x + 6 + sway * 0.3, y + 3, 3, 3);
      } else if (prop.season === 'autumn' || prop.season === 'autumn-late') {
        ctx.fillStyle = prop.variant === 2 ? '#d96b27' : prop.variant === 3 ? '#e6a23c' : '#a83c28';
        ctx.fillRect(x, y, 5, 3);
        ctx.fillRect(x + 5, y + 2, 4, 2);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.fillRect(x, y, 7, 3);
      }
    }
  }

  _drawButterflies(ctx, viewSpan) {
    for (const b of this.butterflies) {
      if (Math.abs(b.baseX - this.cameraX) > viewSpan) continue;
      const bx = b.baseX + Math.sin(this._time * 1.4 + b.phase) * 26;
      const by = b.baseY + Math.cos(this._time * 2.1 + b.phase) * 14;
      const flap = Math.abs(Math.sin(this._time * 12 + b.phase));
      ctx.fillStyle = b.color;
      ctx.fillRect(bx - 3 * flap, by - 2, 3 * flap, 3);
      ctx.fillRect(bx + 1, by - 2, 3 * flap, 3);
    }
  }

  _drawBirds(ctx, viewSpan) {
    ctx.strokeStyle = 'rgba(32, 28, 42, 0.65)';
    ctx.lineWidth = 1.5;
    for (const b of this.birds) {
      if (Math.abs(b.x - this.cameraX) > viewSpan + 120) continue;
      const wing = Math.sin(this._time * 8 + b.phase) * 3;
      ctx.beginPath();
      ctx.moveTo(b.x - 5, b.y + wing);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(b.x + 5, b.y + wing);
      ctx.stroke();
    }
  }

  _drawChestAndSign(ctx, sx, sy, ch, done, active) {
    const cx = Math.round(sx + 48);
    const cy = Math.round(sy - 28);

    const pulse = 0.55 + 0.35 * Math.sin(this._time * 3.8);
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, active ? 50 : 32);
    glow.addColorStop(0, done ? `rgba(115, 232, 168, ${pulse})` : `rgba(255, 210, 92, ${pulse})`);
    glow.addColorStop(1, 'rgba(255, 210, 92, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, active ? 50 : 32, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(cx - 17, cy + 12, 34, 6);

    ctx.fillStyle = done ? '#5bb887' : '#d69a2d';
    ctx.fillRect(cx - 16, cy - 10, 32, 24);
    ctx.fillStyle = done ? '#7fe0ab' : '#f7c948';
    ctx.fillRect(cx - 16, cy - 12, 32, 10);
    ctx.strokeStyle = '#18141f';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(cx - 16, cy - 12, 32, 26);
    ctx.fillStyle = '#18141f';
    ctx.fillRect(cx - 16, cy - 2, 32, 3);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(cx - 4, cy - 5, 8, 9);
    ctx.strokeRect(cx - 4, cy - 5, 8, 9);

    ctx.fillStyle = 'rgba(24, 18, 34, 0.9)';
    ctx.fillRect(cx - 28, cy + 19, 56, 15);
    ctx.fillStyle = done ? '#7ee6ac' : '#ffd166';
    ctx.font = '700 10px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(ch.name, cx, cy + 30);

    // Wooden signpost with real location/event label
    const px = sx + 108;
    const py = sy - 10;
    const label = ch.signLabel || ch.shortName;
    ctx.font = '700 9px "Pixelify Sans", sans-serif';
    const lw = Math.max(46, Math.min(86, ctx.measureText(label).width + 14));
    ctx.fillStyle = '#6e472b';
    ctx.fillRect(px - 2, py - 8, 4, 24);
    ctx.fillStyle = '#fdf5df';
    ctx.fillRect(Math.round(px - lw / 2), py - 26, Math.round(lw), 19);
    ctx.strokeStyle = '#18141f';
    ctx.lineWidth = 2;
    ctx.strokeRect(Math.round(px - lw / 2), py - 26, Math.round(lw), 19);
    ctx.fillStyle = '#2c2128';
    ctx.textAlign = 'center';
    ctx.fillText(label, px, py - 13, lw - 6);
  }

  _drawFinaleGift(ctx, gx, gy) {
    const bob = Math.sin(this._time * 2.8) * 3;
    const y = gy + bob;

    const glow = ctx.createRadialGradient(gx, y, 8, gx, y, 68);
    glow.addColorStop(0, 'rgba(255, 118, 130, 0.55)');
    glow.addColorStop(1, 'rgba(255, 118, 130, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(gx, y, 68, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d93848';
    ctx.fillRect(gx - 26, y - 16, 52, 36);
    ctx.fillStyle = '#f04b5b';
    ctx.fillRect(gx - 30, y - 26, 60, 12);
    ctx.fillStyle = '#f7c948';
    ctx.fillRect(gx - 6, y - 26, 12, 46);
    ctx.strokeStyle = '#18141f';
    ctx.lineWidth = 3;
    ctx.strokeRect(gx - 26, y - 16, 52, 36);
    ctx.strokeRect(gx - 30, y - 26, 60, 12);

    ctx.fillStyle = '#f7c948';
    ctx.fillRect(gx - 16, y - 35, 13, 9);
    ctx.fillRect(gx + 3, y - 35, 13, 9);
    ctx.strokeRect(gx - 16, y - 35, 13, 9);
    ctx.strokeRect(gx + 3, y - 35, 13, 9);

    ctx.fillStyle = '#18141f';
    ctx.font = '700 12px "Press Start 2P", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(this.config.finale.giftYearLabel, gx, y + 34);
  }

  _drawPixelHeart(ctx, cx, cy, s = 1, color = '#ff5d8f') {
    const x = Math.round(cx);
    const y = Math.round(cy);
    const u = Math.max(1.5, 2 * s);
    ctx.fillStyle = color;
    ctx.fillRect(x - 2 * u, y - u, u, u);
    ctx.fillRect(x + u, y - u, u, u);
    ctx.fillRect(x - 3 * u, y, 6 * u, u);
    ctx.fillRect(x - 2 * u, y + u, 4 * u, u);
    ctx.fillRect(x - u, y + 2 * u, 2 * u, u);
  }

  _drawGroundPortal(ctx, ps) {
    const p = Math.min(1, ps.t / ps.duration);
    const cx = ps.x;
    const cy = ps.y - 10;

    ctx.save();
    if (ps.theme === 'snowball' && ps.mode === 'dive') {
      // Макс бросает снежок вверх-вперёд к камере!
      const sx = cx - 10 + p * 18;
      const sy = cy - 18 - p * 46;
      const r = 4 + p * 14;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(Math.round(sx - r), Math.round(sy - r + 2), Math.round(r * 2), Math.round(r * 2));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(sx - r), Math.round(sy - r), Math.round(r * 2), Math.round(r * 2));
    } else if (ps.theme === 'flash' && ps.mode === 'dive') {
      // Вспышка фотоаппарата у пары!
      const r = 10 + Math.sin(p * Math.PI) * 55;
      const glow = ctx.createRadialGradient(cx, cy - 12, 2, cx, cy - 12, r);
      glow.addColorStop(0, 'rgba(255, 255, 240, 0.95)');
      glow.addColorStop(0.5, 'rgba(255, 211, 77, 0.55)');
      glow.addColorStop(1, 'rgba(255, 211, 77, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy - 12, r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Закрученный погодный вихрь лепестков или листьев вокруг пары
      const cols = ps.theme === 'leaves' ? ['#f59e0b', '#ea580c', '#dc2626'] : ['#ff8ab8', '#ffc2dc', '#ffd36a'];
      const radius = 16 + p * 30;
      for (let i = 0; i < 12; i++) {
        const ang = this._time * 7 + (i * Math.PI * 2) / 12;
        const px = cx + Math.cos(ang) * radius;
        const py = cy + Math.sin(ang) * (radius * 0.45) - p * 22;
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(Math.round(px - 2), Math.round(py - 2), 5, 4);
      }
    }
    ctx.restore();
  }

  _drawCouple(ctx, x, y) {
    const isMoving = this.isWalking;
    const isRunning = isMoving && this.walkSpeed > 310;
    const step = isMoving ? Math.sin(this.walkPhase) : 0;
    const bounce1 = isMoving ? -Math.abs(Math.sin(this.walkPhase)) * (isRunning ? 4.8 : 2.8) : 0;
    const bounce2 = isMoving ? -Math.abs(Math.sin(this.walkPhase + 0.65)) * (isRunning ? 4.8 : 2.8) : 0;
    const idle1 = isMoving ? 0 : Math.sin(this._time * 3.1) * 1.2;
    const idle2 = isMoving ? 0 : Math.sin(this._time * 3.1 + 1.1) * 1.2;

    // Happy hop upon arriving at a stop!
    let arriveJump = 0;
    let isHappy = false;
    if (this.arriveBounce > 0) {
      const p = 1 - this.arriveBounce / 0.42;
      arriveJump = -Math.sin(p * Math.PI) * 11;
      isHappy = p < 0.85;
    }

    // During romantic kiss scene, partners step close together and kiss!
    let kissBlend = 0;
    if (this.kissTimer > 0) {
      const elapsed = this.kissDuration - this.kissTimer;
      if (elapsed < 0.7) kissBlend = elapsed / 0.7;
      else if (elapsed < 3.6) kissBlend = 1;
      else kissBlend = Math.max(0, (this.kissDuration - elapsed) / 1.0);
    }

    // Portal jump when entering/exiting a month
    let jumpY = 0;
    let scale = 1;
    if (this.portalState) {
      const p = Math.min(1, this.portalState.t / this.portalState.duration);
      if (this.portalState.mode === 'dive') {
        jumpY = -Math.sin(p * Math.PI) * 16;
      } else {
        jumpY = -Math.sin(p * Math.PI) * 24;
        scale = 0.75 + 0.25 * (1 - Math.pow(1 - p, 3));
      }
    }

    const sep = lerp(16, 8.2, kissBlend);
    const isKissing = kissBlend > 0.65;

    // When walking along bends in the road, follow the actual road polyline!
    let p1x = x - sep;
    let p1y = y + jumpY + arriveJump + idle1;
    let p2x = x + sep;
    let p2y = y + jumpY + arriveJump + idle2;

    if (isMoving) {
      const trailOffset = isRunning ? 0.045 : 0.038;
      const frontPt = this._getPointOnRoad(this.pathProgress + trailOffset * 0.55 * this.walkDir);
      const backPt = this._getPointOnRoad(this.pathProgress - trailOffset * 0.55 * this.walkDir);
      if (this.walkDir >= 0) {
        p2x = frontPt.x;
        p2y = frontPt.y - 2 + bounce2;
        p1x = backPt.x;
        p1y = backPt.y + 2 + bounce1;
      } else {
        p1x = frontPt.x;
        p1y = frontPt.y - 2 + bounce1;
        p2x = backPt.x;
        p2y = backPt.y + 2 + bounce2;
      }
    }

    const dir = isMoving ? this.walkDir : 0;
    const tilt = isMoving ? this.walkDir * (isRunning ? 0.095 : 0.045) : 0;
    const blink1 = ((this._time + 0.4) % 3.8) > 3.66;
    const blink2 = ((this._time + 2.1) % 4.1) > 3.96;

    ctx.save();
    if (scale !== 1) {
      ctx.translate(x, y + jumpY);
      ctx.scale(scale, scale);
      ctx.translate(-x, -(y + jumpY));
    }

    const p1Cfg = this.config.couple.partner1;
    const p2Cfg = this.config.couple.partner2;
    const p1Opts = {
      step,
      isKissing,
      isHappy,
      isBlinking: blink1,
      isMoving,
      isRunning,
      dir,
      tilt,
      isGirl: false,
      scarfColor: p1Cfg.scarfColor || '#d9485f',
      scarfHighlight: p1Cfg.scarfHighlight || '#ff7b89',
    };
    const p2Opts = {
      step: -step,
      isKissing,
      isHappy,
      isBlinking: blink2,
      isMoving,
      isRunning,
      dir,
      tilt,
      isGirl: true,
      scarfColor: p2Cfg.scarfColor || '#f7a8b8',
      scarfHighlight: p2Cfg.scarfHighlight || '#ffd6e0',
    };

    // Draw couple's pet companion trotting happily along the road!
    if (this.config.pet && this.config.pet.enabled && this.config.pet.type !== 'none') {
      let petX = x - sep - 19;
      let petY = y + 5 + jumpY + arriveJump * 0.85;
      if (isMoving) {
        const petTrail = isRunning ? 0.115 : 0.095;
        const petPt = this._getPointOnRoad(this.pathProgress - petTrail * this.walkDir);
        const trotBounce = -Math.abs(Math.sin(this.walkPhase * 1.45 + 0.9)) * (isRunning ? 5.2 : 3.2);
        petX = petPt.x;
        petY = petPt.y + 4 + trotBounce;
      } else if (this.petJump > 0) {
        const jp = 1 - this.petJump / 0.48;
        petY -= Math.sin(jp * Math.PI) * 14;
      }
      this.lastPetPos.x = petX;
      this.lastPetPos.y = petY;
      this._drawPet(ctx, petX, petY, this.config.pet, isMoving, isRunning, isMoving ? this.walkDir : 1);
    }

    // Subtle held-hands bridge between the couple
    if (!this.portalState) {
      const hx1 = Math.round((p1x + p2x) * 0.5);
      const hy1 = Math.round((p1y + p2y) * 0.5 - 8);
      ctx.fillStyle = this.config.couple.partner1.skinColor;
      ctx.fillRect(hx1 - 2, hy1, 4, 3);
    }

    // Draw back-to-front by Y so depth is always natural on diagonal roads
    if (p1y <= p2y) {
      this._drawCharacter(ctx, p1x, p1y, this.config.couple.partner1, p1Opts);
      this._drawCharacter(ctx, p2x, p2y, this.config.couple.partner2, p2Opts);
    } else {
      this._drawCharacter(ctx, p2x, p2y, this.config.couple.partner2, p2Opts);
      this._drawCharacter(ctx, p1x, p1y, this.config.couple.partner1, p1Opts);
    }
    ctx.restore();

    if (this.portalState) return;

    if (isKissing) {
      const pulse = 1.65 + Math.sin(this._time * 7) * 0.2;
      const glow = ctx.createRadialGradient(x, y - 54, 3, x, y - 54, 30);
      glow.addColorStop(0, 'rgba(255, 93, 143, 0.7)');
      glow.addColorStop(1, 'rgba(255, 93, 143, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y - 54, 30, 0, Math.PI * 2);
      ctx.fill();
      this._drawPixelHeart(ctx, x, y - 56, pulse, '#ff4d79');
    } else if (!this.isWalking) {
      const heartCycle = (this._time * 0.7) % 2.4;
      if (heartCycle < 1.2) {
        const hy = y - 48 - heartCycle * 10;
        const alpha = Math.sin((heartCycle / 1.2) * Math.PI);
        ctx.fillStyle = `rgba(255, 102, 136, ${alpha})`;
        ctx.fillRect(x - 3, hy, 2, 2);
        ctx.fillRect(x + 1, hy, 2, 2);
        ctx.fillRect(x - 4, hy + 2, 8, 2);
        ctx.fillRect(x - 3, hy + 4, 6, 2);
        ctx.fillRect(x - 1, hy + 6, 2, 2);
      }
    }

    if (this.dialogueText && this.mode === 'map' && this.kissTimer <= 0) {
      this._drawDialogueBubble(ctx, x, y - 72, this.dialogueText);
    }
  }

  _drawCharacter(ctx, cx, cy, p, opts = {}) {
    const {
      step = 0,
      isKissing = false,
      isHappy = false,
      isBlinking = false,
      isMoving = false,
      isRunning = false,
      dir = 0,
      tilt = 0,
      isGirl = false,
      scarfColor = '#d9485f',
      scarfHighlight = '#ff7b89',
    } = opts;

    const x = Math.round(cx);
    const y = Math.round(cy);
    const outline = '#120f1c';
    const lookX = dir !== 0 ? dir * 1.4 : 0;
    const legSwing = Math.round(step * (isRunning ? 4.2 : 3.0));
    const armSwing = Math.round(step * (isRunning ? 3.5 : 2.2));
    const windWave = Math.sin(this._time * (isRunning ? 15 : 6.5) + (isGirl ? 1.2 : 0));

    // Soft layered ground shadow
    const shadowScale = isMoving ? (1 - Math.abs(step) * 0.12) : 1;
    ctx.fillStyle = 'rgba(14, 12, 26, 0.28)';
    ctx.beginPath();
    ctx.ellipse(x, y + 12, 11.5 * shadowScale, 4.2 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (tilt !== 0) {
      ctx.translate(x, y + 8);
      ctx.rotate(tilt);
      ctx.translate(-x, -(y + 8));
    }

    // === BACK HAIR LAYER (for long straight hair) ===
    if (p.hairStyle === 'straight-long') {
      const sway = isMoving ? -dir * 2.5 + windWave * 1.3 : windWave * 0.6;
      ctx.fillStyle = outline;
      ctx.fillRect(x - 11 + sway * 0.4, y - 35, 22, 27);
      ctx.fillRect(x - 10 + sway * 0.8, y - 10, 20, 6);
      ctx.fillStyle = p.hairColor;
      ctx.fillRect(x - 9.5 + sway * 0.4, y - 33.5, 19, 25);
      ctx.fillRect(x - 8.5 + sway * 0.8, y - 10, 17, 4.5);
      ctx.fillStyle = p.hairHighlight;
      ctx.fillRect(x - 7 + sway * 0.7, y - 11, 5, 2);
      ctx.fillRect(x + 2 + sway * 0.7, y - 11, 4, 2);
    }

    // === LEGS & SNEAKERS ===
    const liftL = Math.min(0, -Math.abs(Math.max(0, legSwing)));
    const liftR = Math.min(0, -Math.abs(Math.min(0, legSwing)));
    const offLX = isMoving ? Math.round(legSwing * 0.6) : 0;
    const offRX = isMoving ? Math.round(-legSwing * 0.6) : 0;

    // Left leg + sneaker
    ctx.fillStyle = outline;
    ctx.fillRect(x - 8 + offLX, y - 2 + liftL, 7, 13);
    ctx.fillStyle = p.pantsColor;
    ctx.fillRect(x - 6.5 + offLX, y - 1 + liftL, 4.5, 8);
    ctx.fillStyle = p.shoeColor;
    ctx.fillRect(x - 7 + offLX, y + 6 + liftL, 5.5, 4);
    ctx.fillStyle = '#eef2f9';
    ctx.fillRect(x - 7 + offLX, y + 9 + liftL, 5.5, 1.8);

    // Right leg + sneaker
    ctx.fillStyle = outline;
    ctx.fillRect(x + 1 + offRX, y - 2 + liftR, 7, 13);
    ctx.fillStyle = p.pantsColor;
    ctx.fillRect(x + 2 + offRX, y - 1 + liftR, 4.5, 8);
    ctx.fillStyle = p.shoeColor;
    ctx.fillRect(x + 1.5 + offRX, y + 6 + liftR, 5.5, 4);
    ctx.fillStyle = '#eef2f9';
    ctx.fillRect(x + 1.5 + offRX, y + 9 + liftR, 5.5, 1.8);

    // === TORSO / OUTFIT (pixel-rounded silhouette) ===
    ctx.fillStyle = outline;
    ctx.fillRect(x - 10, y - 17, 20, 16);
    ctx.fillRect(x - 9, y - 18.5, 18, 19);

    ctx.fillStyle = p.shirtColor;
    ctx.fillRect(x - 8.5, y - 17, 17, 16);
    ctx.fillStyle = p.shirtAccent || '#2e2d3d';
    ctx.fillRect(x - 8, y - 16.5, 16, 3);

    if (p.outfitStyle === 'alt-hoodie') {
      ctx.fillStyle = '#eceef4';
      ctx.fillRect(x - 7.5, y - 2.2, 15, 1.8);
      ctx.fillRect(x - 3, y - 17, 6, 2.2);
      ctx.fillStyle = p.shirtAccent || '#2c2c38';
      ctx.fillRect(x - 5.5, y - 8.5, 11, 5.5);
      ctx.fillStyle = '#dde3ee';
      ctx.fillRect(x - 3, y - 14.5, 1.3, 5);
      ctx.fillRect(x + 1.7, y - 14.5, 1.3, 5);
    } else {
      ctx.fillStyle = '#f6efe8';
      ctx.fillRect(x - 3.5, y - 16.5, 7, 13);
      ctx.fillStyle = '#f2c14e';
      ctx.fillRect(x - 5.2, y - 11, 1.8, 1.8);
      ctx.fillRect(x - 5.2, y - 7, 1.8, 1.8);
      ctx.fillRect(x + 3.4, y - 11, 1.8, 1.8);
      ctx.fillRect(x + 3.4, y - 7, 1.8, 1.8);
      ctx.fillStyle = p.shirtAccent || '#2d2a38';
      ctx.fillRect(x - 9, y - 3.5, 18, 2.5);
    }

    // === ARMS & LITTLE PIXEL HANDS ===
    ctx.fillStyle = outline;
    ctx.fillRect(x - 13, y - 16 + armSwing, 5, 12);
    ctx.fillStyle = p.shirtColor;
    ctx.fillRect(x - 12, y - 15 + armSwing, 3.2, 8.5);
    ctx.fillStyle = p.skinColor;
    ctx.fillRect(x - 12, y - 6.5 + armSwing, 3.2, 2.5);

    ctx.fillStyle = outline;
    ctx.fillRect(x + 8, y - 16 - armSwing, 5, 12);
    ctx.fillStyle = p.shirtColor;
    ctx.fillRect(x + 8.8, y - 15 - armSwing, 3.2, 8.5);
    ctx.fillStyle = p.skinColor;
    ctx.fillRect(x + 8.8, y - 6.5 - armSwing, 3.2, 2.5);

    // === COZY FLOWING PIXEL SCARF ===
    const tailDir = dir !== 0 ? -dir : (isGirl ? 1 : -1);
    const tailLen = isRunning ? 8 : isMoving ? 6 : 4;
    const tailWave = Math.round(windWave * (isRunning ? 2.2 : 1.0));
    ctx.fillStyle = outline;
    ctx.fillRect(x - 9, y - 19, 18, 5);
    ctx.fillStyle = scarfColor;
    ctx.fillRect(x - 8, y - 18, 16, 3.2);
    ctx.fillStyle = scarfHighlight;
    ctx.fillRect(x - 6, y - 18, 6, 1.5);
    const tailX = tailDir > 0 ? x + 5 : x - 5 - tailLen;
    ctx.fillStyle = outline;
    ctx.fillRect(tailX - 1, y - 17 + tailWave * 0.4, tailLen + 2, 5.5);
    ctx.fillStyle = scarfColor;
    ctx.fillRect(tailX, y - 16 + tailWave * 0.4, tailLen, 3.5);
    ctx.fillStyle = scarfHighlight;
    ctx.fillRect(tailX + (tailDir > 0 ? tailLen - 2 : 0), y - 16 + tailWave * 0.4, 2, 3.5);

    // === HEAD (chibi rounded pixel shape) ===
    ctx.fillStyle = outline;
    ctx.fillRect(x - 10.5, y - 28, 3, 5);
    ctx.fillRect(x + 7.5, y - 28, 3, 5);
    ctx.fillStyle = p.skinColor;
    ctx.fillRect(x - 9.5, y - 27, 2, 3);
    ctx.fillRect(x + 7.5, y - 27, 2, 3);

    ctx.fillStyle = outline;
    ctx.fillRect(x - 9, y - 35, 18, 17);
    ctx.fillRect(x - 8, y - 36, 16, 19);

    ctx.fillStyle = p.skinColor;
    ctx.fillRect(x - 7.5, y - 34.5, 15, 16);
    ctx.fillStyle = 'rgba(180, 105, 85, 0.16)';
    ctx.fillRect(x - 7, y - 20, 14, 1.5);

    // === EXPRESSIVE EYES, BLUSH & SMILE ===
    const exL = x - 5 + lookX;
    const exR = x + 2.5 + lookX;

    if (isKissing || isHappy || isBlinking) {
      ctx.fillStyle = '#181422';
      ctx.fillRect(exL, y - 26, 3.2, 1.5);
      ctx.fillRect(exR, y - 26, 3.2, 1.5);
      if (isHappy) {
        ctx.fillRect(exL + 0.8, y - 27, 1.6, 1);
        ctx.fillRect(exR + 0.8, y - 27, 1.6, 1);
      }
    } else {
      ctx.fillStyle = '#161321';
      ctx.fillRect(exL, y - 28, 2.8, 3.8);
      ctx.fillRect(exR, y - 28, 2.8, 3.8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(exL + 0.4, y - 27.6, 1.1, 1.1);
      ctx.fillRect(exR + 0.4, y - 27.6, 1.1, 1.1);
    }

    ctx.fillStyle = isKissing ? 'rgba(255, 92, 138, 0.78)' : 'rgba(244, 124, 148, 0.48)';
    ctx.fillRect(x - 7 + lookX * 0.5, y - 23.5, 3, 2);
    ctx.fillRect(x + 4 + lookX * 0.5, y - 23.5, 3, 2);

    if (!isKissing) {
      ctx.fillStyle = '#8c4b52';
      ctx.fillRect(x - 1.5 + lookX * 0.7, y - 22, 3, 1.2);
    }

    // === FRONT HAIR LAYER (detailed pixel art) ===
    const hairBounce = isMoving ? Math.round(Math.abs(step) * -1.1) : 0;
    if (p.hairStyle === 'curly-voluminous') {
      ctx.fillStyle = outline;
      const outPuffs = [
        [-11, -39, 8, 8], [-6, -44, 9, 10], [1, -44, 9, 10],
        [4, -39, 8, 8], [-12, -33, 5, 7], [7, -33, 5, 7], [-8, -38, 16, 8],
      ];
      for (const [ox, oy, pw, ph] of outPuffs) {
        ctx.fillRect(x + ox, y + oy + hairBounce, pw, ph);
      }
      ctx.fillStyle = p.hairColor;
      const puffs = [
        [-10, -38, 7, 7], [-5, -43, 8, 9], [1, -43, 8, 9],
        [4, -38, 7, 7], [-10.5, -32.5, 4, 6], [6.5, -32.5, 4, 6], [-7, -36.5, 14, 6.5],
      ];
      for (const [ox, oy, pw, ph] of puffs) {
        ctx.fillRect(x + ox, y + oy + hairBounce, pw, ph);
      }
      ctx.fillRect(x - 3 + lookX * 0.5, y - 33 + hairBounce, 5, 3);
      ctx.fillStyle = p.hairHighlight;
      ctx.fillRect(x - 6, y - 41 + hairBounce, 3, 2.5);
      ctx.fillRect(x + 1, y - 42 + hairBounce, 3.5, 2.5);
      ctx.fillRect(x - 8.5, y - 35 + hairBounce, 2, 2);
      ctx.fillRect(x + 6, y - 36 + hairBounce, 2, 2);
    } else if (p.hairStyle === 'straight-long') {
      ctx.fillStyle = outline;
      ctx.fillRect(x - 10.5, y - 38.5 + hairBounce, 21, 7.5);
      ctx.fillStyle = p.hairColor;
      ctx.fillRect(x - 9.5, y - 37.5 + hairBounce, 19, 6.5);
      ctx.fillRect(x - 9.5, y - 33 + hairBounce, 3, 18);
      ctx.fillRect(x + 6.5, y - 33 + hairBounce, 3, 18);
      ctx.fillRect(x - 6, y - 33 + hairBounce, 4, 2.5);
      ctx.fillRect(x + 2, y - 33 + hairBounce, 4, 2.5);
      ctx.fillStyle = p.hairHighlight;
      ctx.fillRect(x - 6.5, y - 36 + hairBounce, 5, 2);
      ctx.fillRect(x + 1, y - 36 + hairBounce, 4.5, 2);
      ctx.fillStyle = '#ff6b9d';
      ctx.fillRect(x + 4.5, y - 34 + hairBounce, 3.5, 2.2);
      ctx.fillStyle = '#ffd6e0';
      ctx.fillRect(x + 5.3, y - 33.7 + hairBounce, 1.5, 1.2);
    }

    ctx.restore();

    const nameShift = !isMoving ? (isGirl ? 3 : -3) : 0;
    ctx.font = '700 10px "Pixelify Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillText(p.shortName, x + nameShift + 1, y - 47);
    ctx.fillStyle = '#fff9eb';
    ctx.fillText(p.shortName, x + nameShift, y - 48);
  }

  _drawPet(ctx, px, py, pet, isMoving, isRunning, facing = 1) {
    const x = Math.round(px);
    const y = Math.round(py);
    const type = pet.type || 'corgi';
    const fur = pet.color || '#e89643';
    const acc = pet.accent || '#fff6e8';
    const out = '#14111d';
    const wag = Math.sin(this._time * (isMoving ? 22 : 12)) * 2.5;
    const paw = isMoving ? Math.round(Math.sin(this.walkPhase * 1.5) * 2.5) : 0;
    const bodyLen = type === 'dachshund' ? 16 : 12;

    // Ground shadow
    ctx.fillStyle = 'rgba(14, 12, 26, 0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y + 7, bodyLen * 0.65, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(x, y);
    if (facing < 0) ctx.scale(-1, 1);

    // Wagging tail (at back = negative X)
    const tx = -Math.round(bodyLen / 2) - 3;
    ctx.fillStyle = out;
    if (type === 'cat') {
      ctx.fillRect(tx - 2, -9 + Math.round(wag * 0.6), 4, 9);
      ctx.fillStyle = fur;
      ctx.fillRect(tx - 1, -8 + Math.round(wag * 0.6), 2.5, 7.5);
    } else if (type === 'spitz') {
      ctx.fillRect(tx - 1, -8 + Math.round(wag * 0.5), 6, 6);
      ctx.fillStyle = acc;
      ctx.fillRect(tx, -7 + Math.round(wag * 0.5), 4, 4);
    } else {
      // Cute stubby corgi / dachshund tail
      ctx.fillRect(tx - 1, -5 + Math.round(wag * 0.5), 4, 4);
      ctx.fillStyle = acc;
      ctx.fillRect(tx, -4 + Math.round(wag * 0.5), 2.5, 2.5);
    }

    // Little paws
    const hw = Math.round(bodyLen / 2);
    ctx.fillStyle = out;
    ctx.fillRect(-hw + 1 + paw, 2, 4, 5);
    ctx.fillRect(hw - 4 - paw, 2, 4, 5);
    ctx.fillStyle = acc;
    ctx.fillRect(-hw + 2 + paw, 3, 2.2, 3);
    ctx.fillRect(hw - 3 - paw, 3, 2.2, 3);

    // Body
    ctx.fillStyle = out;
    ctx.fillRect(-hw - 1, -6, bodyLen + 2, 9);
    ctx.fillStyle = fur;
    ctx.fillRect(-hw, -5, bodyLen, 7);
    // Cozy white chest/belly patch
    ctx.fillStyle = acc;
    ctx.fillRect(-hw + 2, -1, bodyLen - 2, 3);
    ctx.fillRect(hw - 3, -4, 3.5, 5.5);

    // Cute red/pink collar
    ctx.fillStyle = '#ff5c8a';
    ctx.fillRect(hw - 3, -5, 3, 2.5);

    // Head (at front = positive X)
    const hx = hw - 2;
    ctx.fillStyle = out;
    ctx.fillRect(hx - 2, -13, 11, 10);
    ctx.fillStyle = type === 'spitz' ? acc : fur;
    ctx.fillRect(hx - 1, -12, 9, 8);
    if (type === 'corgi') {
      ctx.fillStyle = acc;
      ctx.fillRect(hx + 3, -11, 2, 6);
      ctx.fillRect(hx + 2, -7, 5, 3);
    }

    // Breed ears
    ctx.fillStyle = out;
    if (type === 'dachshund') {
      // Adorable floppy ears
      ctx.fillRect(hx - 2, -12, 4, 7);
      ctx.fillStyle = fur;
      ctx.fillRect(hx - 1, -11, 2.5, 5.5);
    } else {
      // Perky pointy ears (corgi / cat / spitz)
      ctx.fillRect(hx - 1, -17, 4, 5);
      ctx.fillRect(hx + 4, -17, 4, 5);
      ctx.fillStyle = fur;
      ctx.fillRect(hx, -16, 2.2, 3.5);
      ctx.fillRect(hx + 5, -16, 2.2, 3.5);
      ctx.fillStyle = '#ff9ebb';
      ctx.fillRect(hx + 0.5, -15, 1.3, 2);
      ctx.fillRect(hx + 5.5, -15, 1.3, 2);
    }

    // Sparkle eye, blush & little nose
    const petBlink = ((this._time + 1.3) % 4.3) > 4.16;
    ctx.fillStyle = '#14111d';
    if (petBlink || this.petJump > 0) {
      ctx.fillRect(hx + 3, -9, 2.5, 1.2);
    } else {
      ctx.fillRect(hx + 3.5, -10, 2.2, 2.6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(hx + 3.8, -9.8, 0.9, 0.9);
    }
    // Little snoot / nose
    ctx.fillStyle = '#14111d';
    ctx.fillRect(hx + 7.2, -8.5, 2, 1.8);
    // Rosy cheek
    ctx.fillStyle = 'rgba(255, 108, 148, 0.55)';
    ctx.fillRect(hx + 2, -7.5, 2.2, 1.5);

    ctx.restore();

    if (pet.name && !isMoving) {
      ctx.font = '700 8.5px "Pixelify Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillText(pet.name, x + 1, y - 19);
      ctx.fillStyle = '#ffe9b8';
      ctx.fillText(pet.name, x, y - 20);
    }
  }

  _drawDialogueBubble(ctx, x, y, text) {
    ctx.save();
    ctx.font = '600 12px "Pixelify Sans", sans-serif';
    const padX = 12;
    const tw = Math.min(235, ctx.measureText(text).width + padX * 2);
    const bx = Math.round(x - tw / 2);
    const by = Math.round(y - 26);

    ctx.fillStyle = '#fdf4dc';
    ctx.strokeStyle = '#241a24';
    ctx.lineWidth = 2.5;
    ctx.fillRect(bx, by, tw, 28);
    ctx.strokeRect(bx, by, tw, 28);

    ctx.beginPath();
    ctx.moveTo(x - 5, by + 28);
    ctx.lineTo(x + 5, by + 28);
    ctx.lineTo(x, by + 35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#241a24';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, by + 18, tw - 10);
    ctx.restore();
  }

  _drawParticles(ctx, type) {
    const w = this.viewW;
    const h = this.viewH;
    for (const p of this.particles) {
      const px = p.x * w + Math.sin(this._time * 1.4 + p.phase) * 16;
      const py = p.y * h;
      if (type === 'snow' || type === 'snow-light') {
        ctx.fillStyle = type === 'snow' ? 'rgba(255,252,245,0.88)' : 'rgba(255,250,240,0.48)';
        ctx.fillRect(px, py, p.size, p.size);
      } else if (type === 'petals') {
        ctx.fillStyle = 'rgba(255, 194, 214, 0.88)';
        ctx.fillRect(px, py, p.size + 1, p.size);
      } else if (type === 'leaves') {
        ctx.fillStyle = p.size % 2 === 0 ? '#e67e22' : '#f3b749';
        ctx.fillRect(px, py, p.size + 2, p.size);
      } else if (type === 'fireflies') {
        const a = 0.25 + 0.65 * Math.abs(Math.sin(this._time * 2.2 + p.phase));
        ctx.fillStyle = `rgba(255, 232, 138, ${a})`;
        ctx.fillRect(px, py, p.size + 1, p.size + 1);
      }
    }
  }
}
