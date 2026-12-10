'use strict';

let MongoClient = null;
let mongoLoadError = null;
try {
  ({ MongoClient } = require('mongodb'));
} catch (err) {
  mongoLoadError = err && err.message ? err.message : String(err);
}

function setMongoClient(ClientClass) {
  if (typeof ClientClass === 'function') {
    MongoClient = ClientClass;
    mongoLoadError = null;
  }
}

function readEnvVar(key) {
  try {
    if (
      typeof globalThis !== 'undefined' &&
      globalThis.Netlify &&
      globalThis.Netlify.env &&
      typeof globalThis.Netlify.env.get === 'function'
    ) {
      const val = globalThis.Netlify.env.get(key);
      if (val) return val;
    }
  } catch (_) {}
  return process.env[key];
}

const ALLOWED_MODES = new Set(['classic', 'rising']);
const ALLOWED_COLORS = new Set(['mint', 'coral', 'azure', 'amber', 'violet']);
const ACCESSORY_SLOT_MAP = Object.freeze({
  leaf: 'head',
  headband: 'head',
  cap: 'head',
  beanie: 'head',
  wizard: 'head',
  crown: 'head',
  halo: 'head',
  horns: 'head',
  slimeCrown: 'head',
  pharaoh: 'head',
  glasses: 'face',
  roundglasses: 'face',
  heartglasses: 'face',
  shades: 'face',
  goggles: 'face',
  monocle: 'face',
  visor: 'face',
  starShades: 'face',
  pixelShades: 'face',
  cyberGoggles: 'face',
  aviator: 'face',
  fireShades: 'face',
  catEye: 'face',
  cyclopsEye: 'face',
  cape: 'back',
  jetpack: 'back',
  wings: 'back',
  seraphWings: 'back',
  crystalWings: 'back',
  shadowCape: 'back',
  dragonWings: 'back',
  starBooster: 'back',
  katana: 'back',
  butterflyWings: 'back',
  soccer: 'skin',
  basketball: 'skin',
  tennis: 'skin',
  eightBall: 'skin',
  prismatic: 'skin',
  magmaCore: 'skin',
  galaxy: 'skin',
  goldIngot: 'skin',
  iceCrystal: 'skin',
  watermelon: 'skin'
});
const COLLECTION_NAME = 'leaderboard_scores';
const NickFilter = require('../src/nickFilter.js');
const Guard = require('./leaderboardGuard.js');

let sharedClient = null;
let sharedCollection = null;
let initPromise = null;
let lastMongoError = null;

function sanitizePlayerId(raw) {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim();
  if (!/^[a-zA-Z0-9_-]{6,64}$/.test(cleaned)) return null;
  return cleaned;
}

