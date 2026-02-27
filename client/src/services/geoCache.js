/**
 * geoCache.js — Module-level singleton that persists across React page unmounts.
 *
 * Because JS modules stay loaded in memory for the lifetime of the browser tab,
 * this cache survives Dashboard → Settings → Dashboard navigation, preventing
 * repeated GPS requests and Overpass API calls.
 *
 * Also supports a DEV location override (used by /ad-panel) so any coordinate
 * can be injected for testing without moving physically.
 */

/* ── GPS accuracy options used everywhere in the app ────────────────────── */
export const GPS_OPTIONS = {
  enableHighAccuracy: true, // use device GPS, not IP/WiFi
  timeout: 15000,           // 15 s max wait
  maximumAge: 30000,        // accept a fix that is at most 30 s old
};

/* ── DEV location override ───────────────────────────────────────────────── */
// When set, ALL calls to getGPSLocation() return this instead of real GPS.
let _override = null; // { lat, lng, label } | null

/** Set a mock location. Automatically clears the location + places caches. */
export function setLocationOverride(lat, lng, label = 'Mock Location') {
  _override = { lat: parseFloat(lat), lng: parseFloat(lng), label };
  // Bust caches so maps reload with the new coords
  _locCache = null;
  _pendingLocRequest = null;
  _placesCache.clear();
  // Persist across page reloads during the same dev session
  try {
    sessionStorage.setItem('__geo_override', JSON.stringify(_override));
  } catch (_) {}
}

/** Remove mock location — real GPS is used again. */
export function clearLocationOverride() {
  _override = null;
  _locCache = null;
  _pendingLocRequest = null;
  _placesCache.clear();
  try { sessionStorage.removeItem('__geo_override'); } catch (_) {}
}

/** Returns the override object or null. */
export function getLocationOverride() {
  if (_override) return _override;
  // Restore from sessionStorage if the page was hard-refreshed
  try {
    const raw = sessionStorage.getItem('__geo_override');
    if (raw) { _override = JSON.parse(raw); return _override; }
  } catch (_) {}
  return null;
}

/* ── Location cache (5 min TTL) ─────────────────────────────────────────── */
const LOC_TTL = 5 * 60 * 1000;
let _locCache = null; // { lat, lng, ts }

export function getCachedLocation() {
  if (_locCache && Date.now() - _locCache.ts < LOC_TTL) {
    return { lat: _locCache.lat, lng: _locCache.lng };
  }
  return null;
}

export function setCachedLocation(lat, lng) {
  _locCache = { lat, lng, ts: Date.now() };
}

/** Wipe location + places caches (useful from the dev panel). */
export function clearAllCaches() {
  _locCache = null;
  _pendingLocRequest = null;
  _placesCache.clear();
}

/**
 * Returns a Promise<{lat, lng}>.
 * - If a DEV override is active → resolves instantly with mock coords.
 * - Resolves instantly from cache if the last GPS fix is < 5 min old.
 * - Otherwise requests a fresh GPS position with high accuracy.
 */
let _pendingLocRequest = null; // deduplicate concurrent callers
export function getGPSLocation() {
  // 1. Dev override wins
  const override = getLocationOverride();
  if (override) return Promise.resolve({ lat: override.lat, lng: override.lng });

  // 2. In-memory cache
  const cached = getCachedLocation();
  if (cached) return Promise.resolve(cached);

  // 3. Deduplicate concurrent requests
  if (_pendingLocRequest) return _pendingLocRequest;

  _pendingLocRequest = new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      _pendingLocRequest = null;
      reject(new Error('Geolocation not supported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const loc = { lat: coords.latitude, lng: coords.longitude };
        setCachedLocation(loc.lat, loc.lng);
        _pendingLocRequest = null;
        resolve(loc);
      },
      (err) => {
        _pendingLocRequest = null;
        reject(err);
      },
      GPS_OPTIONS
    );
  });

  return _pendingLocRequest;
}

/* ── Places cache (15 min TTL) ──────────────────────────────────────────── */
const PLACES_TTL = 15 * 60 * 1000;
const _placesCache = new Map(); // key → { data, ts }

/**
 * Build a cache key from coordinates rounded to ~100 m precision.
 * @param {number} lat
 * @param {number} lng
 * @param {number} radius  search radius in metres
 */
export function placesKey(lat, lng, radius) {
  return `${lat.toFixed(3)}_${lng.toFixed(3)}_${radius}`;
}

/** Returns cached places array or null if stale / not found. */
export function getCachedPlaces(key) {
  const entry = _placesCache.get(key);
  if (entry && Date.now() - entry.ts < PLACES_TTL) return entry.data;
  return null;
}

/** Store places in cache. */
export function setCachedPlaces(key, data) {
  _placesCache.set(key, { data, ts: Date.now() });
}

/** Returns a snapshot of cache stats for the dev panel. */
export function getCacheStats() {
  return {
    hasLocCache:    !!_locCache,
    locCacheAge:    _locCache ? Math.round((Date.now() - _locCache.ts) / 1000) : null,
    locCacheLoc:    _locCache ? { lat: _locCache.lat, lng: _locCache.lng } : null,
    placesEntries:  _placesCache.size,
    override:       getLocationOverride(),
  };
}
