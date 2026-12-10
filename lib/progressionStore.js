'use strict';

const { getMongoDb, sanitizePlayerId, readEnvVar } = require('./leaderboardStore');
const Guard = require('./leaderboardGuard.js');

const COLLECTION_NAME = 'player_progression';

// VIP playerIds come only from the VIP_PLAYER_IDS environment variable (comma-separated),
// set in the Netlify dashboard / local .env, so they never appear in the public repository.
let vipCacheRaw = null;
let vipCacheSet = new Set();
function isVipPlayerId(playerId) {
  const raw = String(readEnvVar('VIP_PLAYER_IDS') || '');
  if (raw !== vipCacheRaw) {
    vipCacheRaw = raw;
    vipCacheSet = new Set(
      raw
        .split(/[\s,;]+/)
        .map((id) => sanitizePlayerId(id))
        .filter(Boolean)
    );
  }
  return Boolean(playerId) && vipCacheSet.has(playerId);
}

// Canonical 30-day cumulative login calendar (starter gear + generous drops + 7/14/21/28/30 exclusives!)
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

// Canonical permanent quests (Book modal -> Challenges tab)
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

const QUEST_BY_ID = Object.create(null);
for (let i = 0; i < PERMANENT_QUESTS.length; i++) {
  QUEST_BY_ID[PERMANENT_QUESTS[i].id] = PERMANENT_QUESTS[i];
}

function getUtcDateKey(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function clampInt(v, max = 100000000) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, Math.floor(n));
}

