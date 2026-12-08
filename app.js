/* =========================================================
   Project Swachh: Jabalpur — Core Application Logic
   Vanilla ES6+ | Leaflet.js + Chart.js + Open-Meteo + Cross-Tab Sync
   ========================================================= */

(function () {
  "use strict";

  const STORAGE_KEY = "project_swachh_jabalpur_state_v8";
  const COOLDOWN_SECONDS = 30;
  const MIN_DESC_LENGTH = 15;
  const DUPLICATE_RADIUS_METERS = 200;
  const SORTER_SESSION_CAP = 3;
  const WEATHER_CACHE_KEY = "project_swachh_jabalpur_weather_cache_v1";
  const AQI_CACHE_KEY = "project_swachh_jabalpur_aqi_cache_v1";
  const OPEN_METEO_URL =
    "https://api.open-meteo.com/v1/forecast?latitude=23.1815&longitude=79.9864&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code&timezone=Asia%2FKolkata";
  const OPEN_METEO_AQI_URL =
    "https://air-quality-api.open-meteo.com/v1/air-quality?latitude=23.1815&longitude=79.9864&current=pm10,pm2_5,us_aqi&timezone=Asia%2FKolkata";
  const WTTR_BACKUP_URL = "https://wttr.in/23.1815,79.9864?format=j1";

  const { SWACHH_I18N, SWACHH_DATA } = window;

  // ---------- Application State ----------
  function createDefaultState() {
    const now = Date.now();
    const hotspots = SWACHH_DATA.initialHotspots.map((item) => ({
      ...item,
      dataSource: "simulation",
      verificationStatus: "Verified Hotspot",
      upvotes: 2,
      createdAt: now - (item.offsetMs || 0),
      clearedAt: null
    }));

    const complaints = hotspots
      .filter((h) => h.trackingId)
      .map((h) => ({
        trackingId: h.trackingId,
        hotspotId: h.id,
        locality: h.locality,
        wasteType: h.wasteType,
        status: h.status,
        dataSource: "simulation",
        verificationStatus: "Verified Hotspot",
        upvotes: 2,
        descriptionEn: h.descriptionEn,
        descriptionHi: h.descriptionHi,
        createdAt: h.createdAt,
        clearedAt: null,
        photoDataUrl: null
      }));

    const wardScores = {};
    SWACHH_DATA.wardLeaderboardBaseline.forEach((w) => {
      wardScores[w.locality] = w.baseScore;
    });

    return {
      lang: "en",
      theme: "light",
      activeTab: "home",
      activeMapFilter: "all",
      activeMapZone: "all",
      activeImpactZone: "all",
      activeRouteZone: "all",
      points: 120,
      lifetimePoints: 120,
      actionsCount: 0,
      sorterRewardsCount: 0,
      nextTrackingNum: 104,
      lastSubmissionAt: 0,
      homeWard: "Shakti Nagar",
      wardScores,
      upvotedHotspotIds: [],
      pointsLog: [
        { id: "LOG-0", delta: 120, reasonKey: "logInit", vars: {}, ts: now }
      ],
      certificateId: "SWJ-CERT-2026-104",
      hotspots,
      complaints,
      redeemedBadges: [],
      lastSorterSelection: null,
      activeRoute: null
    };
  }

  function normalizeState(parsed) {
    const def = createDefaultState();
    if (!parsed || typeof parsed !== "object") return def;
    const merged = { ...def, ...parsed };
    if (!Array.isArray(merged.hotspots) || merged.hotspots.length === 0) merged.hotspots = def.hotspots;
    if (!Array.isArray(merged.complaints)) merged.complaints = def.complaints;
    if (!Array.isArray(merged.redeemedBadges)) merged.redeemedBadges = [];
    if (!Array.isArray(merged.upvotedHotspotIds)) merged.upvotedHotspotIds = [];
    if (!Array.isArray(merged.pointsLog)) merged.pointsLog = def.pointsLog;
    if (!merged.wardScores || typeof merged.wardScores !== "object") merged.wardScores = def.wardScores;
    if (!merged.homeWard) merged.homeWard = def.homeWard;
    if (typeof merged.points !== "number" || Number.isNaN(merged.points)) merged.points = def.points;
    if (typeof merged.lifetimePoints !== "number" || Number.isNaN(merged.lifetimePoints)) merged.lifetimePoints = merged.points;
    return merged;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      return normalizeState(JSON.parse(raw));
    } catch {
      return createDefaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors if large images are uploaded
    }
  }

  function $(id) {
    return document.getElementById(id);
  }

  function bindOn(id, evt, handler) {
    const el = document.getElementById(id);
    if (el) el.addEventListener(evt, handler);
  }

  // ---------- Animated Count-Up & Theme Manager ----------
  const countTimers = new WeakMap();

  function animateCountValue(el, targetNum, suffix = "") {
    if (!el) return;
    const prevNum = Number(el.dataset.animTarget);
    if (prevNum === targetNum) {
      el.textContent = `${targetNum}${suffix}`;
      return;
    }
    const startNum = Number.isFinite(prevNum) ? prevNum : targetNum;
    el.dataset.animTarget = String(targetNum);

    if (startNum === targetNum || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = `${targetNum}${suffix}`;
      return;
    }

    if (countTimers.has(el)) cancelAnimationFrame(countTimers.get(el));
    const startTime = performance.now();
    const duration = 420;

    const step = (now) => {
      const p = Math.min(1, (now - startTime) / duration);
      const val = Math.round(startNum + (targetNum - startNum) * p);
      el.textContent = `${val}${suffix}`;
      if (p < 1) {
        countTimers.set(el, requestAnimationFrame(step));
      } else {
        el.textContent = `${targetNum}${suffix}`;
      }
    };
    countTimers.set(el, requestAnimationFrame(step));
  }

  let lightTileLayer = null;

  function applyTheme() {
    const isDark = state.theme === "dark";
    document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");

    const iconEl = document.getElementById("themeToggleIcon");
    const textEl = document.getElementById("themeToggleText");
    if (iconEl) iconEl.textContent = isDark ? "☀️" : "🌙";
    if (textEl) textEl.textContent = t(isDark ? "themeLightShort" : "themeDarkShort");

    if (window.Swachh3D) {
      window.Swachh3D.setTheme(isDark);
    }

    if (mapInstance) {
      requestAnimationFrame(() => mapInstance.invalidateSize({ pan: false }));
    }

    if (zoneEfficiencyChartInstance || wasteBreakdownChartInstance) {
      renderImpactDashboard();
    }
  }

  // ---------- Live Air Quality & Activity Feed State ----------
  const aqiState = {
    usAqi: SWACHH_DATA.aqiFallback.usAqi,
    pm25: SWACHH_DATA.aqiFallback.pm25,
    pm10: SWACHH_DATA.aqiFallback.pm10,
    isFallback: true,
    syncedAt: Date.now()
  };

  let latestFeedEvent = {
    key: "liveFeedInit",
    varsFn: () => ({}),
    ts: Date.now()
  };

  function pushLiveFeedEvent(key, varsFn = () => ({})) {
    latestFeedEvent = { key, varsFn, ts: Date.now() };
    renderLiveFeedBar();
  }

  function renderLiveFeedBar() {
    const msgEl = document.getElementById("liveFeedLatestText");
    const timeEl = document.getElementById("liveFeedLatestTime");
    if (!msgEl || !timeEl) return;
    msgEl.textContent = t(latestFeedEvent.key, latestFeedEvent.varsFn());
    timeEl.setAttribute("data-live-ts", String(latestFeedEvent.ts));
    timeEl.setAttribute("data-live-prefix", "event");
    timeEl.textContent = formatRelativeTime(latestFeedEvent.ts);
  }

  function updateIstClock() {
    const el = document.getElementById("istClockText");
    if (!el) return;
    try {
      const locale = state.lang === "hi" ? "hi-IN" : "en-IN";
      const timeStr = new Intl.DateTimeFormat(locale, {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      }).format(new Date());
      el.textContent = `${timeStr} ${t("istSuffix")}`;
    } catch {
      el.textContent = `${new Date().toLocaleTimeString()} ${t("istSuffix")}`;
    }
  }

  // ---------- Live Weather State (Open-Meteo + Online Backup + Offline Fallback) ----------
  const weatherState = {
    temperature: SWACHH_DATA.weatherFallback.temperature,
    humidity: SWACHH_DATA.weatherFallback.humidity,
    rainMm: SWACHH_DATA.weatherFallback.rainMm,
    precipitationMm: 0,
    source: "fallback", // "open-meteo" | "wttr" | "cached" | "fallback"
    simulatedRain: false,
    syncedAt: Date.now()
  };

  function isFloodRiskActive() {
    return (
      weatherState.simulatedRain ||
      weatherState.rainMm > 0 ||
      weatherState.precipitationMm > 0 ||
      weatherState.humidity >= 75
    );
  }

  function isLowLyingLocality(localityId) {
    const loc = SWACHH_DATA.localities.find((l) => l.id === localityId);
    return Boolean(loc && loc.lowLying);
  }

  // ---------- Translation Helper ----------
  function t(key, vars = {}) {
    const dict = SWACHH_I18N[state.lang] || SWACHH_I18N.en;
    let str = dict[key] !== undefined ? dict[key] : (SWACHH_I18N.en[key] !== undefined ? SWACHH_I18N.en[key] : key);
    if (typeof str !== "string") return String(key || "");
    Object.keys(vars).forEach((k) => {
      const safeVal = vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : "";
      str = str.split(`{${k}}`).join(safeVal);
    });
    return str;
  }

  function tLocality(localityName) {
    const dict = SWACHH_I18N[state.lang] || SWACHH_I18N.en;
    return (dict.localities && dict.localities[localityName]) || localityName;
  }

  function tWard(locObj) {
    if (!locObj) return "";
    return state.lang === "hi" ? (locObj.wardHi || locObj.ward) : locObj.ward;
  }

  function getLocalityZoneId(localityName) {
    const loc = SWACHH_DATA.localities.find((l) => l.id === localityName);
    return loc ? loc.zoneId : null;
  }

  function tZone(zoneId, full = false) {
    if (!zoneId || zoneId === "all") return t("zoneAll");
    const z = SWACHH_DATA.zones.find((item) => item.id === zoneId);
    if (!z) return zoneId;
    if (full) return state.lang === "hi" ? z.nameHi : z.nameEn;
    return state.lang === "hi" ? z.shortHi : z.shortEn;
  }

  function tZoneTruck(zoneId) {
    if (!zoneId || zoneId === "all") return t("adminRouteZoneAll");
    const z = SWACHH_DATA.zones.find((item) => item.id === zoneId);
    if (!z) return zoneId;
    return state.lang === "hi" ? z.truckHi : z.truckEn;
  }

  function tWasteType(type) {
    const map = {
      Wet: "wasteWet",
      Dry: "wasteDry",
      Construction: "wasteConstruction",
      Hazardous: "wasteHazardous"
    };
    return t(map[type] || "wasteDry");
  }

  function tStatus(status) {
    const map = {
      "Overflowing": "statusOverflowing",
      "Collection Scheduled": "statusScheduled",
      "Cleared": "statusCleared"
    };
    return t(map[status] || "statusOverflowing");
  }

  function statusClass(status) {
    if (status === "Overflowing") return "status-overflowing";
    if (status === "Collection Scheduled") return "status-scheduled";
    return "status-cleared";
  }

  function pinClass(status) {
    if (status === "Overflowing") return "pin-overflowing";
    if (status === "Collection Scheduled") return "pin-scheduled";
    return "pin-cleared";
  }

  function pinEmoji(status) {
    if (status === "Overflowing") return "⚠️";
    if (status === "Collection Scheduled") return "🚛";
    return "✓";
  }

  // ---------- Live Relative Timestamps ----------
  function formatRelativeTime(epochMs) {
    if (!epochMs) return t("relJustNow");
    const diffSec = Math.max(0, Math.floor((Date.now() - epochMs) / 1000));
    if (diffSec < 5) return t("relJustNow");
    if (diffSec < 60) return t("relSecondsAgo", { n: diffSec });
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return t("relMinutesAgo", { n: diffMin });
    const diffHr = Math.floor(diffMin / 60);
    return t("relHoursAgo", { n: diffHr });
  }

  function formatPrefixedTime(prefixType, epochMs) {
    const rel = formatRelativeTime(epochMs);
    if (prefixType === "event") return rel;
    if (prefixType === "synced") return `${t("relSyncedPrefix")}${rel}`;
    if (prefixType === "cleared") return `${t("relClearedPrefix")}${rel}`;
    if (prefixType === "route") return `${t("relRoutePrefix")}${rel}`;
    return `${t("relReportedPrefix")}${rel}`;
  }

  function getRemainingCooldownSec() {
    if (!state.lastSubmissionAt) return 0;
    const elapsed = Math.floor((Date.now() - state.lastSubmissionAt) / 1000);
    return Math.max(0, COOLDOWN_SECONDS - elapsed);
  }

  function updateCooldownGuard() {
    const remaining = getRemainingCooldownSec();
    const banner = document.getElementById("cooldownBanner");
    const bannerText = document.getElementById("cooldownBannerText");
    const submitBtn = document.getElementById("submitComplaintBtn");
    if (!banner || !submitBtn) return;

    if (remaining > 0) {
      banner.classList.remove("hidden");
      bannerText.textContent = t("cooldownActiveText", { s: remaining });
      submitBtn.disabled = true;
      submitBtn.textContent = t("submitCooldownBtn", { s: remaining });
    } else {
      banner.classList.add("hidden");
      submitBtn.disabled = false;
      submitBtn.textContent = t("submitComplaintBtn");
    }
  }

  function updateLiveTimestamps() {
    updateIstClock();
    updateCooldownGuard();
    document.querySelectorAll("[data-live-ts]").forEach((el) => {
      const ts = Number(el.getAttribute("data-live-ts"));
      const prefix = el.getAttribute("data-live-prefix") || "reported";
      if (ts > 0) {
        el.textContent = formatPrefixedTime(prefix, ts);
      }
    });
  }

  // ---------- Toast & Web Audio Chime ----------
  function showToast(message) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3800);
  }

  function playNotificationChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.36);
    } catch {
      // Ignore audio context restrictions if user hasn't interacted yet
    }
  }

  // ---------- Open-Meteo Weather & Online Fallback ----------
  async function fetchJsonWithTimeout(url, timeoutMs = 6000) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, controller ? { signal: controller.signal } : {});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  }

  function cacheLiveWeather(reading) {
    try {
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(reading));
    } catch {
      // Ignore storage quota issues
    }
  }

  function readCachedWeather() {
    try {
      const raw = localStorage.getItem(WEATHER_CACHE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  async function fetchJabalpurWeather() {
    let resolved = false;
    const forceBackup = new URLSearchParams(window.location.search).get("weatherBackup") === "1";

    // Tier 1: Primary Live Feed (Open-Meteo)
    if (!forceBackup) {
      try {
        const data = await fetchJsonWithTimeout(OPEN_METEO_URL, 6000);
        if (!data || !data.current) throw new Error("Missing Open-Meteo current payload");

        weatherState.temperature = Number(data.current.temperature_2m);
        weatherState.humidity = Math.round(Number(data.current.relative_humidity_2m));
        weatherState.rainMm = Number(data.current.rain || 0);
        weatherState.precipitationMm = Number(data.current.precipitation || 0);
        weatherState.source = "open-meteo";
        weatherState.syncedAt = Date.now();
        cacheLiveWeather({
          temperature: weatherState.temperature,
          humidity: weatherState.humidity,
          rainMm: weatherState.rainMm,
          precipitationMm: weatherState.precipitationMm,
          syncedAt: weatherState.syncedAt
        });
        resolved = true;
      } catch {
        // Fall through to Tier 2 online backup
      }
    }

    // Tier 2: Online Backup Live Feed (wttr.in zero-key JSON API)
    if (!resolved) {
      try {
        const wttrData = await fetchJsonWithTimeout(WTTR_BACKUP_URL, 6000);
        const cond = wttrData && wttrData.current_condition && wttrData.current_condition[0];
        if (!cond) throw new Error("Missing wttr.in current_condition");

        weatherState.temperature = Number(cond.temp_C);
        weatherState.humidity = Math.round(Number(cond.humidity));
        weatherState.rainMm = Number(cond.precipMM || 0);
        weatherState.precipitationMm = Number(cond.precipMM || 0);
        weatherState.source = "wttr";
        weatherState.syncedAt = Date.now();
        cacheLiveWeather({
          temperature: weatherState.temperature,
          humidity: weatherState.humidity,
          rainMm: weatherState.rainMm,
          precipitationMm: weatherState.precipitationMm,
          syncedAt: weatherState.syncedAt
        });
        resolved = true;
      } catch {
        // Fall through to Tier 3 cached / static offline fallback
      }
    }

    // Tier 3: Cached Live Reading or Static Offline Fallback
    if (!resolved) {
      const cached = readCachedWeather();
      if (cached && typeof cached.temperature === "number") {
        weatherState.temperature = cached.temperature;
        weatherState.humidity = cached.humidity;
        weatherState.rainMm = cached.rainMm || 0;
        weatherState.precipitationMm = cached.precipitationMm || 0;
        weatherState.source = "cached";
        weatherState.syncedAt = cached.syncedAt || Date.now();
      } else {
        weatherState.temperature = SWACHH_DATA.weatherFallback.temperature;
        weatherState.humidity = SWACHH_DATA.weatherFallback.humidity;
        weatherState.rainMm = SWACHH_DATA.weatherFallback.rainMm;
        weatherState.precipitationMm = 0;
        weatherState.source = "fallback";
        weatherState.syncedAt = Date.now();
      }
    }

    renderWeatherWidget(true);
    renderMapMarkers();
    if (state.activeRoute) {
      renderRouteSummary();
    }
    renderHomeDashboard();
    if (window.Swachh3D) {
      if (window.Swachh3D.setRainRisk) {
        window.Swachh3D.setRainRisk(isFloodRiskActive());
      }
      window.Swachh3D.updateCityTwinData(state.hotspots, getLocalityZoneId);
    }
    if (weatherState.source === "open-meteo" || weatherState.source === "wttr") {
      pushLiveFeedEvent("liveFeedSynced", () => ({
        temp: weatherState.temperature.toFixed(1),
        humidity: weatherState.humidity,
        aqi: aqiState.usAqi,
        pm25: aqiState.pm25.toFixed(1)
      }));
    }
  }

  async function fetchJabalpurAirQuality() {
    try {
      const data = await fetchJsonWithTimeout(OPEN_METEO_AQI_URL, 6000);
      if (!data || !data.current) throw new Error("Missing AQI current payload");
      aqiState.usAqi = Math.round(Number(data.current.us_aqi || 0));
      aqiState.pm25 = Number(data.current.pm2_5 || 0);
      aqiState.pm10 = Number(data.current.pm10 || 0);
      aqiState.isFallback = false;
      aqiState.syncedAt = Date.now();
      try {
        localStorage.setItem(AQI_CACHE_KEY, JSON.stringify({
          usAqi: aqiState.usAqi,
          pm25: aqiState.pm25,
          pm10: aqiState.pm10,
          syncedAt: aqiState.syncedAt
        }));
      } catch {
        // ignore quota
      }
    } catch {
      let cached = null;
      try {
        const raw = localStorage.getItem(AQI_CACHE_KEY);
        cached = raw ? JSON.parse(raw) : null;
      } catch {
        cached = null;
      }
      if (cached && typeof cached.usAqi === "number") {
        aqiState.usAqi = cached.usAqi;
        aqiState.pm25 = cached.pm25;
        aqiState.pm10 = cached.pm10;
        aqiState.isFallback = true;
      } else {
        aqiState.usAqi = SWACHH_DATA.aqiFallback.usAqi;
        aqiState.pm25 = SWACHH_DATA.aqiFallback.pm25;
        aqiState.pm10 = SWACHH_DATA.aqiFallback.pm10;
        aqiState.isFallback = true;
      }
    }
    renderAqiWidget();
    if (!aqiState.isFallback && (weatherState.source === "open-meteo" || weatherState.source === "wttr")) {
      pushLiveFeedEvent("liveFeedSynced", () => ({
        temp: weatherState.temperature.toFixed(1),
        humidity: weatherState.humidity,
        aqi: aqiState.usAqi,
        pm25: aqiState.pm25.toFixed(1)
      }));
    }
  }

  function renderAqiWidget() {
    const el = document.getElementById("aqiPill");
    if (!el) return;
    el.classList.remove("skeleton-box");
    let levelClass = "aqi-good";
    let levelLabel = t("aqiGood");
    if (aqiState.usAqi > 100) {
      levelClass = "aqi-poor";
      levelLabel = t("aqiPoor");
    } else if (aqiState.usAqi > 50) {
      levelClass = "aqi-moderate";
      levelLabel = t("aqiModerate");
    }
    el.className = `aqi-pill ${levelClass}`;
    const offlineSuffix = aqiState.isFallback ? ` (${t("aqiOfflineTag")})` : "";
    el.textContent = `AQI ${aqiState.usAqi} • ${levelLabel} • PM2.5 ${aqiState.pm25.toFixed(1)}${offlineSuffix}`;
  }

  function renderWeatherWidget(doneLoading = true) {
    const metricsEl = document.getElementById("weatherMetricsText");
    const riskPillEl = document.getElementById("weatherRiskPill");
    const syncEl = document.getElementById("weatherSyncText");
    const simBtn = document.getElementById("toggleRainSimBtn");
    const floodBanner = document.getElementById("mapFloodRiskBanner");
    const floodText = document.getElementById("mapFloodRiskText");

    if (doneLoading) {
      metricsEl.classList.remove("skeleton-box");
    }

    const effectiveRain = weatherState.simulatedRain
      ? Math.max(weatherState.rainMm, 12.4)
      : Math.max(weatherState.rainMm, weatherState.precipitationMm);
    const effectiveHumidity = weatherState.simulatedRain ? Math.max(weatherState.humidity, 88) : weatherState.humidity;

    const rainLabel = effectiveRain > 0
      ? t("rainStatusRain", { mm: effectiveRain.toFixed(1) })
      : t("rainStatusClear");

    let sourceTag = "";
    if (!weatherState.simulatedRain) {
      if (weatherState.source === "wttr") sourceTag = ` ${t("weatherBackupTag")}`;
      else if (weatherState.source === "cached") sourceTag = ` ${t("weatherCachedTag")}`;
      else if (weatherState.source === "fallback") sourceTag = ` ${t("weatherFallbackTag")}`;
    }

    metricsEl.textContent = `${weatherState.temperature.toFixed(1)}°C • ${effectiveHumidity}% RH • ${rainLabel}${sourceTag}`;

    const highRisk = isFloodRiskActive();
    riskPillEl.className = `weather-risk-pill ${highRisk ? "risk-high" : "risk-normal"}`;
    riskPillEl.textContent = highRisk ? `⚠️ ${t("riskHighOverflow")}` : t("riskNormal");

    syncEl.setAttribute("data-live-ts", String(weatherState.syncedAt));
    syncEl.setAttribute("data-live-prefix", "synced");
    syncEl.textContent = formatPrefixedTime("synced", weatherState.syncedAt);

    simBtn.textContent = weatherState.simulatedRain ? t("simRainStopBtn") : t("simRainBtn");
    simBtn.classList.toggle("active-sim", weatherState.simulatedRain);

    if (highRisk) {
      floodText.textContent = t("floodRiskBannerMsg");
      floodBanner.classList.remove("hidden");
    } else {
      floodBanner.classList.add("hidden");
    }
  }

  function getCivicRank(lifetimePts) {
    const ranks = SWACHH_DATA.civicRanks;
    let current = ranks[0];
    let next = ranks[1] || null;
    for (let i = 0; i < ranks.length; i += 1) {
      if (lifetimePts >= ranks[i].min) {
        current = ranks[i];
        next = ranks[i + 1] || null;
      }
    }
    return { current, next };
  }

  function formatLogReason(entry) {
    const v = (entry && entry.vars) || {};
    if (entry.reasonKey === "logReported") {
      return t("logReported", { locality: tLocality(v.locality || "") });
    }
    if (entry.reasonKey === "logSorter") {
      return t("logSorter", { item: state.lang === "hi" ? (v.itemHi || v.itemEn || "") : (v.itemEn || v.itemHi || "") });
    }
    if (entry.reasonKey === "logRedeemed") {
      return t("logRedeemed", { name: state.lang === "hi" ? (v.nameHi || v.nameEn || "") : (v.nameEn || v.nameHi || "") });
    }
    return t(entry.reasonKey || "logInit", v);
  }

  function renderHomeDashboard() {
    const overflowingSpots = state.hotspots.filter((h) => h.status === "Overflowing");
    const clearedSpots = state.hotspots.filter((h) => h.status === "Cleared");
    const scheduledSpots = state.hotspots.filter((h) => h.status === "Collection Scheduled");

    const heroWeatherEl = document.getElementById("homeWeatherBadge");
    if (heroWeatherEl) {
      const highRisk = isFloodRiskActive();
      const riskText = highRisk ? `⚠️ ${t("riskHighOverflow")}` : t("riskNormal");
      heroWeatherEl.textContent = `${weatherState.temperature.toFixed(1)}°C • ${riskText}`;
      heroWeatherEl.classList.toggle("is-risk", highRisk);
    }

    document.getElementById("homeHotspotsValue").textContent = `${overflowingSpots.length} / ${clearedSpots.length}`;
    document.getElementById("homeHotspotsSub").textContent = t("homeHotspotsSub", {
      overflow: overflowingSpots.length,
      cleared: clearedSpots.length
    });

    document.getElementById("homeReportsValue").textContent = state.complaints.length;
    const latestComplaint = state.complaints[0];
    document.getElementById("homeReportsSub").textContent = latestComplaint
      ? t("homeLatestPrefix", { locality: tLocality(latestComplaint.locality) })
      : t("homeNoReportsYet");
    const hasUserReport = state.complaints.some((c) => c.dataSource === "user");
    const homeRepBadge = document.getElementById("homeReportsSourceBadge");
    if (homeRepBadge) {
      homeRepBadge.className = `source-badge ${hasUserReport ? "source-user" : "source-sim"}`;
      homeRepBadge.textContent = t(hasUserReport ? "badgeUserShort" : "badgeSimShort");
    }

    const activeTrucks = Math.max(3, Math.min(8, scheduledSpots.length + (state.activeRoute ? 2 : 1)));
    const fuelSaved = state.activeRoute ? state.activeRoute.fuelSavedPct : 22;
    document.getElementById("homeFleetValue").textContent = t("homeFleetValueText", { n: activeTrucks });
    document.getElementById("homeFleetSub").textContent = state.activeRoute
      ? t("homeFleetSubActive", { pct: fuelSaved })
      : t("homeFleetSubIdle", { pct: fuelSaved });

    const { current: currentRank } = getCivicRank(state.lifetimePoints || state.points);
    const rankName = state.lang === "hi" ? currentRank.nameHi : currentRank.nameEn;
    animateCountValue(document.getElementById("homePointsValue"), state.points, ` ${t("pointsShort")}`);
    document.getElementById("homeBadgeLevelSub").textContent = `${currentRank.icon} ${t("levelShort", { lvl: currentRank.level })} • ${rankName}`;

    const urgentList = document.getElementById("homeUrgentHotspotsList");
    urgentList.innerHTML = "";
    const topUrgent = overflowingSpots.slice(0, 3);

    if (topUrgent.length === 0) {
      const li = document.createElement("li");
      li.className = "home-mini-item";
      li.innerHTML = `<div class="home-mini-title">✅ ${escapeHtml(t("homeAllClearMsg"))}</div>`;
      urgentList.appendChild(li);
    } else {
      topUrgent.forEach((spot) => {
        const li = document.createElement("li");
        li.className = "home-mini-item is-clickable";
        const title = spot.trackingId
          ? `${tLocality(spot.locality)} (${spot.trackingId})`
          : tLocality(spot.locality);
        const riskSuffix = isFloodRiskActive() && isLowLyingLocality(spot.locality)
          ? ` • ⚠️ ${t("riskHighOverflow")}`
          : "";
        li.innerHTML = `
          <div class="home-mini-main">
            <div class="home-mini-title">${escapeHtml(title)}</div>
            <div class="home-mini-sub">${escapeHtml(tWasteType(spot.wasteType))}${escapeHtml(riskSuffix)}</div>
          </div>
          <span class="status-badge status-overflowing">${escapeHtml(t("statusOverflowing"))}</span>
        `;
        li.addEventListener("click", () => focusHotspotOnMap(spot.id));
        urgentList.appendChild(li);
      });
    }

    const activityList = document.getElementById("homeRecentActivityList");
    activityList.innerHTML = "";
    const recentEvents = state.hotspots
      .map((h) => ({
        id: h.id,
        trackingId: h.trackingId,
        locality: h.locality,
        wasteType: h.wasteType,
        status: h.status,
        ts: h.status === "Cleared" && h.clearedAt ? h.clearedAt : (h.createdAt || Date.now()),
        prefix: h.status === "Cleared" && h.clearedAt ? "cleared" : "reported"
      }))
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 3);

    recentEvents.forEach((ev) => {
      const li = document.createElement("li");
      li.className = "home-mini-item";
      const title = ev.trackingId
        ? `${ev.trackingId} • ${tLocality(ev.locality)}`
        : tLocality(ev.locality);
      li.innerHTML = `
        <div class="home-mini-main">
          <div class="home-mini-title">${escapeHtml(title)}</div>
          <div class="home-mini-sub"><span class="status-badge ${statusClass(ev.status)}">${escapeHtml(tStatus(ev.status))}</span></div>
        </div>
        <span class="home-mini-time" data-live-ts="${Number(ev.ts)}" data-live-prefix="${ev.prefix}">${escapeHtml(formatPrefixedTime(ev.prefix, ev.ts))}</span>
      `;
      activityList.appendChild(li);
    });
  }

  // ---------- Anti-Cheat Points, Civic Rank Card, Rewards Store & Leaderboard ----------
  function awardSwachhPoints(amount, reasonKey, vars = {}, suppressToast = false) {
    state.points += amount;
    state.lifetimePoints = (state.lifetimePoints || 0) + amount;
    state.actionsCount += 1;

    if (state.homeWard && state.wardScores) {
      state.wardScores[state.homeWard] = (state.wardScores[state.homeWard] || 1200) + amount;
    }

    state.pointsLog = state.pointsLog || [];
    state.pointsLog.unshift({
      id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      delta: amount,
      reasonKey,
      vars,
      ts: Date.now()
    });

    saveState();
    renderRewards();
    renderHomeDashboard();

    const chip = document.getElementById("mobilePointsBtn");
    chip.classList.remove("pulse");
    void chip.offsetWidth;
    chip.classList.add("pulse");

    if (!suppressToast) {
      showToast(`🌿 ${t("toastPointsEarned", { pts: amount })}`);
    }
  }

  function spendSwachhPoints(cost, badge) {
    if (state.points < cost) return;
    state.points -= cost;
    state.redeemedBadges.push(badge.id);

    state.pointsLog = state.pointsLog || [];
    state.pointsLog.unshift({
      id: `LOG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      delta: -cost,
      reasonKey: "logRedeemed",
      vars: { nameEn: badge.nameEn, nameHi: badge.nameHi },
      ts: Date.now()
    });

    saveState();
    renderRewards();
    renderHomeDashboard();
  }

  function openCertificateModal() {
    const modal = document.getElementById("certificateModal");
    if (!modal) return;
    const { current } = getCivicRank(state.lifetimePoints || state.points);
    const rankLabel = `${current.icon} ${t("levelShort", { lvl: current.level })} — ${state.lang === "hi" ? current.nameHi : current.nameEn}`;
    document.getElementById("certRankValue").textContent = rankLabel;
    document.getElementById("certWardValue").textContent = tLocality(state.homeWard || "Shakti Nagar");
    document.getElementById("certSimIdValue").textContent = state.certificateId || "SWJ-CERT-2026-104";
    document.getElementById("certPointsValue").textContent = `${state.lifetimePoints || state.points} ${t("pointsShort")}`;
    modal.classList.remove("hidden");
  }

  function downloadCertificateSvg() {
    const { current } = getCivicRank(state.lifetimePoints || state.points);
    const rankName = state.lang === "hi" ? current.nameHi : current.nameEn;
    const wardName = tLocality(state.homeWard || "Shakti Nagar");
    const certId = state.certificateId || "SWJ-CERT-2026-104";
    const xp = state.lifetimePoints || state.points;

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="440" viewBox="0 0 760 440">
      <rect width="760" height="440" rx="20" fill="#f0fdf4" stroke="#15803d" stroke-width="8"/>
      <rect x="20" y="20" width="720" height="400" rx="14" fill="#ffffff" stroke="#86efac" stroke-width="2"/>
      <text x="380" y="72" font-family="sans-serif" font-size="15" font-weight="bold" text-anchor="middle" fill="#0f766e">PROJECT SWACHH: JABALPUR • PROTOTYPE SIMULATION</text>
      <text x="380" y="122" font-family="sans-serif" font-size="26" font-weight="bold" text-anchor="middle" fill="#064e3b">Digital "Swachh Jabalpur" Volunteer Certificate</text>
      <text x="380" y="164" font-family="sans-serif" font-size="15" text-anchor="middle" fill="#475569">Recognized for active simulated civic participation in waste sorting &amp; hotspot reporting</text>
      <rect x="110" y="205" width="540" height="140" rx="12" fill="#f8fafc" stroke="#bbf7d0" stroke-width="2"/>
      <text x="140" y="245" font-family="sans-serif" font-size="16" font-weight="bold" fill="#0f172a">Civic Rank: ${escapeHtml(rankName)} (Level ${current.level})</text>
      <text x="140" y="280" font-family="sans-serif" font-size="16" font-weight="bold" fill="#0f172a">Home Ward: ${escapeHtml(wardName)}</text>
      <text x="140" y="315" font-family="sans-serif" font-size="15" fill="#334155">Simulated ID: ${escapeHtml(certId)} • Lifetime XP: ${xp} Pts</text>
      <text x="380" y="392" font-family="sans-serif" font-size="13" text-anchor="middle" fill="#64748b">Generated locally — Prototype Demonstration Only</text>
    </svg>`;

    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${certId}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function renderPointsLog() {
    const listEl = document.getElementById("pointsActivityLogList");
    if (!listEl) return;
    listEl.innerHTML = "";
    const entries = state.pointsLog || [];

    if (entries.length === 0) {
      const li = document.createElement("li");
      li.className = "points-log-item";
      li.textContent = t("pointsLogEmpty");
      listEl.appendChild(li);
      return;
    }

    entries.slice(0, 15).forEach((entry) => {
      const li = document.createElement("li");
      li.className = "points-log-item";
      const sign = entry.delta >= 0 ? `+${entry.delta}` : `${entry.delta}`;
      const cls = entry.delta >= 0 ? "pos" : "neg";
      li.innerHTML = `
        <span class="points-log-delta ${cls}">${sign} ${escapeHtml(t("pointsShort"))}</span>
        <span class="points-log-reason">${escapeHtml(formatLogReason(entry))}</span>
        <span class="points-log-time" data-live-ts="${Number(entry.ts)}" data-live-prefix="event">${escapeHtml(formatRelativeTime(entry.ts))}</span>
      `;
      listEl.appendChild(li);
    });
  }

  function renderWardLeaderboard() {
    const select = document.getElementById("homeWardSelect");
    const listEl = document.getElementById("wardLeaderboardList");
    if (!select || !listEl) return;

    select.innerHTML = "";
    SWACHH_DATA.wardLeaderboardBaseline.forEach((w) => {
      const opt = document.createElement("option");
      opt.value = w.locality;
      opt.textContent = tLocality(w.locality);
      select.appendChild(opt);
    });
    select.value = state.homeWard || "Shakti Nagar";

    const scores = state.wardScores || {};
    const sorted = SWACHH_DATA.wardLeaderboardBaseline
      .map((w) => ({
        locality: w.locality,
        score: scores[w.locality] !== undefined ? scores[w.locality] : w.baseScore
      }))
      .sort((a, b) => b.score - a.score);

    listEl.innerHTML = "";
    sorted.forEach((item, idx) => {
      const isUser = item.locality === state.homeWard;
      const li = document.createElement("li");
      li.className = `leaderboard-row${isUser ? " is-user-ward" : ""}`;
      const tag = isUser ? ` ${t("yourWardTag")}` : "";
      li.innerHTML = `
        <span class="lb-rank">${idx + 1}</span>
        <span class="lb-name">${escapeHtml(tLocality(item.locality))}${escapeHtml(tag)}</span>
        <span class="lb-score">${item.score} ${escapeHtml(t("pointsShort"))}</span>
      `;
      listEl.appendChild(li);
    });
  }

  function renderRewards() {
    const lifetime = state.lifetimePoints !== undefined ? state.lifetimePoints : state.points;
    animateCountValue(document.getElementById("headerPointsValue"), state.points, "");
    animateCountValue(document.getElementById("sidebarPointsValue"), state.points, "");
    document.getElementById("activityCountLabel").textContent = `${state.actionsCount} ${t("actionsSuffix")}`;

    const xpPill = document.getElementById("lifetimeXpPill");
    if (xpPill) {
      xpPill.textContent = `XP: ${lifetime}`;
      xpPill.classList.toggle("hidden", lifetime === state.points);
    }

    const { current, next } = getCivicRank(lifetime);
    const rankName = state.lang === "hi" ? current.nameHi : current.nameEn;
    document.getElementById("citizenRankBadge").textContent = `${current.icon} ${t("levelShort", { lvl: current.level })} • ${rankName}`;

    const promptEl = document.getElementById("nextRankPromptText");
    const progressEl = document.getElementById("milestoneProgressText");
    const bar = document.getElementById("pointsProgressBar");
    const fill = document.getElementById("pointsProgressFill");

    if (next) {
      const nextName = state.lang === "hi" ? next.nameHi : next.nameEn;
      const span = Math.max(1, next.min - current.min);
      const pct = Math.min(100, Math.max(4, Math.round(((lifetime - current.min) / span) * 100)));
      promptEl.textContent = t("nextRankPrompt", { rank: nextName, pts: next.min });
      progressEl.textContent = `${lifetime} / ${next.min}`;
      fill.style.width = `${pct}%`;
      bar.setAttribute("aria-valuemax", String(next.min));
      bar.setAttribute("aria-valuenow", String(lifetime));
    } else {
      promptEl.textContent = t("maxRankReached");
      progressEl.textContent = `${lifetime} XP`;
      fill.style.width = "100%";
      bar.setAttribute("aria-valuemax", "500");
      bar.setAttribute("aria-valuenow", String(lifetime));
    }

    const tiersStrip = document.getElementById("rankTiersStrip");
    if (tiersStrip) {
      tiersStrip.innerHTML = "";
      SWACHH_DATA.civicRanks.forEach((tier) => {
        const chip = document.createElement("div");
        chip.className = `rank-tier-chip${lifetime >= tier.min ? " unlocked" : ""}`;
        chip.textContent = `${tier.icon} ${state.lang === "hi" ? tier.shortHi : tier.shortEn}`;
        tiersStrip.appendChild(chip);
      });
    }

    const sorterPill = document.getElementById("sorterRewardPill");
    if (sorterPill) {
      const used = Math.min(SORTER_SESSION_CAP, state.sorterRewardsCount || 0);
      sorterPill.textContent = `+10 ${t("pointsShort")} (${used}/${SORTER_SESSION_CAP})`;
    }

    const listEl = document.getElementById("rewardsBadgesList");
    listEl.innerHTML = "";

    SWACHH_DATA.rewardBadges.forEach((badge) => {
      const isRedeemed = state.redeemedBadges.includes(badge.id);
      const canAfford = state.points >= badge.cost;
      const badgeName = state.lang === "hi" ? badge.nameHi : badge.nameEn;
      const badgeDesc = state.lang === "hi" ? badge.descHi : badge.descEn;

      const row = document.createElement("div");
      row.className = `badge-item${isRedeemed ? " redeemed" : ""}`;

      const icon = document.createElement("div");
      icon.className = "badge-icon";
      icon.textContent = badge.icon;

      const info = document.createElement("div");
      info.className = "badge-info";
      const nameEl = document.createElement("div");
      nameEl.className = "badge-name";
      nameEl.textContent = badgeName;
      const costEl = document.createElement("div");
      costEl.className = "badge-cost";
      costEl.textContent = `${badge.cost} ${t("pointsShort")} • ${badgeDesc}`;
      info.appendChild(nameEl);
      info.appendChild(costEl);

      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = isRedeemed ? "btn btn-ghost btn-xs" : "btn btn-outline btn-xs";

      if (isRedeemed && badge.isCertificate) {
        actionBtn.textContent = t("viewCertBtn");
        actionBtn.addEventListener("click", openCertificateModal);
      } else if (isRedeemed) {
        actionBtn.textContent = t("redeemedLabel");
        actionBtn.disabled = true;
      } else if (canAfford) {
        actionBtn.textContent = t("redeemBtn");
        actionBtn.addEventListener("click", () => {
          spendSwachhPoints(badge.cost, badge);
          showToast(`🏆 ${t("toastBadgeRedeemed", { name: badgeName })}`);
          if (badge.isCertificate) {
            openCertificateModal();
          }
        });
      } else {
        actionBtn.textContent = t("needMorePts", { n: badge.cost - state.points });
        actionBtn.disabled = true;
      }

      row.appendChild(icon);
      row.appendChild(info);
      row.appendChild(actionBtn);
      listEl.appendChild(row);
    });

    renderPointsLog();
    renderWardLeaderboard();
  }

  // ---------- Responsive Rewards Card Placement ----------
  function syncRewardsPlacement() {
    const card = $("rewardsCard");
    const sidebar = $("rewardsSidebar");
    const mobileMount = $("mobileRewardsMount");
    if (!card || !sidebar || !mobileMount) return;
    const isMobile = window.innerWidth <= 1060;

    if (isMobile && card.parentElement !== mobileMount) {
      mobileMount.appendChild(card);
    } else if (!isMobile && card.parentElement !== sidebar) {
      sidebar.appendChild(card);
      if (state.activeTab === "rewards") {
        switchTab("map");
      }
    }
  }

  // ---------- Shared Map Card Placement (Citizen vs Admin View) ----------
  function syncMapPlacement(tabName) {
    const mapCard = document.getElementById("sharedMapCard");
    const citizenMount = document.getElementById("citizenMapMount");
    const adminMount = document.getElementById("adminMapMount");
    const routeOverlay = document.getElementById("mapRouteOverlay");
    const depotBadge = document.getElementById("depotBadge");
    const quickReportBtn = document.getElementById("goToReportFromMapBtn");
    const mapSubtitleEl = document.getElementById("mapSubtitleEl");

    const isAdmin = tabName === "admin";
    if (isAdmin && mapCard.parentElement !== adminMount) {
      adminMount.appendChild(mapCard);
    } else if (!isAdmin && mapCard.parentElement !== citizenMount) {
      citizenMount.appendChild(mapCard);
    }

    routeOverlay.classList.toggle("hidden", !isAdmin);
    depotBadge.classList.toggle("hidden", !isAdmin);
    quickReportBtn.classList.toggle("hidden", isAdmin);

    mapSubtitleEl.textContent = isAdmin ? t("mapAdminSubtitle") : t("mapSubtitle");
  }

  // ---------- Navigation Tabs ----------
  function switchTab(tabName) {
    state.activeTab = tabName;
    saveState();

    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });

    document.querySelectorAll(".view-panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `view-${tabName}`);
    });

    if (tabName === "admin") {
      document.getElementById("adminNewSyncBadge").classList.add("hidden");
    }

    if (tabName === "map" || tabName === "admin") {
      syncMapPlacement(tabName);
      if (mapInstance) {
        requestAnimationFrame(() => mapInstance.invalidateSize({ pan: false }));
        setTimeout(() => mapInstance.invalidateSize({ pan: false }), 150);
        setTimeout(() => mapInstance.invalidateSize({ pan: false }), 340);
      }
    }

    if (tabName === "impact") {
      renderImpactDashboard();
      requestAnimationFrame(() => {
        if (zoneEfficiencyChartInstance) zoneEfficiencyChartInstance.resize();
        if (wasteBreakdownChartInstance) wasteBreakdownChartInstance.resize();
        if (window.Swachh3D) window.Swachh3D.resizeAll();
      });
      setTimeout(() => {
        if (zoneEfficiencyChartInstance) zoneEfficiencyChartInstance.resize();
        if (wasteBreakdownChartInstance) wasteBreakdownChartInstance.resize();
        if (window.Swachh3D) window.Swachh3D.resizeAll();
      }, 160);
    }

    if (window.Swachh3D) {
      if (tabName === "impact") {
        window.Swachh3D.initCityTwin(
          document.getElementById("city3dContainer"),
          showTwinZonePopup,
          () => showToast(t("toast3dDispatchDone"))
        );
        if (window.Swachh3D.setLanguage) window.Swachh3D.setLanguage(state.lang);
        if (window.Swachh3D.setRainRisk) window.Swachh3D.setRainRisk(isFloodRiskActive());
        window.Swachh3D.updateCityTwinData(state.hotspots, getLocalityZoneId);
        window.Swachh3D.setTheme(state.theme === "dark");
      }
      if (tabName === "sorter") {
        window.Swachh3D.initSmartBin(document.getElementById("bin3dContainer"));
      }
      window.Swachh3D.setCityActive(tabName === "impact");
      window.Swachh3D.setBinActive(tabName === "sorter");
    }
  }

  // ---------- KPI Metrics ----------
  function renderKPIs() {
    const overflowing = state.hotspots.filter((h) => h.status === "Overflowing").length;
    const scheduled = state.hotspots.filter((h) => h.status === "Collection Scheduled").length;
    const cleared = state.hotspots.filter((h) => h.status === "Cleared").length;

    animateCountValue(document.getElementById("kpiOverflowingCount"), overflowing, "");
    animateCountValue(document.getElementById("kpiScheduledCount"), scheduled, "");
    animateCountValue(document.getElementById("kpiClearedCount"), cleared, "");
    animateCountValue(document.getElementById("kpiTotalReports"), state.complaints.length, "");
    document.getElementById("complaintCountBadge").textContent = state.complaints.length;

    const hasUserReports = state.complaints.some((c) => c.dataSource === "user");
    const kpiBadge = document.getElementById("kpiReportsSourceBadge");
    if (kpiBadge) {
      kpiBadge.className = `source-badge ${hasUserReports ? "source-user" : "source-sim"}`;
      kpiBadge.textContent = t(hasUserReports ? "badgeUserShort" : "badgeSimShort");
    }
  }

  // ---------- Leaflet Map ----------
  let mapInstance = null;
  let markersLayer = null;
  let routeLayer = null;
  const markerLookup = {};

  function initMap() {
    if (typeof L === "undefined") {
      document.getElementById("jabalpurMap").innerHTML =
        `<div style='padding:2rem;text-align:center;color:#64748b;'>${escapeHtml(t("mapLoadError"))}</div>`;
      return;
    }

    mapInstance = L.map("jabalpurMap", {
      center: SWACHH_DATA.center,
      zoom: SWACHH_DATA.defaultZoom,
      scrollWheelZoom: true
    });

    lightTileLayer = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors"
    }).addTo(mapInstance);

    markersLayer = L.layerGroup().addTo(mapInstance);
    routeLayer = L.layerGroup().addTo(mapInstance);
    renderMapMarkers();
    renderRouteOnMap();
  }

  function buildPopupHtml(spot) {
    const locLabel = tLocality(spot.locality);
    const statusLabel = tStatus(spot.status);
    const typeLabel = tWasteType(spot.wasteType);
    const desc = state.lang === "hi"
      ? (spot.descriptionHi || spot.descriptionEn)
      : (spot.descriptionEn || spot.descriptionHi);

    const activeTs = spot.status === "Cleared" && spot.clearedAt ? spot.clearedAt : spot.createdAt;
    const prefixType = spot.status === "Cleared" && spot.clearedAt ? "cleared" : "reported";
    const timeText = formatPrefixedTime(prefixType, activeTs);

    const showRisk = isFloodRiskActive() && isLowLyingLocality(spot.locality) && spot.status !== "Cleared";
    const riskHtml = showRisk
      ? `<p><span class="priority-risk-tag">⛈️ ${escapeHtml(t("riskHighOverflow"))}</span></p>`
      : "";

    const isUser = spot.dataSource === "user";
    const sourceLabel = t(isUser ? "badgeUserShort" : "badgeSimShort");
    const sourceCls = isUser ? "source-user" : "source-sim";
    const isVerified = spot.verificationStatus !== "Pending Verification";
    const verifyLabel = t(isVerified ? "verifyVerified" : "verifyPending");
    const verifyCls = isVerified ? "verify-verified" : "verify-pending";
    const votes = spot.upvotes || (isUser ? 1 : 2);

    const titleLine = spot.trackingId ? `${spot.trackingId} • ${locLabel}` : locLabel;
    const imgHtml = spot.photoDataUrl
      ? `<img class="popup-thumb" src="${spot.photoDataUrl}" alt="${escapeHtml(t("popupPhotoAlt"))}" />`
      : "";

    return `
      <div class="map-popup">
        <h4>${escapeHtml(titleLine)}</h4>
        <p style="display:flex;gap:4px;flex-wrap:wrap;">
          <span class="status-badge ${statusClass(spot.status)}">${escapeHtml(statusLabel)}</span>
          <span class="source-badge ${sourceCls}">${escapeHtml(sourceLabel)}</span>
        </p>
        <p><span class="verify-badge ${verifyCls}">${isVerified ? "🛡️" : "⏳"} ${escapeHtml(verifyLabel)} (${votes})</span></p>
        ${riskHtml}
        <p><strong>${escapeHtml(t("popupTypeLabel"))}</strong> ${escapeHtml(typeLabel)}</p>
        <p><strong>${escapeHtml(t("popupNotesLabel"))}</strong> ${escapeHtml(desc)}</p>
        <p style="color:#64748b;font-size:0.74rem;">🕒 <span data-live-ts="${Number(activeTs || Date.now())}" data-live-prefix="${prefixType}">${escapeHtml(timeText)}</span></p>
        ${imgHtml}
      </div>
    `;
  }

  function renderMapMarkers() {
    if (!markersLayer) return;
    markersLayer.clearLayers();
    Object.keys(markerLookup).forEach((k) => delete markerLookup[k]);

    const floodRisk = isFloodRiskActive();
    const filtered = state.hotspots.filter((h) => {
      const statusOk = state.activeMapFilter === "all" ? true : h.status === state.activeMapFilter;
      const zId = h.zoneId || getLocalityZoneId(h.locality);
      const zoneOk = state.activeMapZone === "all" ? true : zId === state.activeMapZone;
      return statusOk && zoneOk;
    });

    filtered.forEach((spot) => {
      const riskRing = floodRisk && isLowLyingLocality(spot.locality) && spot.status !== "Cleared"
        ? " pin-risk-ring"
        : "";

      const icon = L.divIcon({
        className: "custom-pin-marker",
        html: `<div class="pin-bubble ${pinClass(spot.status)}${riskRing}"><span>${pinEmoji(spot.status)}</span></div>`,
        iconSize: [30, 36],
        iconAnchor: [15, 34],
        popupAnchor: [0, -30]
      });

      const marker = L.marker([spot.lat, spot.lng], { icon });
      marker.bindPopup(() => buildPopupHtml(spot));
      marker.addTo(markersLayer);
      markerLookup[spot.id] = marker;
    });
  }

  function focusHotspotOnMap(hotspotId) {
    const spot = state.hotspots.find((h) => h.id === hotspotId);
    if (!spot) return;

    let needsMarkerRefresh = false;
    if (state.activeMapFilter !== "all" && state.activeMapFilter !== spot.status) {
      state.activeMapFilter = "all";
      document.querySelectorAll(".filter-pill").forEach((pill) => {
        pill.classList.toggle("active", pill.dataset.filter === "all");
      });
      needsMarkerRefresh = true;
    }

    const spotZoneId = spot.zoneId || getLocalityZoneId(spot.locality);
    if (state.activeMapZone !== "all" && state.activeMapZone !== spotZoneId) {
      state.activeMapZone = "all";
      renderAllZoneFilterBars();
      needsMarkerRefresh = true;
    }

    if (needsMarkerRefresh) {
      renderMapMarkers();
    }

    switchTab("map");
    setTimeout(() => {
      if (!mapInstance) return;
      mapInstance.invalidateSize({ pan: false });
      mapInstance.setView([spot.lat, spot.lng], 15, { animate: true });
      const marker = markerLookup[spot.id];
      if (marker) {
        marker.openPopup();
      }
    }, 180);
  }

  function renderZoneFilterBar(containerId, activeZoneId, onSelect) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = "";

    const label = document.createElement("span");
    label.className = "zone-filter-label";
    label.textContent = t("zoneFilterLabel");
    container.appendChild(label);

    const items = [{ id: "all", label: t("zoneAll") }].concat(
      SWACHH_DATA.zones.map((z) => ({
        id: z.id,
        label: state.lang === "hi" ? z.shortHi : z.shortEn
      }))
    );

    items.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `zone-pill${activeZoneId === item.id ? " active" : ""}`;
      btn.textContent = item.label;
      btn.addEventListener("click", () => onSelect(item.id));
      container.appendChild(btn);
    });
  }

  function renderAllZoneFilterBars() {
    renderZoneFilterBar("mapZoneFilterBar", state.activeMapZone, (zoneId) => {
      state.activeMapZone = zoneId;
      saveState();
      renderAllZoneFilterBars();
      renderMapMarkers();
      if (mapInstance) {
        if (zoneId === "all") {
          mapInstance.setView(SWACHH_DATA.center, SWACHH_DATA.defaultZoom, { animate: true });
        } else {
          const zoneLocs = SWACHH_DATA.localities.filter((l) => l.zoneId === zoneId);
          if (zoneLocs.length > 0) {
            const bounds = L.latLngBounds(zoneLocs.map((l) => [l.lat, l.lng]));
            mapInstance.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
          }
        }
      }
    });

    renderZoneFilterBar("impactZoneFilterBar", state.activeImpactZone, (zoneId) => {
      state.activeImpactZone = zoneId;
      saveState();
      renderAllZoneFilterBars();
      renderImpactDashboard();
    });
  }

  function populateAdminRouteZoneSelect() {
    const select = document.getElementById("adminRouteZoneSelect");
    if (!select) return;
    select.innerHTML = "";

    const allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = t("adminRouteZoneAll");
    select.appendChild(allOpt);

    SWACHH_DATA.zones.forEach((z) => {
      const opt = document.createElement("option");
      opt.value = z.id;
      const zName = state.lang === "hi" ? z.nameHi : z.nameEn;
      const tName = state.lang === "hi" ? z.truckHi : z.truckEn;
      opt.textContent = `${zName} (${tName})`;
      select.appendChild(opt);
    });

    select.value = state.activeRouteZone || "all";
  }

  function renderLocalityQuickJump() {
    const container = document.getElementById("localityQuickJump");
    container.innerHTML = "";
    const featured = [
      "Badanpur",
      "Shakti Nagar",
      "Wright Town",
      "Sadar Bazar",
      "Gwarighat",
      "Adhartal",
      "Ranjhi",
      "Vijay Nagar"
    ];

    featured.forEach((locId) => {
      const locObj = SWACHH_DATA.localities.find((l) => l.id === locId);
      if (!locObj) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "locality-chip";
      btn.textContent = tLocality(locId);
      btn.addEventListener("click", () => {
        if (mapInstance) {
          mapInstance.setView([locObj.lat, locObj.lng], 15, { animate: true });
        }
      });
      container.appendChild(btn);
    });
  }

  // ---------- Admin Route Optimizer ----------
  function haversineKm(lat1, lng1, lat2, lng2) {
    const toRad = (deg) => (deg * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function routeTotalKm(origin, orderedStops) {
    if (orderedStops.length === 0) return 0;
    let total = haversineKm(origin.lat, origin.lng, orderedStops[0].lat, orderedStops[0].lng);
    for (let i = 1; i < orderedStops.length; i += 1) {
      total += haversineKm(
        orderedStops[i - 1].lat,
        orderedStops[i - 1].lng,
        orderedStops[i].lat,
        orderedStops[i].lng
      );
    }
    return total;
  }

  function optimizeCluster(origin, spots) {
    const remaining = spots.slice();
    const ordered = [];
    let currentLat = origin.lat;
    let currentLng = origin.lng;

    while (remaining.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < remaining.length; i += 1) {
        const d = haversineKm(currentLat, currentLng, remaining[i].lat, remaining[i].lng);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const nextStop = remaining.splice(bestIdx, 1)[0];
      ordered.push(nextStop);
      currentLat = nextStop.lat;
      currentLng = nextStop.lng;
    }

    if (ordered.length > 2) {
      let improved = true;
      while (improved) {
        improved = false;
        const currentDist = routeTotalKm(origin, ordered);
        for (let i = 0; i < ordered.length - 1; i += 1) {
          for (let j = i + 1; j < ordered.length; j += 1) {
            const candidate = ordered.slice();
            const reversedSegment = candidate.slice(i, j + 1).reverse();
            candidate.splice(i, j - i + 1, ...reversedSegment);
            if (routeTotalKm(origin, candidate) + 0.001 < currentDist) {
              ordered.splice(0, ordered.length, ...candidate);
              improved = true;
            }
          }
        }
      }
    }

    return ordered;
  }

  function optimizeRouteOrder(depot, spots) {
    if (!isFloodRiskActive()) {
      return optimizeCluster(depot, spots);
    }
    const prioritySpots = spots.filter((s) => isLowLyingLocality(s.locality));
    const standardSpots = spots.filter((s) => !isLowLyingLocality(s.locality));

    const orderedPriority = optimizeCluster(depot, prioritySpots);
    const nextOrigin = orderedPriority.length > 0
      ? orderedPriority[orderedPriority.length - 1]
      : depot;
    const orderedStandard = optimizeCluster(nextOrigin, standardSpots);
    return [...orderedPriority, ...orderedStandard];
  }

  function generateOptimalRoute() {
    const depot = SWACHH_DATA.depot;
    const zoneFilter = state.activeRouteZone || "all";
    const overflowingSpots = state.hotspots.filter((h) => {
      if (h.status !== "Overflowing") return false;
      if (zoneFilter === "all") return true;
      return (h.zoneId || getLocalityZoneId(h.locality)) === zoneFilter;
    });

    if (overflowingSpots.length === 0) {
      state.activeRoute = null;
      saveState();
      renderRouteOnMap();
      renderRouteSummary();
      showToast(
        zoneFilter === "all"
          ? `ℹ️ ${t("toastNoOverflowing")}`
          : `ℹ️ ${t("toastNoOverflowingZone", { zone: tZone(zoneFilter, true) })}`
      );
      return;
    }

    if (state.activeMapFilter !== "all" && state.activeMapFilter !== "Overflowing") {
      state.activeMapFilter = "all";
      document.querySelectorAll(".filter-pill").forEach((pill) => {
        pill.classList.toggle("active", pill.dataset.filter === "all");
      });
    }
    if (zoneFilter !== "all" && state.activeMapZone !== zoneFilter) {
      state.activeMapZone = zoneFilter;
      renderAllZoneFilterBars();
    }
    renderMapMarkers();

    const floodRisk = isFloodRiskActive();
    const ordered = optimizeRouteOrder(depot, overflowingSpots);
    const naiveKm = routeTotalKm(depot, overflowingSpots);
    const optimalKm = routeTotalKm(depot, ordered);

    let fuelSavedPct = 18;
    if (naiveKm > optimalKm && naiveKm > 0) {
      const realSavings = Math.round(((naiveKm - optimalKm) / naiveKm) * 100);
      fuelSavedPct = Math.max(14, Math.min(38, realSavings + 10));
    }

    const stops = ordered.map((spot, idx) => {
      const prevLat = idx === 0 ? depot.lat : ordered[idx - 1].lat;
      const prevLng = idx === 0 ? depot.lng : ordered[idx - 1].lng;
      const legKm = Number(haversineKm(prevLat, prevLng, spot.lat, spot.lng).toFixed(2));
      return {
        hotspotId: spot.id,
        trackingId: spot.trackingId || null,
        locality: spot.locality,
        wasteType: spot.wasteType,
        lat: spot.lat,
        lng: spot.lng,
        legKm,
        isPriorityRisk: floodRisk && isLowLyingLocality(spot.locality)
      };
    });

    // Admin Route confirmation promotes any Pending Verification stops to Verified Hotspot
    const routedIds = new Set(stops.map((s) => s.hotspotId));
    let promoted = false;
    state.hotspots.forEach((h) => {
      if (routedIds.has(h.id) && h.verificationStatus === "Pending Verification") {
        h.verificationStatus = "Verified Hotspot";
        promoted = true;
      }
    });
    state.complaints.forEach((c) => {
      if (routedIds.has(c.hotspotId) && c.verificationStatus === "Pending Verification") {
        c.verificationStatus = "Verified Hotspot";
      }
    });

    state.activeRoute = {
      zoneId: zoneFilter,
      stops,
      totalDistanceKm: Number(optimalKm.toFixed(2)),
      fuelSavedPct,
      generatedAt: Date.now()
    };

    saveState();
    if (promoted) {
      renderMapMarkers();
      renderComplaintsTable();
    }
    renderRouteOnMap(true);
    renderRouteSummary();
    renderHomeDashboard();
    pushLiveFeedEvent("liveFeedRoute", () => ({
      stops: stops.length,
      km: state.activeRoute.totalDistanceKm
    }));
    showToast(`🚛 ${t("toastRouteGenerated", { stops: stops.length, km: state.activeRoute.totalDistanceKm })}`);
  }

  function renderRouteOnMap(fitToBounds = false) {
    if (!routeLayer) return;
    routeLayer.clearLayers();

    const route = state.activeRoute;
    if (!route || !route.stops || route.stops.length === 0) return;

    const depot = SWACHH_DATA.depot;
    const coords = [[depot.lat, depot.lng], ...route.stops.map((s) => [s.lat, s.lng])];

    L.polyline(coords, {
      color: "#ffffff",
      weight: 8,
      opacity: 0.9
    }).addTo(routeLayer);

    L.polyline(coords, {
      color: "#1d4ed8",
      weight: 4.5,
      opacity: 0.95,
      dashArray: "10, 6"
    }).addTo(routeLayer);

    const depotIcon = L.divIcon({
      className: "custom-pin-marker",
      html: `<div class="pin-bubble pin-depot"><span>🏛️</span></div>`,
      iconSize: [30, 36],
      iconAnchor: [15, 34],
      popupAnchor: [0, -30]
    });

    const depotMarker = L.marker([depot.lat, depot.lng], { icon: depotIcon, zIndexOffset: 500 });
    depotMarker.bindPopup(`
      <div class="map-popup">
        <h4>${escapeHtml(t("routePopupDepotTitle"))}</h4>
        <p>${escapeHtml(t("routePopupDepotDesc"))}</p>
      </div>
    `);
    depotMarker.addTo(routeLayer);

    if (fitToBounds && mapInstance) {
      const bounds = L.latLngBounds(coords);
      mapInstance.fitBounds(bounds, { padding: [42, 42] });
    }
  }

  function renderRouteSummary() {
    const emptyEl = document.getElementById("routeEmptyState");
    const emptyDescEl = document.getElementById("routeEmptyDesc");
    const resultsEl = document.getElementById("routeResultsState");
    const clearBtn = document.getElementById("markRouteClearedBtn");

    const route = state.activeRoute;
    const overflowingCount = state.hotspots.filter((h) => h.status === "Overflowing").length;

    if (!route || !route.stops || route.stops.length === 0) {
      emptyEl.classList.remove("hidden");
      resultsEl.classList.add("hidden");
      clearBtn.disabled = true;
      emptyDescEl.textContent = overflowingCount === 0
        ? t("routeNoOverflowingDesc")
        : t("routeEmptyDesc");
      return;
    }

    emptyEl.classList.add("hidden");
    resultsEl.classList.remove("hidden");
    clearBtn.disabled = false;

    const truckBadge = document.getElementById("routeTruckBadge");
    if (truckBadge) {
      truckBadge.textContent = t("routeTruckTag", { truck: tZoneTruck(route.zoneId || "all") });
      truckBadge.classList.remove("hidden");
    }

    document.getElementById("routeStopsValue").textContent = route.stops.length;
    document.getElementById("routeDistanceValue").textContent = `${route.totalDistanceKm} ${t("distanceUnitKm")}`;
    document.getElementById("routeFuelSavedValue").textContent = `${route.fuelSavedPct}%`;

    const listEl = document.getElementById("routeStepsList");
    listEl.innerHTML = "";

    const genTs = route.generatedAt || Date.now();
    const depotLi = document.createElement("li");
    depotLi.className = "route-step-item is-depot";
    depotLi.innerHTML = `
      <div class="route-step-num">0</div>
      <div class="route-step-info">
        <div class="route-step-title">${escapeHtml(t("routeDepotStepTitle"))}</div>
        <div class="route-step-meta">${escapeHtml(t("routeDepotStepMeta"))}</div>
        <div class="route-step-meta" data-live-ts="${genTs}" data-live-prefix="route">${escapeHtml(formatPrefixedTime("route", genTs))}</div>
      </div>
    `;
    listEl.appendChild(depotLi);

    const floodRisk = isFloodRiskActive();
    route.stops.forEach((stop, index) => {
      const li = document.createElement("li");
      li.className = "route-step-item";
      const stopTitle = stop.trackingId
        ? `${tLocality(stop.locality)} (${stop.trackingId})`
        : tLocality(stop.locality);

      const showPriorityTag = stop.isPriorityRisk || (floodRisk && isLowLyingLocality(stop.locality));
      const priorityHtml = showPriorityTag
        ? `<div class="priority-risk-tag">${escapeHtml(t("priorityRiskBadge"))}</div>`
        : "";

      li.innerHTML = `
        <div class="route-step-num">${index + 1}</div>
        <div class="route-step-info">
          <div class="route-step-title">${escapeHtml(stopTitle)}</div>
          <div class="route-step-meta">${escapeHtml(t("routeStopMeta", { km: stop.legKm, waste: tWasteType(stop.wasteType) }))}</div>
          ${priorityHtml}
        </div>
      `;
      listEl.appendChild(li);
    });
  }

  function markRouteCleared() {
    if (!state.activeRoute || !state.activeRoute.stops.length) return;

    const targetHotspotIds = new Set(state.activeRoute.stops.map((s) => s.hotspotId));
    const clearedNow = Date.now();
    let clearedCount = 0;
    const bonusUserHotspots = [];

    state.hotspots.forEach((h) => {
      if (targetHotspotIds.has(h.id) && h.status === "Overflowing") {
        h.status = "Cleared";
        h.verificationStatus = "Verified Hotspot";
        h.clearedAt = clearedNow;
        clearedCount += 1;
        if (h.dataSource === "user" && !h.clearedBonusAwarded) {
          h.clearedBonusAwarded = true;
          bonusUserHotspots.push(h.trackingId || tLocality(h.locality));
        }
      }
    });

    state.complaints.forEach((c) => {
      if (targetHotspotIds.has(c.hotspotId) && c.status === "Overflowing") {
        c.status = "Cleared";
        c.verificationStatus = "Verified Hotspot";
        c.clearedAt = clearedNow;
      }
    });

    state.activeRoute = null;
    saveState();

    bonusUserHotspots.forEach((ticketLabel) => {
      awardSwachhPoints(50, "logClearedBonus", { id: ticketLabel }, true);
      showToast(t("toastClearedBonus", { pts: 50, id: ticketLabel }));
    });

    renderKPIs();
    renderMapMarkers();
    renderRouteOnMap();
    renderRouteSummary();
    renderComplaintsTable();
    renderImpactDashboard();
    renderHomeDashboard();
    if (window.Swachh3D) {
      if (window.Swachh3D.setRainRisk) {
        window.Swachh3D.setRainRisk(isFloodRiskActive());
      }
      window.Swachh3D.updateCityTwinData(state.hotspots, getLocalityZoneId);
    }
    pushLiveFeedEvent("liveFeedCleared", () => ({ n: clearedCount }));

    showToast(`✅ ${t("toastRouteCleared", { n: clearedCount })}`);
  }

  let activeTwinZoneId = null;

  function syncTwinQuickBar(zoneId) {
    const bar = document.getElementById("twinZoneQuickBar");
    if (!bar) return;
    bar.querySelectorAll("[data-twin-zone]").forEach((btn) => {
      const zKey = btn.getAttribute("data-twin-zone");
      btn.classList.toggle("active", zKey === (zoneId || "all"));
      if (zKey !== "all") {
        btn.textContent = tZone(zKey);
      }
    });
  }

  function showTwinZonePopup(zoneId) {
    const zone = SWACHH_DATA.zones.find((z) => z.id === zoneId);
    if (!zone) return;
    activeTwinZoneId = zoneId;
    syncTwinQuickBar(zoneId);

    const zoneSpots = state.hotspots.filter(
      (h) => (h.zoneId || getLocalityZoneId(h.locality)) === zoneId
    );
    const overflowingCount = zoneSpots.filter((h) => h.status === "Overflowing").length;
    const clearedCount = zoneSpots.filter((h) => h.status === "Cleared").length;
    const score = Math.min(100, Math.max(60, zone.baseEfficiencyPct + clearedCount * 3 - overflowingCount * 4));
    const zoneLocNames = SWACHH_DATA.localities
      .filter((l) => l.zoneId === zoneId)
      .map((l) => tLocality(l.id))
      .join(", ");

    const elName = $("twinPopupZoneName");
    const elAlt = $("twinPopupAltName");
    const elScore = $("twinPopupScore");
    const elOver = $("twinPopupOverflow");
    const elClr = $("twinPopupCleared");
    const elLocs = $("twinPopupLocalities");
    const popup = $("twinZonePopup");

    if (elName) elName.textContent = state.lang === "hi" ? zone.nameHi : zone.nameEn;
    if (elAlt) elAlt.textContent = state.lang === "hi" ? zone.nameEn : zone.nameHi;
    if (elScore) elScore.textContent = `${score}%`;
    if (elOver) elOver.textContent = overflowingCount;
    if (elClr) elClr.textContent = clearedCount;
    if (elLocs) elLocs.textContent = zoneLocNames;
    if (popup) popup.classList.remove("hidden");
  }

  // ---------- City Impact Dashboard (Chart.js) ----------
  let zoneEfficiencyChartInstance = null;
  let wasteBreakdownChartInstance = null;

  function computeZoneEfficiencyData() {
    return SWACHH_DATA.zones.map((zone) => {
      const zoneSpots = state.hotspots.filter(
        (h) => (h.zoneId || getLocalityZoneId(h.locality)) === zone.id
      );
      const clearedInZone = zoneSpots.filter((h) => h.status === "Cleared").length;
      const overflowingInZone = zoneSpots.filter((h) => h.status === "Overflowing").length;
      const pct = Math.min(100, Math.max(60, zone.baseEfficiencyPct + clearedInZone * 3 - overflowingInZone * 4));
      return {
        zoneId: zone.id,
        label: state.lang === "hi" ? zone.shortHi : zone.shortEn,
        value: pct
      };
    });
  }

  function computeWasteBreakdownData() {
    const types = ["Wet", "Dry", "Construction", "Hazardous"];
    const zFilter = state.activeImpactZone || "all";
    const scopedSpots = state.hotspots.filter((h) =>
      zFilter === "all" ? true : (h.zoneId || getLocalityZoneId(h.locality)) === zFilter
    );
    const counts = types.map(
      (type) => scopedSpots.filter((h) => h.wasteType === type).length
    );
    const labels = [
      t("wasteShortWet"),
      t("wasteShortDry"),
      t("wasteShortConstruction"),
      t("wasteShortHazardous")
    ];
    return { labels, counts };
  }

  function renderImpactDashboard() {
    const zFilter = state.activeImpactZone || "all";
    const scopedSpots = state.hotspots.filter((h) =>
      zFilter === "all" ? true : (h.zoneId || getLocalityZoneId(h.locality)) === zFilter
    );
    const scopedComplaints = state.complaints.filter((c) =>
      zFilter === "all" ? true : (c.zoneId || getLocalityZoneId(c.locality)) === zFilter
    );

    const clearedCount = scopedSpots.filter((h) => h.status === "Cleared").length;
    const overflowingCount = scopedSpots.filter((h) => h.status === "Overflowing").length;
    const avgPickupHrs = Math.max(1.8, 3.6 - clearedCount * 0.2 + overflowingCount * 0.15).toFixed(1);
    const activeReporters = (zFilter === "all" ? 125 : 24) + scopedComplaints.length;

    document.getElementById("impactClearedValue").textContent = clearedCount;
    document.getElementById("impactPickupValue").textContent = `${avgPickupHrs} ${t("pickupTimeUnit")}`;
    document.getElementById("impactReportersValue").textContent = activeReporters;

    if (typeof Chart === "undefined") return;

    const zoneData = computeZoneEfficiencyData();
    const zoneLabels = zoneData.map((z) => z.label);
    const zoneValues = zoneData.map((z) => z.value);
    const palette = ["#16a34a", "#0d9488", "#15803d", "#22c55e", "#0f766e"];
    const barColors = zoneData.map((z, idx) =>
      zFilter === "all" || zFilter === z.zoneId ? palette[idx % palette.length] : "#cbd5e1"
    );

    const isDark = state.theme === "dark";
    const axisTickColor = isDark ? "#94a3b8" : "#475569";
    const gridLineColor = isDark ? "rgba(148, 163, 184, 0.14)" : "rgba(15, 23, 42, 0.08)";
    const legendTextColor = isDark ? "#cbd5e1" : "#334155";

    const barCtx = document.getElementById("zoneEfficiencyChart").getContext("2d");
    if (!zoneEfficiencyChartInstance) {
      zoneEfficiencyChartInstance = new Chart(barCtx, {
        type: "bar",
        data: {
          labels: zoneLabels,
          datasets: [{
            label: t("barDatasetLabel"),
            data: zoneValues,
            backgroundColor: barColors,
            borderRadius: 8,
            maxBarThickness: 44
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y}%`
              }
            }
          },
          scales: {
            x: {
              ticks: { color: axisTickColor },
              grid: { display: false }
            },
            y: {
              beginAtZero: true,
              max: 100,
              grid: { color: gridLineColor },
              ticks: {
                color: axisTickColor,
                callback: (val) => `${val}%`
              },
              title: {
                display: true,
                color: axisTickColor,
                text: t("barYAxisLabel")
              }
            }
          }
        }
      });
    } else {
      zoneEfficiencyChartInstance.data.labels = zoneLabels;
      zoneEfficiencyChartInstance.data.datasets[0].label = t("barDatasetLabel");
      zoneEfficiencyChartInstance.data.datasets[0].data = zoneValues;
      zoneEfficiencyChartInstance.data.datasets[0].backgroundColor = barColors;
      zoneEfficiencyChartInstance.options.scales.x.ticks.color = axisTickColor;
      zoneEfficiencyChartInstance.options.scales.y.ticks.color = axisTickColor;
      zoneEfficiencyChartInstance.options.scales.y.grid.color = gridLineColor;
      zoneEfficiencyChartInstance.options.scales.y.title.color = axisTickColor;
      zoneEfficiencyChartInstance.options.scales.y.title.text = t("barYAxisLabel");
      zoneEfficiencyChartInstance.update();
    }

    const wasteData = computeWasteBreakdownData();
    const doughnutCtx = document.getElementById("wasteBreakdownChart").getContext("2d");
    if (!wasteBreakdownChartInstance) {
      wasteBreakdownChartInstance = new Chart(doughnutCtx, {
        type: "doughnut",
        data: {
          labels: wasteData.labels,
          datasets: [{
            label: t("doughnutDatasetLabel"),
            data: wasteData.counts,
            backgroundColor: ["#10b981", "#3b82f6", "#f59e0b", "#f43f5e"],
            borderColor: isDark ? "#0f172a" : "#ffffff",
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: "62%",
          plugins: {
            legend: {
              position: "bottom",
              labels: {
                color: legendTextColor,
                padding: 14,
                usePointStyle: true
              }
            }
          }
        }
      });
    } else {
      wasteBreakdownChartInstance.data.labels = wasteData.labels;
      wasteBreakdownChartInstance.data.datasets[0].label = t("doughnutDatasetLabel");
      wasteBreakdownChartInstance.data.datasets[0].data = wasteData.counts;
      wasteBreakdownChartInstance.data.datasets[0].borderColor = isDark ? "#0f172a" : "#ffffff";
      wasteBreakdownChartInstance.options.plugins.legend.labels.color = legendTextColor;
      wasteBreakdownChartInstance.update();
    }
  }

  // ---------- Complaint Portal, Geofence & Anti-Fake Verification ----------
  let pendingPhotoDataUrl = null;
  let pendingPhotoLabel = "";
  let lastCreatedHotspotId = null;
  let pendingDuplicateHotspotId = null;

  function isWithinJabalpurGeofence(locObj) {
    if (!locObj) return false;
    const b = SWACHH_DATA.geofenceBounds;
    return (
      locObj.lat >= b.minLat &&
      locObj.lat <= b.maxLat &&
      locObj.lng >= b.minLng &&
      locObj.lng <= b.maxLng
    );
  }

  function findNearbyDuplicateHotspot(lat, lng, wasteType) {
    for (let i = 0; i < state.hotspots.length; i += 1) {
      const h = state.hotspots[i];
      if (h.status !== "Overflowing" || h.wasteType !== wasteType) continue;
      const distMeters = Math.round(haversineKm(lat, lng, h.lat, h.lng) * 1000);
      if (distMeters <= DUPLICATE_RADIUS_METERS) {
        return { hotspot: h, distanceMeters: distMeters };
      }
    }
    return null;
  }

  function upvoteHotspot(hotspotId) {
    const hotspot = state.hotspots.find((h) => h.id === hotspotId);
    if (!hotspot) return;

    const idLabel = hotspot.trackingId || tLocality(hotspot.locality);
    state.upvotedHotspotIds = state.upvotedHotspotIds || [];
    if (state.upvotedHotspotIds.includes(hotspotId)) {
      showToast(`🛡️ ${t("toastAlreadyUpvoted", { id: idLabel })}`);
      return;
    }

    state.upvotedHotspotIds.push(hotspotId);
    hotspot.upvotes = (hotspot.upvotes || 1) + 1;
    const wasPending = hotspot.verificationStatus === "Pending Verification";
    if (hotspot.upvotes >= 2) {
      hotspot.verificationStatus = "Verified Hotspot";
    }

    const complaint = state.complaints.find((c) => c.hotspotId === hotspotId);
    if (complaint) {
      complaint.upvotes = hotspot.upvotes;
      complaint.verificationStatus = hotspot.verificationStatus;
    }

    saveState();
    renderKPIs();
    renderMapMarkers();
    renderComplaintsTable();
    renderHomeDashboard();
    awardSwachhPoints(5, "logUpvote", { id: idLabel }, true);

    showToast(t("toastUpvoted", { id: idLabel, votes: hotspot.upvotes }));
    if (wasPending && hotspot.verificationStatus === "Verified Hotspot") {
      showToast(t("toastVerifiedPromoted", { id: idLabel }));
    }
  }

  function updateDescCharCounter() {
    const input = document.getElementById("descriptionInput");
    const counter = document.getElementById("descCharCounter");
    if (!input || !counter) return;
    const len = input.value.trim().length;
    counter.textContent = `${len} / ${MIN_DESC_LENGTH}`;
    counter.classList.toggle("valid", len >= MIN_DESC_LENGTH);
  }

  function populateLocalitySelect() {
    const select = document.getElementById("localitySelect");
    const searchInput = document.getElementById("localitySearchInput");
    const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
    const prev = select.value;
    select.innerHTML = "";

    let totalAdded = 0;

    SWACHH_DATA.zones.forEach((zone) => {
      const zoneNameEn = zone.nameEn.toLowerCase();
      const zoneNameHi = zone.nameHi.toLowerCase();
      const zoneMatches = query && (zoneNameEn.includes(query) || zoneNameHi.includes(query));

      const matchingLocs = SWACHH_DATA.localities.filter((loc) => {
        if (loc.zoneId !== zone.id) return false;
        if (!query || zoneMatches) return true;
        const nameEn = loc.id.toLowerCase();
        const nameHi = tLocality(loc.id).toLowerCase();
        const ward = (loc.ward || "").toLowerCase();
        return nameEn.includes(query) || nameHi.includes(query) || ward.includes(query);
      });

      if (matchingLocs.length === 0) return;

      const optgroup = document.createElement("optgroup");
      optgroup.label = state.lang === "hi" ? zone.nameHi : zone.nameEn;

      matchingLocs.forEach((loc) => {
        const opt = document.createElement("option");
        opt.value = loc.id;
        opt.textContent = `${tLocality(loc.id)} (${tWard(loc)})`;
        optgroup.appendChild(opt);
        totalAdded += 1;
      });

      select.appendChild(optgroup);
    });

    if (totalAdded === 0) {
      const emptyOpt = document.createElement("option");
      emptyOpt.value = "";
      emptyOpt.disabled = true;
      emptyOpt.selected = true;
      emptyOpt.textContent = t("noMatchingLocalities");
      select.appendChild(emptyOpt);
      return;
    }

    if (prev && Array.from(select.options).some((o) => o.value === prev)) {
      select.value = prev;
    } else if (select.options.length > 0) {
      select.selectedIndex = 0;
    }
  }

  function renderComplaintsTable() {
    const tbody = document.getElementById("complaintsTableBody");
    const query = (document.getElementById("complaintSearchInput").value || "").trim().toLowerCase();

    const rows = state.complaints.filter((c) => {
      if (!query) return true;
      const locEn = c.locality.toLowerCase();
      const locHi = tLocality(c.locality).toLowerCase();
      const statusLocalized = tStatus(c.status).toLowerCase();
      return (
        c.trackingId.toLowerCase().includes(query) ||
        locEn.includes(query) ||
        locHi.includes(query) ||
        c.wasteType.toLowerCase().includes(query) ||
        statusLocalized.includes(query)
      );
    });

    tbody.innerHTML = "";

    if (rows.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 8;
      td.className = "table-empty-cell";
      td.textContent = t("noMatchingComplaints");
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    rows.forEach((c) => {
      const tr = document.createElement("tr");

      const tdId = document.createElement("td");
      tdId.className = "tracking-id";
      tdId.textContent = c.trackingId;

      const tdLoc = document.createElement("td");
      tdLoc.textContent = tLocality(c.locality);

      const tdType = document.createElement("td");
      tdType.textContent = tWasteType(c.wasteType);

      const tdStatus = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = `status-badge ${statusClass(c.status)}`;
      badge.textContent = tStatus(c.status);
      tdStatus.appendChild(badge);

      const tdVerify = document.createElement("td");
      const verifyWrap = document.createElement("div");
      verifyWrap.className = "verify-cell-wrap";
      const isVerified = c.verificationStatus !== "Pending Verification";
      const verifyBadge = document.createElement("span");
      verifyBadge.className = `verify-badge ${isVerified ? "verify-verified" : "verify-pending"}`;
      const votes = c.upvotes || (c.dataSource === "user" ? 1 : 2);
      verifyBadge.textContent = `${isVerified ? "🛡️" : "⏳"} ${t(isVerified ? "verifyVerified" : "verifyPending")} (${votes})`;
      verifyWrap.appendChild(verifyBadge);

      if (!isVerified && c.status === "Overflowing") {
        const upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "btn btn-ghost btn-xs";
        upBtn.textContent = t("upvoteShortBtn");
        upBtn.addEventListener("click", () => upvoteHotspot(c.hotspotId));
        verifyWrap.appendChild(upBtn);
      }
      tdVerify.appendChild(verifyWrap);

      const tdSource = document.createElement("td");
      const isUser = c.dataSource === "user";
      const sourceBadge = document.createElement("span");
      sourceBadge.className = `source-badge ${isUser ? "source-user" : "source-sim"}`;
      sourceBadge.textContent = t(isUser ? "badgeUserShort" : "badgeSimShort");
      tdSource.appendChild(sourceBadge);

      const tdTime = document.createElement("td");
      const timeSpan = document.createElement("span");
      const activeTs = c.status === "Cleared" && c.clearedAt ? c.clearedAt : c.createdAt;
      const prefixType = c.status === "Cleared" && c.clearedAt ? "cleared" : "reported";
      timeSpan.setAttribute("data-live-ts", String(activeTs || Date.now()));
      timeSpan.setAttribute("data-live-prefix", prefixType);
      timeSpan.textContent = formatPrefixedTime(prefixType, activeTs);
      tdTime.appendChild(timeSpan);

      const tdAct = document.createElement("td");
      const locateBtn = document.createElement("button");
      locateBtn.type = "button";
      locateBtn.className = "btn btn-ghost btn-xs";
      locateBtn.textContent = `📍 ${t("locateBtn")}`;
      locateBtn.addEventListener("click", () => focusHotspotOnMap(c.hotspotId));
      tdAct.appendChild(locateBtn);

      tr.appendChild(tdId);
      tr.appendChild(tdLoc);
      tr.appendChild(tdType);
      tr.appendChild(tdStatus);
      tr.appendChild(tdVerify);
      tr.appendChild(tdSource);
      tr.appendChild(tdTime);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });
  }

  function handleComplaintPhotoClear() {
    pendingPhotoDataUrl = null;
    pendingPhotoLabel = "";
    document.getElementById("photoInput").value = "";
    document.getElementById("complaintPhotoPreviewWrap").classList.add("hidden");
    document.getElementById("complaintPhotoName").textContent = t("photoHint");
  }

  function handleComplaintSubmit(e) {
    e.preventDefault();
    const locality = document.getElementById("localitySelect").value;
    const wasteType = document.getElementById("wasteTypeSelect").value;
    const landmark = document.getElementById("landmarkInput").value.trim();
    const description = document.getElementById("descriptionInput").value.trim();
    const errorEl = document.getElementById("complaintFormError");
    const dupBanner = document.getElementById("duplicateAlertBanner");

    errorEl.classList.add("hidden");
    dupBanner.classList.add("hidden");
    pendingDuplicateHotspotId = null;

    // 1. Cooldown Guard (30 seconds)
    const remainingSec = getRemainingCooldownSec();
    if (remainingSec > 0) {
      errorEl.textContent = t("formErrorCooldown", { s: remainingSec });
      errorEl.classList.remove("hidden");
      return;
    }

    // 2. Jabalpur Geofence & Locality Whitelist Check
    const locObj = SWACHH_DATA.localities.find((l) => l.id === locality);
    if (!isWithinJabalpurGeofence(locObj)) {
      errorEl.textContent = t("formErrorGeofence");
      errorEl.classList.remove("hidden");
      return;
    }

    // 3. Minimum 15-character description check
    if (description.length < MIN_DESC_LENGTH) {
      errorEl.textContent = t("formErrorDescMin");
      errorEl.classList.remove("hidden");
      return;
    }

    // 4. Mandatory evidence photo check
    if (!pendingPhotoDataUrl) {
      errorEl.textContent = t("formErrorPhotoRequired");
      errorEl.classList.remove("hidden");
      return;
    }

    // 5. Duplicate Report Detector (<200m for same Overflowing waste type)
    const duplicateMatch = findNearbyDuplicateHotspot(locObj.lat, locObj.lng, wasteType);
    if (duplicateMatch) {
      pendingDuplicateHotspotId = duplicateMatch.hotspot.id;
      const dupId = duplicateMatch.hotspot.trackingId || tLocality(duplicateMatch.hotspot.locality);
      document.getElementById("duplicateAlertText").textContent = t("duplicateDesc", {
        waste: tWasteType(wasteType),
        id: dupId,
        locality: tLocality(duplicateMatch.hotspot.locality),
        m: duplicateMatch.distanceMeters
      });
      dupBanner.classList.remove("hidden");
      return;
    }

    const jitterLat = (Math.random() - 0.5) * 0.0012;
    const jitterLng = (Math.random() - 0.5) * 0.0012;

    const trackingId = `#JBP-${state.nextTrackingNum}`;
    state.nextTrackingNum += 1;

    const now = Date.now();
    state.lastSubmissionAt = now;
    const hotspotId = `HSP-${now}`;
    const fullDesc = landmark ? `${landmark} — ${description}` : description;

    const newHotspot = {
      id: hotspotId,
      trackingId,
      locality,
      zoneId: locObj.zoneId,
      lat: Number((locObj.lat + jitterLat).toFixed(5)),
      lng: Number((locObj.lng + jitterLng).toFixed(5)),
      wasteType,
      status: "Overflowing",
      dataSource: "user",
      verificationStatus: "Pending Verification",
      upvotes: 1,
      descriptionEn: fullDesc,
      descriptionHi: fullDesc,
      createdAt: now,
      clearedAt: null,
      photoDataUrl: pendingPhotoDataUrl
    };

    const newComplaint = {
      trackingId,
      hotspotId,
      locality,
      zoneId: locObj.zoneId,
      wasteType,
      status: "Overflowing",
      dataSource: "user",
      verificationStatus: "Pending Verification",
      upvotes: 1,
      descriptionEn: fullDesc,
      descriptionHi: fullDesc,
      createdAt: now,
      clearedAt: null,
      photoDataUrl: pendingPhotoDataUrl
    };

    state.hotspots.unshift(newHotspot);
    state.complaints.unshift(newComplaint);
    lastCreatedHotspotId = hotspotId;

    saveState();
    renderKPIs();
    renderMapMarkers();
    renderRouteSummary();
    renderComplaintsTable();
    renderImpactDashboard();
    renderHomeDashboard();
    updateCooldownGuard();
    if (window.Swachh3D) {
      if (window.Swachh3D.setRainRisk) {
        window.Swachh3D.setRainRisk(isFloodRiskActive());
      }
      window.Swachh3D.updateCityTwinData(state.hotspots, getLocalityZoneId);
    }
    pushLiveFeedEvent("liveFeedComplaint", () => ({
      id: trackingId,
      locality: tLocality(locality),
      waste: tWasteType(wasteType)
    }));
    awardSwachhPoints(25, "logReported", { locality });

    document.getElementById("successTrackingMsg").textContent = t("complaintSuccessTitle", { id: trackingId });
    document.getElementById("successSubMsg").textContent = t("complaintSuccessSub");
    document.getElementById("complaintSuccessBanner").classList.remove("hidden");

    document.getElementById("landmarkInput").value = "";
    document.getElementById("descriptionInput").value = "";
    updateDescCharCounter();
    handleComplaintPhotoClear();
  }

  // ---------- Cross-Tab Real-Time Sync via localStorage ----------
  function handleCrossTabStorageSync(event) {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    let incoming;
    try {
      incoming = JSON.parse(event.newValue);
    } catch {
      return;
    }

    const prevIds = new Set(state.complaints.map((c) => c.trackingId));
    const prevOverflowing = state.hotspots.filter((h) => h.status === "Overflowing").length;

    // Preserve local UI tab & language while syncing shared civic state
    const localLang = state.lang;
    const localTab = state.activeTab;
    const localFilter = state.activeMapFilter;

    state = normalizeState({
      ...incoming,
      lang: localLang,
      activeTab: localTab,
      activeMapFilter: localFilter
    });

    const newReports = state.complaints.filter((c) => !prevIds.has(c.trackingId));
    const newOverflowing = state.hotspots.filter((h) => h.status === "Overflowing").length;

    renderKPIs();
    renderMapMarkers();
    renderRouteOnMap();
    renderRouteSummary();
    renderComplaintsTable();
    renderRewards();
    renderImpactDashboard();
    renderHomeDashboard();
    if (window.Swachh3D) {
      if (window.Swachh3D.setRainRisk) {
        window.Swachh3D.setRainRisk(isFloodRiskActive());
      }
      window.Swachh3D.updateCityTwinData(state.hotspots, getLocalityZoneId);
    }

    if (newReports.length > 0) {
      const latest = newReports[0];
      playNotificationChime();
      pushLiveFeedEvent("liveFeedComplaint", () => ({
        id: latest.trackingId,
        locality: tLocality(latest.locality),
        waste: tWasteType(latest.wasteType)
      }));
      showToast(`🔔 ${t("toastCrossTabNew", { id: latest.trackingId, locality: tLocality(latest.locality) })}`);
      if (state.activeTab !== "admin") {
        document.getElementById("adminNewSyncBadge").classList.remove("hidden");
      }
    } else if (prevOverflowing > 0 && newOverflowing === 0) {
      playNotificationChime();
      pushLiveFeedEvent("liveFeedCleared", () => ({ n: prevOverflowing }));
      showToast(`✅ ${t("toastCrossTabCleared")}`);
    }
  }

  // ---------- Smart Waste Sorter (Simulated AI) ----------
  let sorterTimer = null;

  function renderSorterPresets() {
    const grid = document.getElementById("sorterPresetsGrid");
    grid.innerHTML = "";

    SWACHH_DATA.sorterPresets.forEach((preset) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset-card";
      if (state.lastSorterSelection && state.lastSorterSelection.presetId === preset.id) {
        btn.classList.add("selected");
      }

      const svgUrl = "data:image/svg+xml;utf8," + encodeURIComponent(preset.svgMarkup);
      const img = document.createElement("img");
      img.className = "preset-illustration";
      img.src = svgUrl;
      img.alt = state.lang === "hi" ? preset.nameHi : preset.nameEn;

      const title = document.createElement("div");
      title.className = "preset-title";
      title.textContent = state.lang === "hi" ? preset.nameHi : preset.nameEn;

      const tag = document.createElement("div");
      tag.className = "preset-tag";
      tag.textContent = t(preset.binKey);

      btn.appendChild(img);
      btn.appendChild(title);
      btn.appendChild(tag);

      btn.addEventListener("click", () => {
        runSorterForPreset(preset, svgUrl);
      });

      grid.appendChild(btn);
    });
  }

  function runSorterForPreset(preset, previewUrl) {
    showSorterPreview(previewUrl, state.lang === "hi" ? preset.nameHi : preset.nameEn);
    triggerSimulatedAnalysis({
      presetId: preset.id,
      itemNameEn: preset.nameEn,
      itemNameHi: preset.nameHi,
      categoryKey: preset.categoryKey,
      binColor: preset.binColor,
      binKey: preset.binKey,
      icon: preset.icon,
      confidence: preset.confidence,
      instructionsEn: preset.instructionsEn,
      instructionsHi: preset.instructionsHi,
      tipEn: preset.tipEn,
      tipHi: preset.tipHi
    });
  }

  function classifyUploadedFile(fileName) {
    const name = (fileName || "").toLowerCase();
    const presets = SWACHH_DATA.sorterPresets;

    if (/veg|peel|fruit|banana|apple|food|kitchen|leaf|leaves|organic|compost|tea|wet/.test(name)) {
      return { ...presets[1], confidence: 94 };
    }
    if (/batt|cell|ewaste|e-waste|bulb|tube|med|syring|chem|paint|hazard|phone|charger|wire/.test(name)) {
      return { ...presets[2], confidence: 93 };
    }
    if (/box|cardboard|paper|carton|news|book/.test(name)) {
      return { ...presets[3], confidence: 92 };
    }
    if (/bottle|plastic|pet|can|tin|poly|wrap|cup|dry/.test(name)) {
      return { ...presets[0], confidence: 95 };
    }

    let hash = 0;
    for (let i = 0; i < name.length; i += 1) {
      hash = (hash * 31 + name.charCodeAt(i)) % 997;
    }
    const chosen = presets[hash % presets.length];
    return { ...chosen, confidence: 88 + (hash % 9) };
  }

  function handleSorterUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const dataUrl = evt.target.result;
      showSorterPreview(dataUrl, file.name);
      const match = classifyUploadedFile(file.name);

      triggerSimulatedAnalysis({
        presetId: null,
        itemNameEn: `${file.name} (Detected: ${match.nameEn})`,
        itemNameHi: `${file.name} (पहचान: ${match.nameHi})`,
        categoryKey: match.categoryKey,
        binColor: match.binColor,
        binKey: match.binKey,
        icon: match.icon,
        confidence: match.confidence,
        instructionsEn: match.instructionsEn,
        instructionsHi: match.instructionsHi,
        tipEn: match.tipEn,
        tipHi: match.tipHi
      });
    };
    reader.readAsDataURL(file);
  }

  function showSorterPreview(src, caption) {
    const box = document.getElementById("sorterPreviewBox");
    document.getElementById("sorterPreviewImg").src = src;
    document.getElementById("sorterPreviewCaption").textContent = caption;
    box.classList.remove("hidden");
  }

  function triggerSimulatedAnalysis(resultObj) {
    if (sorterTimer) clearTimeout(sorterTimer);

    document.getElementById("sorterEmptyState").classList.add("hidden");
    document.getElementById("sorterOutputState").classList.add("hidden");
    document.getElementById("sorterLoadingState").classList.remove("hidden");

    state.lastSorterSelection = resultObj;
    saveState();
    renderSorterPresets();

    sorterTimer = setTimeout(() => {
      document.getElementById("sorterLoadingState").classList.add("hidden");
      renderSorterResult();
      if (window.Swachh3D) {
        window.Swachh3D.animateBinClassification(resultObj.binColor);
      }
      pushLiveFeedEvent("liveFeedSorter", () => ({
        item: state.lang === "hi" ? resultObj.itemNameHi : resultObj.itemNameEn,
        bin: t(resultObj.binKey)
      }));

      if ((state.sorterRewardsCount || 0) < SORTER_SESSION_CAP) {
        state.sorterRewardsCount = (state.sorterRewardsCount || 0) + 1;
        awardSwachhPoints(10, "logSorter", {
          itemEn: resultObj.itemNameEn,
          itemHi: resultObj.itemNameHi
        });
      } else {
        renderRewards();
        showToast(`🛡️ ${t("toastSorterCapReached")}`);
      }
    }, 450);
  }

  function renderSorterResult() {
    const res = state.lastSorterSelection;
    if (!res) return;

    document.getElementById("sorterEmptyState").classList.add("hidden");
    document.getElementById("sorterLoadingState").classList.add("hidden");
    document.getElementById("sorterOutputState").classList.remove("hidden");

    const banner = document.getElementById("binBanner");
    banner.className = `bin-banner bin-${res.binColor}`;

    document.getElementById("binIconBadge").textContent = res.icon;
    document.getElementById("binColorLabel").textContent = t(res.binKey);
    document.getElementById("wasteCategoryLabel").textContent = t(res.categoryKey);
    document.getElementById("confidenceBadge").textContent = `${res.confidence}${t("confidenceSuffix")}`;
    document.getElementById("resultItemTitle").textContent = state.lang === "hi" ? res.itemNameHi : res.itemNameEn;
    document.getElementById("disposalInstructionsText").textContent = state.lang === "hi" ? res.instructionsHi : res.instructionsEn;
    document.getElementById("jabalpurLocalTip").textContent = state.lang === "hi" ? res.tipHi : res.tipEn;

    if (res.presetId) {
      document.getElementById("sorterPreviewCaption").textContent =
        state.lang === "hi" ? res.itemNameHi : res.itemNameEn;
    }
  }

  // ---------- Bilingual Application Refresh ----------
  function applyLanguage() {
    document.documentElement.lang = state.lang;
    document.title = t("pageTitle");

    document.getElementById("langEnPill").classList.toggle("active-lang", state.lang === "en");
    document.getElementById("langHiPill").classList.toggle("active-lang", state.lang === "hi");
    document.getElementById("mobilePointsBtn").setAttribute("title", t("pointsBtnTitle"));
    document.getElementById("langToggleBtn").setAttribute("aria-label", t("langToggleAria"));
    document.getElementById("removeComplaintPhotoBtn").setAttribute("aria-label", t("removePhotoLabel"));

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      el.textContent = t(key);
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      el.setAttribute("placeholder", t(key));
    });

    document.getElementById("mapSubtitleEl").textContent =
      state.activeTab === "admin" ? t("mapAdminSubtitle") : t("mapSubtitle");

    applyTheme();
    populateLocalitySelect();
    populateAdminRouteZoneSelect();
    renderAllZoneFilterBars();
    renderLocalityQuickJump();
    renderWeatherWidget(weatherState.source !== "fallback" || weatherState.syncedAt > 0);
    renderAqiWidget();
    renderLiveFeedBar();
    renderComplaintsTable();
    renderMapMarkers();
    renderRouteOnMap();
    renderRouteSummary();
    renderSorterPresets();
    renderSorterResult();
    renderRewards();
    renderImpactDashboard();
    renderHomeDashboard();
    syncTwinQuickBar(activeTwinZoneId || "all");
    if (window.Swachh3D && window.Swachh3D.setLanguage) {
      window.Swachh3D.setLanguage(state.lang);
    }
    if (activeTwinZoneId && !document.getElementById("twinZonePopup").classList.contains("hidden")) {
      showTwinZonePopup(activeTwinZoneId);
    }
    updateLiveTimestamps();
    updateDescCharCounter();

    if (pendingPhotoDataUrl) {
      const prefix = pendingPhotoLabel || t("samplePhotoLabel");
      document.getElementById("complaintPhotoName").textContent = `${prefix} (${t("photoSelectedHint")})`;
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // ---------- Event Bindings & Init ----------
  function bindEvents() {
    bindOn("themeToggleBtn", "click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveState();
      applyTheme();
    });

    bindOn("langToggleBtn", "click", () => {
      state.lang = state.lang === "en" ? "hi" : "en";
      saveState();
      applyLanguage();
    });

    bindOn("refreshLiveBtn", "click", async () => {
      await Promise.all([fetchJabalpurWeather(), fetchJabalpurAirQuality()]);
      showToast(`📡 ${t("toastLiveRefreshed")}`);
    });

    bindOn("toggleRainSimBtn", "click", () => {
      weatherState.simulatedRain = !weatherState.simulatedRain;
      weatherState.syncedAt = Date.now();
      renderWeatherWidget(true);
      renderMapMarkers();
      if (state.activeRoute) {
        generateOptimalRoute();
      } else {
        renderRouteSummary();
      }
      renderHomeDashboard();
      if (window.Swachh3D) {
        if (window.Swachh3D.setRainRisk) {
          window.Swachh3D.setRainRisk(isFloodRiskActive());
        }
        window.Swachh3D.updateCityTwinData(state.hotspots, getLocalityZoneId);
      }
      showToast(
        weatherState.simulatedRain
          ? `⛈️ ${t("toastWeatherRainSimOn")}`
          : `☀️ ${t("toastWeatherRainSimOff")}`
      );
    });

    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    const open3dTwin = () => {
      switchTab("impact");
      setTimeout(() => {
        const el = $("digitalTwin3dCard");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 120);
    };

    bindOn("homeHeroReportBtn", "click", () => switchTab("complaints"));
    bindOn("homeReportWasteBtn", "click", () => switchTab("complaints"));
    bindOn("homeHero3dBtn", "click", open3dTwin);
    bindOn("mapSwitchTo3dBtn", "click", open3dTwin);
    bindOn("homeHeroMapBtn", "click", () => switchTab("map"));
    bindOn("homeViewMapBtn", "click", () => switchTab("map"));
    bindOn("homeLaunchSorterBtn", "click", () => switchTab("sorter"));
    bindOn("homeLaunchAdminBtn", "click", () => switchTab("admin"));

    bindOn("sim3dTruckBtn", "click", () => {
      if (window.Swachh3D && window.Swachh3D.startTruckDispatch()) {
        showToast(t("toast3dDispatchStart"));
      }
    });
    bindOn("reset3dCameraBtn", "click", () => {
      activeTwinZoneId = null;
      syncTwinQuickBar("all");
      const presetWrap = $("twinCameraPresets");
      if (presetWrap) {
        presetWrap.querySelectorAll("[data-cam-preset]").forEach((b) => {
          b.classList.toggle("active", b.getAttribute("data-cam-preset") === "overview");
        });
      }
      const popup = $("twinZonePopup");
      if (popup) popup.classList.add("hidden");
      if (window.Swachh3D) window.Swachh3D.resetCityCamera();
    });
    bindOn("closeTwinPopupBtn", "click", () => {
      const popup = $("twinZonePopup");
      if (popup) popup.classList.add("hidden");
    });
    bindOn("twinPopupMapBtn", "click", () => {
      if (!activeTwinZoneId) return;
      state.activeMapZone = activeTwinZoneId;
      saveState();
      renderAllZoneFilterBars();
      renderMapMarkers();
      switchTab("map");
      if (mapInstance) {
        const zoneLocs = SWACHH_DATA.localities.filter((l) => l.zoneId === activeTwinZoneId);
        if (zoneLocs.length > 0) {
          setTimeout(() => {
            const bounds = L.latLngBounds(zoneLocs.map((l) => [l.lat, l.lng]));
            mapInstance.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
          }, 160);
        }
      }
    });

    const camPresets = $("twinCameraPresets");
    if (camPresets) {
      camPresets.querySelectorAll("[data-cam-preset]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const preset = btn.getAttribute("data-cam-preset");
          camPresets.querySelectorAll("[data-cam-preset]").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          if (window.Swachh3D && window.Swachh3D.setCameraPreset) {
            window.Swachh3D.setCameraPreset(preset);
          }
        });
      });
    }

    const twinZoneBar = $("twinZoneQuickBar");
    if (twinZoneBar) {
      twinZoneBar.querySelectorAll("[data-twin-zone]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const zoneId = btn.getAttribute("data-twin-zone");
          if (zoneId === "all") {
            activeTwinZoneId = null;
            syncTwinQuickBar("all");
            const popup = $("twinZonePopup");
            if (popup) popup.classList.add("hidden");
            if (window.Swachh3D && window.Swachh3D.focusZone) window.Swachh3D.focusZone("all");
          } else {
            showTwinZonePopup(zoneId);
            if (window.Swachh3D && window.Swachh3D.focusZone) window.Swachh3D.focusZone(zoneId);
          }
        });
      });
    }

    document.querySelectorAll("[data-footer-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        switchTab(btn.getAttribute("data-footer-tab"));
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    bindOn("goToReportFromMapBtn", "click", () => switchTab("complaints"));

    bindOn("mobilePointsBtn", "click", () => {
      if (window.innerWidth <= 1060) {
        switchTab("rewards");
      }
    });

    document.querySelectorAll(".filter-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        state.activeMapFilter = pill.dataset.filter;
        document.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        renderMapMarkers();
      });
    });

    bindOn("recenterMapBtn", "click", () => {
      if (mapInstance) {
        mapInstance.setView(SWACHH_DATA.center, SWACHH_DATA.defaultZoom, { animate: true });
      }
    });

    bindOn("generateRouteBtn", "click", generateOptimalRoute);
    bindOn("markRouteClearedBtn", "click", markRouteCleared);
    bindOn("adminRouteZoneSelect", "change", (e) => {
      state.activeRouteZone = e.target.value;
      state.activeMapZone = state.activeRouteZone;
      saveState();
      renderAllZoneFilterBars();
      renderMapMarkers();
      if (mapInstance) {
        if (state.activeRouteZone === "all") {
          mapInstance.setView(SWACHH_DATA.center, SWACHH_DATA.defaultZoom, { animate: true });
        } else {
          const zoneLocs = SWACHH_DATA.localities.filter((l) => l.zoneId === state.activeRouteZone);
          if (zoneLocs.length > 0) {
            const bounds = L.latLngBounds(zoneLocs.map((l) => [l.lat, l.lng]));
            mapInstance.fitBounds(bounds, { padding: [45, 45], maxZoom: 14 });
          }
        }
      }
    });
    bindOn("localitySearchInput", "input", populateLocalitySelect);

    bindOn("photoInput", "change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (evt) => {
        pendingPhotoDataUrl = evt.target.result;
        pendingPhotoLabel = file.name;
        const prevImg = $("complaintPhotoPreview");
        const prevWrap = $("complaintPhotoPreviewWrap");
        const nameEl = $("complaintPhotoName");
        if (prevImg) prevImg.src = pendingPhotoDataUrl;
        if (prevWrap) prevWrap.classList.remove("hidden");
        if (nameEl) nameEl.textContent = `${file.name} (${t("photoSelectedHint")})`;
      };
      reader.readAsDataURL(file);
    });

    bindOn("useSamplePhotoBtn", "click", () => {
      pendingPhotoDataUrl = SWACHH_DATA.sampleComplaintPhotoSvg;
      pendingPhotoLabel = "";
      const prevImg = $("complaintPhotoPreview");
      const prevWrap = $("complaintPhotoPreviewWrap");
      const nameEl = $("complaintPhotoName");
      if (prevImg) prevImg.src = pendingPhotoDataUrl;
      if (prevWrap) prevWrap.classList.remove("hidden");
      if (nameEl) nameEl.textContent = `${t("samplePhotoLabel")} (${t("photoSelectedHint")})`;
    });

    bindOn("removeComplaintPhotoBtn", "click", handleComplaintPhotoClear);
    bindOn("complaintForm", "submit", handleComplaintSubmit);
    bindOn("descriptionInput", "input", updateDescCharCounter);
    bindOn("upvoteExistingBtn", "click", () => {
      if (!pendingDuplicateHotspotId) return;
      upvoteHotspot(pendingDuplicateHotspotId);
      pendingDuplicateHotspotId = null;
      const dupEl = $("duplicateAlertBanner");
      const lmEl = $("landmarkInput");
      const descEl = $("descriptionInput");
      if (dupEl) dupEl.classList.add("hidden");
      if (lmEl) lmEl.value = "";
      if (descEl) descEl.value = "";
      updateDescCharCounter();
      handleComplaintPhotoClear();
    });

    bindOn("viewPinOnMapBtn", "click", () => {
      if (lastCreatedHotspotId) {
        focusHotspotOnMap(lastCreatedHotspotId);
      } else {
        switchTab("map");
      }
    });

    bindOn("complaintSearchInput", "input", renderComplaintsTable);
    bindOn("sorterFileInput", "change", (e) => {
      if (e.target.files && e.target.files[0]) {
        handleSorterUpload(e.target.files[0]);
      }
    });

    const dropzone = $("sorterDropzone");
    if (dropzone) {
      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("drag-over");
      });
      dropzone.addEventListener("dragleave", () => {
        dropzone.classList.remove("drag-over");
      });
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("drag-over");
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          handleSorterUpload(e.dataTransfer.files[0]);
        }
      });
    }

    function handleResetDemo() {
      const currentLang = state.lang;
      const currentTab = state.activeTab;
      const currentTheme = state.theme;
      state = createDefaultState();
      state.lang = currentLang;
      state.activeTab = currentTab;
      state.theme = currentTheme;
      weatherState.simulatedRain = false;
      saveState();

      ["sorterPreviewBox", "sorterOutputState", "complaintSuccessBanner", "duplicateAlertBanner", "complaintFormError", "adminNewSyncBadge", "twinZonePopup"].forEach((id) => {
        const el = $(id);
        if (el) el.classList.add("hidden");
      });
      const emptyEl = $("sorterEmptyState");
      if (emptyEl) emptyEl.classList.remove("hidden");
      const searchLocEl = $("localitySearchInput");
      if (searchLocEl) searchLocEl.value = "";
      pendingDuplicateHotspotId = null;
      handleComplaintPhotoClear();
      updateDescCharCounter();

      activeTwinZoneId = null;
      syncTwinQuickBar("all");
      renderKPIs();
      pushLiveFeedEvent("liveFeedInit");
      applyLanguage();
      if (window.Swachh3D) {
        if (window.Swachh3D.setRainRisk) window.Swachh3D.setRainRisk(isFloodRiskActive());
        window.Swachh3D.resetCityCamera();
        window.Swachh3D.updateCityTwinData(state.hotspots, getLocalityZoneId);
      }
      showToast(t("toastDemoReset"));
    }

    bindOn("togglePointsLogBtn", "click", () => {
      const listEl = $("pointsActivityLogList");
      const btn = $("togglePointsLogBtn");
      const chevron = $("pointsLogChevron");
      if (!listEl || !btn) return;
      const isHidden = listEl.classList.toggle("hidden");
      btn.setAttribute("aria-expanded", String(!isHidden));
      if (chevron) chevron.textContent = isHidden ? "▾" : "▴";
    });

    bindOn("homeWardSelect", "change", (e) => {
      state.homeWard = e.target.value;
      saveState();
      renderWardLeaderboard();
    });

    bindOn("closeCertModalBtn", "click", () => {
      const m = $("certificateModal");
      if (m) m.classList.add("hidden");
    });

    bindOn("certificateModal", "click", (e) => {
      if (e.target.id === "certificateModal") {
        e.target.classList.add("hidden");
      }
    });

    bindOn("downloadCertBtn", "click", downloadCertificateSvg);
    bindOn("printCertBtn", "click", () => window.print());
    bindOn("resetDemoBtn", "click", handleResetDemo);
    bindOn("footerResetDemoBtn", "click", handleResetDemo);

    window.addEventListener("storage", handleCrossTabStorageSync);

    document.addEventListener("visibilitychange", () => {
      if (!window.Swachh3D) return;
      if (document.hidden) {
        window.Swachh3D.setCityActive(false);
        window.Swachh3D.setBinActive(false);
      } else {
        window.Swachh3D.setCityActive(state.activeTab === "impact");
        window.Swachh3D.setBinActive(state.activeTab === "sorter");
      }
    });

    window.addEventListener("resize", () => {
      syncRewardsPlacement();
      if (mapInstance) {
        mapInstance.invalidateSize({ pan: false });
      }
      if (zoneEfficiencyChartInstance) zoneEfficiencyChartInstance.resize();
      if (wasteBreakdownChartInstance) wasteBreakdownChartInstance.resize();
      if (window.Swachh3D) window.Swachh3D.resizeAll();
    });
  }

  function init() {
    syncRewardsPlacement();
    initMap();
    bindEvents();
    renderKPIs();
    applyLanguage();
    switchTab(state.activeTab === "rewards" && window.innerWidth > 1060 ? "map" : state.activeTab);

    // Fetch live Open-Meteo weather & air quality for Jabalpur and refresh every 5 minutes
    fetchJabalpurWeather();
    fetchJabalpurAirQuality();
    setInterval(() => {
      fetchJabalpurWeather();
      fetchJabalpurAirQuality();
    }, 5 * 60 * 1000);

    // Live auto-updating IST clock & relative timestamps every 1 second
    updateLiveTimestamps();
    setInterval(updateLiveTimestamps, 1000);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
