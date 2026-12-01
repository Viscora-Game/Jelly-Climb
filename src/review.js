(function (global) {
  'use strict';

  const JellyGame = (global.JellyGame = global.JellyGame || {});

  const STORAGE_KEYS = Object.freeze({
    RUNS: 'jelly_climb_native_runs',
    LAST_PROMPT_AT: 'jelly_climb_review_last_at',
    PROMPT_COUNT: 'jelly_climb_review_count',
    RATED: 'jelly_climb_review_rated',
    TWA: 'jelly_climb_twa'
  });

  // Android rating card for the current TWA build is ready but switched off until the Android
  // app moves to a native (Capacitor) build, where the Play In-App Review API will be used.
  const ANDROID_TWA_RATE_CARD_ENABLED = false;

  const PLAY_STORE_PACKAGE = 'com.jellyclimb.arcade';
  const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${PLAY_STORE_PACKAGE}`;

  // When to ask for a rating (same rules on iOS and Android):
  //  - never before MIN_RUNS completed runs (tutorial excluded)
  //  - ask at a happy moment (new record or boss defeated) once MIN_RUNS is reached
  //  - if no happy moment ever comes, ask anyway after FALLBACK_RUNS runs
  //  - at most MAX_LIFETIME_PROMPTS times, at least MIN_COOLDOWN_MS apart, once per session
  const MIN_RUNS = 4;
  const FALLBACK_RUNS = 8;
  const MIN_COOLDOWN_MS = 21 * 24 * 60 * 60 * 1000; // 21 days between prompts
  const MAX_LIFETIME_PROMPTS = 2;

  let _pendingReview = false;
  let _promptedThisSession = false;

  function _isNative() {
    try {
      return Boolean(
        global.Capacitor &&
          typeof global.Capacitor.isNativePlatform === 'function' &&
          global.Capacitor.isNativePlatform()
      );
    } catch (_) {
      return false;
    }
  }

  /**
   * True inside the Android app (Trusted Web Activity). Chrome sets the referrer to
   * android-app://<package>/ on the TWA's first page load; we remember it for later loads.
   */
  function _isAndroidTwa() {
    try {
      const ref = (global.document && global.document.referrer) || '';
      if (ref.indexOf(`android-app://${PLAY_STORE_PACKAGE}`) === 0) {
        global.localStorage.setItem(STORAGE_KEYS.TWA, '1');
        return true;
      }
      return global.localStorage.getItem(STORAGE_KEYS.TWA) === '1';
    } catch (_) {
      return false;
    }
  }

  function _getPlugin(name) {
    try {
      return global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins[name]
        ? global.Capacitor.Plugins[name]
        : null;
    } catch (_) {
      return null;
    }
  }

  function _readInt(key) {
    try {
      const v = parseInt(global.localStorage.getItem(key) || '0', 10);
      return Number.isFinite(v) ? v : 0;
    } catch (_) {
      return 0;
    }
  }

  function _writeInt(key, val) {
    try {
      global.localStorage.setItem(key, String(Math.floor(val)));
    } catch (_) {}
  }

  function _canPromptNow() {
    if (_promptedThisSession) return false;
    if (_readInt(STORAGE_KEYS.RATED) > 0) return false;
    const count = _readInt(STORAGE_KEYS.PROMPT_COUNT);
    if (count >= MAX_LIFETIME_PROMPTS) return false;
    const lastAt = _readInt(STORAGE_KEYS.LAST_PROMPT_AT);
    if (lastAt > 0 && Date.now() - lastAt < MIN_COOLDOWN_MS) return false;
    return true;
  }

  /**
   * Initializes fullscreen native shell polish on iOS/Android (hidden status bar + splash hide).
   */
  function initNativeShell() {
    _isAndroidTwa(); // remember TWA launch as early as possible
    if (!_isNative()) return;
    try {
      const statusBar = _getPlugin('StatusBar');
      if (statusBar && typeof statusBar.hide === 'function') {
        statusBar.hide().catch(function () {});
      }
      const splash = _getPlugin('SplashScreen');
      if (splash && typeof splash.hide === 'function') {
        global.setTimeout(function () {
          splash.hide().catch(function () {});
        }, 350);
      }
    } catch (_) {}
  }

  /**
   * Called when a player defeats a Boss — queues a review prompt for the end of the run
   * so we never interrupt mid-climb slingshot action!
   */
  function onBossDefeated() {
    _pendingReview = true;
  }

  function _markPrompted() {
    _pendingReview = false;
    _promptedThisSession = true;
    _writeInt(STORAGE_KEYS.LAST_PROMPT_AT, Date.now());
    _writeInt(STORAGE_KEYS.PROMPT_COUNT, _readInt(STORAGE_KEYS.PROMPT_COUNT) + 1);
  }

  function _strings() {
    try {
      const game = JellyGame.instance;
      if (game && typeof game.t === 'function') return game.t() || {};
    } catch (_) {}
    return {};
  }

  /** Android (TWA): in-game "Enjoying Jelly Climb?" card that links to the Play Store listing. */
  function _showAndroidRateCard() {
    const doc = global.document;
    const overlay = doc && doc.getElementById('rate-overlay');
    if (!overlay) return false;
    const tr = _strings();
    const setText = (id, text) => {
      const el = doc.getElementById(id);
      if (el && text) el.textContent = text;
    };
    setText('rate-title', tr.rateTitle);
    setText('rate-body', tr.rateBody);
    setText('rate-later-btn', tr.rateLater);
    setText('rate-now-btn', tr.rateNow);

    const close = () => overlay.classList.remove('open');
    const laterBtn = doc.getElementById('rate-later-btn');
    const nowBtn = doc.getElementById('rate-now-btn');
    if (laterBtn) {
      laterBtn.onclick = () => close();
    }
    if (nowBtn) {
      nowBtn.onclick = () => {
        _writeInt(STORAGE_KEYS.RATED, 1);
        close();
        try {
          global.open(PLAY_STORE_URL, '_blank', 'noopener');
        } catch (_) {
          global.location.href = PLAY_STORE_URL;
        }
      };
    }
    overlay.classList.add('open');
    return true;
  }

  /**
   * Called after a completed run ends cleanly (on the death summary).
   * iOS: Apple SKStoreReviewController (the only rating prompt Apple allows).
   * Android app (TWA): in-game rating card linking to Google Play.
   * Web browser: nothing.
   */
  async function maybePromptAfterRun(opts) {
    const info = opts || {};
    if (info.isTutorial) return false;
    const native = _isNative();
    const twa = !native && ANDROID_TWA_RATE_CARD_ENABLED && _isAndroidTwa();
    if (!native && !twa) return false;

    const runs = _readInt(STORAGE_KEYS.RUNS) + 1;
    _writeInt(STORAGE_KEYS.RUNS, runs);

    if (runs < MIN_RUNS) return false;
    const happyMoment =
      _pendingReview ||
      Boolean(info.bossesDefeatedThisRun > 0) ||
      Boolean(info.isNewRecord && (info.meters || 0) >= 60);
    const shouldAsk = happyMoment || runs >= FALLBACK_RUNS;
    if (!shouldAsk || !_canPromptNow()) return false;

    if (native) {
      const plugin = _getPlugin('InAppReview');
      if (!plugin || typeof plugin.requestReview !== 'function') return false;
      _markPrompted();
      try {
        await plugin.requestReview();
        return true;
      } catch (_) {
        return false;
      }
    }

    if (_showAndroidRateCard()) {
      _markPrompted();
      return true;
    }
    return false;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initNativeShell);
  } else {
    initNativeShell();
  }

  JellyGame.Review = Object.freeze({
    initNativeShell,
    onBossDefeated,
    maybePromptAfterRun
  });
})(window);
