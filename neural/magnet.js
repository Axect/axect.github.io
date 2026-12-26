// Interactive 2D Ising magnet: zero-field ferromagnet on a periodic L x L lattice,
// heat-bath single-spin updates (J = 1, k_B = 1). Every number on screen is computed
// live from the simulated configuration.

import {probabilityUp} from './heat.js';
const TC = 2 / Math.log(1 + Math.SQRT2); // Onsager critical temperature, 2.2692...
const T_MIN = 0.5;
const T_MAX = 5;
const SPEED = 60; // sweeps per second of wall-clock time

export default function mount(root, ko) {
  const t = (k, e) => (ko ? k : e);
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- state ----------
  const L = 16;
  const N = L * L;
  const s = new Int8Array(N);
  const disp = new Float32Array(N);
  let T = TC;
  const pUp = new Float64Array(5); // heat-bath P(s = +1 | h), h = -4, -2, 0, 2, 4
  let pending = 0; // fractional sweeps
  let lastNow = 0; // timestamp of the previous animation frame, 0 when the loop is idle
  let playing = !reduce.matches;
  let visible = false;
  let raf = 0;
  let dirty = true;
  let hover = -1; // selected site: under the mouse, last tapped, or keyboard cursor
  let painting = 0; // spin value being painted while dragging with a mouse or pen
  let touch = null; // {id, x, y, k, moved} for a touch that may become a tap
  let tAnim = null; // {from, to, t0, dur, story}
  // lesson presets: a step owns these until the reader touches a control or the step is left
  let story = []; // pending timeouts of the active step preset
  let focusSite = -1; // tile a step highlights; a hover or tap overrides it while present
  let windowOn = false; // outline the longest raster look-back (temperature chapter)
  let relayout = 0;
  const sel = () => (hover >= 0 ? hover : focusSite);

  const idx = (i, j) => ((i + L) % L) * L + ((j + L) % L);

  function setT(v) {
    T = Math.min(T_MAX, Math.max(T_MIN, v));
    for (let a = 0; a < 5; a++) pUp[a] = probabilityUp(2 * a - 4,T);
    tSlider.value = T.toFixed(2);
    dirty = true;
  }

  function init(kind) {
    for (let k = 0; k < N; k++) s[k] = kind === "up" ? 1 : Math.random() < 0.5 ? 1 : -1;
    if (reduce.matches) disp.set(s);
    pending = 0;
    dirty = true;
    kick();
  }

  function localField(k) {
    const i = (k / L) | 0;
    const j = k - i * L;
    return s[idx(i - 1, j)] + s[idx(i + 1, j)] + s[idx(i, j - 1)] + s[idx(i, j + 1)];
  }

  function setSpin(k, v) {
    if (s[k] === v) return;
    s[k] = v;
    dirty = true;
  }

  function sweep() {
    for (let n = 0; n < N; n++) {
      const k = (Math.random() * N) | 0;
      const h = localField(k);
      s[k] = Math.random() < pUp[(h + 4) >> 1] ? 1 : -1;
    }
    dirty = true;
  }

  // ---------- DOM ----------
  root.textContent = "";
  root.classList.add("magnet");
  root.style.position = "relative";

  const el = (tag, props = {}, kids = []) => {
    const n = document.createElement(tag);
    Object.assign(n, props);
    for (const c of kids) n.append(c);
    return n;
  };
  const btn = (label, title) => el("button", { type: "button", textContent: label, title: title || "" });

  // temperature row
  const tSlider = el("input", {
    type: "range",
    min: String(T_MIN),
    max: String(T_MAX),
    step: "0.01",
    value: T.toFixed(2),
  });
  tSlider.setAttribute("aria-label", t("온도 T", "Temperature T"));
  tSlider.style.flex = "1 1 140px";
  tSlider.style.minWidth = "120px";
  const tRead = el("span", { className: "readout" });
  tRead.style.minWidth = "11.5ch";
  tRead.style.textAlign = "right";
  const rowT = el("div", { className: "controls" }, [
    el("span", { className: "readout", textContent: "T" }),
    tSlider,
    tRead,
  ]);
  rowT.style.marginBottom = "8px";

  // play and temperature presets
  const playBtn = btn("", t("재생/일시정지", "Play / pause"));
  const presets = [
    [1.6, t("저온", "cold"), "T = 1.6"],
    [TC, "T\u1D04", t("임계 온도 T\u1D04 \u2248 2.269", "critical temperature T\u1D04 \u2248 2.269")],
    [3.4, t("고온", "hot"), "T = 3.4"],
  ].map(([v, lab, title]) => {
    const b = btn(lab, title);
    b.addEventListener("click", () => {
      clearStory();
      animateT(v);
    });
    return [v, b];
  });
  const rowP = el("div", { className: "controls" }, [playBtn, ...presets.map((p) => p[1])]);
  rowP.style.marginTop = "0";

  // lattice
  const siteId = `magnet-site-${Math.random().toString(36).slice(2, 9)}`;
  const canvas = el("canvas", { className: "stage", tabIndex: 0 });
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    t(
      "작은 자석 격자. 칸을 누르면 자석이 뒤집히고 네 이웃이 표시됩니다. 방향키로 칸을 옮기고 스페이스로 뒤집습니다.",
      "Lattice of tiny magnets. Tap or click a tile to flip it and outline its four neighbors. Arrow keys move, Space flips."
    )
  );
  canvas.setAttribute("aria-describedby", siteId);
  // pan-y: a vertical swipe over the lattice scrolls the page; taps flip tiles
  canvas.style.cssText = "display:block;margin:0.6rem auto 0;touch-action:pan-y;cursor:crosshair;border-radius:6px;-webkit-tap-highlight-color:transparent";

  const siteRead = el("div", { className: "readout", id: siteId });
  siteRead.style.cssText = "min-height:4em;margin-top:.45rem;font-size:.8rem;line-height:1.4;color:var(--muted);overflow-wrap:anywhere";

  const once=btn(t("한 스윕", "One sweep"));
  once.className="one-sweep";
  once.hidden=true;
  once.onclick=()=>{
    clearStory();
    tAnim=null;
    playing=false;
    pending=0;
    sweep();
    syncButtons();
    kick();
  };
  rowP.append(once);
  root.append(rowT, rowP, canvas, siteRead);

  // ---------- colors ----------
  const probe = document.createElement("canvas").getContext("2d");
  const css = getComputedStyle(root);
  const cssVar = (name, fb) => (css.getPropertyValue(name).trim() || fb);
  function rgb(str) {
    probe.fillStyle = "#000";
    probe.fillStyle = str;
    const v = probe.fillStyle;
    if (v[0] === "#") return [1, 3, 5].map((o) => parseInt(v.slice(o, o + 2), 16));
    const m = v.match(/[\d.]+/g);
    return m ? m.slice(0, 3).map(Number) : [0, 0, 0];
  }
  let C = {};
  let ramp = [];
  function readColors() {
    C = {
      ink: cssVar("--ink", "#1d1b18"),
      red: cssVar("--red", "#b4483a"),
      teal: cssVar("--teal", "#2c7a72"),
      gold: cssVar("--gold", "#b88a2c"),
      line: cssVar("--line", "#ddd6cb"),
      paper: cssVar("--paper", "#faf7f1"),
    };
    const up = rgb(C.ink);
    const pa = rgb(C.paper);
    const ln = rgb(C.line);
    // down spin: a slightly deeper tone than paper so empty tiles still read as tiles
    const dn = pa.map((x, i) => Math.round(0.55 * x + 0.45 * ln[i]));
    ramp = [];
    for (let q = 0; q <= 32; q++) {
      const a = q / 32;
      const c = dn.map((x, i) => Math.round(x + (up[i] - x) * a));
      ramp.push(`rgb(${c[0]},${c[1]},${c[2]})`);
    }
    C.bg = `rgb(${pa.map((x, i) => Math.round(0.86 * x + 0.14 * ln[i])).join(",")})`;
  }
  readColors();

  // ---------- geometry ----------
  const ctx = canvas.getContext("2d");
  let W = 300; // css px of lattice canvas
  let dpr = 1;
  let laidOut = ""; // width and dpr of the last layout, so height-only resizes are ignored
  const PAD = 7; // frame padding inside canvas (room for wrap ticks)

  function layout() {
    if (!root.clientWidth) return; // hidden: lay out when shown again
    const avail = Math.max(240, Math.min(root.clientWidth || 480, 680));
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const key = `${avail}/${ratio}`;
    if (key === laidOut) return;
    laidOut = key;
    W = Math.min(avail, 460);
    dpr = ratio;
    canvas.style.width = W + "px";
    canvas.style.height = W + "px";
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(W * dpr);
    dirty = true;
    draw();
  }

  const cellSize = () => (W - 2 * PAD) / L;

  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // [site, wraps across the periodic edge, direction]
  function neighbors(k) {
    const i = (k / L) | 0;
    const j = k - i * L;
    return [
      [idx(i - 1, j), i === 0, "up"],
      [idx(i + 1, j), i === L - 1, "down"],
      [idx(i, j - 1), j === 0, "left"],
      [idx(i, j + 1), j === L - 1, "right"],
    ];
  }

  function draw() {
    if (!dirty) return;
    dirty = false;
    const c = ctx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = C.bg;
    c.fillRect(0, 0, W, W);
    const cs = cellSize();
    const gap = Math.max(0.6, cs * 0.07);
    const r = cs * 0.2;
    for (let k = 0; k < N; k++) {
      const i = (k / L) | 0;
      const j = k - i * L;
      const v = disp[k];
      const q = Math.round(((v + 1) / 2) * 32);
      const x = PAD + j * cs + gap / 2;
      const y = PAD + i * cs + gap / 2;
      const w = cs - gap;
      c.fillStyle = ramp[q];
      rrect(c, x, y, w, w, r);
      c.fill();
      if (cs >= 9) {
        // tactile bevel: light catches the top edge of raised (up) tiles,
        // a soft shadow sits under recessed (down) tiles
        const a = (v + 1) / 2;
        c.fillStyle = `rgba(255,255,255,${(0.1 * a).toFixed(3)})`;
        c.fillRect(x + r * 0.6, y + 0.8, w - r * 1.2, Math.max(0.8, w * 0.07));
        c.fillStyle = `rgba(0,0,0,${(0.07 * (1 - a)).toFixed(3)})`;
        c.fillRect(x + r * 0.6, y + w - Math.max(0.8, w * 0.06) - 0.6, w - r * 1.2, Math.max(0.8, w * 0.06));
      }
    }
    if (windowOn) drawWindow(c, cs, gap, r);
    if (sel() >= 0) drawHover(c, cs, gap, r);
  }

  // Row-by-row (raster) reading of the periodic lattice: tile (1, j+1) is bonded across the
  // top-bottom edge to tile (L, j+1), which comes L(L-1) steps later. That pair sets the
  // minimum window, whatever the spins are doing, so the outline never moves with T.
  function drawWindow(c, cs, gap, r) {
    const j = (L >> 1) - 1;
    const a = j;
    const b = (L - 1) * L + j;
    const X = (x) => PAD + x * cs;
    c.save();
    // fade the few tiles outside the window
    c.fillStyle = C.paper;
    c.globalAlpha = 0.62;
    for (let k = 0; k < N; k++) {
      if (k >= a && k <= b) continue;
      const i = (k / L) | 0;
      const jj = k - i * L;
      rrect(c, X(jj) + gap / 2, X(i) + gap / 2, cs - gap, cs - gap, r);
      c.fill();
    }
    c.globalAlpha = 1;
    c.strokeStyle = C.gold;
    c.lineWidth = 2;
    c.lineJoin = "round";
    c.beginPath();
    const pts = [[j, 0], [L, 0], [L, L - 1], [j + 1, L - 1], [j + 1, L], [0, L], [0, 1], [j, 1]];
    pts.forEach(([x, y], n) => (n ? c.lineTo(X(x), X(y)) : c.moveTo(X(x), X(y))));
    c.closePath();
    c.stroke();
    const lw = Math.max(2, cs * 0.14);
    c.lineWidth = lw;
    for (const k of [a, b]) {
      const i = (k / L) | 0;
      rrect(c, X(k - i * L) + gap / 2 - 1, X(i) + gap / 2 - 1, cs - gap + 2, cs - gap + 2, r + 1);
      c.stroke();
    }
    // the wrap-around bond leaves through the top edge and re-enters at the bottom
    const cx = X(j + 0.5);
    const len = Math.min(cs * 0.6, 11);
    c.lineCap = "round";
    c.beginPath();
    for (const yy of [PAD - 4, W - PAD + 4]) {
      c.moveTo(cx - len / 2, yy);
      c.lineTo(cx + len / 2, yy);
    }
    c.stroke();
    c.restore();
  }

  function drawHover(c, cs, gap, r) {
    const k = sel();
    const i = (k / L) | 0;
    const j = k - i * L;
    const box = (ii, jj, color, lw) => {
      c.save();
      c.strokeStyle = color;
      c.lineWidth = lw;
      rrect(c, PAD + jj * cs + gap / 2 - 1, PAD + ii * cs + gap / 2 - 1, cs - gap + 2, cs - gap + 2, r + 1);
      c.stroke();
      c.restore();
    };
    const lw = Math.max(1.5, cs * 0.12);
    for (const [n, wrap, dir] of neighbors(k)) {
      const ni = (n / L) | 0;
      const nj = n - ni * L;
      box(ni, nj, wrap ? C.red : C.teal, lw);
      if (wrap) {
        // mark both ends of the wrap-around bond at the lattice frame
        c.save();
        c.strokeStyle = C.red;
        c.lineWidth = 2;
        c.lineCap = "round";
        const len = Math.min(cs * 0.55, 10);
        const cx = PAD + (j + 0.5) * cs;
        const cy = PAD + (i + 0.5) * cs;
        c.beginPath();
        if (dir === "up" || dir === "down") {
          for (const yy of [PAD - 4, W - PAD + 4]) {
            c.moveTo(cx - len / 2, yy);
            c.lineTo(cx + len / 2, yy);
          }
        } else {
          for (const xx of [PAD - 4, W - PAD + 4]) {
            c.moveTo(xx, cy - len / 2);
            c.lineTo(xx, cy + len / 2);
          }
        }
        c.stroke();
        c.restore();
      }
    }
    box(i, j, C.gold, lw + 0.5);
  }

  // ---------- text ----------
  function updateText() {
    tRead.textContent = `${T.toFixed(2)} = ${(T / TC).toFixed(2)} T\u1D04`;
    playBtn.textContent = playing ? t("\u275A\u275A 일시정지", "\u275A\u275A pause") : t("\u25B6 재생", "\u25B6 play");
    playBtn.setAttribute("aria-pressed", String(playing));
    // the selected-tile text changes every frame while playing; announce it only when paused
    siteRead.setAttribute("aria-live", playing ? "off" : "polite");
  }

  let siteShown = "";
  function updateSiteText() {
    let head;
    let tail;
    if (sel() < 0) {
      head = "";
      tail = t(
        "한 칸을 누르면 자석이 뒤집히고 네 이웃에 테두리가 생깁니다. 다른 칸을 누를 때까지 표시됩니다. 마우스를 올리거나 방향키로 이동하고 스페이스로 뒤집을 수도 있습니다.",
        "Tap or click a tile to flip it and outline the four neighbors it interacts with directly. The outline stays until you pick another tile. With a mouse, hovering is enough; with a keyboard, arrow keys move and Space flips."
      );
    } else {
      const k = sel();
      const i = (k / L) | 0;
      const j = k - i * L;
      const h = localField(k);
      const wraps = neighbors(k).some((x) => x[1]);
      head = t(
        `칸 (${i + 1}, ${j + 1}): 자석 ${s[k] > 0 ? "\u2191" : "\u2193"}, 네 이웃의 합 ${h > 0 ? "+" : h < 0 ? "\u2212" : ""}${Math.abs(h)}`,
        `tile (${i + 1}, ${j + 1}): spin ${s[k] > 0 ? "\u2191" : "\u2193"}, sum of its four neighbors ${h > 0 ? "+" : h < 0 ? "\u2212" : ""}${Math.abs(h)}`
      );
      tail = wraps
        ? t(
            "테두리 친 네 칸만 이 자석과 직접 상호작용합니다. 빨간 테두리 이웃은 격자 반대편 끝에서 이어집니다.",
            "Only the four outlined tiles interact with it directly. Red ones connect across the opposite edge."
          )
        : t("테두리 친 네 칸만 이 자석과 직접 상호작용합니다.", "Only the four outlined tiles interact with it directly.");
    }
    const key = head + "\n" + tail;
    if (key === siteShown) return;
    siteShown = key;
    siteRead.textContent = "";
    if (head) {
      const a = el("div", { textContent: head });
      a.style.color = "var(--ink)";
      siteRead.append(a);
    }
    siteRead.append(el("div", { textContent: tail }));
  }

  function syncButtons() {
    for (const [v, b] of presets) b.setAttribute("aria-pressed", String(Math.abs(v - T) < 0.005));
    updateText();
  }

  // ---------- loop ----------
  function animateT(v, dur, fromStory = false) {
    if (reduce.matches) {
      tAnim = null;
      setT(v);
      syncButtons();
      kick();
      return;
    }
    tAnim = { from: T, to: v, t0: performance.now(), dur: dur || 900 + 500 * Math.abs(v - T), story: fromStory };
    kick();
  }

  // ---------- lesson steps ----------
  function clearStory() {
    for (const id of story) clearTimeout(id);
    story = [];
    if (tAnim && tAnim.story) tAnim = null;
    root.dataset.story = "off";
  }
  const later = (ms, fn) => {
    const id = setTimeout(() => {
      story = story.filter((x) => x !== id);
      fn();
    }, ms);
    story.push(id);
  };

  // after the host shows a hidden chapter, its width is known only on the next frame
  function refreshLayout() {
    laidOut = "";
    layout();
    cancelAnimationFrame(relayout);
    relayout = requestAnimationFrame(() => {
      relayout = 0;
      laidOut = "";
      layout();
      kick();
    });
  }

  // reduced motion: the warmed state appears as one still frame instead of an animation
  function settleAt(v) {
    setT(v);
    for (let n = 0; n < 200; n++) sweep();
    disp.set(s);
    syncButtons();
    kick();
  }

  function enterStep(step,temperature) {
    clearStory();
    tAnim = null;
    windowOn = false;
    focusSite = -1;
    hover = -1;
    pending = 0;
    once.hidden=step!==4;
    if (step === 1) {
      // cold and ordered, then warmed to T_c while the heat bath runs
      setT(1.6);
      init("up");
      disp.set(s);
      root.dataset.story = "on";
      if (reduce.matches) {
        playing = false;
        later(1200, () => settleAt(TC));
      } else {
        playing = true;
        later(1100, () => animateT(TC, 2600, true));
      }
    } else if (step === 4) {
      playing = false;
      setT(temperature);
      init("random");
      disp.set(s);
      focusSite = idx((L >> 1) - 1, (L >> 1) - 1);
    } else if (step === 3) {
      // temperature sweeps cold -> T_c -> hot -> cold; the raster window outline stays put
      windowOn = true;
      setT(1.6);
      init("up");
      disp.set(s);
      root.dataset.story = "on";
      const seq = [TC, 3.4, 1.6];
      let n = 0;
      if (reduce.matches) {
        // still frames at each temperature, no motion between them
        playing = false;
        const next = () => {
          settleAt(seq[n++ % seq.length]);
          later(3500, next);
        };
        later(1500, next);
      } else {
        playing = true;
        const next = () => {
          animateT(seq[n++ % seq.length], 1500, true);
          later(1500 + 2600, next);
        };
        later(1800, next);
      }
    }
    root.dataset.lessonStep = String(step);
    refreshLayout();
    updateSiteText();
    syncButtons();
    kick();
  }

  function leaveStep() {
    clearStory();
    tAnim = null;
    playing = false;
    pending = 0;
    windowOn = false;
    focusSite = -1;
    cancelAnimationFrame(relayout);
    relayout = 0;
    root.dataset.lessonStep = "";
    updateSiteText();
    syncButtons();
    kick();
  }

  root.addEventListener("lessonstep", (ev) => enterStep(ev.detail.step,ev.detail.temperature));
  root.addEventListener("lessonleave", leaveStep);

  let easing = false;
  function needsFrame() {
    if (!visible || document.hidden) return false;
    return playing || tAnim !== null || dirty || easing;
  }

  function frame(now) {
    raf = 0;
    // simulation speed follows elapsed time, not the display refresh rate;
    // long gaps (background tab, jank) are clamped so a frame never runs a burst of sweeps
    const dt = lastNow ? Math.min(100, Math.max(0, now - lastNow)) : 1000 / 60;
    lastNow = now;
    if (tAnim) {
      const u = Math.min(1, (now - tAnim.t0) / tAnim.dur);
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      setT(tAnim.from + (tAnim.to - tAnim.from) * e);
      if (u >= 1) tAnim = null;
      syncButtons();
    }
    if (playing) {
      pending += (SPEED * dt) / 1000;
      while (pending >= 1) {
        sweep();
        pending -= 1;
      }
    }
    // spin tiles settle smoothly toward their current value
    easing = false;
    if (reduce.matches) {
      disp.set(s);
    } else {
      const a = 1 - Math.pow(0.62, dt / (1000 / 60));
      for (let k = 0; k < N; k++) {
        const d = s[k] - disp[k];
        if (d > 0.02 || d < -0.02) {
          disp[k] += d * a;
          easing = true;
        } else disp[k] = s[k];
      }
      if (easing) dirty = true;
    }
    if (dirty) {
      draw();
      updateText();
      if (sel() >= 0) updateSiteText();
    }
    if (needsFrame()) raf = requestAnimationFrame(frame);
    else lastNow = 0;
  }

  function kick() {
    dirty = true;
    if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }

  // ---------- events ----------
  tSlider.addEventListener("input", () => {
    clearStory();
    tAnim = null;
    setT(parseFloat(tSlider.value));
    syncButtons();
    kick();
  });
  playBtn.addEventListener("click", () => {
    clearStory();
    playing = !playing;
    pending = 0;
    updateText();
    kick();
  });

  function siteAt(ev) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return -1;
    // map through the rendered size so CSS scaling cannot misplace the tile
    const x = ((ev.clientX - rect.left) * W) / rect.width;
    const y = ((ev.clientY - rect.top) * W) / rect.height;
    const cs = cellSize();
    const j = Math.floor((x - PAD) / cs);
    const i = Math.floor((y - PAD) / cs);
    if (i < 0 || j < 0 || i >= L || j >= L) return -1;
    return i * L + j;
  }

  function select(k) {
    if (k === hover) return;
    hover = k;
    dirty = true;
    updateSiteText();
    kick();
  }

  function flipAt(k, v) {
    clearStory();
    setSpin(k, v);
    updateText();
    updateSiteText();
    kick();
  }

  // Mouse and pen: click flips, drag paints, hover shows neighbors.
  // Touch: the browser keeps vertical panning (touch-action: pan-y), so a touch
  // only counts as a tap if it ends near where it started without being cancelled.
  // A tap flips the tile and keeps it selected until another tap.
  const TAP_SLOP = 10; // css px
  canvas.addEventListener("pointerdown", (ev) => {
    const k = siteAt(ev);
    if (ev.pointerType === "touch") {
      touch = ev.isPrimary ? { id: ev.pointerId, x: ev.clientX, y: ev.clientY, k, moved: false } : null;
      return;
    }
    if (k < 0 || ev.button !== 0) return;
    ev.preventDefault();
    canvas.focus({preventScroll:true});
    canvas.setPointerCapture(ev.pointerId);
    painting = -s[k];
    hover = k;
    flipAt(k, painting);
  });
  canvas.addEventListener("pointermove", (ev) => {
    if (ev.pointerType === "touch") {
      if (touch && ev.pointerId === touch.id && Math.hypot(ev.clientX - touch.x, ev.clientY - touch.y) > TAP_SLOP) touch.moved = true;
      return;
    }
    const k = siteAt(ev);
    if (!painting && k < 0) return; // keep the selection while the mouse crosses the frame padding
    if (k >= 0) select(k);
    if (painting && k >= 0 && s[k] !== painting) flipAt(k, painting);
  });
  canvas.addEventListener("pointerup", (ev) => {
    if (ev.pointerType !== "touch") {
      painting = 0;
      return;
    }
    const tap = touch;
    touch = null;
    if (!tap || tap.moved || ev.pointerId !== tap.id) return;
    const k = siteAt(ev);
    if (k < 0) {
      if (tap.k < 0) select(-1); // tap on the frame clears the selection
      return;
    }
    if (k !== tap.k) return;
    hover = k;
    flipAt(k, -s[k]);
  });
  canvas.addEventListener("pointercancel", (ev) => {
    if (ev.pointerType === "touch") touch = null;
    else painting = 0;
  });
  canvas.addEventListener("pointerleave", (ev) => {
    // touch pointers "leave" when the finger lifts; the tapped selection must persist
    if (ev.pointerType !== "mouse" || painting) return;
    if (document.activeElement === canvas) return;
    select(-1);
  });
  const focusVisible = () => {
    try {
      return canvas.matches(":focus-visible");
    } catch {
      return true;
    }
  };
  canvas.addEventListener("focus", () => {
    // keyboard focus starts at the centre (or the step's tile); a tap that focuses the canvas keeps its own tile
    if (hover < 0 && focusVisible()) hover = sel() < 0 ? idx(L >> 1, L >> 1) : sel();
    dirty = true;
    updateSiteText();
    kick();
  });
  canvas.addEventListener("blur", () => select(-1));
  canvas.addEventListener("keydown", (ev) => {
    const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[ev.key];
    if (move) {
      ev.preventDefault();
      const k = sel() < 0 ? idx(L >> 1, L >> 1) : sel();
      const i = (k / L) | 0;
      const j = k - i * L;
      select(idx(i + move[0], j + move[1]));
    } else if (ev.key === " " || ev.key === "Enter") {
      ev.preventDefault();
      if (hover < 0) select(sel() < 0 ? idx(L >> 1, L >> 1) : sel());
      flipAt(hover, -s[hover]);
    } else if (ev.key === "Escape" && hover >= 0) {
      select(-1);
    }
  });

  const io = new IntersectionObserver(
    (entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (visible) kick();
    },
    { rootMargin: "80px" }
  );
  io.observe(root);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) kick();
  });
  reduce.addEventListener?.("change", () => {
    if (reduce.matches) {
      tAnim = null;
      disp.set(s);
    }
    kick();
  });
  const ro = new ResizeObserver(() => layout());
  ro.observe(root);
  // re-read palette if the host switches themes
  const mo = new MutationObserver(() => {
    readColors();
    dirty = true;
    draw();
    updateText();
  });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });

  // ---------- start ----------
  root.dataset.story = "off";
  setT(TC);
  init("random");
  disp.set(s);
  updateSiteText();
  syncButtons();
  layout();
}