function createEmptyDoc(playerId, today) {
  return {
    playerId,
    calendar: {
      daysClaimed: 0,
      cycle: 1,
      lastClaimDate: null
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
    daily: {
      date: today,
      progress: {},
      claimedIds: []
    },
    unlockedRewards: [],
    updatedAt: new Date()
  };
}

function mergeStats(existing, incoming) {
  const base = Object.assign(
    {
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
    existing || {}
  );
  if (!incoming || typeof incoming !== 'object') return base;

  const numKeys = [
    'totalMeters',
    'totalGems',
    'totalLaunches',
    'totalCloseCalls',
    'bestClassic',
    'bestRising',
    'bossesDefeated'
  ];
  for (let i = 0; i < numKeys.length; i++) {
    const k = numKeys[i];
    if (incoming[k] !== undefined) {
      base[k] = Math.max(clampInt(base[k]), clampInt(incoming[k]));
    }
  }
  if (incoming.bestTempo !== undefined) {
    base.bestTempo = Math.max(1, Math.min(5, Math.max(clampInt(base.bestTempo, 5), clampInt(incoming.bestTempo, 5))));
  }

  const map = Object.assign({}, base.bossDefeatsByMeter || {});
  if (incoming.bossDefeatsByMeter && typeof incoming.bossDefeatsByMeter === 'object') {
    const keys = Object.keys(incoming.bossDefeatsByMeter);
    for (let i = 0; i < keys.length && i < 32; i++) {
      const mk = String(keys[i]).trim();
      if (!/^\d{2,5}$/.test(mk)) continue;
      map[mk] = Math.max(clampInt(map[mk], 10000), clampInt(incoming.bossDefeatsByMeter[mk], 10000));
    }
  }
  base.bossDefeatsByMeter = map;
  return base;
}

function getQuestProgress(quest, stats) {
  if (!quest || !stats) return 0;
  if (quest.kind === 'bossMeter') {
    const map = stats.bossDefeatsByMeter || {};
    return clampInt(map[String(quest.bossMeter)] || 0, 10000);
  }
  return clampInt(stats[quest.stat] || 0);
}

let indexEnsured = false;

function createProgressionStore({
  serverless = false,
  storageLabel = 'local',
  getRecords,
  setRecords
}) {
  async function getCollection() {
    const db = await getMongoDb({ serverless });
    if (!db) return null;
    const col = db.collection(COLLECTION_NAME);
    if (!indexEnsured) {
      indexEnsured = true;
      const setup = col.createIndex({ playerId: 1 }, { unique: true, name: 'uniq_progression_player' });
      if (serverless) {
        setup.catch(() => {});
      } else {
        await setup.catch(() => {});
      }
    }
    return col;
  }

  async function loadDoc(playerId, today) {
    const col = await getCollection();
    if (col) {
      let doc = await col.findOne({ playerId });
      if (!doc) {
        doc = createEmptyDoc(playerId, today);
      }
      return { doc, col, storage: 'mongodb' };
    }
    const map = getRecords();
    const doc = map[playerId] ? JSON.parse(JSON.stringify(map[playerId])) : createEmptyDoc(playerId, today);
    return { doc, col: null, storage: storageLabel };
  }

  async function saveDoc(doc, col) {
    doc.updatedAt = new Date();
    if (col) {
      const { _id, ...withoutId } = doc;
      await col.updateOne({ playerId: doc.playerId }, { $set: withoutId }, { upsert: true });
      return;
    }
    const map = getRecords();
    map[doc.playerId] = doc;
    setRecords(map);
  }

  function formatResponse(doc, storage, today) {
    const isVip = isVipPlayerId(doc.playerId) || Boolean(doc.vipMaxed);
    const cal = doc.calendar || { daysClaimed: 0, cycle: 1, lastClaimDate: null };
    const daysClaimed = isVip ? 30 : clampInt(cal.daysClaimed, 30);
    const lastClaimDate = isVip ? today : cal.lastClaimDate || null;
    const canClaimToday = !isVip && lastClaimDate !== today;
    const nextDay = daysClaimed >= 30 ? 30 : daysClaimed + 1;
    return {
      ok: true,
      storage,
      serverDate: today,
      vipMaxed: isVip,
      calendar: {
        daysClaimed,
        cycle: Math.max(1, clampInt(cal.cycle, 999) || 1),
        lastClaimDate,
        canClaimToday,
        nextDay
      },
      quests: {
        stats: mergeStats(doc.quests && doc.quests.stats, null),
        claimedIds: Array.isArray(doc.quests && doc.quests.claimedIds) ? doc.quests.claimedIds : []
      },
      daily: doc.daily && doc.daily.date === today
        ? doc.daily
        : { date: today, progress: {}, claimedIds: [] },
      unlockedRewards: Array.isArray(doc.unlockedRewards) ? doc.unlockedRewards : []
    };
  }

  async function getState(playerIdRaw) {
    const playerId = sanitizePlayerId(playerIdRaw);
    if (!playerId) {
      return { status: 400, body: { ok: false, error: 'Invalid playerId' } };
    }
    const today = getUtcDateKey();
    const { doc, col, storage } = await loadDoc(playerId, today);
    if (isVipPlayerId(playerId) && (!doc.vipMaxed || (doc.calendar && doc.calendar.daysClaimed < 30))) {
      doc.vipMaxed = true;
      doc.calendar = {
        daysClaimed: 30,
        cycle: Math.max(1, (doc.calendar && doc.calendar.cycle) || 1),
        lastClaimDate: today
      };
      await saveDoc(doc, col);
    }
    return { status: 200, body: formatResponse(doc, storage, today) };
  }

  /**
   * Same device-key ownership as the leaderboard. A player's key is taken from their progression
   * record or, failing that, their (claimed) leaderboard record. Players already listed on the
   * public leaderboard are only claimed through a real run there, never from here.
   */
  async function checkProgressionOwner(doc, playerId, payload) {
    const admin = Guard.isAdmin(readEnvVar, payload.adminKey);
    let stored = doc.keyHash || '';
    let isPublic = false;
    if (!stored) {
      const db = await getMongoDb({ serverless });
      if (db) {
        const lb = await db
          .collection('leaderboard_scores')
          .findOne({ playerId }, { projection: { keyHash: 1 }, sort: { keyHash: -1 } });
        if (lb) {
          isPublic = true;
          if (lb.keyHash) stored = lb.keyHash;
        }
      }
    }
    const own = Guard.checkOwnership(stored, payload.playerKey, admin);
    if (!own.ok) return false;
    if (stored && !doc.keyHash) doc.keyHash = stored;
    else if (own.claimHash && !isPublic) doc.keyHash = own.claimHash;
    return true;
  }

  async function handleAction(payload) {
    const playerId = sanitizePlayerId(payload && payload.playerId);
    if (!playerId) {
      return { status: 400, body: { ok: false, error: 'Invalid playerId' } };
    }
    const action = typeof payload.action === 'string' ? payload.action : '';
    const today = getUtcDateKey();
    const { doc, col, storage } = await loadDoc(playerId, today);
    if (!(await checkProgressionOwner(doc, playerId, payload))) {
      return { status: 403, body: { ok: false, error: 'player key mismatch' } };
    }

    if (!doc.calendar) doc.calendar = { daysClaimed: 0, cycle: 1, lastClaimDate: null };
    if (!doc.quests) doc.quests = { stats: mergeStats(null, null), claimedIds: [] };
    if (!Array.isArray(doc.quests.claimedIds)) doc.quests.claimedIds = [];
    if (!Array.isArray(doc.unlockedRewards)) doc.unlockedRewards = [];
    if (!doc.daily || doc.daily.date !== today) {
      doc.daily = { date: today, progress: {}, claimedIds: [] };
    }

    if (action === 'claim_daily_gift') {
      if (doc.calendar.lastClaimDate === today) {
        return {
          status: 409,
          body: Object.assign(formatResponse(doc, storage, today), {
            ok: false,
            error: 'Already claimed today'
          })
        };
      }
      let nextDay = clampInt(doc.calendar.daysClaimed, 30) + 1;
      let cycle = Math.max(1, clampInt(doc.calendar.cycle, 999) || 1);
      if (nextDay > 30) {
        nextDay = 1;
        cycle += 1;
      }
      const rewardDef = CALENDAR_REWARDS[nextDay - 1] || CALENDAR_REWARDS[0];
      doc.calendar.daysClaimed = nextDay;
      doc.calendar.cycle = cycle;
      doc.calendar.lastClaimDate = today;

      let rewardGems = rewardDef.gems || 0;
      let unlockedItemId = null;
      if (rewardDef.type === 'item' && rewardDef.itemId) {
        if (!doc.unlockedRewards.includes(rewardDef.itemId)) {
          doc.unlockedRewards.push(rewardDef.itemId);
          unlockedItemId = rewardDef.itemId;
        } else {
          // Subsequent cycles convert already-owned milestone items into extra drops
          rewardGems += 150;
        }
      }

      await saveDoc(doc, col);
      return {
        status: 200,
        body: Object.assign(formatResponse(doc, storage, today), {
          claimedDay: nextDay,
          reward: {
            day: nextDay,
            type: rewardDef.type,
            gems: rewardGems,
            itemId: unlockedItemId || rewardDef.itemId || null,
            alreadyOwned: Boolean(rewardDef.itemId && !unlockedItemId)
          }
        })
      };
    }

    if (action === 'sync_stats') {
      doc.quests.stats = mergeStats(doc.quests.stats, payload.stats);
      if (payload.daily && typeof payload.daily === 'object') {
        const incProg = payload.daily.progress;
        if (incProg && typeof incProg === 'object') {
          const keys = Object.keys(incProg);
          for (let i = 0; i < keys.length && i < 12; i++) {
            const k = String(keys[i]).slice(0, 32);
            doc.daily.progress[k] = Math.max(
              clampInt(doc.daily.progress[k], 100000),
              clampInt(incProg[k], 100000)
            );
          }
        }
      }
      await saveDoc(doc, col);
      return { status: 200, body: formatResponse(doc, storage, today) };
    }

    if (action === 'claim_quest') {
      const questId = typeof payload.questId === 'string' ? payload.questId.trim() : '';
      const quest = QUEST_BY_ID[questId];
      if (!quest) {
        return { status: 400, body: { ok: false, error: 'Unknown questId' } };
      }
      if (payload.stats) {
        doc.quests.stats = mergeStats(doc.quests.stats, payload.stats);
      }
      if (doc.quests.claimedIds.includes(questId)) {
        return {
          status: 409,
          body: Object.assign(formatResponse(doc, storage, today), {
            ok: false,
            error: 'Quest already claimed'
          })
        };
      }
      const prog = getQuestProgress(quest, doc.quests.stats);
      if (prog < quest.target) {
        return {
          status: 400,
          body: Object.assign(formatResponse(doc, storage, today), {
            ok: false,
            error: 'Quest target not reached',
            progress: prog,
            target: quest.target
          })
        };
      }
      doc.quests.claimedIds.push(questId);
      await saveDoc(doc, col);
      return {
        status: 200,
        body: Object.assign(formatResponse(doc, storage, today), {
          claimedQuestId: questId,
          rewardGems: quest.rewardGems
        })
      };
    }

    if (action === 'claim_daily_mission') {
      const missionId = typeof payload.missionId === 'string' ? payload.missionId.trim().slice(0, 32) : '';
      if (!missionId) {
        return { status: 400, body: { ok: false, error: 'Invalid missionId' } };
      }
      if (!doc.daily.claimedIds.includes(missionId)) {
        doc.daily.claimedIds.push(missionId);
      }
      await saveDoc(doc, col);
      return {
        status: 200,
        body: Object.assign(formatResponse(doc, storage, today), {
          claimedMissionId: missionId
        })
      };
    }

    return { status: 400, body: { ok: false, error: 'Unknown action' } };
  }

  return {
    getState,
    handleAction
  };
}

module.exports = {
  createProgressionStore,
  CALENDAR_REWARDS,
  PERMANENT_QUESTS,
  getUtcDateKey
};
