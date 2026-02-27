import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiMapPin, FiToggleLeft, FiToggleRight, FiZap, FiRefreshCw,
  FiCheck, FiX, FiLoader, FiEye, FiEyeOff, FiTrash2,
  FiNavigation, FiActivity, FiServer, FiCpu, FiWifi, FiMap,
  FiClock, FiDatabase, FiAlertTriangle,
} from 'react-icons/fi';
import {
  getGPSLocation, setLocationOverride, clearLocationOverride,
  getLocationOverride, getCacheStats, clearAllCaches,
} from '../services/geoCache';
import '../styles/pages/AdPanel.css';

/* ── preset locations for quick testing ────────────────────── */
const PRESETS = [
  { label: 'Chennai, TN',        lat: 13.0827,  lng: 80.2707  },
  { label: 'Coimbatore, TN',     lat: 11.0168,  lng: 76.9558  },
  { label: 'Madurai, TN',        lat: 9.9252,   lng: 78.1198  },
  { label: 'Bangalore, KA',      lat: 12.9716,  lng: 77.5946  },
  { label: 'Mumbai, MH',         lat: 19.0760,  lng: 72.8777  },
  { label: 'New Delhi',          lat: 28.6139,  lng: 77.2090  },
  { label: 'Hyderabad, TS',      lat: 17.3850,  lng: 78.4867  },
  { label: 'Kolkata, WB',        lat: 22.5726,  lng: 88.3639  },
  { label: 'Times Square, NY',   lat: 40.7580,  lng: -73.9855 },
  { label: 'London, UK',         lat: 51.5072,  lng: -0.1276  },
  { label: 'Tokyo, JP',          lat: 35.6762,  lng: 139.6503 },
  { label: 'Sydney, AU',         lat: -33.8688, lng: 151.2093 },
];

/* ── helpers ─────────────────────────────────────────────── */
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const WAQI_TOKEN = import.meta.env.VITE_WAQI_TOKEN || 'demo';

const STATUS = { idle: 'idle', loading: 'loading', ok: 'ok', error: 'error' };

const StatusPill = ({ status, label, detail }) => (
  <div className={`adp-status-pill adp-status-${status}`}>
    {status === STATUS.loading && <FiLoader className="spin" />}
    {status === STATUS.ok      && <FiCheck />}
    {status === STATUS.error   && <FiX />}
    {status === STATUS.idle    && <FiWifi />}
    <span className="adp-pill-label">{label}</span>
    {detail && <span className="adp-pill-detail">{detail}</span>}
  </div>
);

