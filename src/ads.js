(function (global) {
  'use strict';

  const JellyGame = (global.JellyGame = global.JellyGame || {});

  /**
   * Native Google AdMob adapter (@capacitor-community/admob).
   * Supports:
   *  - Optional Rewarded Ads: 'revive' & 'doubleDrops' (Death screen buttons)
   *  - Paced Interstitial Ad: every 3 completed runs (skipped if player already watched a Rewarded Ad
   *    on that run, with a 45s minimum cooldown)
   */
  const CONFIG = Object.freeze({
    PLATFORM_ENABLED: Object.freeze({
      ios: true,
      android: false
    }),
    INTERSTITIAL_EVERY_RUNS: 3,
    INTERSTITIAL_MIN_COOLDOWN_MS: 45000,
    UNIT_IDS: Object.freeze({
      ios: Object.freeze({
        revive: 'ca-app-pub-5810332619798187/1845592682',
        doubleDrops: 'ca-app-pub-5810332619798187/1845592682',
        interstitial: 'ca-app-pub-5810332619798187/6839025371'
      })
    })
  });

  let _initialized = false;
  let _busy = false;
  let _completedRunsSinceInterstitial = 0;
  let _lastInterstitialAt = 0;

  function _isNativePlatform() {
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

  function _getPlatform() {
    try {
      if (global.Capacitor && typeof global.Capacitor.getPlatform === 'function') {
        const p = global.Capacitor.getPlatform();
        if (p === 'ios' || p === 'android') return p;
      }
    } catch (_) {}
    try {
      if (global.navigator && /iPhone|iPad|iPod/i.test(global.navigator.userAgent || '')) {
        return 'ios';
      }
    } catch (_) {}
    return 'android';
  }

  function _getUnitId(placement) {
    const bucket = CONFIG.UNIT_IDS[_getPlatform()];
    return bucket && bucket[placement] ? bucket[placement] : '';
  }

  function _getAdMobPlugin() {
    try {
      return global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.AdMob
        ? global.Capacitor.Plugins.AdMob
        : null;
    } catch (_) {
      return null;
    }
  }

  // Google UMP (GDPR / UK consent) state. Outside the EEA/UK Google reports NOT_REQUIRED and
  // nothing is shown. No ads are requested until Google confirms that they may be; if the
  // consent check fails (e.g. offline) ads stay off and it is repeated while the player is not in a run.
  const _consent = {
    canRequestAds: false,
    privacyOptionsRequired: false,
    status: 'UNKNOWN'
  };
  const CONSENT_RETRY_MS = 30000;
  let _consentChecked = false;
  let _consentRetryTimer = null;
  let _initPromise = null;

  function _isPlatformEnabled() {
    if (!_isNativePlatform()) return false;
    const plat = _getPlatform();
    return Boolean(CONFIG.PLATFORM_ENABLED[plat]);
  }

  function isEnabled() {
    return _isPlatformEnabled() && _consent.canRequestAds;
  }

  function _applyConsentInfo(info) {
    if (!info) return;
    if (typeof info.canRequestAds === 'boolean') {
      _consent.canRequestAds = info.canRequestAds;
    }
    if (typeof info.status === 'string') {
      _consent.status = info.status;
    }
    if (info.privacyOptionsRequirementStatus) {
      _consent.privacyOptionsRequired = info.privacyOptionsRequirementStatus === 'REQUIRED';
    }
  }

  /**
   * Google User Messaging Platform: asks Google whether this user needs a consent message
   * (EEA/UK) and shows the message configured in AdMob → Privacy & messaging if required.
   */
  async function _gatherConsent(admob) {
    if (typeof admob.requestConsentInfo !== 'function') return;
    try {
      const info = await admob.requestConsentInfo();
      _consentChecked = true;
      _applyConsentInfo(info);
      if (info && info.status === 'REQUIRED' && info.isConsentFormAvailable && typeof admob.showConsentForm === 'function') {
        try {
          _applyConsentInfo(await admob.showConsentForm());
        } catch (_) {}
      }
    } catch (_) {
      // Consent info unavailable: ads stay off until a later check succeeds
    }
  }

  /**
   * Reads one IAB TCF value that Google UMP stores in the app's standard UserDefaults.
   * Uses @capacitor/preferences in its 'NativeStorage' mode (no key prefix). Returns null if unavailable.
   */
  async function _readTcfValue(key) {
    try {
      const prefs = global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Preferences;
      if (!prefs || typeof prefs.get !== 'function') return null;
      if (typeof prefs.configure === 'function') {
        await prefs.configure({ group: 'NativeStorage' });
      }
      const res = await prefs.get({ key: key });
      return res && typeof res.value === 'string' ? res.value : null;
    } catch (_) {
      return null;
    }
  }

  /**
   * Apple Guideline 5.1.1(iv): the App Tracking Transparency prompt may only follow the GDPR
   * message if the user agreed there. Where GDPR applies, ATT is shown only when the user gave
   * consent for TCF Purpose 1 (store/access information on a device). If the answer cannot be
   * read, ATT is not shown.
   */
  async function _mayAskTracking(consentStatus) {
    const gdprApplies = await _readTcfValue('IABTCF_gdprApplies');
    const gdprMessageUsed = consentStatus === 'REQUIRED' || consentStatus === 'OBTAINED';
    if (gdprApplies === '1' || gdprMessageUsed) {
      const purposeConsents = await _readTcfValue('IABTCF_PurposeConsents');
      return Boolean(purposeConsents && purposeConsents.charAt(0) === '1');
    }
    return true;
  }

  async function _requestTrackingIfAllowed(admob) {
    if (_getPlatform() !== 'ios' || typeof admob.requestTrackingAuthorization !== 'function') return;
    if (!(await _mayAskTracking(_consent.status))) return;
    try {
      await admob.requestTrackingAuthorization();
    } catch (_) {}
  }

  /** Repeats a failed consent check, but only on the menu or game-over screen. */
  function _scheduleConsentRetry() {
    if (_consentRetryTimer) return;
    _consentRetryTimer = global.setTimeout(function () {
      _consentRetryTimer = null;
      const game = JellyGame.instance;
      const inRun = Boolean(game && game.state === 'playing');
      const offline = Boolean(global.navigator && global.navigator.onLine === false);
      if (inRun || offline) {
        _scheduleConsentRetry();
        return;
      }
      init().catch(function () {});
    }, CONSENT_RETRY_MS);
  }

  async function init() {
    if (!_isPlatformEnabled()) return false;
    if (_initialized) return true;
    if (_initPromise) return _initPromise;
    const admob = _getAdMobPlugin();
    if (!admob || typeof admob.initialize !== 'function') return false;

    _initPromise = (async () => {
      try {
        // 1) GDPR / UK consent message (Google UMP) first, as Google requires
        await _gatherConsent(admob);
        if (!_consentChecked) {
          _scheduleConsentRetry();
          return false;
        }
        // 2) Apple App Tracking Transparency prompt, never after "Do not consent" in the GDPR message
        await _requestTrackingIfAllowed(admob);
        // 3) Only start the Mobile Ads SDK when Google says ads may be requested
        if (!_consent.canRequestAds) return false;
        await admob.initialize({
          initializeForTesting: false,
          // The game is for all ages: only ads rated for general audiences (G)
          maxAdContentRating: 'General'
        });
        _initialized = true;
        return true;
      } catch (_) {
        return false;
      } finally {
        _initPromise = null;
      }
    })();
    return _initPromise;
  }

  /** True when Google requires an in-app entry point to change ad consent (EEA/UK users). */
  function privacyOptionsRequired() {
    return _isPlatformEnabled() && _consent.privacyOptionsRequired;
  }

  /** Re-opens Google's consent form so the user can change their ad privacy choices. */
  async function showPrivacyOptions() {
    const admob = _getAdMobPlugin();
    if (!admob || typeof admob.showPrivacyOptionsForm !== 'function') return false;
    try {
      await admob.showPrivacyOptionsForm();
      if (typeof admob.requestConsentInfo === 'function') {
        try {
          _applyConsentInfo(await admob.requestConsentInfo());
        } catch (_) {}
      }
      // The user may have just agreed in Google's form: only then may Apple's tracking prompt follow
      await _requestTrackingIfAllowed(admob);
      if (_consent.canRequestAds && !_initialized) await init();
      return true;
    } catch (_) {
      return false;
    }
  }

  function canShowRewarded(placement) {
    if (!isEnabled() || _busy) return false;
    if (!placement || placement === 'interstitial' || !_getUnitId(placement)) return false;
    return Boolean(_getAdMobPlugin());
  }

  function canShowInterstitial() {
    if (!isEnabled() || _busy) return false;
    if (!_getUnitId('interstitial')) return false;
    return Boolean(_getAdMobPlugin());
  }

  async function showRewarded(placement) {
    if (!canShowRewarded(placement)) {
      return { rewarded: false, reason: 'disabled' };
    }
    _busy = true;
    try {
      const admob = _getAdMobPlugin();
      const adId = _getUnitId(placement);

      if (admob && typeof admob.prepareRewardVideoAd === 'function' && typeof admob.showRewardVideoAd === 'function') {
        if (!_initialized && !(await init())) {
          return { rewarded: false, reason: 'not_initialized' };
        }
        await admob.prepareRewardVideoAd({
          adId,
          isTesting: false
        });
        const reward = await admob.showRewardVideoAd();
        const rewarded = Boolean(reward);
        if (rewarded) {
          _completedRunsSinceInterstitial = 0;
          _lastInterstitialAt = Date.now();
        }
        return { rewarded, reward };
      }

      return { rewarded: false, reason: 'no_plugin' };
    } catch (err) {
      return { rewarded: false, reason: (err && err.message) || 'ad_error' };
    } finally {
      _busy = false;
    }
  }

  async function maybeShowInterstitialAfterRun(options) {
    const opts = options || {};
    if (!isEnabled()) {
      return { shown: false, reason: 'disabled' };
    }
    if (opts.skipBecauseRewarded) {
      _completedRunsSinceInterstitial = 0;
      return { shown: false, reason: 'rewarded_grace' };
    }

    _completedRunsSinceInterstitial += 1;
    if (_completedRunsSinceInterstitial < CONFIG.INTERSTITIAL_EVERY_RUNS) {
      return { shown: false, reason: 'run_threshold', runs: _completedRunsSinceInterstitial };
    }

    const now = Date.now();
    if (_lastInterstitialAt > 0 && now - _lastInterstitialAt < CONFIG.INTERSTITIAL_MIN_COOLDOWN_MS) {
      return { shown: false, reason: 'cooldown' };
    }

    if (!canShowInterstitial()) {
      return { shown: false, reason: 'unavailable' };
    }

    _busy = true;
    try {
      const admob = _getAdMobPlugin();
      const adId = _getUnitId('interstitial');

      if (admob && typeof admob.prepareInterstitial === 'function' && typeof admob.showInterstitial === 'function') {
        if (!_initialized && !(await init())) {
          return { shown: false, reason: 'not_initialized' };
        }
        await admob.prepareInterstitial({
          adId,
          isTesting: false
        });
        await admob.showInterstitial();
        _completedRunsSinceInterstitial = 0;
        _lastInterstitialAt = Date.now();
        return { shown: true };
      }

      return { shown: false, reason: 'no_plugin' };
    } catch (err) {
      return { shown: false, reason: (err && err.message) || 'ad_error' };
    } finally {
      _busy = false;
    }
  }

  // Initialize AdMob + Apple ATT cleanly after the first screen settles (Apple Guideline 5.1.2)
  function _scheduleNativeInit() {
    if (!_isPlatformEnabled()) return;
    global.setTimeout(function () {
      init().catch(function () {});
    }, 1500);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _scheduleNativeInit);
  } else {
    _scheduleNativeInit();
  }

  JellyGame.Ads = Object.freeze({
    CONFIG,
    init,
    isEnabled,
    canShowRewarded,
    canShowInterstitial,
    showRewarded,
    maybeShowInterstitialAfterRun,
    privacyOptionsRequired,
    showPrivacyOptions
  });
})(window);
