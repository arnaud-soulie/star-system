(() => {
  "use strict";

  const canvas = document.getElementById("space");
  const ctx = canvas.getContext("2d");

  const el = {
    date: document.getElementById("sim-date"),
    speed: document.getElementById("sim-speed"),
    play: document.getElementById("btn-play"),
    playIcon: document.getElementById("icon-play"),
    reverse: document.getElementById("btn-reverse"),
    speedSlider: document.getElementById("speed"),
    reset: document.getElementById("btn-reset"),
    orbits: document.getElementById("tgl-orbits"),
    labels: document.getElementById("tgl-labels"),
    trails: document.getElementById("tgl-trails"),
    realScale: document.getElementById("tgl-scale"),
    card: document.getElementById("infocard"),
    cardClose: document.getElementById("info-close"),
    chips: [...document.querySelectorAll(".chip")],
  };

  // ---------- État ----------
  const state = {
    days: dateToDays(new Date()),
    playing: true,
    dir: 1,
    dps: 30,            // jours simulés par seconde réelle
    zoom: 1,
    camX: 0, camY: 0,   // décalage caméra (unités monde)
    p: 0.55,            // exposant de compression radiale
    K: 1,               // facteur d'échelle monde
    showOrbits: true,
    showLabels: true,
    showTrails: true,
    realScale: false,
    selected: null,
    hover: null,
  };

  const trails = PLANETS.map(() => []);
  const TRAIL_MAX = 260;

  // ---------- Étoiles ----------
  const stars = [];
  {
    let seed = 7;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 420; i++) {
      stars.push({ x: rand(), y: rand(), r: 0.3 + rand() * 1.2, tw: rand() * Math.PI * 2, depth: 0.2 + rand() * 0.8 });
    }
  }

  // ---------- Conversion monde <-> écran ----------
  function fitRadius() {
    return Math.min(canvas.clientWidth, canvas.clientHeight) / 2 - 40;
  }
  function recomputeScale() {
    const maxR = 30.33; // aphélie de Neptune (UA)
    const exponent = state.realScale ? 1 : state.p;
    state.K = fitRadius() / Math.pow(maxR, exponent);
  }
  function compress(x, y) {
    const r = Math.hypot(x, y) || 1e-9;
    const exponent = state.realScale ? 1 : state.p;
    const f = (state.K * Math.pow(r, exponent)) / r;
    return [x * f, y * f];
  }
  function toScreen(wx, wy) {
    return [
      canvas.clientWidth / 2 + (wx - state.camX) * state.zoom,
      canvas.clientHeight / 2 + (wy - state.camY) * state.zoom,
    ];
  }
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    recomputeScale();
  }
  window.addEventListener("resize", resize);

  // ---------- Positions ----------
  const states = PLANETS.map((p) => orbitalState(p, state.days));

  function updatePositions() {
    for (let i = 0; i < PLANETS.length; i++) {
      states[i] = orbitalState(PLANETS[i], state.days);
      if (state.showTrails && state.playing) {
        const [wx, wy] = compress(states[i].x, states[i].y);
        const tr = trails[i];
        const last = tr[tr.length - 1];
        if (!last || Math.hypot(wx - last[0], wy - last[1]) > 1.2) {
          tr.push([wx, wy]);
          if (tr.length > TRAIL_MAX) tr.shift();
        }
      }
    }
  }

  // ---------- Rendu ----------
  function drawBackground(t) {
    ctx.fillStyle = "#05060f";
    ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    for (const s of stars) {
      const px = ((s.x * canvas.clientWidth - state.camX * 0.03 * s.depth) % canvas.clientWidth + canvas.clientWidth) % canvas.clientWidth;
      const py = ((s.y * canvas.clientHeight - state.camY * 0.03 * s.depth) % canvas.clientHeight + canvas.clientHeight) % canvas.clientHeight;
      const a = 0.35 + 0.45 * Math.abs(Math.sin(t * 0.0012 + s.tw));
      ctx.globalAlpha = a * s.depth;
      ctx.fillStyle = "#cdd6ff";
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawSun(t) {
    const [sx, sy] = toScreen(0, 0);
    const pulse = 1 + 0.04 * Math.sin(t * 0.002);
    const core = 26 * state.zoom * pulse;

    const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, core * 7);
    halo.addColorStop(0, "rgba(255,190,90,0.35)");
    halo.addColorStop(0.35, "rgba(255,120,40,0.12)");
    halo.addColorStop(1, "rgba(255,80,20,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, core * 7, 0, Math.PI * 2);
    ctx.fill();

    const body = ctx.createRadialGradient(sx - core * 0.25, sy - core * 0.25, core * 0.1, sx, sy, core);
    body.addColorStop(0, "#fff8e0");
    body.addColorStop(0.55, "#ffd75e");
    body.addColorStop(1, "#ff8a1e");
    ctx.shadowColor = "rgba(255,150,40,0.95)";
    ctx.shadowBlur = 45 * pulse;
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(sx, sy, core, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  function orbitPath(planet) {
    ctx.beginPath();
    const N = 180;
    const w = planet.peri * DEG;
    const cosw = Math.cos(w), sinw = Math.sin(w);
    for (let i = 0; i <= N; i++) {
      const E = (i / N) * Math.PI * 2;
      const xa = planet.a * (Math.cos(E) - planet.e);
      const ya = planet.a * Math.sqrt(1 - planet.e * planet.e) * Math.sin(E);
      const [wx, wy] = compress(xa * cosw - ya * sinw, xa * sinw + ya * cosw);
      const [sx, sy] = toScreen(wx, wy);
      i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy);
    }
  }

  function drawOrbits() {
    ctx.lineWidth = 1;
    for (let i = 0; i < PLANETS.length; i++) {
      const sel = state.selected === PLANETS[i] || state.hover === PLANETS[i];
      ctx.strokeStyle = sel ? hexA(PLANETS[i].color, 0.85) : "rgba(150,160,255,0.16)";
      orbitPath(PLANETS[i]);
      ctx.stroke();
    }
  }

  function drawTrails() {
    for (let i = 0; i < PLANETS.length; i++) {
      const tr = trails[i];
      if (tr.length < 3) continue;
      const col = PLANETS[i].color;
      for (let j = 1; j < tr.length; j++) {
        const [x1, y1] = toScreen(tr[j - 1][0], tr[j - 1][1]);
        const [x2, y2] = toScreen(tr[j][0], tr[j][1]);
        ctx.globalAlpha = (j / tr.length) * 0.5;
        ctx.strokeStyle = col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawAsteroids() {
    ctx.fillStyle = "#9aa0c0";
    for (const ast of ASTEROIDS) {
      const M = ast.phase + ast.n * state.days;
      const E = M % (Math.PI * 2);
      const xa = ast.a * (Math.cos(E) - ast.e);
      const ya = ast.a * Math.sqrt(1 - ast.e * ast.e) * Math.sin(E);
      const cosw = Math.cos(ast.peri), sinw = Math.sin(ast.peri);
      const [wx, wy] = compress(xa * cosw - ya * sinw, xa * sinw + ya * cosw);
      const [sx, sy] = toScreen(wx, wy);
      ctx.globalAlpha = ast.alpha * 0.55;
      ctx.fillRect(sx, sy, 1.4, 1.4);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlanet(planet, st, t) {
    const [wx, wy] = compress(st.x, st.y);
    const [sx, sy] = toScreen(wx, wy);
    const sel = state.selected === planet || state.hover === planet;
    const r = Math.max(2.2, planet.size * Math.pow(state.zoom, 0.45));

    if (sel) {
      ctx.strokeStyle = planet.color;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, r + 6 + 2 * Math.sin(t * 0.005), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.shadowColor = planet.glow;
    ctx.shadowBlur = r * 2.6;

    if (planet.ring) {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(-0.45);
      ctx.scale(1, 0.32);
      ctx.strokeStyle = hexA(planet.color, 0.75);
      ctx.lineWidth = r * 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = hexA("#ffffff", 0.25);
      ctx.lineWidth = r * 0.14;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const g = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.15, sx, sy, r);
    g.addColorStop(0, lighten(planet.color, 0.5));
    g.addColorStop(1, planet.color);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    if (state.showLabels) {
      ctx.font = "600 12px Outfit, sans-serif";
      ctx.fillStyle = sel ? "#ffffff" : "rgba(220,226,255,0.75)";
      ctx.textAlign = "center";
      ctx.fillText(planet.name, sx, sy - r - 9);
    }

    return [sx, sy, r];
  }

  // ---------- utilitaires couleur ----------
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }
  function lighten(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const f = (c) => Math.min(255, Math.round(c + (255 - c) * amt));
    return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }

  // ---------- boucle ----------
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;

    if (state.playing) state.days += state.dps * state.dir * dt;
    updatePositions();

    drawBackground(now);
    if (state.showOrbits) drawOrbits();
    if (state.showTrails) drawTrails();
    drawAsteroids();
    drawSun(now);

    const screens = [];
    for (let i = 0; i < PLANETS.length; i++) {
      screens.push({ planet: PLANETS[i], s: drawPlanet(PLANETS[i], states[i], now) });
    }

    updateClock();
    hitTest(screens);
    requestAnimationFrame(frame);
  }

  // ---------- HUD ----------
  function fmt(dps) {
    return dps.toFixed(1).replace(".", ",");
  }
  function fmtSpeed(dps) {
    if (dps < 60) return `${fmt(dps)} j/s`;
    if (dps < 365) return `${fmt(dps / 30.44)} mois/s`;
    if (dps < 3650) return `${fmt(dps / 365.25)} ans/s`;
    return `${(dps / 365.25).toFixed(0)} ans/s`;
  }
  function updateClock() {
    el.date.textContent = daysToDate(state.days).toLocaleDateString("fr-FR", {
      day: "2-digit", month: "long", year: "numeric"
    });
    el.speed.textContent = `${state.dir > 0 ? "" : "− "}${fmtSpeed(state.dps)}`;
  }

  function updateCard() {
    const p = state.selected;
    if (!p) { el.card.classList.add("hidden"); return; }
    el.card.classList.remove("hidden");
    el.card.querySelector("h2").style.color = p.color;
    document.getElementById("info-name").textContent = p.name;
    document.getElementById("info-type").textContent = p.type;
    if (p === SUN_OBJ) {
      document.getElementById("info-dist").textContent = "0 UA";
      document.getElementById("info-vel").textContent = "—";
      document.getElementById("info-period").textContent = "—";
    } else {
      const i = PLANETS.indexOf(p);
      const st = states[i];
      document.getElementById("info-dist").textContent = `${st.r.toFixed(3)} UA`;
      document.getElementById("info-vel").textContent = `${st.v.toFixed(2)} km/s`;
      document.getElementById("info-period").textContent =
        p.T < 800 ? `${p.T.toFixed(0)} jours` : `${(p.T / 365.25).toFixed(1)} ans`;
    }
    document.getElementById("info-radius").textContent =
      p.radiusKm > 10000 ? `${(p.radiusKm / 1000).toFixed(0)} ×10³ km` : `${p.radiusKm.toLocaleString("fr-FR")} km`;
    document.getElementById("info-ecc").textContent = p.e !== undefined ? p.e.toFixed(4) : "—";
    document.getElementById("info-gravity").textContent = `${p.gravity} m/s²`;
    document.getElementById("info-fact").textContent = p.fact;
  }
  const SUN_OBJ = { ...SUN, e: undefined };

  // ---------- interactions ----------
  let screens = [];
  function hitTest(list) {
    screens = list;
    const { clientX: mx, clientY: my } = lastMouse;
    let found = null;
    if (lastMouse.inside) {
      for (const { planet, s } of list) {
        const d = Math.hypot(mx - s[0], my - s[1]);
        if (d < Math.max(12, s[2] + 7)) { found = planet; break; }
      }
      const [sx, sy] = toScreen(0, 0);
      if (!found && Math.hypot(mx - sx, my - sy) < 30 * state.zoom + 6) found = SUN_OBJ;
    }
    if (found !== state.hover) {
      state.hover = found;
      canvas.classList.toggle("hover", !!found);
    }
  }

  const lastMouse = { x: 0, y: 0, clientX: 0, clientY: 0, inside: false, down: false, moved: false };
  let dragStart = null, camStart = null;

  canvas.addEventListener("pointerdown", (e) => {
    dragStart = [e.clientX, e.clientY];
    camStart = [state.camX, state.camY];
    lastMouse.down = true;
    lastMouse.moved = false;
    canvas.classList.add("dragging");
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    lastMouse.inside = true;
    lastMouse.clientX = e.clientX;
    lastMouse.clientY = e.clientY;
    if (lastMouse.down && dragStart) {
      const dx = e.clientX - dragStart[0], dy = e.clientY - dragStart[1];
      if (Math.hypot(dx, dy) > 3) lastMouse.moved = true;
      state.camX = camStart[0] - dx / state.zoom;
      state.camY = camStart[1] - dy / state.zoom;
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    canvas.classList.remove("dragging");
    lastMouse.down = false;
    if (!lastMouse.moved && state.hover) {
      state.selected = state.selected === state.hover ? null : state.hover;
      updateCard();
    }
  });
  canvas.addEventListener("pointerleave", () => { lastMouse.inside = false; });

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    const factor = Math.exp(-e.deltaY * 0.0016);
    const [mx, my] = [e.clientX - canvas.clientWidth / 2, e.clientY - canvas.clientHeight / 2];
    const wx = state.camX + mx / state.zoom, wy = state.camY + my / state.zoom;
    state.zoom = Math.min(60, Math.max(0.25, state.zoom * factor));
    state.camX = wx - mx / state.zoom;
    state.camY = wy - my / state.zoom;
  }, { passive: false });

  // ---------- contrôles ----------
  function sliderToDps(v) {
    return 0.1 * Math.pow(365000, v / 1000);
  }
  function dpsToSlider(dps) {
    return Math.round(1000 * Math.log(dps / 0.1) / Math.log(365000));
  }
  el.speedSlider.addEventListener("input", () => {
    state.dps = sliderToDps(+el.speedSlider.value);
    setActiveChip(null);
  });
  el.chips.forEach((chip) =>
    chip.addEventListener("click", () => {
      state.dps = +chip.dataset.days;
      el.speedSlider.value = dpsToSlider(state.dps);
      setActiveChip(chip);
    })
  );
  function setActiveChip(chip) {
    el.chips.forEach((c) => c.classList.toggle("active", c === chip));
  }
  el.play.addEventListener("click", () => {
    state.playing = !state.playing;
    el.playIcon.textContent = state.playing ? "❚❚" : "▶";
  });
  el.reverse.addEventListener("click", () => { state.dir *= -1; });
  el.reset.addEventListener("click", () => {
    state.zoom = 1; state.camX = 0; state.camY = 0;
  });
  el.orbits.addEventListener("change", () => { state.showOrbits = el.orbits.checked; });
  el.labels.addEventListener("change", () => { state.showLabels = el.labels.checked; });
  el.trails.addEventListener("change", () => {
    state.showTrails = el.trails.checked;
    if (!state.showTrails) trails.forEach((t) => (t.length = 0));
  });
  el.realScale.addEventListener("change", () => {
    state.realScale = el.realScale.checked;
    trails.forEach((t) => (t.length = 0));
    recomputeScale();
  });
  el.cardClose.addEventListener("click", () => { state.selected = null; updateCard(); });

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") { e.preventDefault(); el.play.click(); }
  });

  // ---------- démarrage ----------
  resize();
  setActiveChip(null);
  el.speedSlider.value = dpsToSlider(30);
  state.dps = 30;
  requestAnimationFrame(frame);
})();
