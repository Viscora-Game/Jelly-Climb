/**
 * Shared leaderboard nickname filter (browser + Node).
 *
 * Offensive nicknames (slurs, profanity, hate terms in EN/TR) are replaced with the
 * automatic default name `JELLY-XXXX` (last 4 chars of the player ID), the same name
 * every new player gets. Used by the game client (src/leaderboard.js) and by the
 * leaderboard API (lib/leaderboardStore.js) so both sides agree.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    const JellyGame = (window.JellyGame = window.JellyGame || {});
    JellyGame.NickFilter = api;
  }
})(this, function () {
  'use strict';

  // Long / unambiguous terms: blocked anywhere inside the normalized name.
  const BLOCKED_SUBSTRINGS = [
    // English slurs & hate terms
    'nigger', 'nigga', 'faggot', 'retard', 'tranny', 'chink', 'kike', 'wetback',
    'hitler', 'nazi',
    // English profanity / sexual
    'fuck', 'fck', 'fvck', 'phuck', 'shit', 'bitch', 'cunt', 'whore', 'slut', 'pussy', 'penis', 'vagina',
    'porn', 'rapist', 'jizz', 'wanker', 'bastard', 'asshole', 'motherf',
    // Turkish profanity / insults
    'orospu', 'orspu', 'siktir', 'sikik', 'sikerim', 'sikeyim', 'sikis', 'yarrak',
    'amcik', 'aminak', 'amcuk', 'kahpe', 'pezevenk', 'pezeveng', 'ibne', 'anani',
    'anasini', 'kaltak', 'yavsak', 'serefsiz', 'gerizekali', 'dalyarak', 'tassak',
    'gotveren', 'surtuk', 'fahise'
  ];

  // Short / ambiguous terms that only count as a whole word, so innocent names
  // like "Spicy", "Raccoon", "Peacock", "Musik" or "Analog" are not affected.
  const BLOCKED_WORDS = [
    'sik', 'sikim', 'amk', 'aq', 'mk', 'oc', 'got', 'pic', 'pust', 'puşt', 'yarak', 'tasak',
    'gavat', 'amina', 'ass', 'fag', 'fagot', 'nig', 'niger', 'negro', 'spic', 'coon',
    'kkk', 'heil', 'isis', 'fuk', 'dick', 'cock', 'cum', 'anal', 'rape', 'twat', 'wank', 'gay'
  ];

  // Innocent words that contain a blocked fragment; removed before checking.
  const ALLOWED_FRAGMENTS = ['nigeria', 'scunthorpe', 'shitake', 'shiitake'];

  const LEET_MAP = { '0': 'o', '1': 'i', '!': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g' };
  const TR_MAP = { 'ı': 'i', 'İ': 'i', 'ş': 's', 'ğ': 'g', 'ü': 'u', 'ö': 'o', 'ç': 'c' };

  function normalize(raw) {
    let s = String(raw || '').toLowerCase();
    s = s.replace(/[ışğüöçİ]/g, (ch) => TR_MAP[ch] || ch);
    s = s.replace(/[0134578!@$9]/g, (ch) => LEET_MAP[ch] || ch);
    return s;
  }

  function foldTr(term) {
    return normalize(term);
  }

  const SUBSTRINGS = BLOCKED_SUBSTRINGS.map((t) => foldTr(t).replace(/[^a-z]/g, ''));
  const WORDS = new Set(BLOCKED_WORDS.map((t) => foldTr(t)));

  function isOffensive(raw) {
    if (typeof raw !== 'string' || !raw) return false;
    let norm = normalize(raw);
    for (let i = 0; i < ALLOWED_FRAGMENTS.length; i++) {
      norm = norm.split(ALLOWED_FRAGMENTS[i]).join(' ');
    }
    // Letters only, collapsing repeated letters ("niiigger" -> "niger")
    const lettersOnly = norm.replace(/[^a-z]/g, '');
    const collapsed = lettersOnly.replace(/(.)\1+/g, '$1');
    for (let i = 0; i < SUBSTRINGS.length; i++) {
      const term = SUBSTRINGS[i];
      if (!term) continue;
      const termCollapsed = term.replace(/(.)\1+/g, '$1');
      if (lettersOnly.indexOf(term) !== -1 || collapsed.indexOf(termCollapsed) !== -1) {
        return true;
      }
    }
    // Whole name spelled out with separators ("s.i.k", "a m k")
    if (WORDS.has(lettersOnly) || WORDS.has(collapsed)) return true;
    const words = norm.split(/[^a-z]+/).filter(Boolean);
    for (let i = 0; i < words.length; i++) {
      if (WORDS.has(words[i]) || WORDS.has(words[i].replace(/(.)\1+/g, '$1'))) {
        return true;
      }
    }
    return false;
  }

  function defaultNickname(playerId) {
    const id = typeof playerId === 'string' ? playerId : '';
    const suffix = (id.slice(-4) || 'XXXX').toUpperCase();
    return `JELLY-${suffix}`;
  }

  /** Returns `nickname` unchanged if acceptable, otherwise the automatic default name. */
  function cleanNickname(nickname, playerId) {
    return isOffensive(nickname) ? defaultNickname(playerId) : nickname;
  }

  return Object.freeze({ isOffensive, defaultNickname, cleanNickname });
});