/* ─────────────────────────────────────────────────────────── */
const AdPanel = () => {
  const navigate = useNavigate();

  /* ── location override state ─ */
  const [latInput,  setLatInput]  = useState('');
  const [lngInput,  setLngInput]  = useState('');
  const [labelInput, setLabelInput] = useState('');
  const [overrideActive, setOverrideActive] = useState(!!getLocationOverride());
  const [currentOverride, setCurrentOverride] = useState(getLocationOverride());
  const [gpsLoc, setGpsLoc]       = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [overrideMsg, setOverrideMsg] = useState('');

  /* ── cache state ─ */
  const [cacheStats, setCacheStats] = useState(getCacheStats());
  const statsTimer = useRef(null);

  /* ── API health checks ─ */
  const [checks, setChecks] = useState({
    server:   { status: STATUS.idle, detail: '' },
    overpass: { status: STATUS.idle, detail: '' },
    nominatim:{ status: STATUS.idle, detail: '' },
    waqi:     { status: STATUS.idle, detail: '' },
    gmaps:    { status: STATUS.idle, detail: '' },
  });

  /* ── env vars display ─ */
  const [showSensitive, setShowSensitive] = useState(false);

  const envVars = Object.entries(import.meta.env)
    .filter(([k]) => k.startsWith('VITE_'))
    .sort(([a], [b]) => a.localeCompare(b));

  const SENSITIVE = ['KEY', 'TOKEN', 'SECRET', 'APP_ID', 'SENDER'];
  const isSensitive = (key) => SENSITIVE.some(s => key.includes(s));
  const maskVal = (val) => val.slice(0, 6) + '••••••••••••' + val.slice(-4);

  /* ── Refresh cache stats every second ─ */
  useEffect(() => {
    statsTimer.current = setInterval(() => setCacheStats(getCacheStats()), 1000);
    return () => clearInterval(statsTimer.current);
  }, []);

  /* ── Fetch real GPS once to show comparison ─ */
  const fetchRealGPS = useCallback(() => {
    if (!navigator.geolocation) return;
    setGpsLoading(true);
    clearLocationOverride(); // temporarily clear to get real GPS
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setGpsLoc({ lat: coords.latitude, lng: coords.longitude });
        setGpsLoading(false);
        // Restore override if it was active
        if (overrideActive && currentOverride) {
          setLocationOverride(currentOverride.lat, currentOverride.lng, currentOverride.label);
        }
      },
      () => { setGpsLoading(false); },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }, [overrideActive, currentOverride]);

  useEffect(() => { fetchRealGPS(); }, []); // eslint-disable-line

  /* ─────────────────────── Override handlers ──────────────── */
  const handleSetOverride = () => {
    const lat = parseFloat(latInput);
    const lng = parseFloat(lngInput);
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      setOverrideMsg('⚠️  Invalid coordinates.');
      return;
    }
    const lbl = labelInput.trim() || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    setLocationOverride(lat, lng, lbl);
    setCurrentOverride({ lat, lng, label: lbl });
    setOverrideActive(true);
    setCacheStats(getCacheStats());
    setOverrideMsg(`✅  Override set: ${lbl}`);
  };

  const handlePreset = (preset) => {
    setLatInput(String(preset.lat));
    setLngInput(String(preset.lng));
    setLabelInput(preset.label);
  };

  const handleToggle = () => {
    if (overrideActive) {
      clearLocationOverride();
      setOverrideActive(false);
      setCacheStats(getCacheStats());
      setOverrideMsg('🔄  Switched to real GPS');
    } else {
      if (!currentOverride) { setOverrideMsg('⚠️  No override set yet.'); return; }
      setLocationOverride(currentOverride.lat, currentOverride.lng, currentOverride.label);
      setOverrideActive(true);
      setCacheStats(getCacheStats());
      setOverrideMsg(`✅  Switched to: ${currentOverride.label}`);
    }
  };

  const handleClearOverride = () => {
    clearLocationOverride();
    setOverrideActive(false);
    setCurrentOverride(null);
    setLatInput(''); setLngInput(''); setLabelInput('');
    setCacheStats(getCacheStats());
    setOverrideMsg('🗑️  Override cleared');
  };

  const handleClearCaches = () => {
    clearAllCaches();
    setCacheStats(getCacheStats());
    setOverrideMsg('🗑️  All caches cleared');
  };

  /* ─────────────────────── API health checks ──────────────── */
  const setCheck = (name, status, detail = '') =>
    setChecks(prev => ({ ...prev, [name]: { status, detail } }));

  const runChecks = useCallback(async () => {
    // 1. Backend server
    setCheck('server', STATUS.loading);
    try {
      const t0 = Date.now();
      const r = await fetch(`${API_URL}/api/health`, { signal: AbortSignal.timeout(8000) });
      const ms = Date.now() - t0;
      if (r.ok) setCheck('server', STATUS.ok, `${ms} ms`);
      else      setCheck('server', STATUS.error, `HTTP ${r.status}`);
    } catch (e) { setCheck('server', STATUS.error, e.message.slice(0, 40)); }

    // 2. Overpass API
    setCheck('overpass', STATUS.loading);
    try {
      const t0 = Date.now();
      const r = await fetch('https://overpass-api.de/api/status', { signal: AbortSignal.timeout(8000) });
      const ms = Date.now() - t0;
      setCheck('overpass', r.ok ? STATUS.ok : STATUS.error, `${ms} ms`);
    } catch (e) { setCheck('overpass', STATUS.error, e.message.slice(0, 40)); }

    // 3. Nominatim
    setCheck('nominatim', STATUS.loading);
    try {
      const t0 = Date.now();
      const r = await fetch(
        'https://nominatim.openstreetmap.org/search?q=chennai&format=json&limit=1',
        { headers: { 'User-Agent': 'NeuroNav-DevPanel/1.0' }, signal: AbortSignal.timeout(8000) }
      );
      const ms = Date.now() - t0;
      setCheck('nominatim', r.ok ? STATUS.ok : STATUS.error, `${ms} ms`);
    } catch (e) { setCheck('nominatim', STATUS.error, e.message.slice(0, 40)); }

    // 4. WAQI
    setCheck('waqi', STATUS.loading);
    try {
      const t0 = Date.now();
      const r = await fetch(
        `https://api.waqi.info/feed/geo:13.08;80.27/?token=${WAQI_TOKEN}`,
        { signal: AbortSignal.timeout(8000) }
      );
      const d = await r.json();
      const ms = Date.now() - t0;
      setCheck('waqi', d.status === 'ok' ? STATUS.ok : STATUS.error,
        d.status === 'ok' ? `AQI ${d.data?.aqi ?? '?'} · ${ms} ms` : d.data || 'Bad token?');
    } catch (e) { setCheck('waqi', STATUS.error, e.message.slice(0, 40)); }

    // 5. Google Maps (script load check)
    setCheck('gmaps', STATUS.loading);
    if (window.google?.maps) {
      setCheck('gmaps', STATUS.ok, 'Already loaded');
    } else {
      const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
      if (!key) { setCheck('gmaps', STATUS.error, 'VITE_GOOGLE_MAPS_API_KEY missing'); }
      else       { setCheck('gmaps', STATUS.ok,   `Key present (${key.slice(0,8)}…)`); }
    }
  }, []);

  /* ─────────────────────── Render ─────────────────────────── */
  const PAGES = [
    { label: 'Dashboard',    path: '/dashboard'   },
    { label: 'Map View',     path: '/map'          },
    { label: 'Plan Trip',    path: '/plan-trip'    },
    { label: 'Analytics',    path: '/analytics'    },
    { label: 'Community',    path: '/community'    },
    { label: 'Chat',         path: '/chat'         },
    { label: 'Disaster Mode',path: '/disaster'     },
    { label: 'Settings',     path: '/settings'     },
    { label: 'Login',        path: '/login'        },
    { label: 'Sign Up',      path: '/signup'       },
  ];

  return (
    <div className="adp-root">
      {/* Header */}
      <div className="adp-header">
        <div className="adp-header-left">
          <FiCpu size={22} />
          <h1>Developer / Admin Panel</h1>
          <span className="adp-badge">DEV</span>
        </div>
        <span className="adp-header-sub">NeuroNav · v{import.meta.env.VITE_APP_VERSION || '1.0'}</span>
      </div>

      <div className="adp-grid">

        {/* ── LOCATION OVERRIDE ─────────────────────────────── */}
        <section className="adp-card adp-card-wide">
          <h2><FiMapPin /> Location Override</h2>
          <p className="adp-desc">
            Inject a custom GPS coordinate so all maps, safe-places lookup and reverse-geocode
            use your chosen location instead of the device GPS.
          </p>

          {/* Status bar */}
          <div className={`adp-override-bar ${overrideActive ? 'adp-override-on' : 'adp-override-off'}`}>
            <span>
              {overrideActive
                ? `🔮  Override ACTIVE — ${currentOverride?.label ?? ''} (${currentOverride?.lat?.toFixed(5)}, ${currentOverride?.lng?.toFixed(5)})`
                : '📡  Using real GPS'}
            </span>
            <button className="adp-toggle" onClick={handleToggle} title="Toggle override">
              {overrideActive ? <FiToggleRight size={28} /> : <FiToggleLeft size={28} />}
            </button>
          </div>

          {/* Real GPS reference */}
          <div className="adp-gps-ref">
            <span className="adp-label"><FiNavigation size={13} /> Real GPS:</span>
            {gpsLoading ? <FiLoader className="spin" size={14} /> : null}
            {gpsLoc && !gpsLoading
              ? <code>{gpsLoc.lat.toFixed(6)}, {gpsLoc.lng.toFixed(6)}</code>
              : (!gpsLoading && <span className="adp-muted">unavailable</span>)
            }
            <button className="adp-btn-ghost" onClick={fetchRealGPS} title="Refresh GPS">
              <FiRefreshCw size={13} />
            </button>
          </div>

          {/* Inputs */}
          <div className="adp-inputs">
            <label>
              <span>Latitude</span>
              <input
                type="number" step="any" placeholder="e.g. 13.0827"
                value={latInput} onChange={e => setLatInput(e.target.value)}
              />
            </label>
            <label>
              <span>Longitude</span>
              <input
                type="number" step="any" placeholder="e.g. 80.2707"
                value={lngInput} onChange={e => setLngInput(e.target.value)}
              />
            </label>
            <label className="adp-input-wide">
              <span>Label (optional)</span>
              <input
                type="text" placeholder="e.g. My Test Location"
                value={labelInput} onChange={e => setLabelInput(e.target.value)}
              />
            </label>
          </div>

          <div className="adp-actions">
            <button className="adp-btn adp-btn-primary" onClick={handleSetOverride}>
              <FiMapPin size={14} /> Set Override
            </button>
            <button className="adp-btn adp-btn-danger" onClick={handleClearOverride}>
              <FiX size={14} /> Clear Override
            </button>
            {overrideMsg && <span className="adp-msg">{overrideMsg}</span>}
          </div>

          {/* Preset locations */}
          <div className="adp-presets">
            <span className="adp-label">Quick Presets:</span>
            <div className="adp-preset-grid">
              {PRESETS.map(p => (
                <button
                  key={p.label}
                  className="adp-preset-chip"
                  onClick={() => handlePreset(p)}
                  title={`${p.lat}, ${p.lng}`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ── CACHE INSPECTOR ───────────────────────────────── */}
        <section className="adp-card">
          <h2><FiDatabase /> Cache Inspector</h2>
          <table className="adp-table">
            <tbody>
              <tr>
                <td>Location cache</td>
                <td>
                  {cacheStats.hasLocCache
                    ? <span className="adp-ok">Cached ({cacheStats.locCacheAge}s ago)</span>
                    : <span className="adp-muted">Empty</span>}
                </td>
              </tr>
              {cacheStats.hasLocCache && (
                <tr>
                  <td>Cached coords</td>
                  <td>
                    <code className="adp-code">
                      {cacheStats.locCacheLoc?.lat?.toFixed(6)}, {cacheStats.locCacheLoc?.lng?.toFixed(6)}
                    </code>
                  </td>
                </tr>
              )}
              <tr>
                <td>Places cache</td>
                <td>
                  <span className={cacheStats.placesEntries > 0 ? 'adp-ok' : 'adp-muted'}>
                    {cacheStats.placesEntries} region{cacheStats.placesEntries !== 1 ? 's' : ''}
                  </span>
                </td>
              </tr>
              <tr>
                <td>Override</td>
                <td>
                  {cacheStats.override
                    ? <span className="adp-warn">Active — {cacheStats.override.label}</span>
                    : <span className="adp-muted">None</span>}
                </td>
              </tr>
            </tbody>
          </table>
          <button className="adp-btn adp-btn-secondary adp-mt" onClick={handleClearCaches}>
            <FiTrash2 size={13} /> Clear All Caches
          </button>
          <p className="adp-hint">
            <FiClock size={11} /> Location TTL: 5 min · Places TTL: 15 min
          </p>
        </section>

        {/* ── API HEALTH CHECKS ─────────────────────────────── */}
        <section className="adp-card">
          <h2><FiActivity /> API Health Checks</h2>
          <div className="adp-checks">
            <StatusPill status={checks.server.status}    label="Backend Server"    detail={checks.server.detail} />
            <StatusPill status={checks.overpass.status}  label="Overpass (OSM)"    detail={checks.overpass.detail} />
            <StatusPill status={checks.nominatim.status} label="Nominatim (Geocode)"detail={checks.nominatim.detail} />
            <StatusPill status={checks.waqi.status}      label="WAQI (Air Quality)" detail={checks.waqi.detail} />
            <StatusPill status={checks.gmaps.status}     label="Google Maps Key"    detail={checks.gmaps.detail} />
          </div>
          <button className="adp-btn adp-btn-primary adp-mt" onClick={runChecks}>
            <FiZap size={13} /> Run All Checks
          </button>
        </section>

        {/* ── QUICK NAVIGATION ──────────────────────────────── */}
        <section className="adp-card">
          <h2><FiMap /> Quick Navigation</h2>
          <div className="adp-nav-grid">
            {PAGES.map(p => (
              <button key={p.path} className="adp-nav-btn" onClick={() => navigate(p.path)}>
                {p.label}
              </button>
            ))}
          </div>
        </section>

        {/* ── ENV VARS ──────────────────────────────────────── */}
        <section className="adp-card adp-card-wide">
          <div className="adp-section-head">
            <h2><FiServer /> Environment Variables</h2>
            <button
              className="adp-btn-ghost adp-btn-sm"
              onClick={() => setShowSensitive(s => !s)}
            >
              {showSensitive ? <><FiEyeOff size={13} /> Hide values</> : <><FiEye size={13} /> Reveal all</>}
            </button>
          </div>
          <div className="adp-env-grid">
            {envVars.map(([k, v]) => (
              <div key={k} className="adp-env-row">
                <code className="adp-env-key">{k}</code>
                <code className="adp-env-val">
                  {(!showSensitive && isSensitive(k)) ? maskVal(String(v)) : String(v)}
                </code>
              </div>
            ))}
            {envVars.length === 0 && (
              <span className="adp-muted">No VITE_ env vars found. Check client/.env</span>
            )}
          </div>
          <p className="adp-hint">
            <FiAlertTriangle size={11} /> Sensitive values are masked by default.
          </p>
        </section>

        {/* ── MOCK TESTING TOOLS ────────────────────────────── */}
        <section className="adp-card adp-card-wide">
          <h2><FiCpu /> Mock Testing Tools</h2>
          <div className="adp-test-grid">

            {/* Simulate geolocation error */}
            <div className="adp-test-block">
              <h3>📡 Simulate No GPS</h3>
              <p>Set an override that mimics a fallback location (no real GPS scenario).</p>
              <button className="adp-btn adp-btn-secondary" onClick={() => {
                setLatInput('13.0827'); setLngInput('80.2707');
                setLabelInput('Chennai (GPS Fallback Simulation)');
                setOverrideMsg('👆  Coords loaded — press "Set Override" to activate.');
              }}>
                Load Chennai Fallback
              </button>
            </div>

            {/* Dense city — lots of places nearby */}
            <div className="adp-test-block">
              <h3>🏙️ High-Density Test</h3>
              <p>Bangalore city center — many OSM places nearby, good for MapView stress test.</p>
              <button className="adp-btn adp-btn-secondary" onClick={() => {
                setLocationOverride(12.9716, 77.5946, 'Bangalore City Center');
                setCurrentOverride({ lat: 12.9716, lng: 77.5946, label: 'Bangalore City Center' });
                setOverrideActive(true);
                setCacheStats(getCacheStats());
                setOverrideMsg('✅  Bangalore override active — visit /map or /dashboard');
              }}>
                Activate Instantly
              </button>
            </div>

            {/* Sparse area — no OSM places */}
            <div className="adp-test-block">
              <h3>🌾 Sparse Area Test</h3>
              <p>Rural location — tests empty-state UI when no OSM places are found nearby.</p>
              <button className="adp-btn adp-btn-secondary" onClick={() => {
                setLocationOverride(10.5, 77.2, 'Rural Tamil Nadu (Sparse)');
                setCurrentOverride({ lat: 10.5, lng: 77.2, label: 'Rural Tamil Nadu (Sparse)' });
                setOverrideActive(true);
                setCacheStats(getCacheStats());
                setOverrideMsg('✅  Sparse area active — visit /map to test empty state');
              }}>
                Activate Instantly
              </button>
            </div>

            {/* International location */}
            <div className="adp-test-block">
              <h3>🌍 International Test</h3>
              <p>Times Square, NYC — tests non-India map tiles, international Nominatim results.</p>
              <button className="adp-btn adp-btn-secondary" onClick={() => {
                setLocationOverride(40.758, -73.9855, 'Times Square, New York');
                setCurrentOverride({ lat: 40.758, lng: -73.9855, label: 'Times Square, New York' });
                setOverrideActive(true);
                setCacheStats(getCacheStats());
                setOverrideMsg('✅  NYC override active — visit /map');
              }}>
                Activate Instantly
              </button>
            </div>

            {/* Clear everything */}
            <div className="adp-test-block">
              <h3>🔄 Reset to Real GPS</h3>
              <p>Clear any active override and all caches, returning to device GPS.</p>
              <button className="adp-btn adp-btn-danger" onClick={() => {
                clearLocationOverride();
                clearAllCaches();
                setOverrideActive(false);
                setCurrentOverride(null);
                setLatInput(''); setLngInput(''); setLabelInput('');
                setCacheStats(getCacheStats());
                setOverrideMsg('✅  Reset complete — real GPS will be used');
                fetchRealGPS();
              }}>
                Full Reset
              </button>
            </div>

            {/* Overpass response time test */}
            <div className="adp-test-block">
              <h3>⏱️ Overpass Latency</h3>
              <p>Measure how long Overpass takes for current location lookup.</p>
              <OverpassLatencyTest />
            </div>
          </div>
        </section>

      </div>{/* /adp-grid */}
    </div>
  );
};

/* ── Overpass latency micro-component ──────────────────────── */
const OverpassLatencyTest = () => {
  const [state, setState] = useState({ status: 'idle', ms: null, places: null, err: null });
  const run = async () => {
    setState({ status: 'loading', ms: null, places: null, err: null });
    try {
      const { lat, lng } = await getGPSLocation();
      const t0 = Date.now();
      const q = `[out:json][timeout:15];node["amenity"="cafe"](around:2000,${lat},${lng});out body 5;`;
      const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: q });
      const d = await r.json();
      const ms = Date.now() - t0;
      setState({ status: 'ok', ms, places: d.elements?.length ?? 0, err: null });
    } catch (e) {
      setState({ status: 'error', ms: null, places: null, err: e.message });
    }
  };

  return (
    <div>
      <button className="adp-btn adp-btn-secondary" onClick={run} disabled={state.status === 'loading'}>
        {state.status === 'loading' ? <><FiLoader className="spin" size={13} /> Testing…</> : 'Run Test'}
      </button>
      {state.status === 'ok' && (
        <p className="adp-hint adp-ok">✅ {state.ms} ms · {state.places} cafés found</p>
      )}
      {state.status === 'error' && (
        <p className="adp-hint adp-err">❌ {state.err}</p>
      )}
    </div>
  );
};

export default AdPanel;