function sanitizeNickname(raw, playerId) {
  if (typeof raw !== 'string') return playerId ? NickFilter.defaultNickname(playerId) : 'JELLY';
  const stripped = raw
    .replace(/[<>&"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 12);
  if (stripped.length < 2) return playerId ? NickFilter.defaultNickname(playerId) : 'JELLY';
  // Offensive names are replaced with the automatic default name (JELLY-XXXX)
  return NickFilter.cleanNickname(stripped, playerId);
}

function sanitizeMode(raw) {
  return ALLOWED_MODES.has(raw) ? raw : null;
}

function sanitizeColor(raw) {
  return ALLOWED_COLORS.has(raw) ? raw : 'mint';
}

function sanitizeAccessory(raw) {
  if (typeof raw !== 'string' || !raw.trim() || raw === 'none') {
    return 'none';
  }
  const chosen = { head: null, face: null, back: null, skin: null };
  const parts = raw.split('+');
  for (let i = 0; i < parts.length; i++) {
    const id = parts[i].trim();
    const slot = ACCESSORY_SLOT_MAP[id];
    if (slot) {
      chosen[slot] = id;
    }
  }
  // Priority: skin -> head -> face -> back; strictly <= 32 chars so MongoDB's $jsonSchema validator never rejects!
  const ordered = [chosen.skin, chosen.head, chosen.face, chosen.back].filter(Boolean);
  if (ordered.length === 0) return 'none';
  const kept = [];
  let totalLen = 0;
  for (let i = 0; i < ordered.length; i++) {
    const item = ordered[i];
    const addLen = kept.length === 0 ? item.length : item.length + 1;
    if (totalLen + addLen <= 32) {
      kept.push(item);
      totalLen += addLen;
    }
  }
  return kept.length > 0 ? kept.join('+') : ordered[0].slice(0, 32);
}

function sanitizeMeters(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(100000, Math.floor(num)));
}

function sanitizeTempo(raw) {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 1;
  return Math.max(1, Math.min(5, Math.floor(num)));
}

function formatPublicEntry(doc, rank) {
  return {
    rank,
    playerId: doc.playerId,
    // Mask any offensive name already stored in the database
    nickname: NickFilter.cleanNickname(doc.nickname, doc.playerId),
    mode: doc.mode,
    meters: doc.meters,
    maxTempo: doc.maxTempo || 1,
    color: doc.color || 'mint',
    accessory: doc.accessory || 'none',
    updatedAt: doc.updatedAt instanceof Date ? doc.updatedAt.toISOString() : doc.updatedAt
  };
}

function sortEntries(a, b) {
  if (b.meters !== a.meters) return b.meters - a.meters;
  const ta = new Date(a.updatedAt).getTime();
  const tb = new Date(b.updatedAt).getTime();
  return ta - tb;
}

/**
 * Initializes and caches a single MongoClient across invocations/requests.
 * Pool sizes adapt cleanly to serverless vs long-running server environments.
 */
async function ensureMongoCollection({ serverless = false } = {}) {
  const uri = (readEnvVar('MONGODB_URI') || '').trim();
  const dbName = (readEnvVar('MONGODB_DB_NAME') || 'jelly_climb').trim();

  if (!uri) {
    lastMongoError = 'MONGODB_URI not configured';
    return null;
  }

  if (!MongoClient) {
    lastMongoError = 'MongoClient unavailable' + (mongoLoadError ? ': ' + mongoLoadError : '');
    return null;
  }

  if (sharedCollection) {
    return sharedCollection;
  }

  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      // Serverless Functions share one small pool per warm instance (no pinned min idle sockets),
      // while traditional Node HTTP servers maintain 2 warm sockets and higher burst pool ceiling.
      const poolOpts = serverless
        ? {
            maxPoolSize: 5,
            minPoolSize: 0,
            maxIdleTimeMS: 20000,
            connectTimeoutMS: 8000,
            socketTimeoutMS: 20000,
            serverSelectionTimeoutMS: 5000
          }
        : {
            maxPoolSize: 20,
            minPoolSize: 2,
            maxIdleTimeMS: 120000,
            connectTimeoutMS: 8000,
            socketTimeoutMS: 20000,
            serverSelectionTimeoutMS: 5000
          };

      sharedClient = new MongoClient(uri, poolOpts);
      await sharedClient.connect();
      const db = sharedClient.db(dbName);

      const validator = {
        $jsonSchema: {
          bsonType: 'object',
          required: ['playerId', 'nickname', 'mode', 'meters', 'maxTempo', 'color', 'accessory', 'updatedAt'],
          properties: {
            playerId: { bsonType: 'string', minLength: 6, maxLength: 64 },
            nickname: { bsonType: 'string', minLength: 2, maxLength: 14 },
            mode: { enum: ['classic', 'rising'] },
            meters: { bsonType: ['int', 'long', 'double'], minimum: 0, maximum: 100000 },
            maxTempo: { bsonType: ['int', 'long', 'double'], minimum: 1, maximum: 5 },
            color: { bsonType: 'string', minLength: 1, maxLength: 24 },
            accessory: { bsonType: 'string', minLength: 1, maxLength: 80 },
            keyHash: { bsonType: 'string', minLength: 64, maxLength: 64 },
            updatedAt: { bsonType: 'date' }
          }
        }
      };

      const col = db.collection(COLLECTION_NAME);

      // Idempotent schema/index setup (collection + validator + 2 indexes).
      const ensureSchema = async () => {
        const existingCols = await db.listCollections({ name: COLLECTION_NAME }).toArray();
        if (existingCols.length === 0) {
          await db.createCollection(COLLECTION_NAME, {
            validator,
            validationLevel: 'moderate',
            validationAction: 'error'
          });
        } else {
          await db
            .command({
              collMod: COLLECTION_NAME,
              validator,
              validationLevel: 'moderate',
              validationAction: 'error'
            })
            .catch(() => {});
        }
        await col.createIndex({ playerId: 1, mode: 1 }, { unique: true, name: 'uniq_player_mode' });
        await col.createIndex({ mode: 1, meters: -1, updatedAt: 1 }, { name: 'idx_mode_leaderboard' });
        // Pin penalized cheaters to the penalty score (idempotent)
        const banned = Guard.penalizedIds(readEnvVar);
        if (banned.length) {
          await col.updateMany(
            { playerId: { $in: banned }, meters: { $gt: Guard.PENALTY_METERS } },
            { $set: { meters: Guard.PENALTY_METERS } }
          );
        }
      };

      if (serverless) {
        // Serverless cold starts: the schema already exists in production, so do not make the
        // player's request wait for 3 extra database round trips. Verify it in the background.
        ensureSchema().catch((err) => {
          lastMongoError = 'schema check: ' + err.message;
        });
      } else {
        await ensureSchema();
      }

      sharedCollection = col;
      lastMongoError = null;
      return sharedCollection;
    } catch (err) {
      lastMongoError = err.message;
      sharedCollection = null;
      if (sharedClient) {
        try {
          await sharedClient.close();
        } catch (_) {}
        sharedClient = null;
      }
      return null;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

async function getMongoDb({ serverless = false } = {}) {
  const col = await ensureMongoCollection({ serverless });
  if (!col || !sharedClient) return null;
  const dbName = (readEnvVar('MONGODB_DB_NAME') || 'jelly_climb').trim();
  return sharedClient.db(dbName);
}

async function closeMongoClient() {
  if (sharedClient) {
    try {
      await sharedClient.close();
    } catch (_) {}
    sharedClient = null;
    sharedCollection = null;
  }
}

function getFallbackCounts(entries) {
  let classic = 0;
  let rising = 0;
  for (const e of entries) {
    if (e.mode === 'classic') classic++;
    else if (e.mode === 'rising') rising++;
  }
  return { classic, rising };
}

function createLeaderboardStore({
  serverless = false,
  getEntries = () => [],
  setEntries = () => {},
  storageLabel = serverless ? 'ephemeral' : 'local'
} = {}) {
  async function getCol() {
    return ensureMongoCollection({ serverless });
  }

  async function getHealthStats() {
    const col = await getCol();
    if (col) {
      try {
        const [classicCount, risingCount] = await Promise.all([
          col.countDocuments({ mode: 'classic' }),
          col.countDocuments({ mode: 'rising' })
        ]);
        return {
          ok: true,
          storage: 'mongodb',
          dbConnected: true,
          counts: { classic: classicCount, rising: risingCount }
        };
      } catch (err) {
        lastMongoError = err.message;
      }
    }

    return {
      ok: true,
      storage: storageLabel,
      dbConnected: false,
      error: lastMongoError,
      counts: getFallbackCounts(getEntries())
    };
  }

  async function queryLeaderboard(mode, playerId, limit = 50) {
    const safeLimit = Math.max(1, Math.min(100, Number(limit) || 50));
    const col = await getCol();

    if (col) {
      const [topDocs, totalPlayers, playerDoc] = await Promise.all([
        col
          .find({ mode }, { projection: { _id: 0 } })
          .sort({ meters: -1, updatedAt: 1 })
          .limit(safeLimit)
          .toArray(),
        col.countDocuments({ mode }),
        playerId ? col.findOne({ playerId, mode }, { projection: { _id: 0 } }) : null
      ]);

      let playerRank = null;
      if (playerDoc) {
        const ahead = await col.countDocuments({
          mode,
          $or: [
            { meters: { $gt: playerDoc.meters } },
            { meters: playerDoc.meters, updatedAt: { $lt: playerDoc.updatedAt } }
          ]
        });
        playerRank = ahead + 1;
      }

      return {
        ok: true,
        storage: 'mongodb',
        mode,
        totalPlayers,
        entries: topDocs.map((d, idx) => formatPublicEntry(d, idx + 1)),
        playerEntry: playerDoc ? formatPublicEntry(playerDoc, playerRank) : null,
        playerRank
      };
    }

    const entries = getEntries();
    const filtered = entries.filter((e) => e.mode === mode).sort(sortEntries);
    const sliced = filtered.slice(0, safeLimit).map((d, idx) => formatPublicEntry(d, idx + 1));

    let playerEntry = null;
    let playerRank = null;
    if (playerId) {
      const idx = filtered.findIndex((e) => e.playerId === playerId);
      if (idx !== -1) {
        playerRank = idx + 1;
        playerEntry = formatPublicEntry(filtered[idx], playerRank);
      }
    }

    return {
      ok: true,
      storage: storageLabel,
      mode,
      totalPlayers: filtered.length,
      entries: sliced,
      playerEntry,
      playerRank
    };
  }

  async function submitScore(payload, client = null) {
    const playerId = sanitizePlayerId(payload.playerId);
    const mode = sanitizeMode(payload.mode);
    const penalized = Guard.isPenalized(readEnvVar, playerId);
    const meters = penalized && payload.meters !== undefined ? Guard.PENALTY_METERS : sanitizeMeters(payload.meters);

    if (!playerId || !mode || meters === null) {
      return { status: 400, body: { ok: false, error: 'Invalid playerId, mode, or meters' } };
    }

    const admin = Guard.isAdmin(readEnvVar, payload.adminKey);
    let runOk = false;
    if (!admin) {
      if (payload.runToken) {
        const run = Guard.verifyRunToken(readEnvVar, payload.runToken, playerId, mode);
        if (!run.ok) {
          return { status: 403, body: { ok: false, error: run.reason } };
        }
        runOk = true;
        if (meters > Guard.maxPlausibleMeters(run.elapsedSec)) {
          return { status: 403, body: { ok: false, error: 'score not plausible for run time' } };
        }
      } else if (!Guard.isIosAppRequest(client) && meters > Guard.legacyMaxMeters(readEnvVar)) {
        // Web / Android always send run tokens; token-less posts there are capped.
        // The current iOS app has no run tokens yet, so it stays uncapped until its next build.
        return { status: 403, body: { ok: false, error: 'run token required' } };
      }
    }

    const nickname = sanitizeNickname(payload.nickname, playerId);
    const maxTempo = sanitizeTempo(payload.maxTempo);
    const color = sanitizeColor(payload.color);
    const accessory = sanitizeAccessory(payload.accessory);
    const now = new Date();
    const col = await getCol();

    if (col) {
      const owner = await col.findOne({ playerId, keyHash: { $exists: true } }, { projection: { keyHash: 1 } });
      const own = Guard.checkOwnership(owner && owner.keyHash, payload.playerKey, admin);
      if (!own.ok) {
        return { status: 403, body: { ok: false, error: 'player key mismatch' } };
      }
      // Unclaimed (pre-protection) records can only be claimed by a real run (valid run token),
      // so knowing a public playerId is not enough to take over someone's record.
      const claimHash = own.claimHash && (runOk || admin) ? own.claimHash : '';
      const anyDoc = owner ? null : await col.findOne({ playerId }, { projection: { nickname: 1, color: 1, accessory: 1 } });
      const canEditProfile = admin || !!owner || !!claimHash || !anyDoc;
      const profile = canEditProfile
        ? { nickname, color, accessory }
        : { nickname: anyDoc.nickname, color: anyDoc.color || 'mint', accessory: anyDoc.accessory || 'none' };

      if (penalized) {
        await col.updateMany(
          { playerId, meters: { $gt: Guard.PENALTY_METERS } },
          { $set: { meters: Guard.PENALTY_METERS } }
        );
      }
      const existing = await col.findOne({ playerId, mode });
      let isNewBest = false;

      if (!existing) {
        isNewBest = true;
        const doc = {
          playerId,
          nickname: profile.nickname,
          mode,
          meters,
          maxTempo,
          color: profile.color,
          accessory: profile.accessory,
          createdAt: now,
          updatedAt: now
        };
        if (claimHash) doc.keyHash = claimHash;
        await col.insertOne(doc);
      } else if (meters > existing.meters) {
        isNewBest = true;
        await col.updateOne(
          { playerId, mode },
          {
            $set: {
              ...profile,
              meters,
              maxTempo: Math.max(existing.maxTempo || 1, maxTempo),
              updatedAt: now
            }
          }
        );
      } else {
        await col.updateOne(
          { playerId, mode },
          {
            $set: {
              ...profile,
              maxTempo: Math.max(existing.maxTempo || 1, maxTempo)
            }
          }
        );
      }

      const shared = { ...profile };
      if (claimHash) shared.keyHash = claimHash;
      await col.updateMany({ playerId }, { $set: shared });

      const updatedDoc = await col.findOne({ playerId, mode }, { projection: { _id: 0 } });
      const ahead = await col.countDocuments({
        mode,
        $or: [
          { meters: { $gt: updatedDoc.meters } },
          { meters: updatedDoc.meters, updatedAt: { $lt: updatedDoc.updatedAt } }
        ]
      });
      const rank = ahead + 1;

      return {
        status: 200,
        body: {
          ok: true,
          storage: 'mongodb',
          isNewBest,
          rank,
          entry: formatPublicEntry(updatedDoc, rank)
        }
      };
    }

    const entries = [...getEntries()];
    const ownerEntry = entries.find((e) => e.playerId === playerId && e.keyHash);
    const own = Guard.checkOwnership(ownerEntry && ownerEntry.keyHash, payload.playerKey, admin);
    if (!own.ok) {
      return { status: 403, body: { ok: false, error: 'player key mismatch' } };
    }
    const claimHash = own.claimHash && (runOk || admin) ? own.claimHash : '';
    const anyEntry = ownerEntry ? null : entries.find((e) => e.playerId === playerId);
    const canEditProfile = admin || !!ownerEntry || !!claimHash || !anyEntry;
    const profile = canEditProfile
      ? { nickname, color, accessory }
      : { nickname: anyEntry.nickname, color: anyEntry.color || 'mint', accessory: anyEntry.accessory || 'none' };
    if (penalized) {
      for (const e of entries) {
        if (e.playerId === playerId && e.meters > Guard.PENALTY_METERS) e.meters = Guard.PENALTY_METERS;
      }
    }
    const existing = entries.find((e) => e.playerId === playerId && e.mode === mode);
    let isNewBest = false;
    if (!existing) {
      isNewBest = true;
      entries.push({
        playerId,
        nickname: profile.nickname,
        mode,
        meters,
        maxTempo,
        color: profile.color,
        accessory: profile.accessory,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString()
      });
    } else if (meters > existing.meters) {
      isNewBest = true;
      existing.meters = meters;
      existing.maxTempo = Math.max(existing.maxTempo || 1, maxTempo);
      Object.assign(existing, profile);
      existing.updatedAt = now.toISOString();
    }

    for (const e of entries) {
      if (e.playerId === playerId) {
        Object.assign(e, profile);
        if (claimHash) e.keyHash = claimHash;
      }
    }
    setEntries(entries);

    const sorted = entries.filter((e) => e.mode === mode).sort(sortEntries);
    const idx = sorted.findIndex((e) => e.playerId === playerId);
    const rank = idx + 1;

    return {
      status: 200,
      body: {
        ok: true,
        storage: storageLabel,
        isNewBest,
        rank,
        entry: formatPublicEntry(sorted[idx], rank)
      }
    };
  }

  async function updateProfile(payload) {
    const playerId = sanitizePlayerId(payload.playerId);
    if (!playerId) {
      return { status: 400, body: { ok: false, error: 'Invalid playerId' } };
    }

    const nickname = sanitizeNickname(payload.nickname, playerId);
    const color = sanitizeColor(payload.color);
    const accessory = sanitizeAccessory(payload.accessory);
    const admin = Guard.isAdmin(readEnvVar, payload.adminKey);
    const col = await getCol();

    if (col) {
      const owner = await col.findOne({ playerId, keyHash: { $exists: true } }, { projection: { keyHash: 1 } });
      const own = Guard.checkOwnership(owner && owner.keyHash, payload.playerKey, admin);
      if (!own.ok) {
        return { status: 403, body: { ok: false, error: 'player key mismatch' } };
      }
      // Renames never claim a record: an unclaimed record is renamed by its next real run
      if (!owner && !admin && (await col.findOne({ playerId }, { projection: { _id: 1 } }))) {
        return { status: 403, body: { ok: false, error: 'record not claimed yet' } };
      }
      const res = await col.updateMany({ playerId }, { $set: { nickname, color, accessory } });
      return {
        status: 200,
        body: { ok: true, storage: 'mongodb', modifiedCount: res.modifiedCount }
      };
    }

    const entries = [...getEntries()];
    const ownerEntry = entries.find((e) => e.playerId === playerId && e.keyHash);
    const ownLocal = Guard.checkOwnership(ownerEntry && ownerEntry.keyHash, payload.playerKey, admin);
    if (!ownLocal.ok) {
      return { status: 403, body: { ok: false, error: 'player key mismatch' } };
    }
    if (!ownerEntry && !admin && entries.some((e) => e.playerId === playerId)) {
      return { status: 403, body: { ok: false, error: 'record not claimed yet' } };
    }
    let modified = 0;
    for (const e of entries) {
      if (e.playerId === playerId) {
        e.nickname = nickname;
        e.color = color;
        e.accessory = accessory;
        modified++;
      }
    }
    if (modified > 0) setEntries(entries);

    return {
      status: 200,
      body: { ok: true, storage: storageLabel, modifiedCount: modified }
    };
  }

  async function deletePlayerRecords(playerIdRaw, { playerKey = '', adminKey = '' } = {}) {
    const playerId = sanitizePlayerId(playerIdRaw);
    if (!playerId) {
      return { status: 400, body: { ok: false, error: 'Invalid playerId' } };
    }
    const admin = Guard.isAdmin(readEnvVar, adminKey);

    const col = await getCol();
    if (col) {
      const owner = await col.findOne({ playerId, keyHash: { $exists: true } }, { projection: { keyHash: 1 } });
      const own = Guard.checkOwnership(owner && owner.keyHash, playerKey, admin);
      // Unclaimed (legacy) records may only be removed by their key-holder or an admin
      if (!own.ok || (!owner && !admin)) {
        return { status: 403, body: { ok: false, error: 'player key mismatch' } };
      }
      const res = await col.deleteMany({ playerId });
      return {
        status: 200,
        body: { ok: true, storage: 'mongodb', deletedCount: res.deletedCount }
      };
    }

    const entries = getEntries();
    const ownerEntry = entries.find((e) => e.playerId === playerId && e.keyHash);
    const ownLocal = Guard.checkOwnership(ownerEntry && ownerEntry.keyHash, playerKey, admin);
    if (!ownLocal.ok || (!ownerEntry && !admin && entries.some((e) => e.playerId === playerId))) {
      return { status: 403, body: { ok: false, error: 'player key mismatch' } };
    }
    const filtered = entries.filter((e) => e.playerId !== playerId);
    const deleted = entries.length - filtered.length;
    if (deleted > 0) setEntries(filtered);

    return {
      status: 200,
      body: { ok: true, storage: storageLabel, deletedCount: deleted }
    };
  }

  function startRun(payload) {
    const playerId = sanitizePlayerId(payload && payload.playerId);
    const mode = sanitizeMode(payload && payload.mode);
    if (!playerId || !mode) {
      return { status: 400, body: { ok: false, error: 'Invalid playerId or mode' } };
    }
    return { status: 200, body: { ok: true, runToken: Guard.issueRunToken(readEnvVar, playerId, mode) } };
  }

  return {
    getHealthStats,
    queryLeaderboard,
    startRun,
    submitScore,
    updateProfile,
    deletePlayerRecords
  };
}

module.exports = {
  createLeaderboardStore,
  ensureMongoCollection,
  getMongoDb,
  readEnvVar,
  closeMongoClient,
  setMongoClient,
  sanitizePlayerId,
  sanitizeNickname,
  sanitizeMode,
  sanitizeMeters
};
