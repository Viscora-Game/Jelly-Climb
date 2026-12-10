(function (global) {
  'use strict';

  const JellyGame = (global.JellyGame = global.JellyGame || {});

  const CACHE_KEY = 'jelly_climb_progression_v1';

  const CALENDAR_REWARDS = Object.freeze([
    { day: 1, type: 'item', itemId: 'leaf', gems: 50, tier: 'common' },
    { day: 2, type: 'gems', gems: 100 },
    { day: 3, type: 'item', itemId: 'glasses', gems: 50, tier: 'common' },
    { day: 4, type: 'gems', gems: 150 },
    { day: 5, type: 'item', itemId: 'cap', gems: 75, tier: 'common' },
    { day: 6, type: 'gems', gems: 200 },
    { day: 7, type: 'item', itemId: 'starShades', gems: 250, tier: 'rare' },
    { day: 8, type: 'gems', gems: 150 },
    { day: 9, type: 'gems', gems: 200 },
    { day: 10, type: 'item', itemId: 'headband', gems: 150, tier: 'common' },
    { day: 11, type: 'gems', gems: 250 },
    { day: 12, type: 'gems', gems: 300 },
    { day: 13, type: 'gems', gems: 350 },
    { day: 14, type: 'item', itemId: 'crystalWings', gems: 400, tier: 'epic' },
    { day: 15, type: 'gems', gems: 250 },
    { day: 16, type: 'gems', gems: 300 },
    { day: 17, type: 'gems', gems: 350 },
    { day: 18, type: 'item', itemId: 'roundglasses', gems: 250, tier: 'common' },
    { day: 19, type: 'gems', gems: 450 },
    { day: 20, type: 'gems', gems: 500 },
    { day: 21, type: 'item', itemId: 'magmaCore', gems: 600, tier: 'epic' },
    { day: 22, type: 'gems', gems: 350 },
    { day: 23, type: 'gems', gems: 450 },
    { day: 24, type: 'gems', gems: 550 },
    { day: 25, type: 'gems', gems: 650 },
    { day: 26, type: 'gems', gems: 750 },
    { day: 27, type: 'gems', gems: 850 },
    { day: 28, type: 'item', itemId: 'shadowCape', gems: 900, tier: 'epic' },
    { day: 29, type: 'gems', gems: 1000 },
    { day: 30, type: 'item', itemId: 'prismatic', gems: 1500, tier: 'legendary' }
  ]);

  const PERMANENT_QUESTS = Object.freeze([
    { id: 'q_boss_250_3', kind: 'bossMeter', bossMeter: 250, target: 3, rewardGems: 180, icon: 'crown' },
    { id: 'q_boss_500_3', kind: 'bossMeter', bossMeter: 500, target: 3, rewardGems: 320, icon: 'crown' },
    { id: 'q_boss_1150_3', kind: 'bossMeter', bossMeter: 1150, target: 3, rewardGems: 650, icon: 'crown' },
    { id: 'q_boss_2000_3', kind: 'bossMeter', bossMeter: 2000, target: 3, rewardGems: 1200, icon: 'crown' },
    { id: 'q_boss_2500_3', kind: 'bossMeter', bossMeter: 2500, target: 3, rewardGems: 2000, icon: 'crown' },
    { id: 'q_boss_3000_2', kind: 'bossMeter', bossMeter: 3000, target: 2, rewardGems: 2800, icon: 'crown' },
    { id: 'q_boss_total_15', kind: 'stat', stat: 'bossesDefeated', target: 15, rewardGems: 750, icon: 'trophy' },
    { id: 'q_climb_total_10k', kind: 'stat', stat: 'totalMeters', target: 10000, rewardGems: 600, icon: 'upgrade' },
    { id: 'q_rising_300', kind: 'stat', stat: 'bestRising', target: 300, rewardGems: 400, icon: 'spark' },
    { id: 'q_close_50', kind: 'stat', stat: 'totalCloseCalls', target: 50, rewardGems: 450, icon: 'bolt' },
    { id: 'q_gems_2500', kind: 'stat', stat: 'totalGems', target: 2500, rewardGems: 500, icon: 'gem' }
  ]);

  function getUtcDateKey() {
    const d = new Date();
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function defaultState() {
    return {
      serverDate: getUtcDateKey(),
      calendar: {
        daysClaimed: 0,
        cycle: 1,
        lastClaimDate: null,
        canClaimToday: true,
        nextDay: 1
      },
      quests: {
        stats: {
          totalMeters: 0,
          totalGems: 0,
          totalLaunches: 0,
          totalCloseCalls: 0,
          bestClassic: 0,
          bestRising: 0,
          bestTempo: 1,
          bossesDefeated: 0,
          bossDefeatsByMeter: {}
        },
        claimedIds: []
      },
      unlockedRewards: []
    };
  }

  class ProgressionClient {
    constructor(playerId, getPlayerKey) {
      this.playerId = playerId || '';
      // Private device key (owned by the leaderboard client) proving this device owns playerId
      this._getPlayerKey = typeof getPlayerKey === 'function' ? getPlayerKey : () => '';
      this.storageSource = 'offline';
      this.loading = false;
      this.claiming = false;
      this.state = defaultState();
      this._syncTimer = null;
      this._onSyncCallback = null;
      this._loadCache();
    }

    _apiBase() {
      if (typeof global.JELLY_API_BASE === 'string' && global.JELLY_API_BASE) {
        return global.JELLY_API_BASE.replace(/\/$/, '');
      }
      if (global.location && /^https?:$/.test(global.location.protocol)) {
        return '';
      }
      return null;
    }

    _loadCache() {
      try {
        const raw = global.localStorage.getItem(CACHE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.calendar && parsed.quests) {
          this.state = Object.assign(defaultState(), parsed);
          this._recomputeCanClaim();
        }
      } catch (_) {}
    }

    _saveCache() {
      try {
        global.localStorage.setItem(CACHE_KEY, JSON.stringify(this.state));
      } catch (_) {}
    }

    _recomputeCanClaim() {
      const today = this.state.serverDate || getUtcDateKey();
      const cal = this.state.calendar;
      cal.canClaimToday = cal.lastClaimDate !== today;
      cal.nextDay = cal.daysClaimed >= 30 ? 1 : cal.daysClaimed + 1;
    }

    _applyServerState(data) {
      if (!data || !data.calendar || !data.quests) return;
      this.state.serverDate = data.serverDate || getUtcDateKey();
      if (data.vipMaxed) this.state.vipMaxed = true;
      this.state.calendar = Object.assign({}, this.state.calendar, data.calendar);
      // Merge stats monotonically so local unsynced gains aren't wiped
      const mergedStats = Object.assign({}, this.state.quests.stats, data.quests.stats);
      const localStats = this.state.quests.stats || {};
      const numKeys = [
        'totalMeters',
        'totalGems',
        'totalLaunches',
        'totalCloseCalls',
        'bestClassic',
        'bestRising',
        'bestTempo',
        'bossesDefeated'
      ];
      for (const k of numKeys) {
        mergedStats[k] = Math.max(Number(localStats[k]) || 0, Number(mergedStats[k]) || 0);
      }
      const map = Object.assign({}, localStats.bossDefeatsByMeter || {});
      const srvMap = (data.quests.stats && data.quests.stats.bossDefeatsByMeter) || {};
      for (const mk of Object.keys(srvMap)) {
        map[mk] = Math.max(Number(map[mk]) || 0, Number(srvMap[mk]) || 0);
      }
      mergedStats.bossDefeatsByMeter = map;

      const claimedSet = new Set([
        ...(this.state.quests.claimedIds || []),
        ...(data.quests.claimedIds || [])
      ]);
      this.state.quests = {
        stats: mergedStats,
        claimedIds: Array.from(claimedSet)
      };

      const unlockSet = new Set([
        ...(this.state.unlockedRewards || []),
        ...(data.unlockedRewards || [])
      ]);
      this.state.unlockedRewards = Array.from(unlockSet);
      if (data.storage) this.storageSource = data.storage;
      this._recomputeCanClaim();
      this._saveCache();
      if (typeof this._onSyncCallback === 'function') {
        this._onSyncCallback(this.state);
      }
    }

    async fetchState() {
      const base = this._apiBase();
      if (base === null || !this.playerId) return this.state;
      this.loading = true;
      try {
        const res = await fetch(`${base}/api/progression?playerId=${encodeURIComponent(this.playerId)}`, {
          method: 'GET',
          headers: { Accept: 'application/json' }
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.ok) {
          this._applyServerState(data);
        }
      } catch (_) {
        this.storageSource = 'offline';
      } finally {
        this.loading = false;
      }
      return this.state;
    }

    async claimDailyGift() {
      if (this.claiming) return { ok: false, busy: true };
      const cal = this.state.calendar;
      this._recomputeCanClaim();
      if (!cal.canClaimToday) return { ok: false, error: 'Already claimed today' };

      // Optimistic instant local claim so UI responds in 0ms; syncs with MongoDB in background!
      const today = this.state.serverDate || getUtcDateKey();
      let nextDay = (cal.daysClaimed || 0) + 1;
      let cycle = cal.cycle || 1;
      if (nextDay > 30) {
        nextDay = 1;
        cycle += 1;
      }
      const rewardDef = CALENDAR_REWARDS[nextDay - 1] || CALENDAR_REWARDS[0];
      cal.daysClaimed = nextDay;
      cal.cycle = cycle;
      cal.lastClaimDate = today;
      let rewardGems = rewardDef.gems || 0;
      let unlockedItemId = null;
      if (rewardDef.type === 'item' && rewardDef.itemId) {
        if (!this.state.unlockedRewards.includes(rewardDef.itemId)) {
          this.state.unlockedRewards.push(rewardDef.itemId);
          unlockedItemId = rewardDef.itemId;
        } else {
          rewardGems += 150;
        }
      }
      this._recomputeCanClaim();
      this._saveCache();

      const base = this._apiBase();
      if (base !== null && this.playerId) {
        this.claiming = true;
        fetch(`${base}/api/progression`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'claim_daily_gift',
            playerId: this.playerId,
            playerKey: this._getPlayerKey() || undefined
          })
        })
          .then((res) => res.json().catch(() => null))
          .then((data) => {
            if (data && data.calendar) {
              this._applyServerState(data);
            }
          })
          .catch(() => {})
          .finally(() => {
            this.claiming = false;
          });
      }

      return {
        ok: true,
        claimedDay: nextDay,
        reward: {
          day: nextDay,
          type: rewardDef.type,
          gems: rewardGems,
          itemId: unlockedItemId || rewardDef.itemId || null,
          alreadyOwned: Boolean(rewardDef.itemId && !unlockedItemId)
        }
      };
    }

    recordStatDelta(key, delta) {
      if (!key || !delta || delta <= 0) return;
      const s = this.state.quests.stats;
      s[key] = (Number(s[key]) || 0) + delta;
      this._saveCache();
      this._scheduleSync();
    }

    recordStatMax(key, val) {
      if (!key || !val || val <= 0) return;
      const s = this.state.quests.stats;
      const next = Math.max(Number(s[key]) || 0, Math.floor(val));
      if (next !== s[key]) {
        s[key] = next;
        this._saveCache();
        this._scheduleSync();
      }
    }

    recordBossDefeat(milestoneMeters) {
      const s = this.state.quests.stats;
      s.bossesDefeated = (Number(s.bossesDefeated) || 0) + 1;
      if (milestoneMeters > 0) {
        const mk = String(Math.floor(milestoneMeters));
        if (!s.bossDefeatsByMeter) s.bossDefeatsByMeter = {};
        s.bossDefeatsByMeter[mk] = (Number(s.bossDefeatsByMeter[mk]) || 0) + 1;
      }
      this._saveCache();
      this.syncStatsNow();
    }

    _scheduleSync() {
      if (this._syncTimer) return;
      this._syncTimer = global.setTimeout(() => {
        this._syncTimer = null;
        this.syncStatsNow();
      }, 2200);
    }

    async syncStatsNow() {
      const base = this._apiBase();
      if (base === null || !this.playerId) return;
      try {
        const res = await fetch(`${base}/api/progression`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'sync_stats',
            playerId: this.playerId,
            playerKey: this._getPlayerKey() || undefined,
            stats: this.state.quests.stats
          })
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data && data.ok) {
          this._applyServerState(data);
        }
      } catch (_) {}
    }

    getQuestProgress(quest) {
      const s = this.state.quests.stats || {};
      if (quest.kind === 'bossMeter') {
        const map = s.bossDefeatsByMeter || {};
        return Number(map[String(quest.bossMeter)]) || 0;
      }
      return Number(s[quest.stat]) || 0;
    }

    isQuestClaimed(questId) {
      return (this.state.quests.claimedIds || []).includes(questId);
    }

    async claimQuest(questId) {
      const quest = PERMANENT_QUESTS.find((q) => q.id === questId);
      if (!quest) return { ok: false, error: 'Unknown quest' };
      if (this.isQuestClaimed(questId)) return { ok: false, error: 'Already claimed' };
      const prog = this.getQuestProgress(quest);
      if (prog < quest.target) return { ok: false, error: 'Not ready' };

      // Optimistic instant claim so players can claim quests one-by-one with zero lag!
      this.state.quests.claimedIds.push(questId);
      this._saveCache();

      const base = this._apiBase();
      if (base !== null && this.playerId) {
        fetch(`${base}/api/progression`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'claim_quest',
            playerId: this.playerId,
            playerKey: this._getPlayerKey() || undefined,
            questId,
            stats: this.state.quests.stats
          })
        })
          .then((res) => res.json().catch(() => null))
          .then((data) => {
            if (data && data.quests) {
              this._applyServerState(data);
            }
          })
          .catch(() => {});
      }

      return { ok: true, questId, rewardGems: quest.rewardGems };
    }

    hasClaimableGift() {
      this._recomputeCanClaim();
      return Boolean(this.state.calendar && this.state.calendar.canClaimToday);
    }

    hasClaimableQuest() {
      for (let i = 0; i < PERMANENT_QUESTS.length; i++) {
        const q = PERMANENT_QUESTS[i];
        if (!this.isQuestClaimed(q.id) && this.getQuestProgress(q) >= q.target) {
          return true;
        }
      }
      return false;
    }
  }

  JellyGame.Progression = {
    ProgressionClient,
    CALENDAR_REWARDS,
    PERMANENT_QUESTS
  };
})(window);
