(function (global) {
  'use strict';

  const JellyGame = (global.JellyGame = global.JellyGame || {});

  const LB_KEYS = Object.freeze({
    PLAYER_ID: 'jelly_climb_player_id',
    PLAYER_KEY: 'jelly_climb_player_key',
    NICKNAME: 'jelly_climb_nickname',
    CACHE: 'jelly_climb_lb_cache'
  });

  function generatePlayerId() {
    try {
      if (global.crypto && typeof global.crypto.randomUUID === 'function') {
        return 'jc_' + global.crypto.randomUUID().replace(/-/g, '').slice(0, 20);
      }
    } catch (_) {}
    const rand = Math.random().toString(36).slice(2, 12);
    const ts = Date.now().toString(36);
    return ('jc_' + ts + rand).slice(0, 24);
  }

  // Private per-device key: proves to the server that this device owns its playerId.
  function generatePlayerKey() {
    try {
      if (global.crypto && typeof global.crypto.getRandomValues === 'function') {
        const bytes = new Uint8Array(20);
        global.crypto.getRandomValues(bytes);
        return 'pk_' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (_) {}
    let out = 'pk_';
    while (out.length < 43) out += Math.random().toString(36).slice(2);
    return out.slice(0, 43);
  }

  function sanitizeNick(raw) {
    if (typeof raw !== 'string') return '';
    return raw
      .replace(/[<>&"'`]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 12);
  }

  // Replaces offensive nicknames with the automatic JELLY-XXXX name (see src/nickFilter.js)
  function filterNick(name, playerId) {
    const F = JellyGame.NickFilter;
    if (!F || typeof name !== 'string') return name;
    return F.cleanNickname(name, playerId);
  }

  function maskBucket(bucket) {
    if (!bucket) return bucket;
    if (Array.isArray(bucket.entries)) {
      for (const e of bucket.entries) {
        if (e) e.nickname = filterNick(e.nickname, e.playerId);
      }
    }
    if (bucket.playerEntry) {
      bucket.playerEntry.nickname = filterNick(bucket.playerEntry.nickname, bucket.playerEntry.playerId);
    }
    return bucket;
  }

  /**
   * Dual-mode Leaderboard client connecting to Node/MongoDB API with seamless offline cache fallback.
   */
  class LeaderboardClient {
    constructor() {
      this.playerId = this._loadOrCreatePlayerId();
      this.playerKey = this._loadOrCreatePlayerKey();
      this.runTokens = { classic: null, rising: null };
      this.nickname = this._loadOrCreateNickname();
      this.storageSource = 'offline'; // 'mongodb' | 'local' | 'offline'
      this.loading = false;
      this.data = {
        classic: { entries: [], playerEntry: null, playerRank: null, totalPlayers: 0 },
        rising: { entries: [], playerEntry: null, playerRank: null, totalPlayers: 0 }
      };
      this._loadCache();
    }

    _apiBase() {
      // Allow optional external API base override (e.g. for mobile APK / TWA builds)
      if (typeof global.JELLY_API_BASE === 'string' && global.JELLY_API_BASE) {
        return global.JELLY_API_BASE.replace(/\/$/, '');
      }
      if (global.location && /^https?:$/.test(global.location.protocol)) {
        return '';
      }
      return null;
    }

    _loadOrCreatePlayerId() {
      try {
        const existing = global.localStorage.getItem(LB_KEYS.PLAYER_ID);
        if (existing && /^[a-zA-Z0-9_-]{6,64}$/.test(existing)) {
          return existing;
        }
        const created = generatePlayerId();
        global.localStorage.setItem(LB_KEYS.PLAYER_ID, created);
        return created;
      } catch (_) {
        return generatePlayerId();
      }
    }

    _loadOrCreatePlayerKey() {
      try {
        const existing = global.localStorage.getItem(LB_KEYS.PLAYER_KEY);
        if (existing && /^[a-zA-Z0-9_-]{24,80}$/.test(existing)) {
          return existing;
        }
        const created = generatePlayerKey();
        global.localStorage.setItem(LB_KEYS.PLAYER_KEY, created);
        return created;
      } catch (_) {
        return generatePlayerKey();
      }
    }

    /** Asks the server for a signed run token at the start of a run (scores are checked against it). */
    async startRun(mode) {
      if (mode !== 'classic' && mode !== 'rising') return;
      this.runTokens[mode] = null;
      const base = this._apiBase();
      if (base === null) return;
      try {
        const json = await this._fetchJson(`${base}/api/leaderboard/run`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playerId: this.playerId, mode })
        });
        if (json && json.ok && typeof json.runToken === 'string') {
          this.runTokens[mode] = json.runToken;
        }
      } catch (_) {}
    }

    _loadOrCreateNickname() {
      try {
        const saved = global.localStorage.getItem(LB_KEYS.NICKNAME);
        const clean = filterNick(sanitizeNick(saved), this.playerId);
        if (clean.length >= 2) {
          if (clean !== saved) global.localStorage.setItem(LB_KEYS.NICKNAME, clean);
          return clean;
        }
      } catch (_) {}
      const suffix = this.playerId.slice(-4).toUpperCase();
      const def = `JELLY-${suffix}`;
      try {
        global.localStorage.setItem(LB_KEYS.NICKNAME, def);
      } catch (_) {}
      return def;
    }

    _loadCache() {
      try {
        const raw = global.localStorage.getItem(LB_KEYS.CACHE);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.classic && parsed.rising) {
          this.data.classic = maskBucket(parsed.classic);
          this.data.rising = maskBucket(parsed.rising);
        }
      } catch (_) {}
    }

    _saveCache() {
      try {
        global.localStorage.setItem(LB_KEYS.CACHE, JSON.stringify(this.data));
      } catch (_) {}
    }

    _updateLocalModeEntry(mode, meters, maxTempo, color, accessory) {
      if (mode !== 'classic' && mode !== 'rising') return;
      const bucket = this.data[mode];
      const entries = Array.isArray(bucket.entries) ? [...bucket.entries] : [];
      const nowIso = new Date().toISOString();

      let idx = entries.findIndex((e) => e.playerId === this.playerId);
      if (idx === -1) {
        if (meters <= 0) return;
        entries.push({
          rank: 1,
          playerId: this.playerId,
          nickname: this.nickname,
          mode,
          meters,
          maxTempo: maxTempo || 1,
          color: color || 'mint',
          accessory: accessory || 'none',
          updatedAt: nowIso
        });
      } else {
        const prev = entries[idx];
        const improved = meters > prev.meters;
        entries[idx] = {
          ...prev,
          nickname: this.nickname,
          color: color || prev.color || 'mint',
          accessory: accessory || prev.accessory || 'none',
          meters: improved ? meters : prev.meters,
          maxTempo: Math.max(prev.maxTempo || 1, maxTempo || 1),
          updatedAt: improved ? nowIso : prev.updatedAt
        };
      }

      entries.sort((a, b) => {
        if (b.meters !== a.meters) return b.meters - a.meters;
        return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      });

      const ranked = entries.map((e, i) => ({ ...e, rank: i + 1 }));
      const myRankIdx = ranked.findIndex((e) => e.playerId === this.playerId);

      this.data[mode] = {
        entries: ranked.slice(0, 50),
        playerRank: myRankIdx !== -1 ? myRankIdx + 1 : null,
        playerEntry: myRankIdx !== -1 ? ranked[myRankIdx] : null,
        totalPlayers: ranked.length
      };
      this._saveCache();
    }

    async _fetchJson(url, options = {}) {
      if (typeof global.fetch !== 'function') {
        throw new Error('fetch unavailable');
      }
      const controller =
        typeof global.AbortController === 'function' ? new global.AbortController() : null;
      // Serverless cold starts (function boot + MongoDB connect) can take several seconds,
      // so allow enough time before falling back to the offline cache.
      const timer = controller ? global.setTimeout(() => controller.abort(), 12000) : null;
      try {
        const res = await global.fetch(url, {
          ...options,
          signal: controller ? controller.signal : undefined
        });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return await res.json();
      } finally {
        if (timer) global.clearTimeout(timer);
      }
    }

    async _fetchJsonWithRetry(url, options) {
      try {
        return await this._fetchJson(url, options);
      } catch (_) {
        // One retry: the first request may have woken a cold serverless instance
        return await this._fetchJson(url, options);
      }
    }

    /**
     * Loads one leaderboard tab with two independent requests:
     *  1. the public top list (no playerId, so the CDN can cache it and answer instantly)
     *  2. this player's own entry & rank (uncached, always fresh)
     * Either one can fail without blanking the other; the last good data stays on screen.
     */
    async fetchLeaderboard(mode) {
      const targetMode = mode === 'rising' ? 'rising' : 'classic';
      const base = this._apiBase();
      if (base === null) {
        this.storageSource = 'offline';
        this.lastFetchFailed = true;
        return this.data[targetMode];
      }

      this._inflight = (this._inflight || 0) + 1;
      this.loading = true;
      try {
        const m = encodeURIComponent(targetMode);
        const listUrl = `${base}/api/leaderboard?mode=${m}&limit=50`;
        const meUrl = `${base}/api/leaderboard?mode=${m}&limit=1&playerId=${encodeURIComponent(this.playerId)}`;
        const [listRes, meRes] = await Promise.allSettled([
          this._fetchJsonWithRetry(listUrl),
          this._fetchJsonWithRetry(meUrl)
        ]);
        const list = listRes.status === 'fulfilled' && listRes.value && listRes.value.ok ? listRes.value : null;
        const me = meRes.status === 'fulfilled' && meRes.value && meRes.value.ok ? meRes.value : null;

        if (!list && !me) {
          this.storageSource = 'offline';
          this.lastFetchFailed = true;
          return this.data[targetMode];
        }

        const src = (list || me).storage;
        this.storageSource = src === 'ephemeral' ? 'local' : (src || 'local');
        this.lastFetchFailed = !list;

        const prev = this.data[targetMode] || {};
        let entries = list
          ? (Array.isArray(list.entries) ? list.entries.slice() : [])
          : (Array.isArray(prev.entries) ? prev.entries.slice() : []);

        if (list && src === 'ephemeral' && entries.length === 0 && Array.isArray(prev.entries) && prev.entries.length > 0) {
          entries = prev.entries.slice();
        }

        const playerEntry = me ? me.playerEntry || null : prev.playerEntry || null;
        const playerRank = me ? me.playerRank || null : prev.playerRank || null;

        // The public list may be a few seconds old (CDN cache); overlay this player's fresh entry.
        if (playerEntry && playerEntry.playerId === this.playerId) {
          entries = entries.filter((e) => e && e.playerId !== this.playerId);
          if (playerRank && playerRank <= 50) {
            entries.push({ ...playerEntry });
          }
          entries.sort((a, b) => {
            if (b.meters !== a.meters) return b.meters - a.meters;
            return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
          });
          entries = entries.slice(0, 50).map((e, i) => ({ ...e, rank: i + 1 }));
        }

        const totalPlayers = Math.max(
          (list && list.totalPlayers) || 0,
          (me && me.totalPlayers) || 0,
          list || me ? 0 : prev.totalPlayers || 0
        );

        this.data[targetMode] = maskBucket({ entries, playerEntry, playerRank, totalPlayers });
        this._saveCache();
      } catch (_) {
        this.storageSource = 'offline';
        this.lastFetchFailed = true;
      } finally {
        this._inflight -= 1;
        this.loading = this._inflight > 0;
      }
      return this.data[targetMode];
    }

    async submitScore({ mode, meters, maxTempo, color, accessory, fromRun = false }) {
      if ((mode !== 'classic' && mode !== 'rising') || meters <= 0) return null;

      this._updateLocalModeEntry(mode, meters, maxTempo, color, accessory);

      const base = this._apiBase();
      if (base === null) {
        this.storageSource = 'offline';
        return null;
      }

      try {
        const json = await this._fetchJson(`${base}/api/leaderboard`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerId: this.playerId,
            playerKey: this.playerKey,
            runToken: fromRun ? this.runTokens[mode] || undefined : undefined,
            nickname: this.nickname,
            mode,
            meters,
            maxTempo,
            color,
            accessory
          })
        });
        if (json && json.ok) {
          this.storageSource = json.storage === 'ephemeral' ? 'local' : (json.storage || 'local');
          return json;
        }
      } catch (_) {
        this.storageSource = 'offline';
      }
      return null;
    }

    async setNickname(newName, { color, accessory } = {}) {
      const clean = filterNick(sanitizeNick(newName), this.playerId);
      if (clean.length < 2) return this.nickname;

      this.nickname = clean;
      try {
        global.localStorage.setItem(LB_KEYS.NICKNAME, clean);
      } catch (_) {}

      for (const m of ['classic', 'rising']) {
        const bucket = this.data[m];
        if (bucket && Array.isArray(bucket.entries)) {
          for (const e of bucket.entries) {
            if (e.playerId === this.playerId) {
              e.nickname = clean;
              if (color) e.color = color;
              if (accessory) e.accessory = accessory;
            }
          }
          if (bucket.playerEntry && bucket.playerEntry.playerId === this.playerId) {
            bucket.playerEntry.nickname = clean;
            if (color) bucket.playerEntry.color = color;
            if (accessory) bucket.playerEntry.accessory = accessory;
          }
        }
      }
      this._saveCache();

      await this.syncProfile({ nickname: clean, color, accessory });
      return this.nickname;
    }

    async syncProfile({ nickname, color, accessory }) {
      const base = this._apiBase();
      if (base === null) return;
      try {
        const json = await this._fetchJson(`${base}/api/leaderboard/profile`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            playerId: this.playerId,
            playerKey: this.playerKey,
            nickname: nickname || this.nickname,
            color: color || 'mint',
            accessory: accessory || 'none'
          })
        });
        if (json && json.ok) {
          this.storageSource = json.storage || this.storageSource;
        }
      } catch (_) {}
    }

    async resetAllData() {
      const oldId = this.playerId;
      const base = this._apiBase();
      if (base !== null && oldId) {
        try {
          await this._fetchJson(
            `${base}/api/leaderboard/player/${encodeURIComponent(oldId)}?key=${encodeURIComponent(this.playerKey)}`,
            { method: 'DELETE' }
          );
        } catch (_) {}
      }

      const freshId = generatePlayerId();
      this.playerId = freshId;
      this.playerKey = generatePlayerKey();
      this.runTokens = { classic: null, rising: null };
      this.nickname = `JELLY-${freshId.slice(-4).toUpperCase()}`;
      this.data = {
        classic: { entries: [], playerEntry: null, playerRank: null, totalPlayers: 0 },
        rising: { entries: [], playerEntry: null, playerRank: null, totalPlayers: 0 }
      };

      try {
        global.localStorage.setItem(LB_KEYS.PLAYER_ID, this.playerId);
        global.localStorage.setItem(LB_KEYS.PLAYER_KEY, this.playerKey);
        global.localStorage.setItem(LB_KEYS.NICKNAME, this.nickname);
        global.localStorage.removeItem(LB_KEYS.CACHE);
      } catch (_) {}
    }
  }

  JellyGame.LeaderboardClient = LeaderboardClient;
})(window);
