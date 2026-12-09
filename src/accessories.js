(function (global) {
  'use strict';

  const JellyGame = (global.JellyGame = global.JellyGame || {});

  const NONE_ACCESSORY = Object.freeze({
    id: 'none',
    name: 'Sade Jel',
    slot: 'none',
    unlockType: 'free',
    cost: 0
  });

  // Balanced arcade progression across Head (8), Face/Eyewear (7), and Back/Aura (3)
  const ACCESSORIES = Object.freeze([
    // --- HEAD / HATS (6 Drop Shop + 2 Skill Milestones) ---
    { id: 'leaf', name: 'Minik Filiz', slot: 'head', unlockType: 'drops', cost: 15 },
    { id: 'headband', name: 'Ninja Bandı', slot: 'head', unlockType: 'drops', cost: 35 },
    { id: 'cap', name: 'Sokak Şapkası', slot: 'head', unlockType: 'drops', cost: 60 },
    { id: 'beanie', name: 'Pervane Şapka', slot: 'head', unlockType: 'drops', cost: 95 },
    { id: 'wizard', name: 'Büyücü Şapkası', slot: 'head', unlockType: 'drops', cost: 140 },
    { id: 'crown', name: 'Altın Taç', slot: 'head', unlockType: 'drops', cost: 220 },
    {
      id: 'halo',
      name: 'Yıldız Halesi',
      slot: 'head',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'bestClassic', target: 50, bonusDrops: 15 })
    },
    {
      id: 'horns',
      name: 'Cehennem Boynuzu',
      slot: 'head',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'bestRising', target: 60, bonusDrops: 20 })
    },
    {
      id: 'slimeCrown',
      name: 'Slime Tacı',
      slot: 'head',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'bossesDefeated', target: 1, bonusDrops: 35 })
    },
    {
      id: 'pharaoh',
      name: 'Firavun Başlığı',
      slot: 'head',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'bestClassic', target: 500, bonusDrops: 50 })
    },

    // --- FACE / EYEWEAR (6 Drop Shop + 1 Skill Milestone) ---
    { id: 'glasses', name: 'Havalı Gözlük', slot: 'face', unlockType: 'drops', cost: 20 },
    { id: 'roundglasses', name: 'Bilgin Gözlüğü', slot: 'face', unlockType: 'drops', cost: 45 },
    { id: 'heartglasses', name: 'Kalp Gözlük', slot: 'face', unlockType: 'drops', cost: 75 },
    { id: 'shades', name: 'Üçgen Gözlük', slot: 'face', unlockType: 'drops', cost: 115 },
    { id: 'goggles', name: 'Kaşif Gözlüğü', slot: 'face', unlockType: 'drops', cost: 165 },
    { id: 'monocle', name: 'Altın Monokl', slot: 'face', unlockType: 'drops', cost: 210 },
    {
      id: 'visor',
      name: 'Siber Vizör',
      slot: 'face',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'bestTempo', target: 5, bonusDrops: 18 })
    },
    { id: 'catEye', name: 'Kedi Gözlüğü', slot: 'face', unlockType: 'drops', cost: 130 },
    { id: 'pixelShades', name: 'Piksel Gözlük', slot: 'face', unlockType: 'drops', cost: 150 },
    { id: 'aviator', name: 'Pilot Gözlüğü', slot: 'face', unlockType: 'drops', cost: 190 },
    { id: 'cyberGoggles', name: 'Neon Siber', slot: 'face', unlockType: 'drops', cost: 240 },
    { id: 'fireShades', name: 'Alev Gözlüğü', slot: 'face', unlockType: 'drops', cost: 280 },
    {
      id: 'starShades',
      name: 'Yıldız Gözlük',
      slot: 'face',
      unlockType: 'calendar',
      calendarDay: 7,
      cost: 0
    },

    // --- BACK / WINGS (Drop Shop + Milestones + Calendar Rewards) ---
    { id: 'cape', name: 'Kahraman Pelerini', slot: 'back', unlockType: 'drops', cost: 180 },
    { id: 'butterflyWings', name: 'Kelebek Kanatları', slot: 'back', unlockType: 'drops', cost: 220 },
    { id: 'starBooster', name: 'Yıldız Roketi', slot: 'back', unlockType: 'drops', cost: 260 },
    { id: 'katana', name: 'Çift Katana', slot: 'back', unlockType: 'drops', cost: 290 },
    { id: 'dragonWings', name: 'Ejder Kanatları', slot: 'back', unlockType: 'drops', cost: 320 },
    {
      id: 'jetpack',
      name: 'Sırt Roketi',
      slot: 'back',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'totalCloseCalls', target: 8, bonusDrops: 25 })
    },
    {
      id: 'wings',
      name: 'Kozmik Kanatlar',
      slot: 'back',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'bestClassic', target: 120, bonusDrops: 30 })
    },
    {
      id: 'seraphWings',
      name: 'İlahi Kanatlar',
      slot: 'back',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'bossesDefeated', target: 5, bonusDrops: 80 })
    },
    {
      id: 'crystalWings',
      name: 'Kristal Kanatlar',
      slot: 'back',
      unlockType: 'calendar',
      calendarDay: 14,
      cost: 0
    },
    {
      id: 'shadowCape',
      name: 'Gölge Pelerini',
      slot: 'back',
      unlockType: 'calendar',
      calendarDay: 28,
      cost: 0
    },

    // --- BODY SKINS (Sport Milestones + Drop Shop + Calendar Epic/Legendary Skins!) ---
    {
      id: 'soccer',
      name: 'Futbol Topu',
      slot: 'skin',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'bestClassic', target: 750, bonusDrops: 60 })
    },
    {
      id: 'basketball',
      name: 'Basketbol Topu',
      slot: 'skin',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'bestClassic', target: 1250, bonusDrops: 80 })
    },
    {
      id: 'tennis',
      name: 'Tenis Topu',
      slot: 'skin',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'bestClassic', target: 1500, bonusDrops: 100 })
    },
    {
      id: 'eightBall',
      name: 'Bilardo 8 Topu',
      slot: 'skin',
      unlockType: 'milestone',
      cost: 0,
      milestone: Object.freeze({ stat: 'bestClassic', target: 2000, bonusDrops: 125 })
    },
    { id: 'watermelon', name: 'Karpuz Jel', slot: 'skin', unlockType: 'drops', cost: 280 },
    { id: 'iceCrystal', name: 'Buz Kristali', slot: 'skin', unlockType: 'drops', cost: 350 },
    { id: 'galaxy', name: 'Galaksi Gövde', slot: 'skin', unlockType: 'drops', cost: 450 },
    { id: 'goldIngot', name: 'Saf Altın', slot: 'skin', unlockType: 'drops', cost: 600 },
    {
      id: 'magmaCore',
      name: 'Magma Çekirdek',
      slot: 'skin',
      unlockType: 'calendar',
      calendarDay: 21,
      cost: 0
    },
    {
      id: 'prismatic',
      name: 'Prizmatik Gövde',
      slot: 'skin',
      unlockType: 'calendar',
      calendarDay: 30,
      cost: 0
    }
  ]);

  const SKIN_PALETTES = Object.freeze({
    soccer: Object.freeze({
      light: '#ffffff',
      primary: '#f4f6fa',
      secondary: '#c2cde0',
      rim: '#1d1738',
      glow: 'rgba(255, 255, 255, 0.45)'
    }),
    basketball: Object.freeze({
      light: '#ffc366',
      primary: '#ff7a1a',
      secondary: '#c44208',
      rim: '#1b1136',
      glow: 'rgba(255, 136, 42, 0.48)'
    }),
    tennis: Object.freeze({
      light: '#f5ff8f',
      primary: '#d4f528',
      secondary: '#8aba0c',
      rim: '#1b1136',
      glow: 'rgba(212, 245, 40, 0.5)'
    }),
    eightBall: Object.freeze({
      light: '#645896',
      primary: '#231c3d',
      secondary: '#110d24',
      rim: '#fff8eb',
      glow: 'rgba(156, 138, 255, 0.52)'
    }),
    watermelon: Object.freeze({
      light: '#ff9aa8',
      primary: '#ff4f6d',
      secondary: '#d9274a',
      rim: '#1fa855',
      glow: 'rgba(255, 79, 109, 0.45)'
    }),
    iceCrystal: Object.freeze({
      light: '#e6fbff',
      primary: '#7ce8ff',
      secondary: '#38bdf8',
      rim: '#0e7490',
      glow: 'rgba(124, 232, 255, 0.58)'
    }),
    galaxy: Object.freeze({
      light: '#818cf8',
      primary: '#22154d',
      secondary: '#12082e',
      rim: '#c084fc',
      glow: 'rgba(192, 132, 252, 0.56)'
    }),
    goldIngot: Object.freeze({
      light: '#fff8b8',
      primary: '#ffd43b',
      secondary: '#e69500',
      rim: '#945600',
      glow: 'rgba(255, 212, 59, 0.62)'
    }),
    magmaCore: Object.freeze({
      light: '#ff9f43',
      primary: '#2d141c',
      secondary: '#1a0a10',
      rim: '#ff5e3a',
      glow: 'rgba(255, 94, 58, 0.6)'
    }),
    prismatic: Object.freeze({
      light: '#ffffff',
      primary: '#ff6bd6',
      secondary: '#48dbfb',
      rim: '#ffe875',
      glow: 'rgba(255, 224, 110, 0.62)'
    })
  });

  function hslToHex(h, s, l) {
    const hn = ((h % 360) + 360) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (hn < 60) { r = c; g = x; }
    else if (hn < 120) { r = x; g = c; }
    else if (hn < 180) { g = c; b = x; }
    else if (hn < 240) { g = x; b = c; }
    else if (hn < 300) { r = x; b = c; }
    else { r = c; b = x; }
    const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function getPrismaticPalette(timeSec) {
    const t = typeof timeSec === 'number' ? timeSec : Date.now() * 0.001;
    const hue = (t * 72) % 360;
    return {
      light: hslToHex(hue + 24, 0.96, 0.84),
      primary: hslToHex(hue, 0.92, 0.62),
      secondary: hslToHex(hue + 48, 0.88, 0.46),
      rim: hslToHex(hue + 140, 0.95, 0.68),
      glow: `hsla(${Math.round(hue)}, 95%, 65%, 0.58)`
    };
  }

  const BY_ID = Object.create(null);
  for (let i = 0; i < ACCESSORIES.length; i++) {
    BY_ID[ACCESSORIES[i].id] = ACCESSORIES[i];
  }

  const BY_SLOT = Object.freeze({
    head: Object.freeze(ACCESSORIES.filter((a) => a.slot === 'head')),
    face: Object.freeze(ACCESSORIES.filter((a) => a.slot === 'face')),
    back: Object.freeze(ACCESSORIES.filter((a) => a.slot === 'back')),
    skin: Object.freeze(ACCESSORIES.filter((a) => a.slot === 'skin'))
  });

  const SHOP_ACCESSORIES = Object.freeze(
    ACCESSORIES.filter((a) => a.unlockType === 'drops')
  );
  const MILESTONE_ACCESSORIES = Object.freeze(
    ACCESSORIES.filter((a) => a.unlockType === 'milestone')
  );

  function clamp(val, min, max) {
    return val < min ? min : val > max ? max : val;
  }

  function getById(id) {
    return BY_ID[id] || NONE_ACCESSORY;
  }

  /**
   * Parses string ("crown+glasses+wings+soccer", "crown") or object into clean { head, face, back, skin } slots.
   */
  function normalizeSlots(raw) {
    const slots = { head: 'none', face: 'none', back: 'none', skin: 'none' };
    if (!raw || raw === 'none') return slots;

    if (typeof raw === 'object' && !Array.isArray(raw)) {
      for (const slotName of ['head', 'face', 'back', 'skin']) {
        const item = getById(raw[slotName]);
        if (item.id !== 'none' && item.slot === slotName) {
          slots[slotName] = item.id;
        }
      }
      return slots;
    }

    if (typeof raw === 'string') {
      const parts = raw.split('+');
      for (let i = 0; i < parts.length; i++) {
        const item = getById(parts[i].trim());
        if (
          item.id !== 'none' &&
          (item.slot === 'head' || item.slot === 'face' || item.slot === 'back' || item.slot === 'skin')
        ) {
          slots[item.slot] = item.id;
        }
      }
    }
    return slots;
  }

  /**
   * Serializes { head, face, back, skin } into canonical string (compatible with leaderboard DB).
   */
  function serializeSlots(slotsInput) {
    const slots = normalizeSlots(slotsInput);
    const active = [];
    if (slots.head !== 'none') active.push(slots.head);
    if (slots.face !== 'none') active.push(slots.face);
    if (slots.back !== 'none') active.push(slots.back);
    if (slots.skin !== 'none') active.push(slots.skin);
    return active.length > 0 ? active.join('+') : 'none';
  }

  function getActiveSkin(spec) {
    const slots = normalizeSlots(spec);
    return slots.skin !== 'none' ? slots.skin : null;
  }

  function getSkinPalette(skinId) {
    if (skinId === 'prismatic') return getPrismaticPalette();
    return (skinId && SKIN_PALETTES[skinId]) || null;
  }

  function getMilestoneCurrent(acc, stats = {}) {
    if (!acc || !acc.milestone) return 0;
    const key = acc.milestone.stat;
    if (key === 'bestClassic') return Math.max(0, stats.bestMeters || 0);
    if (key === 'bestRising') return Math.max(0, stats.bestRisingMeters || 0);
    if (key === 'bestTempo') return Math.max(1, stats.bestTempo || 1);
    if (key === 'totalCloseCalls') return Math.max(0, stats.totalCloseCalls || 0);
    if (key === 'bossesDefeated') return Math.max(0, stats.bossesDefeated || 0);
    return 0;
  }

  function getMilestoneProgress(acc, stats = {}) {
    if (!acc || !acc.milestone) {
      return { current: 1, target: 1, ratio: 1, met: true };
    }
    const target = acc.milestone.target;
    const current = getMilestoneCurrent(acc, stats);
    const ratio = clamp(current / target, 0, 1);
    return {
      current,
      target,
      ratio,
      met: current >= target
    };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }
  }

  function drawStar(ctx, cx, cy, outerR, innerR) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 - Math.PI / 2;
      const rad = i % 2 === 0 ? outerR : innerR;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function drawSingleAccessory(ctx, id, r, lookX, lookY, time, speedRatio) {
    if (!id || id === 'none') return;

    const eyeOffsetX = clamp(lookX * 3.8, -4.5, 4.5);
    const eyeOffsetY = clamp(lookY * 3.4, -4.0, 4.0);

    ctx.save();

    // ==================== BACK SLOT ====================
    if (id === 'cape') {
      const sway = Math.sin(time * (4.2 + speedRatio * 9)) * (2.2 + speedRatio * 4.2);
      const trailX = clamp(-lookX * 5, -5, 5);
      const cGrad = ctx.createLinearGradient(0, -4, 0, r + 14);
      cGrad.addColorStop(0, '#ff4757');
      cGrad.addColorStop(1, '#9b1126');

      ctx.fillStyle = cGrad;
      ctx.strokeStyle = '#1b1136';
      ctx.lineWidth = 2.0;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, -3);
      ctx.quadraticCurveTo(-r * 1.18 + sway * 0.5, r * 0.65, -r * 1.05 + trailX + sway, r + 11);
      ctx.quadraticCurveTo(trailX, r + 15, r * 1.05 + trailX - sway * 0.6, r + 11);
      ctx.quadraticCurveTo(r * 1.18 - sway * 0.5, r * 0.65, r * 0.72, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden shoulder clasps
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(-r * 0.7, -2.5, 2.4, 0, Math.PI * 2);
      ctx.arc(r * 0.7, -2.5, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'jetpack') {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * (r * 0.94), 1);

        // Twin metallic thruster pods
        const pGrad = ctx.createLinearGradient(-3, -9, 4, 8);
        pGrad.addColorStop(0, '#dbeafe');
        pGrad.addColorStop(0.5, '#64748b');
        pGrad.addColorStop(1, '#334155');
        ctx.fillStyle = pGrad;
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        roundRectPath(ctx, -3.5, -8, 7, 15, 3);
        ctx.fill();
        ctx.stroke();

        // Racing crimson stripe
        ctx.fillStyle = '#ff4757';
        ctx.fillRect(-2.5, -3, 5, 3);

        // Pulsing thruster flame below nozzle
        const flameLen = 6 + speedRatio * 7 + Math.sin(time * 24 + side) * 2.2;
        ctx.fillStyle = '#ff9f43';
        ctx.beginPath();
        ctx.moveTo(-2.6, 7);
        ctx.lineTo(0, 7 + flameLen);
        ctx.lineTo(2.6, 7);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#74f2ff';
        ctx.beginPath();
        ctx.moveTo(-1.3, 7);
        ctx.lineTo(0, 7 + flameLen * 0.55);
        ctx.lineTo(1.3, 7);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
      }
    } else if (id === 'wings') {
      const flap = Math.sin(time * (4.2 + speedRatio * 14)) * (0.12 + speedRatio * 0.34);

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * (r * 0.88), -2);
        ctx.scale(side, 1);
        ctx.rotate(-0.2 + flap);

        const wGrad = ctx.createLinearGradient(0, 0, 15, -10);
        wGrad.addColorStop(0, '#74f2ff');
        wGrad.addColorStop(0.55, '#a985ff');
        wGrad.addColorStop(1, '#f4a2ff');

        ctx.fillStyle = wGrad;
        ctx.strokeStyle = '#241b4e';
        ctx.lineWidth = 1.4;
        ctx.lineJoin = 'round';

        ctx.beginPath();
        ctx.moveTo(-1, -1);
        ctx.quadraticCurveTo(9, -12, 16, -10);
        ctx.quadraticCurveTo(14, -2, 8, 2);
        ctx.quadraticCurveTo(11, 5, 5, 7);
        ctx.quadraticCurveTo(2, 6, -1, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(2, -1);
        ctx.quadraticCurveTo(8, -6, 12.5, -7);
        ctx.stroke();
        ctx.restore();
      }
    } else if (id === 'seraphWings') {
      // Multi-tiered radiant white & gold Seraphim Wings (Boss Slayer 5x reward)
      const flap = Math.sin(time * (4.6 + speedRatio * 14)) * (0.14 + speedRatio * 0.34);

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * (r * 0.85), -2);
        ctx.scale(side, 1);
        ctx.rotate(-0.24 + flap);

        // Soft golden heavenly aura behind wing
        ctx.fillStyle = 'rgba(255, 232, 138, 0.32)';
        ctx.beginPath();
        ctx.ellipse(9, -3, 12, 8, -0.35, 0, Math.PI * 2);
        ctx.fill();

        // Main pearl-white feathered wing silhouette with crisp comic ink outline
        const swg = ctx.createLinearGradient(0, -13, 18, 9);
        swg.addColorStop(0, '#ffffff');
        swg.addColorStop(0.55, '#fff6d4');
        swg.addColorStop(1, '#ffd147');
        ctx.fillStyle = swg;
        ctx.strokeStyle = '#1b1136';
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-1, -1.5);
        ctx.quadraticCurveTo(9, -15.5, 19, -12.5);
        ctx.quadraticCurveTo(17, -6.5, 12.5, -4);
        ctx.quadraticCurveTo(17, -2.5, 14, 1.5);
        ctx.quadraticCurveTo(11, 2.5, 8.5, 3);
        ctx.quadraticCurveTo(11, 6.5, 5.5, 8);
        ctx.quadraticCurveTo(1.5, 7, -1, 3.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Golden filigree trim along upper wing crest
        ctx.strokeStyle = '#ffbe2e';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(1, -2);
        ctx.quadraticCurveTo(9, -10.5, 16, -10);
        ctx.stroke();

        ctx.restore();
      }

    } else if (id === 'crystalWings') {
      const flap = Math.sin(time * 5.2) * 0.14;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.translate(r * 0.68, -2);
        ctx.rotate(-0.18 + flap);

        const grad = ctx.createLinearGradient(0, -16, 20, 12);
        grad.addColorStop(0, '#e6fcff');
        grad.addColorStop(0.5, '#67e8f9');
        grad.addColorStop(1, '#818cf8');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#1b1136';
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.lineTo(14, -17);
        ctx.lineTo(22, -7);
        ctx.lineTo(13, -1);
        ctx.lineTo(19, 6);
        ctx.lineTo(9, 12);
        ctx.lineTo(0, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(2, -1);
        ctx.lineTo(14, -12);
        ctx.moveTo(3, 2);
        ctx.lineTo(15, 5);
        ctx.stroke();
        ctx.restore();
      }

    } else if (id === 'shadowCape') {
      const flutter = Math.sin(time * 7.2) * 2.4;
      ctx.save();
      ctx.translate(0, r * 0.15);
      const grad = ctx.createLinearGradient(0, -2, 0, r * 1.45);
      grad.addColorStop(0, '#3b1d6a');
      grad.addColorStop(0.55, '#1d0d3a');
      grad.addColorStop(1, '#0b0518');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, 0);
      ctx.quadraticCurveTo(-r * 1.05, r * 0.8, -r * 0.84 + flutter, r * 1.42);
      ctx.lineTo(-r * 0.35 + flutter * 0.7, r * 1.18);
      ctx.lineTo(0 + flutter * 0.5, r * 1.48);
      ctx.lineTo(r * 0.35 + flutter * 0.7, r * 1.18);
      ctx.lineTo(r * 0.84 + flutter, r * 1.42);
      ctx.quadraticCurveTo(r * 1.05, r * 0.8, r * 0.72, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tiny mystic stars on cloak
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(-4 + flutter * 0.3, r * 0.68, 1.4, 0, Math.PI * 2);
      ctx.arc(5 + flutter * 0.4, r * 0.92, 1.1, 0, Math.PI * 2);
      ctx.arc(1 + flutter * 0.3, r * 0.45, 1.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

    } else if (id === 'dragonWings') {
      const flap = Math.sin(time * 6.4) * 0.16;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.translate(r * 0.65, -2);
        ctx.rotate(-0.15 + flap);
        const grad = ctx.createLinearGradient(0, -16, 22, 10);
        grad.addColorStop(0, '#ff4757');
        grad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#1b1136';
        ctx.lineWidth = 1.7;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(0, -1);
        ctx.lineTo(13, -18);
        ctx.lineTo(23, -10);
        ctx.quadraticCurveTo(17, -2, 20, 4);
        ctx.quadraticCurveTo(13, 3, 12, 10);
        ctx.quadraticCurveTo(6, 6, 0, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Wing bone ridge
        ctx.strokeStyle = '#ff9f43';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(1, -1);
        ctx.lineTo(13, -16);
        ctx.lineTo(21, -10);
        ctx.stroke();
        ctx.restore();
      }

    } else if (id === 'starBooster') {
      ctx.save();
      for (const side of [-1, 1]) {
        const bx = side * (r * 0.72);
        ctx.fillStyle = '#312e81';
        ctx.strokeStyle = '#1b1136';
        ctx.lineWidth = 1.5;
        roundRectPath(ctx, bx - 4.2, -5, 8.4, 15, 4);
        ctx.fill();
        ctx.stroke();

        // Golden star emblem
        ctx.fillStyle = '#ffd147';
        drawStar(ctx, bx, 1, 3.2, 1.5);

        // Glowing cyan-gold thruster flame
        const flameH = 6 + Math.sin(time * 22 + side) * 2.5 + speedRatio * 6;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(bx - 3, 10);
        ctx.lineTo(bx, 10 + flameH);
        ctx.lineTo(bx + 3, 10);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#fff5bd';
        ctx.beginPath();
        ctx.moveTo(bx - 1.6, 10);
        ctx.lineTo(bx, 10 + flameH * 0.62);
        ctx.lineTo(bx + 1.6, 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

    } else if (id === 'katana') {
      ctx.save();
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side * 0.56);
        // Steel blade sticking out below
        ctx.fillStyle = '#e2e8f0';
        ctx.strokeStyle = '#1b1136';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-2, -r * 1.1);
        ctx.lineTo(2, -r * 1.1);
        ctx.lineTo(1.6, r * 1.18);
        ctx.lineTo(0, r * 1.38);
        ctx.lineTo(-1.6, r * 1.18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Wrapped hilt sticking out above shoulder
        ctx.fillStyle = side < 0 ? '#ef4444' : '#3b82f6';
        roundRectPath(ctx, -2.2, -r * 1.58, 4.4, 9.5, 1.5);
        ctx.fill();
        ctx.stroke();

        // Gold tsuba guard
        ctx.fillStyle = '#ffd147';
        roundRectPath(ctx, -4.4, -r * 1.16, 8.8, 2.8, 1.2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

    } else if (id === 'butterflyWings') {
      const flap = Math.sin(time * 8.5) * 0.2;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.translate(r * 0.62, -1);
        ctx.rotate(-0.1 + flap);

        const grad = ctx.createLinearGradient(0, -16, 20, 14);
        grad.addColorStop(0, '#38bdf8');
        grad.addColorStop(0.55, '#c084fc');
        grad.addColorStop(1, '#f472b6');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#1b1136';
        ctx.lineWidth = 1.6;
        // Upper wing lobe
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.bezierCurveTo(10, -22, 26, -14, 18, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Lower wing lobe
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.bezierCurveTo(18, 0, 19, 15, 5, 13);
        ctx.quadraticCurveTo(1, 9, 0, 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // White shimmer spots
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(13, -8, 2.2, 0, Math.PI * 2);
        ctx.arc(10, 6.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

    // ==================== FACE / EYEWEAR SLOT ====================
    } else if (id === 'glasses') {
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.5);

      ctx.fillStyle = '#141923';
      ctx.strokeStyle = '#2d3748';
      ctx.lineWidth = 1.4;

      roundRectPath(ctx, -11.5, -3.8, 9.5, 7, 2.2);
      ctx.fill();
      ctx.stroke();

      roundRectPath(ctx, 2, -3.8, 9.5, 7, 2.2);
      ctx.fill();
      ctx.stroke();

      ctx.fillRect(-2.5, -2.5, 5, 2.2);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-9.5, -1.8);
      ctx.lineTo(-6.5, 1.4);
      ctx.moveTo(4, -1.8);
      ctx.lineTo(7, 1.4);
      ctx.stroke();
    } else if (id === 'roundglasses') {
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.2);

      for (const side of [-1, 1]) {
        ctx.fillStyle = 'rgba(116, 242, 255, 0.28)';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(side * 5.6, 0.4, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(side * 5.6 - 1.5, -1.1, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Thin arched bridge
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0.4, 1.4, Math.PI, 0);
      ctx.stroke();
    } else if (id === 'heartglasses') {
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.3);

      // Gold bridge
      ctx.strokeStyle = '#ffeaa7';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2, -1);
      ctx.lineTo(2, -1);
      ctx.stroke();

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 5.8, 0.3);
        ctx.fillStyle = '#ff6b9d';
        ctx.strokeStyle = '#9e1946';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, 4.3);
        ctx.bezierCurveTo(-5.5, 1, -5.5, -4, -2.4, -4);
        ctx.bezierCurveTo(-0.8, -4, 0, -2.5, 0, -1.8);
        ctx.bezierCurveTo(0, -2.5, 0.8, -4, 2.4, -4);
        ctx.bezierCurveTo(5.5, -4, 5.5, 1, 0, 4.3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.beginPath();
        ctx.arc(-2.1, -1.8, 1.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (id === 'shades') {
      // Bold swept angular triangle arcade shades
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.8);

      const sGrad = ctx.createLinearGradient(-13, -5, 13, 4);
      sGrad.addColorStop(0, '#ff4757');
      sGrad.addColorStop(0.5, '#ff9f43');
      sGrad.addColorStop(1, '#ffd32a');
      ctx.fillStyle = sGrad;
      ctx.strokeStyle = '#240b03';
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(-14.2, -5.2);
      ctx.lineTo(-1.2, -1.5);
      ctx.lineTo(0, -3.2);
      ctx.lineTo(1.2, -1.5);
      ctx.lineTo(14.2, -5.2);
      ctx.lineTo(9.5, 3.6);
      ctx.lineTo(1.8, 2.2);
      ctx.lineTo(0, 0.6);
      ctx.lineTo(-1.8, 2.2);
      ctx.lineTo(-9.5, 3.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-9.5, -2.8);
      ctx.lineTo(-5.8, 0.8);
      ctx.moveTo(4.2, -1.8);
      ctx.lineTo(7.4, 1.2);
      ctx.stroke();
    } else if (id === 'goggles') {
      // Explorer brass goggles with strap + glowing emerald glass lenses
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.5);

      ctx.strokeStyle = '#3d2817';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.92, -0.5);
      ctx.lineTo(r * 0.92, -0.5);
      ctx.stroke();

      for (const side of [-1, 1]) {
        ctx.fillStyle = '#09343a';
        ctx.strokeStyle = '#d49a3a';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(side * 5.7, 0.2, 4.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#48dbfb';
        ctx.beginPath();
        ctx.arc(side * 5.7, 0.2, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.beginPath();
        ctx.arc(side * 5.7 - 1.2, -1.1, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'monocle') {
      // Polished golden monocle over right eye with dangling chain
      ctx.translate(eyeOffsetX, eyeOffsetY);

      const mx = 5.4;
      const my = 0.2;
      ctx.fillStyle = 'rgba(130, 240, 255, 0.28)';
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(mx, my, 4.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(mx - 1.5, my - 1.4, 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Fine curved gold chain draping toward cheek
      const chainSway = Math.sin(time * 3.5) * 1.1;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([1.6, 1.6]);
      ctx.beginPath();
      ctx.moveTo(mx + 4.4, my + 1.5);
      ctx.quadraticCurveTo(mx + 6.5 + chainSway, my + 7.5, mx + 3.2 + chainSway, my + 12.5);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (id === 'visor') {
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.8);

      const vGrad = ctx.createLinearGradient(-13, -4, 13, 4);
      vGrad.addColorStop(0, '#09223a');
      vGrad.addColorStop(0.5, '#12466e');
      vGrad.addColorStop(1, '#1a1a46');

      ctx.fillStyle = vGrad;
      ctx.strokeStyle = '#48dbfb';
      ctx.lineWidth = 1.7;

      ctx.beginPath();
      ctx.moveTo(-13.2, -3.6);
      ctx.lineTo(13.2, -3.6);
      ctx.lineTo(11.6, 3.2);
      ctx.lineTo(3.2, 3.2);
      ctx.lineTo(0, 1.4);
      ctx.lineTo(-3.2, 3.2);
      ctx.lineTo(-11.6, 3.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const sweep = ((time * 1.4) % 2) - 1;
      const gx = sweep * 8.5;
      ctx.strokeStyle = 'rgba(130, 255, 232, 0.82)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(gx - 2.2, -2.2);
      ctx.lineTo(gx + 1.5, 1.8);
      ctx.stroke();

      ctx.fillStyle = '#ff6b9d';
      ctx.fillRect(-13.8, -1.6, 2, 3.2);
      ctx.fillRect(11.8, -1.6, 2, 3.2);

    } else if (id === 'starShades') {
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.5);
      // Gold bridge
      ctx.strokeStyle = '#ffd147';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-2.5, -0.5);
      ctx.lineTo(2.5, -0.5);
      ctx.stroke();

      for (const sx of [-6.8, 6.8]) {
        ctx.fillStyle = '#ff5e99';
        ctx.strokeStyle = '#ffd147';
        ctx.lineWidth = 1.6;
        drawStar(ctx, sx, 0, 6.4, 3.1);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.beginPath();
        ctx.arc(sx - 1.5, -1.5, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

    } else if (id === 'catEye') {
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.5);
      ctx.strokeStyle = '#ffd147';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2.2, -0.6);
      ctx.lineTo(2.2, -0.6);
      ctx.stroke();

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.fillStyle = '#ec4899';
        ctx.strokeStyle = '#1b1136';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(2, -1.5);
        ctx.quadraticCurveTo(6.5, -4.5, 13, -5.2);
        ctx.quadraticCurveTo(11.5, 3.5, 6.5, 3.6);
        ctx.quadraticCurveTo(2.5, 3.4, 2, -1.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Specular shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.beginPath();
        ctx.ellipse(6.5, -1.4, 2.2, 0.9, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

    } else if (id === 'pixelShades') {
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.8);
      ctx.fillStyle = '#0f172a';
      // Top full bar
      ctx.fillRect(-13, -3.5, 26, 2.6);
      // Left & right stepped pixel lenses
      ctx.fillRect(-11, -0.9, 8.8, 3);
      ctx.fillRect(-9.2, 2.1, 5.2, 2);
      ctx.fillRect(2.2, -0.9, 8.8, 3);
      ctx.fillRect(4.0, 2.1, 5.2, 2);
      // Classic 8-bit white glint squares
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-9.5, -1.5, 2, 2);
      ctx.fillRect(-7.5, 0.5, 2, 2);
      ctx.fillRect(3.7, -1.5, 2, 2);
      ctx.fillRect(5.7, 0.5, 2, 2);

    } else if (id === 'aviator') {
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.5);
      // Double gold nose bridge
      ctx.strokeStyle = '#ffd147';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2.5, -3.2);
      ctx.lineTo(2.5, -3.2);
      ctx.moveTo(-2.2, -1.2);
      ctx.lineTo(2.2, -1.2);
      ctx.stroke();

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        const grad = ctx.createLinearGradient(2, -4, 11, 5);
        grad.addColorStop(0, '#0ea5e9');
        grad.addColorStop(0.55, '#1e3a8a');
        grad.addColorStop(1, '#38bdf8');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#ffd147';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(2, -3.2);
        ctx.lineTo(11.4, -3.2);
        ctx.quadraticCurveTo(12, 3.8, 7.6, 4.6);
        ctx.quadraticCurveTo(2.4, 4.5, 2, -3.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(4.2, -1.6);
        ctx.lineTo(6.8, 2.2);
        ctx.stroke();
        ctx.restore();
      }

    } else if (id === 'cyberGoggles') {
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.5);
      // Dark strap
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(-13.5, -1.5, 27, 3);
      for (const side of [-1, 1]) {
        const gx = side * 6.2;
        ctx.fillStyle = '#1b1136';
        ctx.strokeStyle = side < 0 ? '#22d3ee' : '#f472b6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(gx, 0, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = side < 0 ? '#67e8f9' : '#f9a8d4';
        ctx.beginPath();
        ctx.arc(gx, 0, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

    } else if (id === 'fireShades') {
      ctx.translate(eyeOffsetX, eyeOffsetY - 0.5);
      ctx.strokeStyle = '#ffd147';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-2, -0.5);
      ctx.lineTo(2, -0.5);
      ctx.stroke();

      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        const grad = ctx.createLinearGradient(2, -5, 13, 4);
        grad.addColorStop(0, '#fff176');
        grad.addColorStop(0.5, '#ff793f');
        grad.addColorStop(1, '#ef4444');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#1b1136';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(1.8, 0.5);
        ctx.lineTo(4.2, -3.8);
        ctx.lineTo(7.4, -2.2);
        ctx.lineTo(10.6, -5.8);
        ctx.lineTo(13.8, -1.8);
        ctx.quadraticCurveTo(10.5, 4.2, 5.4, 3.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

    // ==================== HEAD / HATS SLOT ====================
    } else if (id === 'leaf') {
      const sway = Math.sin(time * 4.5) * 0.12 - clamp(lookX * 0.25, -0.35, 0.35);
      ctx.translate(eyeOffsetX * 0.35, -r + 1);
      ctx.rotate(sway);

      ctx.strokeStyle = '#187a48';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.quadraticCurveTo(1, -5, 0, -9);
      ctx.stroke();

      ctx.fillStyle = '#55efc4';
      ctx.strokeStyle = '#187a48';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(5, -10, 6.2, 3.3, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#00b894';
      ctx.beginPath();
      ctx.ellipse(-4, -8.5, 4.4, 2.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (id === 'headband') {
      // Positioned cleanly along upper brow (-r * 0.56) so eyewear sits underneath cleanly
      ctx.fillStyle = '#ff4757';
      ctx.strokeStyle = '#b32432';
      ctx.lineWidth = 1.4;

      roundRectPath(ctx, -r * 0.88, -r * 0.58, r * 1.76, 5.2, 2.6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dfe6e9';
      roundRectPath(ctx, eyeOffsetX - 4.0, -r * 0.58 + 0.7, 8.0, 3.8, 1.4);
      ctx.fill();

      const tailSide = lookX >= 0 ? -1 : 1;
      const flutter = Math.sin(time * (8 + speedRatio * 10)) * (2.5 + speedRatio * 3.5);
      ctx.strokeStyle = '#ff4757';
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailSide * (r * 0.8), -r * 0.45);
      ctx.quadraticCurveTo(
        tailSide * (r + 5),
        -r * 0.45 + flutter * 0.5,
        tailSide * (r + 11),
        -r * 0.33 + flutter
      );
      ctx.moveTo(tailSide * (r * 0.8), -r * 0.36);
      ctx.quadraticCurveTo(
        tailSide * (r + 4),
        -r * 0.25 - flutter * 0.3,
        tailSide * (r + 9),
        -r * 0.16 - flutter * 0.8
      );
      ctx.stroke();
    } else if (id === 'cap') {
      // Cool arcade street cap with angled brim
      ctx.translate(eyeOffsetX * 0.25, -r + 3.5);
      const faceDir = lookX < -0.15 ? -1 : 1;

      // Cap crown dome
      const capGrad = ctx.createLinearGradient(0, -11, 0, 1);
      capGrad.addColorStop(0, '#48dbfb');
      capGrad.addColorStop(1, '#0984e3');
      ctx.fillStyle = capGrad;
      ctx.strokeStyle = '#0c1d3d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 11.2, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top button + bright emblem dot
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(0, -11.5, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(faceDir * 3.5, -5.2, 2.3, 0, Math.PI * 2);
      ctx.fill();

      // Front visor brim
      ctx.fillStyle = '#ff6b6b';
      ctx.strokeStyle = '#0c1d3d';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-11.2, 0);
      ctx.lineTo(11.2 + faceDir * 6.5, 0.5);
      ctx.quadraticCurveTo(faceDir * 10, 3.2, -11.2, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (id === 'beanie') {
      ctx.translate(eyeOffsetX * 0.25, -r + 3);

      ctx.fillStyle = '#48dbfb';
      ctx.strokeStyle = '#1e272e';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.moveTo(-3.5, 0);
      ctx.quadraticCurveTo(0, -13.5, 3.5, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ff6b6b';
      roundRectPath(ctx, -11.5, -2.5, 23, 3.5, 1.8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#feca57';
      ctx.fillRect(-1.3, -14.5, 2.6, 5);
      const bladeWidth = 10 * Math.cos(time * (6 + speedRatio * 18));
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.ellipse(bladeWidth * 0.5, -14.5, Math.abs(bladeWidth * 0.5) + 1.5, 2.1, 0, 0, Math.PI * 2);
      ctx.ellipse(-bladeWidth * 0.5, -14.5, Math.abs(bladeWidth * 0.5) + 1.5, 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'wizard') {
      // Enchanted indigo pointed wizard hat with golden brim & star
      ctx.translate(eyeOffsetX * 0.2, -r + 3);

      const wGrad = ctx.createLinearGradient(-8, -18, 8, 1);
      wGrad.addColorStop(0, '#9b6bff');
      wGrad.addColorStop(0.55, '#5f3dc4');
      wGrad.addColorStop(1, '#2d1b69');

      // Pointed arching cone
      ctx.fillStyle = wGrad;
      ctx.strokeStyle = '#150d38';
      ctx.lineWidth = 1.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-9.5, 0);
      ctx.quadraticCurveTo(-5, -11, 5.5, -17.5);
      ctx.quadraticCurveTo(3.5, -9, 9.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Golden ribbon band
      ctx.fillStyle = '#ffd166';
      roundRectPath(ctx, -9.2, -3.2, 18.4, 2.8, 1.4);
      ctx.fill();

      // Wide curved magic brim
      ctx.fillStyle = '#4c2d9e';
      ctx.strokeStyle = '#150d38';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, 0.5, 14.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Golden front star badge
      ctx.fillStyle = '#fff5bd';
      drawStar(ctx, 0, -7.5, 3.2, 1.3);
      ctx.fill();
    } else if (id === 'crown') {
      ctx.translate(eyeOffsetX * 0.25, -r + 2);

      const grad = ctx.createLinearGradient(-10, -13, 10, 0);
      grad.addColorStop(0, '#ffeaa7');
      grad.addColorStop(0.5, '#ffd166');
      grad.addColorStop(1, '#f39c12');

      ctx.fillStyle = grad;
      ctx.strokeStyle = '#1b1136';
      ctx.lineWidth = 1.9;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-10.5, 0);
      ctx.lineTo(-12, -10.5);
      ctx.lineTo(-5, -5.5);
      ctx.lineTo(0, -13.5);
      ctx.lineTo(5, -5.5);
      ctx.lineTo(12, -10.5);
      ctx.lineTo(10.5, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ff4757';
      ctx.beginPath();
      ctx.arc(0, -3.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'slimeCrown') {
      // Wobbly bioluminescent emerald-lime goo crown (First Boss Slayer reward)
      ctx.translate(eyeOffsetX * 0.25, -r + 2.2);
      const wobble = Math.sin(time * 5.2) * 0.9;

      const sGrad = ctx.createLinearGradient(-11, -14, 11, 1);
      sGrad.addColorStop(0, '#c6ff8c');
      sGrad.addColorStop(0.5, '#3ef28c');
      sGrad.addColorStop(1, '#0d9458');
      ctx.fillStyle = sGrad;
      ctx.strokeStyle = '#1b1136';
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-10.5, 0.5);
      ctx.quadraticCurveTo(-12.5, -5.5, -11, -10.5 + wobble * 0.4);
      ctx.quadraticCurveTo(-7.5, -4, -4.5, -5.5);
      ctx.quadraticCurveTo(-2, -14 - wobble * 0.5, 0, -14.2 - wobble * 0.5);
      ctx.quadraticCurveTo(2, -14 - wobble * 0.5, 4.5, -5.5);
      ctx.quadraticCurveTo(7.5, -4, 11, -10.5 - wobble * 0.4);
      ctx.quadraticCurveTo(12.5, -5.5, 10.5, 0.5);
      ctx.quadraticCurveTo(5, 2.2, 0, 1.2);
      ctx.quadraticCurveTo(-5, 2.4, -10.5, 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glossy slime pearl droplet tips + golden core gem
      ctx.fillStyle = '#e2ffbd';
      ctx.beginPath();
      ctx.arc(-9.2, -8.5 + wobble * 0.3, 1.5, 0, Math.PI * 2);
      ctx.arc(0, -11.4 - wobble * 0.4, 1.7, 0, Math.PI * 2);
      ctx.arc(9.2, -8.5 - wobble * 0.3, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffe156';
      ctx.strokeStyle = '#1b1136';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -6.8);
      ctx.lineTo(2.4, -3.6);
      ctx.lineTo(0, -0.6);
      ctx.lineTo(-2.4, -3.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (id === 'pharaoh') {
      // Sculpted Golden & Lapis Pharaoh Nemes Headdress (Desert 500m reward)
      ctx.translate(eyeOffsetX * 0.22, -r + 3.5);
      const ink = '#1b1136';

      // Striped Nemes side lappets & royal crown dome
      const pGrad = ctx.createLinearGradient(0, -13, 0, 6);
      pGrad.addColorStop(0, '#ffe875');
      pGrad.addColorStop(0.55, '#f5b027');
      pGrad.addColorStop(1, '#c97610');
      ctx.fillStyle = pGrad;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-14.5, 5.5);
      ctx.quadraticCurveTo(-15.5, -5.5, -10.5, -10.5);
      ctx.quadraticCurveTo(0, -14.5, 10.5, -10.5);
      ctx.quadraticCurveTo(15.5, -5.5, 14.5, 5.5);
      ctx.lineTo(10, 4.5);
      ctx.quadraticCurveTo(10.5, -2.5, 8.2, -5.2);
      ctx.quadraticCurveTo(0, -7.2, -8.2, -5.2);
      ctx.quadraticCurveTo(-10.5, -2.5, -10, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Royal Lapis-Blue horizontal Nemes stripes
      ctx.strokeStyle = '#1f49a8';
      ctx.lineWidth = 2.0;
      for (const sy of [-8.8, -5.6]) {
        ctx.beginPath();
        ctx.moveTo(-10.5, sy);
        ctx.quadraticCurveTo(0, sy - 2.2, 10.5, sy);
        ctx.stroke();
      }
      for (const side of [-1, 1]) {
        for (const ly of [-1.8, 1.4]) {
          ctx.beginPath();
          ctx.moveTo(side * 10.4, ly);
          ctx.lineTo(side * 14.2, ly + 0.8);
          ctx.stroke();
        }
      }

      // Golden Uraeus (royal cobra crest) & ruby jewel on brow
      ctx.fillStyle = '#fff2a6';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -13.5);
      ctx.quadraticCurveTo(3.2, -10.5, 2.2, -6.5);
      ctx.lineTo(-2.2, -6.5);
      ctx.quadraticCurveTo(-3.2, -10.5, 0, -13.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ff4757';
      ctx.beginPath();
      ctx.arc(0, -8.8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'halo') {
      const bob = Math.sin(time * 3.8) * 1.6;
      ctx.translate(eyeOffsetX * 0.2, -r - 7.5 + bob);

      ctx.strokeStyle = 'rgba(255, 219, 102, 0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11.5, 3.6, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11.5, 3.6, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fff9d6';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, -0.4, 9.5, 2.5, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();

      const starAng = time * 2.6;
      const sx = Math.cos(starAng) * 11.5;
      const sy = Math.sin(starAng) * 3.6;
      ctx.fillStyle = '#ffffff';
      drawStar(ctx, sx, sy, 3.6, 1.2);
      ctx.fill();
    } else if (id === 'horns') {
      // Sleek, glossy chibi Inferno Horns on a slim dark-crimson brow band with tiny center ember gem
      const centerX = eyeOffsetX * 0.22;
      const bandY = -r * 0.68;

      // Soft warm ruby-ember aura behind horns (subtle, no clutter)
      ctx.save();
      const aura = ctx.createRadialGradient(centerX, bandY - 5, 2, centerX, bandY - 5, 20);
      aura.addColorStop(0, 'rgba(255, 92, 72, 0.28)');
      aura.addColorStop(1, 'rgba(255, 60, 40, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(centerX, bandY - 5, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Slim curved dark-obsidian & ruby headband hugging top brow
      ctx.save();
      ctx.translate(centerX, bandY);
      ctx.strokeStyle = '#1b060d';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 11, 16.2, -Math.PI * 0.77, -Math.PI * 0.23);
      ctx.stroke();

      ctx.strokeStyle = '#7a1228';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(0, 11, 16.2, -Math.PI * 0.76, -Math.PI * 0.24);
      ctx.stroke();
      ctx.restore();

      // Smooth candy-gloss chibi crescent devil horns
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(centerX + side * (r * 0.5), bandY - 1.2);
        ctx.scale(side, 1);

        const hGrad = ctx.createLinearGradient(-1, 3, 4, -14);
        hGrad.addColorStop(0, '#610c1e');
        hGrad.addColorStop(0.45, '#e63956');
        hGrad.addColorStop(0.82, '#ff7b54');
        hGrad.addColorStop(1, '#ffd180');

        ctx.fillStyle = hGrad;
        ctx.strokeStyle = '#1b060d';
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(-3.4, 2.0);
        ctx.quadraticCurveTo(-2.6, -7.8, 3.2, -12.6);
        ctx.quadraticCurveTo(5.6, -7.2, 3.5, 1.8);
        ctx.quadraticCurveTo(0, 3.2, -3.4, 2.0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Crisp anime candy-gloss highlight arc along outer edge
        ctx.strokeStyle = 'rgba(255, 245, 225, 0.85)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(-1.1, -0.6);
        ctx.quadraticCurveTo(-0.2, -6.4, 2.3, -10.2);
        ctx.stroke();

        // Warm cherry rim gleam near base
        ctx.fillStyle = 'rgba(255, 168, 180, 0.45)';
        ctx.beginPath();
        ctx.ellipse(0.4, 0.2, 2.1, 1.0, -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Tiny faceted center ruby-amber jewel set cleanly on brow band
      const gemY = bandY - 4.8;
      ctx.save();
      ctx.translate(centerX, gemY);
      const gemGrad = ctx.createLinearGradient(0, -3.4, 0, 3.4);
      gemGrad.addColorStop(0, '#ffe082');
      gemGrad.addColorStop(0.5, '#ff4d6d');
      gemGrad.addColorStop(1, '#800f2f');
      ctx.fillStyle = gemGrad;
      ctx.strokeStyle = '#1b060d';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -3.6);
      ctx.lineTo(3.0, 0);
      ctx.lineTo(0, 3.6);
      ctx.lineTo(-3.0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Pinpoint white gem sparkle
      ctx.fillStyle = '#fff9ec';
      ctx.beginPath();
      ctx.arc(-0.7, -1.1, 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * Renders single or multi-slot accessories ("crown+glasses+wings" or slot object).
   * Supports layer='back' | 'front' | 'all' for clean anatomy layering.
   */
  function drawAccessory(ctx, spec, r, lookX = 0, lookY = 0, time = 0, speedRatio = 0, layer = 'all') {
    const slots = normalizeSlots(spec);
    if (layer === 'back' || layer === 'all') {
      if (slots.back !== 'none') {
        drawSingleAccessory(ctx, slots.back, r, lookX, lookY, time, speedRatio);
      }
    }
    if (layer === 'front' || layer === 'all') {
      if (slots.face !== 'none') {
        drawSingleAccessory(ctx, slots.face, r, lookX, lookY, time, speedRatio);
      }
      if (slots.head !== 'none') {
        drawSingleAccessory(ctx, slots.head, r, lookX, lookY, time, speedRatio);
      }
    }
  }

  const CARD_ICON_FIT = Object.freeze({
    // Head items calibrated for a 22px display medallion when passed base r=14.5
    leaf: { rScale: 1, scale: 1.24, ox: -1.4, oy: 19.0 },
    headband: { rScale: 0.78, scale: 0.92, ox: 6.2, oy: 5.0 },
    cap: { rScale: 1, scale: 1.02, ox: -3.2, oy: 16.4 },
    beanie: { rScale: 1, scale: 1.04, ox: 0, oy: 19.2 },
    wizard: { rScale: 1, scale: 0.96, ox: 0, oy: 18.5 },
    crown: { rScale: 1, scale: 1.15, ox: 0, oy: 19.2 },
    slimeCrown: { rScale: 1, scale: 1.12, ox: 0, oy: 19.0 },
    pharaoh: { rScale: 1, scale: 0.96, ox: 0, oy: 15.8 },
    halo: { rScale: 1, scale: 1.06, ox: 0, oy: 22.0 },
    horns: { rScale: 1, scale: 1.08, ox: 0, oy: 15.2 },

    // Face / eyewear items
    glasses: { rScale: 1, scale: 1.24, ox: 0, oy: 0.8 },
    roundglasses: { rScale: 1, scale: 1.32, ox: 0, oy: -0.2 },
    heartglasses: { rScale: 1, scale: 1.3, ox: 0, oy: 0.1 },
    shades: { rScale: 1, scale: 1.04, ox: 0, oy: 1.6 },
    goggles: { rScale: 0.9, scale: 1.2, ox: 0, oy: 0.3 },
    monocle: { rScale: 1, scale: 1.22, ox: -6.2, oy: -3.8 },
    visor: { rScale: 1, scale: 1.04, ox: 0, oy: 1.0 },
    starShades: { rScale: 1, scale: 1.04, ox: 0, oy: 1.0 },
    catEye: { rScale: 1, scale: 1.08, ox: 0, oy: 1.2 },
    pixelShades: { rScale: 1, scale: 1.02, ox: 0, oy: 1.0 },
    aviator: { rScale: 1, scale: 1.08, ox: 0, oy: 0.6 },
    cyberGoggles: { rScale: 1, scale: 1.04, ox: 0, oy: 0.6 },
    fireShades: { rScale: 1, scale: 0.98, ox: 0, oy: 1.2 },

    // Back items
    cape: { rScale: 0.85, scale: 0.92, ox: 0, oy: -12.0 },
    jetpack: { rScale: 0.46, scale: 1.14, ox: 0, oy: -4.2 },
    wings: { rScale: 0.42, scale: 0.78, ox: 0, oy: 4.5 },
    seraphWings: { rScale: 0.42, scale: 0.72, ox: 0, oy: 4.5 },
    crystalWings: { rScale: 0.42, scale: 0.78, ox: 0, oy: 2.5 },
    shadowCape: { rScale: 0.85, scale: 0.86, ox: 0, oy: -12.0 },
    dragonWings: { rScale: 0.42, scale: 0.76, ox: 0, oy: 2.5 },
    starBooster: { rScale: 0.52, scale: 1.04, ox: 0, oy: -3.0 },
    katana: { rScale: 0.56, scale: 0.88, ox: 0, oy: 1.0 },
    butterflyWings: { rScale: 0.42, scale: 0.76, ox: 0, oy: 2.0 }
  });

  /**
   * Draws cel-shaded storybook cartoon sport-ball body textures INSIDE an already-clipped
   * soft-body silhouette of radius `r` (Soccer Ball, Basketball, Tennis Ball).
   */
  function drawBodySkin(ctx, skinId, r, standalone = false) {
    const ink = '#1b1136';
    const pal = getSkinPalette(skinId);
    if (!pal) return false;

    ctx.save();
    // Base sphere fill + 2-tone cel lighting (upper-left highlight + lower-right crescent shadow)
    ctx.fillStyle = pal.primary;
    ctx.fillRect(-r * 1.4, -r * 1.4, r * 2.8, r * 2.8);

    ctx.fillStyle = pal.light;
    ctx.beginPath();
    ctx.ellipse(-r * 0.28, -r * 0.32, r * 0.72, r * 0.56, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = pal.primary;
    ctx.beginPath();
    ctx.ellipse(-r * 0.08, -r * 0.1, r * 0.88, r * 0.78, -0.25, 0, Math.PI * 2);
    ctx.fill();

    if (skinId === 'soccer') {
      // Classic pentagon soccer panel helper
      const drawPent = (px, py, pr, rot) => {
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = rot + (i * Math.PI * 2) / 5 - Math.PI * 0.5;
          const vx = px + Math.cos(a) * pr;
          const vy = py + Math.sin(a) * pr;
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
        ctx.fill();
      };

      // Subtle panel stitching seams
      ctx.strokeStyle = 'rgba(27, 17, 54, 0.32)';
      ctx.lineWidth = Math.max(1.1, r * 0.07);
      if (standalone) {
        const pR = r * 0.34;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5 - Math.PI * 0.5;
          ctx.moveTo(Math.cos(a) * pR, Math.sin(a) * pR);
          ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
        }
        ctx.stroke();

        ctx.fillStyle = '#20193b';
        drawPent(0, 0, pR, 0);
        drawPent(-r * 0.86, -r * 0.48, r * 0.32, 0.4);
        drawPent(r * 0.86, -r * 0.48, r * 0.32, -0.4);
        drawPent(0, -r * 0.96, r * 0.3, Math.PI);
        drawPent(-r * 0.74, r * 0.78, r * 0.3, -0.3);
        drawPent(r * 0.74, r * 0.78, r * 0.3, 0.3);
      } else {
        // Worn mode: pentagons frame the perimeter cleanly so Jelly's eyes & smile sit on crisp white!
        ctx.beginPath();
        ctx.moveTo(-r * 0.72, -r * 0.42);
        ctx.lineTo(0, -r * 0.76);
        ctx.lineTo(r * 0.72, -r * 0.42);
        ctx.moveTo(-r * 0.82, r * 0.52);
        ctx.lineTo(0, r * 0.86);
        ctx.lineTo(r * 0.82, r * 0.52);
        ctx.stroke();

        ctx.fillStyle = '#20193b';
        drawPent(0, -r * 0.92, r * 0.32, Math.PI);
        drawPent(-r * 0.9, -r * 0.38, r * 0.3, 0.4);
        drawPent(r * 0.9, -r * 0.38, r * 0.3, -0.4);
        drawPent(-r * 0.78, r * 0.74, r * 0.32, -0.3);
        drawPent(r * 0.78, r * 0.74, r * 0.32, 0.3);
        drawPent(0, r * 0.96, r * 0.28, 0);
      }
    } else if (skinId === 'basketball') {
      // Subtle pebbled leather specular stipples
      ctx.fillStyle = 'rgba(255, 224, 152, 0.32)';
      for (const [dx, dy] of [
        [-0.42, -0.46],
        [-0.18, -0.58],
        [-0.56, -0.14],
        [0.36, -0.42]
      ]) {
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, Math.max(0.8, r * 0.055), 0, Math.PI * 2);
        ctx.fill();
      }

      // Bold inked basketball seam ribs (slightly sleeker when worn so face reads super crisply!)
      ctx.strokeStyle = ink;
      ctx.lineWidth = standalone ? Math.max(1.5, r * 0.105) : Math.max(1.3, r * 0.082);
      ctx.lineCap = 'round';
      // Vertical meridian seam
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.05);
      ctx.quadraticCurveTo(r * 0.06, 0, 0, r * 1.05);
      ctx.stroke();

      // Equator seam (lowered cleanly below smile when worn)
      const eqY = standalone ? 0 : r * 0.42;
      ctx.beginPath();
      ctx.moveTo(-r * 1.05, eqY - r * 0.08);
      ctx.quadraticCurveTo(0, eqY + r * 0.14, r * 1.05, eqY - r * 0.08);
      ctx.stroke();

      // Signature twin side curved basketball ribs
      ctx.beginPath();
      ctx.arc(-r * 1.08, 0, r * 0.66, -Math.PI * 0.44, Math.PI * 0.44);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 1.08, 0, r * 0.66, Math.PI * 0.56, Math.PI * 1.44);
      ctx.stroke();
    } else if (skinId === 'tennis') {
      // Soft fuzzy felt sheen dots
      ctx.fillStyle = 'rgba(255, 255, 224, 0.36)';
      for (const [dx, dy] of [
        [-0.36, -0.42],
        [0.14, -0.56],
        [-0.16, 0.44]
      ]) {
        ctx.beginPath();
        ctx.arc(dx * r, dy * r, Math.max(0.9, r * 0.06), 0, Math.PI * 2);
        ctx.fill();
      }

      // Signature sweeping double-curve chalk-white tennis seams with crisp ink edge
      const traceTennisSeams = () => {
        ctx.beginPath();
        ctx.arc(-r * 1.08, 0, r * 0.78, -Math.PI * 0.46, Math.PI * 0.46);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(r * 1.08, 0, r * 0.78, Math.PI * 0.54, Math.PI * 1.46);
        ctx.stroke();
      };
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(27, 17, 54, 0.58)';
      ctx.lineWidth = Math.max(2.6, r * 0.22);
      traceTennisSeams();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.5, r * 0.125);
      traceTennisSeams();
    } else if (skinId === 'eightBall') {
      // Polished lacquered billiard 8-ball with subtle bright rim gleam so it pops on dark biomes
      ctx.strokeStyle = 'rgba(214, 204, 255, 0.32)';
      ctx.lineWidth = Math.max(1.4, r * 0.12);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, Math.PI * 0.85, Math.PI * 1.75);
      ctx.stroke();

      // Iconic crisp ivory-white 8-Ball number disc
      // (Centered in showcase card; tucked cleanly on upper-right brow when worn so eyes & smile have 0 overlap!)
      const discX = standalone ? 0 : r * 0.38;
      const discY = standalone ? 0 : -r * 0.46;
      const discR = standalone ? r * 0.48 : r * 0.32;
      ctx.save();
      ctx.translate(discX, discY);
      if (!standalone) ctx.rotate(0.22);
      ctx.fillStyle = '#fffdf7';
      ctx.strokeStyle = 'rgba(27, 17, 54, 0.5)';
      ctx.lineWidth = Math.max(1, r * 0.06);
      ctx.beginPath();
      ctx.arc(0, 0, discR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bold comic "8" inside the white billiard disc
      ctx.fillStyle = '#181130';
      ctx.font = `800 ${Math.max(8, Math.round(discR * 1.52))}px "Fredoka", "Arial Rounded MT Bold", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('8', 0, discR * 0.08);
      ctx.restore();
    } else if (skinId === 'watermelon') {
      // Crisp green outer rind + pale pith ring
      ctx.strokeStyle = '#1fa855';
      ctx.lineWidth = Math.max(2.6, r * 0.24);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#d9f99d';
      ctx.lineWidth = Math.max(1.2, r * 0.09);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.79, 0, Math.PI * 2);
      ctx.stroke();

      // Cute black watermelon seeds around perimeter
      ctx.fillStyle = '#1b1136';
      const seeds = standalone
        ? [[-0.36, -0.25], [0.34, -0.28], [0, 0.06], [-0.32, 0.34], [0.34, 0.32]]
        : [[-0.5, -0.45], [0.5, -0.45], [-0.52, 0.42], [0.52, 0.42], [0, 0.56]];
      for (const [sx, sy] of seeds) {
        ctx.save();
        ctx.translate(sx * r, sy * r);
        ctx.rotate(Math.atan2(sy, sx));
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.1, r * 0.055, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (skinId === 'iceCrystal') {
      // Faceted diamond-ice planes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = Math.max(1.1, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, -r * 0.3);
      ctx.lineTo(0, -r * 0.78);
      ctx.lineTo(r * 0.78, -r * 0.22);
      ctx.lineTo(r * 0.45, r * 0.68);
      ctx.lineTo(-r * 0.48, r * 0.65);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.52);
      ctx.lineTo(0, -r * 0.78);
      ctx.lineTo(r * 0.25, -r * 0.2);
      ctx.lineTo(-r * 0.35, -r * 0.1);
      ctx.closePath();
      ctx.fill();
    } else if (skinId === 'galaxy') {
      // Swirl nebula band + twinkling starfield
      const neb = ctx.createLinearGradient(-r, -r, r, r);
      neb.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
      neb.addColorStop(0.5, 'rgba(192, 132, 252, 0.52)');
      neb.addColorStop(1, 'rgba(244, 114, 182, 0.42)');
      ctx.fillStyle = neb;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.96, r * 0.44, -0.55, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fffbeb';
      for (const [sx, sy, sr] of [
        [-0.55, -0.42, 0.08],
        [0.48, -0.52, 0.07],
        [-0.44, 0.48, 0.06],
        [0.54, 0.38, 0.085],
        [0.12, -0.68, 0.055],
        [-0.1, 0.66, 0.06]
      ]) {
        ctx.beginPath();
        ctx.arc(sx * r, sy * r, Math.max(0.9, sr * r), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skinId === 'goldIngot') {
      // Gleaming 24k metallic gold diagonal sheen + sparkle star
      const sweep = ((Date.now() * 0.0012) % 2.4) - 1.2;
      ctx.fillStyle = 'rgba(255, 255, 235, 0.52)';
      ctx.save();
      ctx.rotate(-0.55);
      ctx.fillRect(sweep * r * 1.4 - r * 0.18, -r * 1.3, r * 0.34, r * 2.6);
      ctx.restore();

      ctx.fillStyle = '#ffffff';
      drawStar(ctx, -r * 0.42, -r * 0.42, r * 0.2, r * 0.07);
    } else if (skinId === 'magmaCore') {
      // Glowing molten lava cracks on dark obsidian body
      const pulse = 0.72 + 0.28 * Math.sin(Date.now() * 0.006);
      ctx.strokeStyle = `rgba(255, 118, 42, ${pulse})`;
      ctx.lineWidth = Math.max(1.8, r * 0.12);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.85, -r * 0.3);
      ctx.lineTo(-r * 0.38, -r * 0.52);
      ctx.lineTo(0, -r * 0.85);
      ctx.moveTo(r * 0.82, -r * 0.28);
      ctx.lineTo(r * 0.42, -r * 0.48);
      ctx.moveTo(-r * 0.72, r * 0.48);
      ctx.lineTo(-r * 0.2, r * 0.62);
      ctx.lineTo(r * 0.42, r * 0.48);
      ctx.lineTo(r * 0.82, r * 0.3);
      ctx.stroke();

      ctx.strokeStyle = '#fff176';
      ctx.lineWidth = Math.max(0.9, r * 0.05);
      ctx.stroke();
    } else if (skinId === 'prismatic') {
      // LEGENDARY live color-shifting prismatic rainbow body with iridescent bands & sparkles!
      const t = Date.now() * 0.001;
      const h0 = (t * 72) % 360;
      const grad = ctx.createLinearGradient(-r, -r, r, r);
      grad.addColorStop(0, hslToHex(h0, 0.96, 0.72));
      grad.addColorStop(0.35, hslToHex(h0 + 70, 0.94, 0.64));
      grad.addColorStop(0.7, hslToHex(h0 + 150, 0.94, 0.6));
      grad.addColorStop(1, hslToHex(h0 + 230, 0.94, 0.66));
      ctx.fillStyle = grad;
      ctx.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);

      // Moving holographic prism sheen band
      const band = Math.sin(t * 2.6) * r * 0.45;
      ctx.save();
      ctx.rotate(-0.6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.fillRect(band - r * 0.22, -r * 1.4, r * 0.36, r * 2.8);
      ctx.restore();

      // Twinkling prismatic star highlights
      ctx.fillStyle = '#ffffff';
      const tw = 0.65 + 0.35 * Math.sin(t * 6);
      ctx.globalAlpha = tw;
      drawStar(ctx, -r * 0.44, -r * 0.44, r * 0.22, r * 0.07);
      ctx.globalAlpha = 1 - tw * 0.45;
      drawStar(ctx, r * 0.48, r * 0.42, r * 0.17, r * 0.06);
      ctx.globalAlpha = 1;
    }

    // Unified lower-right cel-shadow crescent so every sport ball feels 3D & storybook-painted
    ctx.fillStyle = skinId === 'soccer' ? 'rgba(92, 108, 152, 0.28)' : 'rgba(27, 17, 54, 0.18)';
    ctx.beginPath();
    ctx.arc(r * 0.34, r * 0.38, r * 0.98, 0, Math.PI * 2);
    ctx.arc(-r * 0.16, -r * 0.2, r * 0.82, 0, Math.PI * 2, true);
    ctx.fill();

    ctx.restore();
    return true;
  }

  /**
   * Renders a large, centered standalone showcase icon of an accessory or sport-ball skin
   * for Wardrobe cards so every item fits cleanly inside its display medallion at a glance.
   */
  function drawStandaloneCardIcon(ctx, acc, cx, cy, r = 14.5, time = 0) {
    if (!acc || acc.id === 'none') return;
    if (acc.slot === 'skin' && SKIN_PALETTES[acc.id]) {
      const ballR = r * 1.08;
      const ink = '#1b1136';
      ctx.save();
      ctx.translate(cx, cy);
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, ballR, 0, Math.PI * 2);
      if (typeof ctx.clip === 'function') ctx.clip();
      drawBodySkin(ctx, acc.id, ballR, true);
      ctx.restore();

      // Glossy top-left comic highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(-ballR * 0.34, -ballR * 0.36, ballR * 0.24, ballR * 0.13, -0.55, 0, Math.PI * 2);
      ctx.fill();

      // Thick comic ink rim
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, ballR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }

    const fit = CARD_ICON_FIT[acc.id] || { rScale: 1, scale: 1.15, ox: 0, oy: 0 };
    const ratio = r / 14.5;
    const cardR = r * fit.rScale;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(fit.scale, fit.scale);
    ctx.translate(fit.ox * ratio, fit.oy * ratio);
    drawSingleAccessory(ctx, acc.id, cardR, 0, 0, time, 0.08);
    ctx.restore();
  }

  JellyGame.Accessories = {
    LIST: ACCESSORIES,
    BY_SLOT,
    SHOP_LIST: SHOP_ACCESSORIES,
    MILESTONE_LIST: MILESTONE_ACCESSORIES,
    normalizeSlots,
    serializeSlots,
    getActiveSkin,
    getSkinPalette,
    drawBodySkin,
    drawAccessory,
    drawStandaloneCardIcon,
    getMilestoneProgress,
    getById
  };
})(window);
