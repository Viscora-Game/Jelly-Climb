(function (global) {
  'use strict';

  const JellyGame = (global.JellyGame = global.JellyGame || {});

  const STORAGE_KEYS = Object.freeze({
    RUNS: 'jelly_climb_native_runs',
    LAST_PROMPT_AT: 'jelly_climb_review_last_at',
    PROMPT_COUNT: 'jelly_climb_review_count'
  });

  // When to ask for a rating (native app):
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

  /**
   * Called after a completed run ends cleanly (on the death summary).
   * iOS: Apple SKStoreReviewController (the only rating prompt Apple allows).
   * Web browser: nothing.
   */
  async function maybePromptAfterRun(opts) {
    const info = opts || {};
    if (info.isTutorial) return false;
    if (!_isNative()) return false;

    const runs = _readInt(STORAGE_KEYS.RUNS) + 1;
    _writeInt(STORAGE_KEYS.RUNS, runs);

    if (runs < MIN_RUNS) return false;
    const happyMoment =
      _pendingReview ||
      Boolean(info.bossesDefeatedThisRun > 0) ||
      Boolean(info.isNewRecord && (info.meters || 0) >= 60);
    const shouldAsk = happyMoment || runs >= FALLBACK_RUNS;
    if (!shouldAsk || !_canPromptNow()) return false;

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
