/* =========================================================
   Project Swachh: Jabalpur — Three.js 3D Digital Twin & 3D Smart Bin
   Zero paid APIs | Geographically grounded Jabalpur 3D Map | rAF guarded
   ========================================================= */

(function () {
  "use strict";

  const ZONE_LAYOUT = [
    { id: "west", x: -4.0, z: 1.05, w: 3.45, d: 2.55, labelEn: "West / Garha", labelHi: "पश्चिम / गढ़ा", lowLying: true },
    { id: "central", x: -0.1, z: -0.85, w: 3.1, d: 2.25, labelEn: "Central", labelHi: "मध्य क्षेत्र", lowLying: true },
    { id: "south", x: 0.45, z: 2.35, w: 3.4, d: 2.1, labelEn: "South / Cantt", labelHi: "दक्षिण / कैंट", lowLying: true },
    { id: "north", x: 4.15, z: -2.95, w: 4.15, d: 2.85, labelEn: "North / Adhartal", labelHi: "उत्तर / अधारताल", lowLying: false },
    { id: "vijay_nagar", x: -3.75, z: -2.65, w: 3.35, d: 2.25, labelEn: "Vijay Nagar", labelHi: "विजय नगर", lowLying: false }
  ];

  // Geographic projection centered around Central Jabalpur (23.158 N, 79.934 E)
  function latLngToScene(lat, lng) {
    const x = Math.max(-7.8, Math.min(7.8, (lng - 79.934) * 92));
    const z = Math.max(-5.2, Math.min(4.2, -(lat - 23.158) * 102));
    return { x, z };
  }

  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  // ---------- 1. 3D Jabalpur City & Ward Hotspot Twin ----------
  const cityTwin = {
    initialized: false,
    active: false,
    dark: false,
    lang: "en",
    rainRisk: false,
    hoveredZoneId: null,
    selectedZoneId: "all",
    rafId: null,
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    container: null,
    ambientLight: null,
    hemiLight: null,
    dirLight: null,
    groundMat: null,
    plinthMat: null,
    riverMat: null,
    riverCrestMat: null,
    gridHelper: null,
    depotDish: null,
    rainSystem: null,
    rainVelocities: [],
    zoneMeshes: [],
    zoneVisuals: {},
    localityPins: {},
    buildingMats: [],
    hillMats: [],
    roadMats: [],
    routeGroup: null,
    truckMesh: null,
    truckAnim: null,
    cameraTween: null,
    raycaster: null,
    pointerDownPos: null,
    lastHotspots: [],
    lastGetZoneFn: null,
    onZoneSelect: null,
    onDispatchDone: null
  };

  function createFallbackBanner(container, msg) {
    container.innerHTML = `<div style="height:100%;display:flex;align-items:center;justify-content:center;padding:1.5rem;text-align:center;color:var(--text-muted);font-size:0.85rem;">${msg}</div>`;
  }

  function buildZoneLabelTexture(titleText, overflowCount, isDark) {
    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 88;
    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Pill background
    const x = 10;
    const y = 10;
    const w = canvas.width - 20;
    const h = canvas.height - 20;
    const r = 20;

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();

    ctx.fillStyle = isDark ? "rgba(15, 23, 42, 0.90)" : "rgba(255, 255, 255, 0.94)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = overflowCount > 0 ? "#f43f5e" : "#10b981";
    ctx.stroke();

    // Status dot
    ctx.beginPath();
    ctx.arc(38, canvas.height / 2, 10, 0, Math.PI * 2);
    ctx.fillStyle = overflowCount > 0 ? "#f43f5e" : "#10b981";
    ctx.fill();

    // Zone text
    ctx.fillStyle = isDark ? "#f1f5f9" : "#0f172a";
    ctx.font = "700 24px 'Plus Jakarta Sans', 'Noto Sans Devanagari', sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(titleText, 60, canvas.height / 2);

    // Count pill on right
    const countStr = overflowCount > 0 ? `${overflowCount}` : "OK";
    ctx.font = "700 20px 'JetBrains Mono', monospace";
    const pillW = Math.max(46, ctx.measureText(countStr).width + 20);
    const pillX = x + w - pillW - 14;
    const pillY = canvas.height / 2 - 17;

    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(pillX, pillY, pillW, 34, 12) : ctx.rect(pillX, pillY, pillW, 34);
    ctx.fillStyle = overflowCount > 0
      ? (isDark ? "rgba(244, 63, 94, 0.25)" : "#ffe4e6")
      : (isDark ? "rgba(16, 185, 129, 0.25)" : "#d1fae5");
    ctx.fill();

    ctx.fillStyle = overflowCount > 0 ? (isDark ? "#fda4af" : "#be123c") : (isDark ? "#6ee7b7" : "#047857");
    ctx.textAlign = "center";
    ctx.fillText(countStr, pillX + pillW / 2, canvas.height / 2 + 1);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  function updateZoneSpriteLabel(zv) {
    if (!zv || !zv.labelSprite) return;
    const labelText = cityTwin.lang === "hi" ? zv.cfg.labelHi : zv.cfg.labelEn;
    const activeOverflow = zv.forcedCleared ? 0 : zv.overflowCount;
    const nextTex = buildZoneLabelTexture(labelText, activeOverflow, cityTwin.dark);
    if (zv.labelSprite.material.map) {
      zv.labelSprite.material.map.dispose();
    }
    zv.labelSprite.material.map = nextTex;
    zv.labelSprite.material.needsUpdate = true;
  }

  function buildTruckMesh() {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.3, metalness: 0.2 });
    const cabMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const strobeMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.78), bodyMat);
    body.position.set(0, 0.3, -0.15);
    group.add(body);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.31, 0.34), cabMat);
    cab.position.set(0, 0.26, 0.38);
    group.add(cab);

    const strobe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.08, 10), strobeMat);
    strobe.position.set(0, 0.45, 0.36);
    group.add(strobe);

    const wheelGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.09, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    [[-0.24, 0.11, 0.32], [0.24, 0.11, 0.32], [-0.24, 0.11, -0.32], [0.24, 0.11, -0.32]].forEach((pos) => {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(pos[0], pos[1], pos[2]);
      group.add(w);
    });

    const hl1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), lightMat);
    hl1.position.set(-0.13, 0.22, 0.56);
    const hl2 = hl1.clone();
    hl2.position.x = 0.13;
    group.add(hl1, hl2);

    return group;
  }

  function addTerrainLandmarks(scene) {
    // 1. Architectural Layered Terrain Plinth
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.1 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.46, 14.8), plinthMat);
    plinth.position.set(0, -0.26, 0.2);
    scene.add(plinth);
    cityTwin.plinthMat = plinthMat;

    const groundMat = new THREE.MeshStandardMaterial({ color: 0xe6f4ed, roughness: 0.92, metalness: 0.02 });
    const ground = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.08, 14.2), groundMat);
    ground.position.set(0, -0.02, 0.2);
    scene.add(ground);
    cityTwin.groundMat = groundMat;

    const grid = new THREE.GridHelper(18, 24, 0x94a3b8, 0xcbd5e1);
    grid.position.set(0, 0.025, 0.2);
    grid.scale.set(1.04, 1, 0.78);
    scene.add(grid);
    cityTwin.gridHelper = grid;

    // 2. Sculpted Hills: Madan Mahal Rocky Outcrop (West/SW) & Dumna Ridge (East/NE)
    cityTwin.hillMats = [];
    const hillMatA = new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.85, flatShading: true });
    const hillMatB = new THREE.MeshStandardMaterial({ color: 0x34d399, roughness: 0.88, flatShading: true });
    const fortRockMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9, flatShading: true });
    cityTwin.hillMats.push(hillMatA, hillMatB);

    const hillSpecs = [
      { x: -7.5, z: 1.85, r: 1.35, h: 1.15, mat: hillMatA },
      { x: -6.6, z: 2.7, r: 0.95, h: 0.8, mat: hillMatB },
      { x: -7.9, z: 0.65, r: 0.9, h: 0.75, mat: hillMatB },
      { x: 7.55, z: -0.7, r: 1.45, h: 1.05, mat: hillMatA },
      { x: 6.9, z: 0.45, r: 1.05, h: 0.78, mat: hillMatB },
      { x: 7.8, z: -2.1, r: 1.1, h: 0.85, mat: hillMatB },
      { x: 6.2, z: -4.9, r: 0.9, h: 0.68, mat: hillMatA }
    ];
    hillSpecs.forEach((hs) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(hs.r, hs.h, 7), hs.mat);
      m.position.set(hs.x, hs.h / 2, hs.z);
      m.rotation.y = hs.x * 0.7;
      scene.add(m);
    });

    // Stylized Madan Mahal Balancing Rock & Fort Silhouette on West Ridge
    const fortBase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.34), fortRockMat);
    fortBase.position.set(-7.5, 1.12, 1.85);
    const balancingRock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), fortRockMat);
    balancingRock.position.set(-7.05, 0.98, 2.25);
    scene.add(fortBase, balancingRock);

    // 3. Narmada River Ribbon + Gwarighat / Tilwara Ghat + River Bridge
    const riverPoints = [
      new THREE.Vector3(-9.3, 0.05, 5.2),
      new THREE.Vector3(-5.0, 0.05, 4.55),
      new THREE.Vector3(-0.6, 0.05, 4.95),
      new THREE.Vector3(3.9, 0.05, 4.35),
      new THREE.Vector3(9.3, 0.05, 5.1)
    ];
    const riverCurve = new THREE.CatmullRomCurve3(riverPoints);
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.55,
      roughness: 0.18,
      metalness: 0.25
    });
    const riverMesh = new THREE.Mesh(new THREE.TubeGeometry(riverCurve, 64, 0.52, 10, false), riverMat);
    riverMesh.scale.set(1, 0.16, 1.65);
    riverMesh.position.y = 0.02;
    scene.add(riverMesh);
    cityTwin.riverMat = riverMat;

    // Glowing water crest line along Narmada
    const crestCurve = new THREE.CatmullRomCurve3(riverPoints.map((p) => new THREE.Vector3(p.x, 0.09, p.z)));
    const crestMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.75 });
    const crestMesh = new THREE.Mesh(new THREE.TubeGeometry(crestCurve, 64, 0.12, 8, false), crestMat);
    crestMesh.scale.set(1, 0.2, 1.2);
    scene.add(crestMesh);
    cityTwin.riverCrestMat = crestMat;

    // Gwarighat Stone Steps & Bridge across Narmada
    const ghatMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.85 });
    const ghatSteps = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.48), ghatMat);
    ghatSteps.position.set(-0.65, 0.07, 4.18);
    scene.add(ghatSteps);

    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.2 });
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 2.05), bridgeMat);
    bridgeDeck.position.set(1.35, 0.34, 4.78);
    bridgeDeck.rotation.y = 0.12;
    scene.add(bridgeDeck);
    [-0.65, 0.0, 0.65].forEach((offsetZ) => {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.32, 8), bridgeMat);
      pier.position.set(1.35 + offsetZ * 0.12, 0.16, 4.78 + offsetZ);
      scene.add(pier);
    });

    // 4. Arterial Road Network connecting Central Dispatch Depot to all 5 Zones
    cityTwin.roadMats = [];
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x334155,
      emissiveIntensity: 0.15,
      roughness: 0.8
    });
    cityTwin.roadMats.push(roadMat);

    const depotPos = new THREE.Vector3(-0.1, 0.04, -0.85);
    ZONE_LAYOUT.forEach((cfg) => {
      if (cfg.id === "central") return;
      const targetPos = new THREE.Vector3(cfg.x, 0.04, cfg.z);
      const midPos = new THREE.Vector3(
        (depotPos.x + targetPos.x) * 0.5,
        0.045,
        (depotPos.z + targetPos.z) * 0.5 + (cfg.id === "south" ? 0.25 : -0.25)
      );
      const roadCurve = new THREE.CatmullRomCurve3([depotPos, midPos, targetPos]);
      const roadMesh = new THREE.Mesh(new THREE.TubeGeometry(roadCurve, 24, 0.08, 6, false), roadMat);
      roadMesh.scale.set(1, 0.22, 1);
      scene.add(roadMesh);
    });

    // Central Dispatch Depot Landmark
    const depotPad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.62, 0.22, 16),
      new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4, metalness: 0.15 })
    );
    depotPad.position.set(-0.1, 0.35, -0.85);
    scene.add(depotPad);

    const dishGroup = new THREE.Group();
    dishGroup.position.set(-0.1, 0.52, -0.85);
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.04, 0.28, 8),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.05, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x34d399 })
    );
    bar.position.y = 0.14;
    dishGroup.add(mast, bar);
    scene.add(dishGroup);
    cityTwin.depotDish = dishGroup;
  }

  function populateZoneCityscape(scene, cfg, blockHeight, zoneGroup) {
    const rng = seededRandom(
      cfg.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0) * 19, 101)
    );
    const buildingCount = cfg.id === "central" ? 13 : 10;
    const isTallZone = cfg.id === "central" || cfg.id === "vijay_nagar";

    for (let i = 0; i < buildingCount; i += 1) {
      const bx = (rng() - 0.5) * (cfg.w - 0.55);
      const bz = (rng() - 0.5) * (cfg.d - 0.55);
      // Keep center clear for status beacon tower
      if (Math.hypot(bx, bz) < 0.72) continue;

      const bw = 0.22 + rng() * 0.24;
      const bd = 0.22 + rng() * 0.24;
      const bh = (isTallZone ? 0.32 : 0.22) + rng() * (isTallZone ? 0.55 : 0.36);

      const shade = 0.85 + rng() * 0.15;
      const bMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(0.56, 0.2, 0.78 * shade),
        roughness: 0.6,
        metalness: 0.12
      });
      cityTwin.buildingMats.push(bMat);

      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), bMat);
      bldg.position.set(cfg.x + bx, blockHeight + bh / 2, cfg.z + bz);
      bldg.userData.zoneId = cfg.id;
      scene.add(bldg);
      cityTwin.zoneMeshes.push(bldg);

      // Tiny lit rooftop cap on taller towers
      if (bh > 0.55) {
        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(bw * 0.62, 0.04, bd * 0.62),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        cap.position.set(cfg.x + bx, blockHeight + bh + 0.02, cfg.z + bz);
        scene.add(cap);
      }
    }

    // Small park trees along zone corners
    const treeMat = new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.8, flatShading: true });
    for (let t = 0; t < 4; t += 1) {
      const tx = (rng() > 0.5 ? 1 : -1) * (cfg.w * 0.38) + (rng() - 0.5) * 0.3;
      const tz = (rng() > 0.5 ? 1 : -1) * (cfg.d * 0.36) + (rng() - 0.5) * 0.25;
      const tree = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 6), treeMat);
      tree.position.set(cfg.x + tx, blockHeight + 0.14, cfg.z + tz);
      scene.add(tree);
    }
    void zoneGroup;
  }

  function buildLocalityNodes(scene) {
    cityTwin.localityPins = {};
    const locs = (window.SWACHH_DATA && Array.isArray(window.SWACHH_DATA.localities))
      ? window.SWACHH_DATA.localities
      : [];

    locs.forEach((loc) => {
      const pos = latLngToScene(loc.lat, loc.lng);
      const pinMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.45,
        roughness: 0.25
      });
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), pinMat);
      pin.position.set(pos.x, 0.44, pos.z);
      pin.userData.zoneId = loc.zoneId;
      scene.add(pin);
      cityTwin.zoneMeshes.push(pin);

      const stemMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), stemMat);
      stem.position.set(pos.x, 0.22, pos.z);
      scene.add(stem);

      cityTwin.localityPins[loc.id] = { loc, pin, pinMat };
    });
  }

  function buildRainEffect(scene) {
    const count = 150;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const velocities = [];
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 18;
      positions[i * 3 + 1] = 0.6 + Math.random() * 6.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 13;
      velocities.push(0.09 + Math.random() * 0.08);
    }
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.11,
      transparent: true,
      opacity: 0.72
    });
    const points = new THREE.Points(geo, mat);
    points.visible = false;
    scene.add(points);
    cityTwin.rainSystem = points;
    cityTwin.rainVelocities = velocities;
  }

  function initCityTwin(containerEl, onZoneSelect, onDispatchDone) {
    if (!containerEl || cityTwin.initialized) return;
    cityTwin.container = containerEl;
    cityTwin.onZoneSelect = onZoneSelect;
    cityTwin.onDispatchDone = onDispatchDone;

    if (typeof THREE === "undefined") {
      createFallbackBanner(containerEl, "3D engine (Three.js) unavailable offline.");
      return;
    }

    try {
      const width = containerEl.clientWidth || 720;
      const height = containerEl.clientHeight || 420;

      const scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2(0xeef7f2, 0.022);

      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
      camera.position.set(0.6, 9.6, 12.2);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      containerEl.innerHTML = "";
      containerEl.appendChild(renderer.domElement);

      let controls = null;
      if (THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.075;
        controls.maxPolarAngle = Math.PI / 2.15;
        controls.minDistance = 5.5;
        controls.maxDistance = 24;
        controls.target.set(0, 0.2, 0.4);
        controls.addEventListener("start", () => {
          cityTwin.cameraTween = null;
        });
      }

      const ambient = new THREE.AmbientLight(0xffffff, 0.62);
      const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x064e3b, 0.42);
      const dir = new THREE.DirectionalLight(0xffffff, 0.92);
      dir.position.set(9, 15, 10);
      scene.add(ambient, hemi, dir);

      cityTwin.scene = scene;
      cityTwin.camera = camera;
      cityTwin.renderer = renderer;
      cityTwin.controls = controls;
      cityTwin.ambientLight = ambient;
      cityTwin.hemiLight = hemi;
      cityTwin.dirLight = dir;
      cityTwin.buildingMats = [];

      addTerrainLandmarks(scene);

      // 5 Beveled Zone Plinths + Cityscapes + Beacons + Radar Rings + Bilingual Sprite Labels
      cityTwin.zoneMeshes = [];
      cityTwin.zoneVisuals = {};

      ZONE_LAYOUT.forEach((cfg) => {
        const blockHeight = 0.28;
        const blockGeo = new THREE.BoxGeometry(cfg.w, blockHeight, cfg.d);
        const blockMat = new THREE.MeshStandardMaterial({
          color: 0xd1fae5,
          roughness: 0.62,
          metalness: 0.08
        });
        const block = new THREE.Mesh(blockGeo, blockMat);
        block.position.set(cfg.x, blockHeight / 2, cfg.z);
        block.userData.zoneId = cfg.id;
        scene.add(block);
        cityTwin.zoneMeshes.push(block);

        // Glowing Perimeter Trim Frame
        const edgeMat = new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.72 });
        const edgeWire = new THREE.LineSegments(new THREE.EdgesGeometry(blockGeo), edgeMat);
        edgeWire.position.copy(block.position);
        scene.add(edgeWire);

        // Procedural city buildings + trees inside this zone
        populateZoneCityscape(scene, cfg, blockHeight);

        // Expanding Ground Pulse Ring (for overflowing alerts or rain risk)
        const ringGeo = new THREE.RingGeometry(0.45, 0.62, 28);
        ringGeo.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65
        });
        const pulseRing = new THREE.Mesh(ringGeo, ringMat);
        pulseRing.position.set(cfg.x, blockHeight + 0.03, cfg.z);
        scene.add(pulseRing);

        // Status Beacon Column + Rotating Octahedron Crystal
        const towerMat = new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xe11d48,
          emissiveIntensity: 0.5,
          roughness: 0.25,
          metalness: 0.15
        });
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.28, 1, 18), towerMat);
        tower.position.set(cfg.x, blockHeight + 0.5, cfg.z);
        tower.userData.zoneId = cfg.id;
        scene.add(tower);
        cityTwin.zoneMeshes.push(tower);

        const orbMat = new THREE.MeshStandardMaterial({
          color: 0xfda4af,
          emissive: 0xf43f5e,
          emissiveIntensity: 0.55,
          roughness: 0.2
        });
        const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), orbMat);
        orb.position.set(cfg.x, blockHeight + 1.35, cfg.z);
        orb.userData.zoneId = cfg.id;
        scene.add(orb);
        cityTwin.zoneMeshes.push(orb);

        // Bilingual Sprite Pill Label
        const spriteMat = new THREE.SpriteMaterial({
          map: buildZoneLabelTexture(cfg.labelEn, 0, cityTwin.dark),
          transparent: true,
          depthTest: false
        });
        const labelSprite = new THREE.Sprite(spriteMat);
        labelSprite.position.set(cfg.x, blockHeight + 2.05, cfg.z);
        labelSprite.scale.set(2.45, 0.6, 1);
        scene.add(labelSprite);

        cityTwin.zoneVisuals[cfg.id] = {
          cfg,
          block,
          blockMat,
          edgeWire,
          edgeMat,
          pulseRing,
          ringMat,
          tower,
          towerMat,
          orb,
          orbMat,
          labelSprite,
          overflowCount: 0,
          forcedCleared: false
        };
      });

      buildLocalityNodes(scene);
      buildRainEffect(scene);

      const routeGroup = new THREE.Group();
      scene.add(routeGroup);

      cityTwin.routeGroup = routeGroup;
      cityTwin.raycaster = new THREE.Raycaster();
      cityTwin.initialized = true;

      // Click vs drag + hover cursor & border highlight
      const dom = renderer.domElement;
      dom.addEventListener("pointerdown", (e) => {
        cityTwin.pointerDownPos = { x: e.clientX, y: e.clientY };
      });

      dom.addEventListener("pointermove", (e) => {
        const rect = dom.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        cityTwin.raycaster.setFromCamera(mouse, cityTwin.camera);
        const hits = cityTwin.raycaster.intersectObjects(cityTwin.zoneMeshes, false);
        const nextHover = hits.length > 0 ? hits[0].object.userData.zoneId || null : null;
        if (nextHover !== cityTwin.hoveredZoneId) {
          cityTwin.hoveredZoneId = nextHover;
          dom.style.cursor = nextHover ? "pointer" : "grab";
          refreshAllZoneFrames();
        }
      });

      dom.addEventListener("pointerleave", () => {
        if (cityTwin.hoveredZoneId) {
          cityTwin.hoveredZoneId = null;
          dom.style.cursor = "grab";
          refreshAllZoneFrames();
        }
      });

      dom.addEventListener("pointerup", (e) => {
        if (!cityTwin.pointerDownPos) return;
        const dx = e.clientX - cityTwin.pointerDownPos.x;
        const dy = e.clientY - cityTwin.pointerDownPos.y;
        if (Math.hypot(dx, dy) > 6) return;

        const rect = dom.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        cityTwin.raycaster.setFromCamera(mouse, cityTwin.camera);
        const hits = cityTwin.raycaster.intersectObjects(cityTwin.zoneMeshes, false);
        if (hits.length > 0 && hits[0].object.userData.zoneId && cityTwin.onZoneSelect) {
          const zId = hits[0].object.userData.zoneId;
          focusZone(zId);
          cityTwin.onZoneSelect(zId);
        }
      });

      applyCityThemeColors();
      startCityLoop();

      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => resizeAll());
        ro.observe(containerEl);
      }
    } catch {
      createFallbackBanner(containerEl, "3D WebGL context unavailable on this device.");
    }
  }

  function refreshAllZoneFrames() {
    Object.values(cityTwin.zoneVisuals).forEach((zv) => {
      const isSelected = cityTwin.selectedZoneId === zv.cfg.id;
      const isHovered = cityTwin.hoveredZoneId === zv.cfg.id;
      const isOverflow = zv.overflowCount > 0 && !zv.forcedCleared;

      if (isSelected || isHovered) {
        zv.edgeMat.color.setHex(0x38bdf8);
        zv.edgeMat.opacity = 1;
      } else if (cityTwin.rainRisk && zv.cfg.lowLying) {
        zv.edgeMat.color.setHex(0x0ea5e9);
        zv.edgeMat.opacity = 0.9;
      } else if (isOverflow) {
        zv.edgeMat.color.setHex(0xf43f5e);
        zv.edgeMat.opacity = 0.85;
      } else {
        zv.edgeMat.color.setHex(0x10b981);
        zv.edgeMat.opacity = 0.65;
      }
    });
  }

  function clearTruckDispatch() {
    cityTwin.truckAnim = null;
    cityTwin.truckMesh = null;
    if (cityTwin.routeGroup) {
      while (cityTwin.routeGroup.children.length > 0) {
        const obj = cityTwin.routeGroup.children[0];
        cityTwin.routeGroup.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      }
    }
  }

  function applyCityThemeColors() {
    if (!cityTwin.initialized) return;
    const dark = cityTwin.dark;
    const bgColor = dark ? 0x070d1a : 0xeef7f2;
    cityTwin.scene.background = new THREE.Color(bgColor);
    if (cityTwin.scene.fog) cityTwin.scene.fog.color.setHex(bgColor);

    cityTwin.groundMat.color.setHex(dark ? 0x0f172a : 0xdff2e7);
    cityTwin.plinthMat.color.setHex(dark ? 0x020617 : 0x1e293b);
    cityTwin.ambientLight.intensity = dark ? 0.52 : 0.64;
    cityTwin.dirLight.intensity = dark ? 0.78 : 0.92;
    cityTwin.riverMat.emissiveIntensity = dark ? 0.95 : 0.45;
    if (cityTwin.riverCrestMat) cityTwin.riverCrestMat.opacity = dark ? 0.9 : 0.68;

    if (cityTwin.gridHelper && cityTwin.gridHelper.material) {
      cityTwin.gridHelper.material.transparent = true;
      cityTwin.gridHelper.material.opacity = dark ? 0.16 : 0.32;
    }

    cityTwin.hillMats.forEach((hm, idx) => {
      hm.color.setHex(dark ? (idx === 0 ? 0x065f46 : 0x047857) : (idx === 0 ? 0x6ee7b7 : 0x34d399));
    });

    cityTwin.roadMats.forEach((rm) => {
      rm.color.setHex(dark ? 0x334155 : 0x94a3b8);
    });

    cityTwin.buildingMats.forEach((bm, idx) => {
      const lum = dark ? (0.22 + (idx % 5) * 0.03) : (0.72 + (idx % 5) * 0.04);
      bm.color.setHSL(0.57, dark ? 0.28 : 0.18, lum);
    });

    Object.values(cityTwin.zoneVisuals).forEach((zv) => {
      zv.blockMat.color.setHex(dark ? 0x172235 : 0xdcfce7);
      updateZoneSpriteLabel(zv);
    });
    refreshAllZoneFrames();
  }

  function updateCityTwinData(hotspots, getLocalityZoneId) {
    cityTwin.lastHotspots = hotspots || [];
    cityTwin.lastGetZoneFn = getLocalityZoneId;
    if (!cityTwin.initialized) return;

    clearTruckDispatch();
    Object.values(cityTwin.zoneVisuals).forEach((zv) => {
      zv.overflowCount = 0;
      zv.forcedCleared = false;
    });

    const localityStatus = {};
    (hotspots || []).forEach((h) => {
      if (h.status === "Overflowing") {
        localityStatus[h.locality] = "Overflowing";
      } else if (h.status === "Collection Scheduled" && localityStatus[h.locality] !== "Overflowing") {
        localityStatus[h.locality] = "Collection Scheduled";
      } else if (!localityStatus[h.locality]) {
        localityStatus[h.locality] = "Cleared";
      }

      if (h.status !== "Overflowing") return;
      const zId = h.zoneId || (getLocalityZoneId ? getLocalityZoneId(h.locality) : null);
      if (zId && cityTwin.zoneVisuals[zId]) {
        cityTwin.zoneVisuals[zId].overflowCount += 1;
      }
    });

    // Update individual 18 locality pin colors
    Object.values(cityTwin.localityPins).forEach((lp) => {
      const st = localityStatus[lp.loc.id] || "Cleared";
      if (st === "Overflowing") {
        lp.pinMat.color.setHex(0xf43f5e);
        lp.pinMat.emissive.setHex(0xe11d48);
        lp.pin.scale.set(1.25, 1.25, 1.25);
      } else if (st === "Collection Scheduled") {
        lp.pinMat.color.setHex(0xf59e0b);
        lp.pinMat.emissive.setHex(0xd97706);
        lp.pin.scale.set(1.1, 1.1, 1.1);
      } else {
        lp.pinMat.color.setHex(0x10b981);
        lp.pinMat.emissive.setHex(0x059669);
        lp.pin.scale.set(0.95, 0.95, 0.95);
      }
    });

    Object.values(cityTwin.zoneVisuals).forEach((zv) => {
      refreshZoneBeaconVisual(zv);
      updateZoneSpriteLabel(zv);
    });
    refreshAllZoneFrames();
  }

  function refreshZoneBeaconVisual(zv) {
    const isOverflowing = zv.overflowCount > 0 && !zv.forcedCleared;
    const targetHeight = isOverflowing ? (0.85 + Math.min(zv.overflowCount, 4) * 0.45) : 0.48;
    const baseTop = 0.28;

    zv.tower.scale.set(1, targetHeight, 1);
    zv.tower.position.y = baseTop + targetHeight / 2;
    zv.orb.position.y = baseTop + targetHeight + 0.34;
    zv.labelSprite.position.y = baseTop + targetHeight + 0.95;

    if (isOverflowing) {
      zv.towerMat.color.setHex(0xf43f5e);
      zv.towerMat.emissive.setHex(0xe11d48);
      zv.towerMat.emissiveIntensity = 0.55;
      zv.orbMat.color.setHex(0xfda4af);
      zv.orbMat.emissive.setHex(0xf43f5e);
      zv.ringMat.color.setHex(0xf43f5e);
      zv.pulseRing.visible = true;
    } else {
      zv.towerMat.color.setHex(0x10b981);
      zv.towerMat.emissive.setHex(0x059669);
      zv.towerMat.emissiveIntensity = 0.42;
      zv.orbMat.color.setHex(0x6ee7b7);
      zv.orbMat.emissive.setHex(0x10b981);
      zv.ringMat.color.setHex(0x0ea5e9);
      zv.pulseRing.visible = Boolean(cityTwin.rainRisk && zv.cfg.lowLying);
    }
  }

  function startTruckDispatch() {
    if (!cityTwin.initialized) return false;
    clearTruckDispatch();

    const targets = Object.values(cityTwin.zoneVisuals).filter(
      (zv) => zv.overflowCount > 0 && !zv.forcedCleared
    );
    const stops = targets.length > 0 ? targets : Object.values(cityTwin.zoneVisuals).slice(0, 3);

    const depotStart = new THREE.Vector3(-0.1, 0.36, -0.85);
    const points = [depotStart];
    stops.forEach((zv) => points.push(new THREE.Vector3(zv.cfg.x, 0.38, zv.cfg.z)));
    points.push(depotStart);

    const curve = new THREE.CatmullRomCurve3(points);
    const routeMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const routeTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, 0.09, 8, false), routeMat);
    cityTwin.routeGroup.add(routeTube);

    // Highlight stop rings along the dispatch path
    stops.forEach((zv) => {
      const stopRingGeo = new THREE.RingGeometry(0.4, 0.52, 20);
      stopRingGeo.rotateX(-Math.PI / 2);
      const stopRing = new THREE.Mesh(
        stopRingGeo,
        new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide })
      );
      stopRing.position.set(zv.cfg.x, 0.32, zv.cfg.z);
      cityTwin.routeGroup.add(stopRing);
    });

    const truck = buildTruckMesh();
    cityTwin.routeGroup.add(truck);
    cityTwin.truckMesh = truck;

    const waypoints = stops.map((zv, i) => ({
      zv,
      tTrigger: (i + 1) / (stops.length + 1),
      triggered: false
    }));

    cityTwin.truckAnim = {
      curve,
      startTime: performance.now(),
      durationMs: 4600,
      waypoints
    };
    return true;
  }

  function animateCameraTo(posVec, targetVec) {
    if (!cityTwin.initialized || !cityTwin.camera) return;
    cityTwin.cameraTween = {
      startPos: cityTwin.camera.position.clone(),
      endPos: posVec,
      startTarget: cityTwin.controls ? cityTwin.controls.target.clone() : new THREE.Vector3(0, 0.2, 0.4),
      endTarget: targetVec,
      startTime: performance.now(),
      durationMs: 650
    };
  }

  function focusZone(zoneId) {
    cityTwin.selectedZoneId = zoneId || "all";
    refreshAllZoneFrames();
    if (!cityTwin.initialized) return;

    if (!zoneId || zoneId === "all") {
      setCameraPreset("overview");
      return;
    }
    const zv = cityTwin.zoneVisuals[zoneId];
    if (!zv) return;
    animateCameraTo(
      new THREE.Vector3(zv.cfg.x + 0.5, 6.2, zv.cfg.z + 6.8),
      new THREE.Vector3(zv.cfg.x, 0.5, zv.cfg.z)
    );
  }

  function setCameraPreset(preset) {
    if (!cityTwin.initialized) return;
    if (preset === "narmada") {
      animateCameraTo(
        new THREE.Vector3(-1.4, 4.4, 9.8),
        new THREE.Vector3(0, 0.4, 3.2)
      );
    } else if (preset === "topdown") {
      animateCameraTo(
        new THREE.Vector3(0, 15.2, 2.2),
        new THREE.Vector3(0, 0, 0.2)
      );
    } else {
      animateCameraTo(
        new THREE.Vector3(0.6, 9.6, 12.2),
        new THREE.Vector3(0, 0.2, 0.4)
      );
    }
  }

  function startCityLoop() {
    if (cityTwin.rafId !== null) return;
    const tick = (now) => {
      if (!cityTwin.active || document.hidden) {
        cityTwin.rafId = null;
        return;
      }
      cityTwin.rafId = requestAnimationFrame(tick);

      const pulse = 0.5 + 0.5 * Math.sin(now * 0.005);
      const ringProgress = ((now * 0.00075) % 1);

      // Gentle river shimmer & depot radar rotation
      if (cityTwin.riverCrestMat) {
        cityTwin.riverCrestMat.opacity = (cityTwin.dark ? 0.65 : 0.48) + 0.25 * Math.sin(now * 0.003);
      }
      if (cityTwin.depotDish) {
        cityTwin.depotDish.rotation.y = now * 0.0018;
      }

      // Falling 3D rain particles when weather risk is active
      if (cityTwin.rainSystem) {
        cityTwin.rainSystem.visible = cityTwin.rainRisk;
        if (cityTwin.rainRisk) {
          const posAttr = cityTwin.rainSystem.geometry.attributes.position;
          const arr = posAttr.array;
          for (let i = 0; i < cityTwin.rainVelocities.length; i += 1) {
            arr[i * 3 + 1] -= cityTwin.rainVelocities[i];
            if (arr[i * 3 + 1] < 0.15) {
              arr[i * 3 + 1] = 6.8;
            }
          }
          posAttr.needsUpdate = true;
        }
      }

      Object.values(cityTwin.zoneVisuals).forEach((zv) => {
        const isOverflow = zv.overflowCount > 0 && !zv.forcedCleared;
        zv.orb.rotation.y = now * 0.0018;

        if (isOverflow) {
          const s = 1 + pulse * 0.24;
          zv.orb.scale.set(s, s, s);
          zv.towerMat.emissiveIntensity = 0.42 + pulse * 0.45;

          const rs = 0.7 + ringProgress * 1.45;
          zv.pulseRing.scale.set(rs, rs, rs);
          zv.ringMat.opacity = Math.max(0.05, 0.75 * (1 - ringProgress));
        } else if (cityTwin.rainRisk && zv.cfg.lowLying) {
          zv.orb.scale.set(1, 1, 1);
          const rs = 0.7 + ringProgress * 1.25;
          zv.pulseRing.scale.set(rs, rs, rs);
          zv.ringMat.opacity = Math.max(0.05, 0.55 * (1 - ringProgress));
        } else {
          zv.orb.scale.set(1, 1, 1);
        }
      });

      // Smooth camera fly-to
      if (cityTwin.cameraTween) {
        const tw = cityTwin.cameraTween;
        const p = Math.min(1, (now - tw.startTime) / tw.durationMs);
        const eased = 1 - Math.pow(1 - p, 3);
        cityTwin.camera.position.lerpVectors(tw.startPos, tw.endPos, eased);
        if (cityTwin.controls) {
          cityTwin.controls.target.lerpVectors(tw.startTarget, tw.endTarget, eased);
        }
        if (p >= 1) cityTwin.cameraTween = null;
      }

      if (cityTwin.truckAnim && cityTwin.truckMesh) {
        const anim = cityTwin.truckAnim;
        const progress = Math.min(1, (now - anim.startTime) / anim.durationMs);
        const pos = anim.curve.getPointAt(progress);
        const lookPos = anim.curve.getPointAt(Math.min(1, progress + 0.02));
        cityTwin.truckMesh.position.copy(pos);
        cityTwin.truckMesh.lookAt(lookPos);

        anim.waypoints.forEach((wp) => {
          if (!wp.triggered && progress >= wp.tTrigger) {
            wp.triggered = true;
            wp.zv.forcedCleared = true;
            refreshZoneBeaconVisual(wp.zv);
            updateZoneSpriteLabel(wp.zv);
          }
        });

        if (progress >= 1) {
          cityTwin.truckAnim = null;
          if (cityTwin.onDispatchDone) cityTwin.onDispatchDone();
        }
      }

      if (cityTwin.controls) cityTwin.controls.update();
      cityTwin.renderer.render(cityTwin.scene, cityTwin.camera);
    };
    cityTwin.rafId = requestAnimationFrame(tick);
  }

  // ---------- 2. Interactive 3D Smart Bin Visualizer ----------
  const smartBin = {
    initialized: false,
    active: false,
    dark: false,
    rafId: null,
    scene: null,
    camera: null,
    renderer: null,
    controls: null,
    container: null,
    binGroup: null,
    bodyMat: null,
    lidMat: null,
    lidPivot: null,
    dropItem: null,
    dropMat: null,
    particles: null,
    particleVelocities: [],
    anim: null
  };

  function initSmartBin(containerEl) {
    if (!containerEl || smartBin.initialized) return;
    smartBin.container = containerEl;

    if (typeof THREE === "undefined") {
      createFallbackBanner(containerEl, "3D Smart Bin unavailable offline.");
      return;
    }

    try {
      const width = containerEl.clientWidth || 280;
      const height = containerEl.clientHeight || 215;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
      camera.position.set(0, 2.3, 4.3);

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      containerEl.innerHTML = "";
      containerEl.appendChild(renderer.domElement);

      let controls = null;
      if (THREE.OrbitControls) {
        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.enableZoom = false;
        controls.enablePan = false;
      }

      const ambient = new THREE.AmbientLight(0xffffff, 0.82);
      const dir = new THREE.DirectionalLight(0xffffff, 0.9);
      dir.position.set(4, 7, 5);
      scene.add(ambient, dir);

      const binGroup = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.1 });
      const lidMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.35, metalness: 0.12 });
      const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });

      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.66, 1.55, 24), bodyMat);
      body.position.y = 0.0;
      binGroup.add(body);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.85, 0.14, 24), trimMat);
      collar.position.y = 0.78;
      binGroup.add(collar);

      // Hinged 3D Lid Pivot
      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.86, -0.82);
      const lidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.9, 0.14, 24), lidMat);
      lidMesh.position.set(0, 0.06, 0.82);
      const handleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.12), trimMat);
      handleMesh.position.set(0, 0.16, 0.82);
      lidPivot.add(lidMesh, handleMesh);
      binGroup.add(lidPivot);

      // Drop-in item
      const dropMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
      const dropItem = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), dropMat);
      dropItem.visible = false;
      scene.add(dropItem);

      // Subtle particle burst
      const pCount = 28;
      const pGeo = new THREE.BufferGeometry();
      const pPos = new Float32Array(pCount * 3);
      pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
      const pMat = new THREE.PointsMaterial({ color: 0x34d399, size: 0.09, transparent: true, opacity: 0 });
      const particles = new THREE.Points(pGeo, pMat);
      scene.add(particles);

      scene.add(binGroup);

      smartBin.scene = scene;
      smartBin.camera = camera;
      smartBin.renderer = renderer;
      smartBin.controls = controls;
      smartBin.binGroup = binGroup;
      smartBin.bodyMat = bodyMat;
      smartBin.lidMat = lidMat;
      smartBin.lidPivot = lidPivot;
      smartBin.dropItem = dropItem;
      smartBin.dropMat = dropMat;
      smartBin.particles = particles;
      smartBin.initialized = true;

      startBinLoop();

      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => resizeAll());
        ro.observe(containerEl);
      }
    } catch {
      createFallbackBanner(containerEl, "3D WebGL unavailable.");
    }
  }

  function animateBinClassification(binColor) {
    if (!smartBin.initialized) return;
    const colors = {
      blue: { body: 0x2563eb, lid: 0x1d4ed8, item: 0x93c5fd, particle: 0x60a5fa },
      green: { body: 0x10b981, lid: 0x059669, item: 0x86efac, particle: 0x34d399 },
      red: { body: 0xe11d48, lid: 0xbe123c, item: 0xfda4af, particle: 0xfb7185 }
    };
    const c = colors[binColor] || colors.blue;
    smartBin.bodyMat.color.setHex(c.body);
    smartBin.lidMat.color.setHex(c.lid);
    smartBin.dropMat.color.setHex(c.item);
    smartBin.particles.material.color.setHex(c.particle);

    smartBin.particleVelocities = [];
    const posArr = smartBin.particles.geometry.attributes.position.array;
    for (let i = 0; i < 28; i += 1) {
      posArr[i * 3] = (Math.random() - 0.5) * 0.4;
      posArr[i * 3 + 1] = 0.95;
      posArr[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
      smartBin.particleVelocities.push({
        vx: (Math.random() - 0.5) * 0.045,
        vy: 0.03 + Math.random() * 0.045,
        vz: (Math.random() - 0.5) * 0.045
      });
    }
    smartBin.particles.geometry.attributes.position.needsUpdate = true;

    smartBin.anim = {
      startTime: performance.now(),
      durationMs: 1700
    };
  }

  function startBinLoop() {
    if (smartBin.rafId !== null) return;
    const tick = (now) => {
      if (!smartBin.active || document.hidden) {
        smartBin.rafId = null;
        return;
      }
      smartBin.rafId = requestAnimationFrame(tick);

      if (smartBin.anim) {
        const tNorm = (now - smartBin.anim.startTime) / smartBin.anim.durationMs;
        if (tNorm >= 1) {
          smartBin.anim = null;
          smartBin.lidPivot.rotation.x = 0;
          smartBin.dropItem.visible = false;
          smartBin.particles.material.opacity = 0;
        } else {
          smartBin.binGroup.rotation.y += 0.07;
          const lidAngle = tNorm < 0.7 ? Math.sin((tNorm / 0.7) * Math.PI) * -1.08 : 0;
          smartBin.lidPivot.rotation.x = lidAngle;

          if (tNorm > 0.15 && tNorm < 0.65) {
            const dropP = (tNorm - 0.15) / 0.5;
            smartBin.dropItem.visible = true;
            smartBin.dropItem.position.set(0, 2.2 - dropP * 1.45, 0);
            smartBin.dropItem.rotation.x += 0.12;
            smartBin.dropItem.rotation.y += 0.12;
          } else {
            smartBin.dropItem.visible = false;
          }

          if (tNorm >= 0.55) {
            const burstP = (tNorm - 0.55) / 0.45;
            smartBin.particles.material.opacity = Math.max(0, 1 - burstP);
            const posArr = smartBin.particles.geometry.attributes.position.array;
            for (let i = 0; i < smartBin.particleVelocities.length; i += 1) {
              posArr[i * 3] += smartBin.particleVelocities[i].vx;
              posArr[i * 3 + 1] += smartBin.particleVelocities[i].vy;
              posArr[i * 3 + 2] += smartBin.particleVelocities[i].vz;
            }
            smartBin.particles.geometry.attributes.position.needsUpdate = true;
          }
        }
      } else {
        smartBin.binGroup.rotation.y += 0.008;
      }

      if (smartBin.controls) smartBin.controls.update();
      smartBin.renderer.render(smartBin.scene, smartBin.camera);
    };
    smartBin.rafId = requestAnimationFrame(tick);
  }

  // ---------- Public Controller API ----------
  function resizeAll() {
    if (cityTwin.initialized && cityTwin.container && cityTwin.container.clientWidth > 0) {
      const w = cityTwin.container.clientWidth;
      const h = cityTwin.container.clientHeight || 420;
      cityTwin.camera.aspect = w / h;
      cityTwin.camera.updateProjectionMatrix();
      cityTwin.renderer.setSize(w, h);
    }
    if (smartBin.initialized && smartBin.container && smartBin.container.clientWidth > 0) {
      const w = smartBin.container.clientWidth;
      const h = smartBin.container.clientHeight || 215;
      smartBin.camera.aspect = w / h;
      smartBin.camera.updateProjectionMatrix();
      smartBin.renderer.setSize(w, h);
    }
  }

  window.Swachh3D = {
    initCityTwin,
    updateCityTwinData,
    startTruckDispatch,
    clearTruckDispatch,
    focusZone,
    setCameraPreset,
    setRainRisk: (isRain) => {
      cityTwin.rainRisk = Boolean(isRain);
      if (cityTwin.initialized) {
        Object.values(cityTwin.zoneVisuals).forEach((zv) => refreshZoneBeaconVisual(zv));
        refreshAllZoneFrames();
      }
    },
    setLanguage: (lang) => {
      cityTwin.lang = lang === "hi" ? "hi" : "en";
      if (cityTwin.initialized) {
        Object.values(cityTwin.zoneVisuals).forEach((zv) => updateZoneSpriteLabel(zv));
      }
    },
    resetCityCamera: () => {
      cityTwin.selectedZoneId = "all";
      refreshAllZoneFrames();
      setCameraPreset("overview");
    },
    setCityActive: (active) => {
      cityTwin.active = Boolean(active);
      if (cityTwin.active && cityTwin.initialized) {
        resizeAll();
        startCityLoop();
      }
    },
    initSmartBin,
    animateBinClassification,
    setBinActive: (active) => {
      smartBin.active = Boolean(active);
      if (smartBin.active && smartBin.initialized) {
        resizeAll();
        startBinLoop();
      }
    },
    setTheme: (isDark) => {
      cityTwin.dark = Boolean(isDark);
      smartBin.dark = Boolean(isDark);
      applyCityThemeColors();
    },
    resizeAll
  };
})();
