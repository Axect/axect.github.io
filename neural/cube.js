// Periodic cubic lattice: raster vs Karakhanyan-Riordan generation order.
// Everything shown is computed here from the order definitions of the paper
// (arXiv:2612.40083, App. D5): no stored or synthetic data.

const TEXT = {
  en: {
    order: "Reading order",
    raster: "Row by row",
    kr: "Karakhanyan-Riordan",
    side: "Spins per edge",
    step: "Spin being generated",
    play: "Play",
    pause: "Pause",
    reset: "Reset rotation",
    canvas: "Rotatable cube of spins whose opposite faces are joined. Drag sideways to turn it; with a mouse you can also tilt it. Arrow keys rotate it too.",
    stepOf: (t, n) => `spin ${t} of ${n}`,
    look: "looking back",
    past: "still needed",
    pastN: (n) => `${n} spins`,
    minRaster: "min. window, row by row",
    minKR: "min. window, K-R",
    legend: [
      ["red", "spin being generated now"],
      ["blue", "generated, and still bonded to a spin yet to come"],
      ["gold", "oldest spin still needed, and the bond that keeps it"],
      ["muted", "generated, no longer needed"],
    ],
    check: "same as paper",
    say: (o) =>
      `${o.order}, ${o.L} spins per edge, spin ${o.t} of ${o.N}. Looking back ${o.look} spins, ${o.past} spins still needed. ` +
      `Minimum window ${o.ra} row by row, ${o.kr} Karakhanyan-Riordan.`,
  },
  ko: {
    order: "읽는 순서",
    raster: "한 줄씩",
    kr: "Karakhanyan-Riordan",
    side: "한 변의 자석 수",
    step: "생성 중인 스핀",
    play: "재생",
    pause: "정지",
    reset: "회전 초기화",
    canvas: "마주 보는 면끼리 이어진 정육면체 격자입니다. 옆으로 끌면 돌아가고, 마우스로는 위아래로 기울일 수도 있어요. 화살표 키로도 돌릴 수 있습니다.",
    stepOf: (t, n) => `${n}개 중 ${t}번째 스핀`,
    look: "되돌아보는 거리",
    past: "아직 필요한 스핀",
    pastN: (n) => `${n}개`,
    minRaster: "최소 기억 범위(한 줄씩)",
    minKR: "최소 기억 범위(K-R)",
    legend: [
      ["red", "지금 생성하는 스핀"],
      ["blue", "이미 생성됐고 앞으로 올 스핀과 아직 결합된 스핀"],
      ["gold", "아직 필요한 가장 오래된 스핀과 그 스핀을 붙잡는 결합"],
      ["muted", "생성됐고 더는 필요 없는 스핀"],
    ],
    check: "논문 값과 같음",
    say: (o) =>
      `${o.order}, 한 변 ${o.L}개, ${o.N}개 중 ${o.t}번째 스핀. ${o.look}칸 전까지 되돌아보고, 아직 필요한 스핀은 ${o.past}개입니다. ` +
      `최소 기억 범위는 한 줄씩 ${o.ra}, Karakhanyan-Riordan ${o.kr}입니다.`,
  },
};

const PAPER_KR = { 4: 23, 6: 54, 8: 96, 12: 217 };
const PAPER_RASTER = { 4: 48, 8: 448, 12: 1584 };
const VIEW_SIDES = [4, 6, 8, 12];

// ---------------------------------------------------------------- lattice

const latticeCache = new Map();

function lattice(L) {
  if (latticeCache.has(L)) return latticeCache.get(L);
  const N = L * L * L;
  // site s = a*L^2 + b*L + c ; neighbour k: axis d = k>>1, sign = k&1 ? -1 : +1
  const nbr = new Int32Array(6 * N);
  for (let a = 0; a < L; a++)
    for (let b = 0; b < L; b++)
      for (let c = 0; c < L; c++) {
        const s = (a * L + b) * L + c;
        const co = [a, b, c];
        for (let k = 0; k < 6; k++) {
          const d = k >> 1;
          const q = co.slice();
          q[d] = (q[d] + (k & 1 ? L - 1 : 1)) % L;
          nbr[6 * s + k] = (q[0] * L + q[1]) * L + q[2];
        }
      }
  const lat = { L, N, nbr, orders: {} };
  latticeCache.set(L, lat);
  return lat;
}

function minImage(v, L) {
  // component in -L/2+1 .. L/2
  return v > L / 2 ? v - L : v;
}

function buildOrder(lat, kind) {
  if (lat.orders[kind]) return lat.orders[kind];
  const { L, N, nbr } = lat;
  const order = new Int32Array(N);
  const disp = new Float32Array(3 * N); // display coords X, Y, Z per site
  const off = (L - 1) / 2;
  if (kind === "raster") {
    for (let s = 0; s < N; s++) order[s] = s;
    for (let s = 0; s < N; s++) {
      const a = Math.floor(s / (L * L)), b = Math.floor(s / L) % L, c = s % L;
      disp[3 * s] = c - off;
      disp[3 * s + 1] = -(a - off);
      disp[3 * s + 2] = b - off;
    }
  } else {
    // Karakhanyan-Riordan (paper App. D5): shells of increasing |z|_1, inside a
    // shell descending lex of (1{z3>0}, 1{z2>0}, 1{z1>0}, |z1|, |z2|, |z3|).
    const z = new Int8Array(3 * N);
    const idx = [];
    for (let s = 0; s < N; s++) {
      const a = Math.floor(s / (L * L)), b = Math.floor(s / L) % L, c = s % L;
      z[3 * s] = minImage(a, L);
      z[3 * s + 1] = minImage(b, L);
      z[3 * s + 2] = minImage(c, L);
      idx.push(s);
    }
    const key = (s) => {
      const z1 = z[3 * s], z2 = z[3 * s + 1], z3 = z[3 * s + 2];
      return [
        Math.abs(z1) + Math.abs(z2) + Math.abs(z3),
        -(z3 > 0), -(z2 > 0), -(z1 > 0),
        -Math.abs(z1), -Math.abs(z2), -Math.abs(z3),
      ];
    };
    const keys = idx.map(key);
    idx.sort((p, q) => {
      const kp = keys[p], kq = keys[q];
      for (let i = 0; i < 7; i++) if (kp[i] !== kq[i]) return kp[i] - kq[i];
      return 0;
    });
    for (let t = 0; t < N; t++) order[t] = idx[t];
    for (let s = 0; s < N; s++) {
      disp[3 * s] = z[3 * s + 2] - 0.5;
      disp[3 * s + 1] = -(z[3 * s] - 0.5);
      disp[3 * s + 2] = z[3 * s + 1] - 0.5;
    }
  }
  const pos = new Int32Array(N);
  for (let t = 0; t < N; t++) pos[order[t]] = t;

  // lastByPos[p]: latest generation position among the neighbours of the p-th spin
  const lastByPos = new Int32Array(N);
  const lastNbr = new Int32Array(N);
  let R = 0;
  for (let p = 0; p < N; p++) {
    const s = order[p];
    let m = -1, mn = -1;
    for (let k = 0; k < 6; k++) {
      const q = pos[nbr[6 * s + k]];
      if (q > m) { m = q; mn = nbr[6 * s + k]; }
      if (q > p && q - p > R) R = q - p;
    }
    lastByPos[p] = m;
    lastNbr[p] = mn;
  }
  // look[t] = t - min{ p < t : lastByPos[p] >= t }; max_t look[t] = R
  const look = new Int32Array(N);
  const oldest = new Int32Array(N);
  let ptr = 0, maxLook = 0;
  for (let t = 0; t < N; t++) {
    while (ptr < t && lastByPos[ptr] < t) ptr++;
    look[t] = ptr < t ? t - ptr : 0;
    oldest[t] = ptr < t ? ptr : -1;
    if (look[t] > maxLook) maxLook = look[t];
  }
  if (maxLook !== R) throw new Error(`look-back maximum ${maxLook} differs from R ${R}`);
  const res = { order, pos, disp, lastByPos, lastNbr, look, oldest, R };
  lat.orders[kind] = res;
  return res;
}

// ---------------------------------------------------------------- module

export default function mount(root, ko) {
  const T = ko ? TEXT.ko : TEXT.en;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fmt = (n) => n.toLocaleString(ko ? "ko-KR" : "en-US");

  const state = {
    kind: "kr",
    L: 6,
    t: 0,
    yaw: -0.62,
    pitch: 0.42,
    vyaw: 0,
    vpitch: 0,
    playing: false,
    visible: true,
  };

  root.replaceChildren();

  // controls
  const el = (tag, props = {}, kids = []) => {
    const e = document.createElement(tag);
    Object.assign(e, props);
    for (const k of kids) e.append(k);
    return e;
  };
  const group = (label, items, get, set) => {
    const wrap = el("div", { role: "group" });
    wrap.setAttribute("aria-label", label);
    wrap.style.cssText = "display:flex;align-items:center;gap:.35em;flex-wrap:wrap";
    const lab = el("span", { className: "caption", textContent: label });
    lab.setAttribute("aria-hidden", "true");
    wrap.append(lab);
    const btns = items.map(([v, txt]) => {
      const b = el("button", { type: "button", textContent: txt });
      b.addEventListener("click", () => { cancelPreset(); set(v); sync(); });
      wrap.append(b);
      return [v, b];
    });
    const refresh = () => btns.forEach(([v, b]) => b.setAttribute("aria-pressed", String(get() === v)));
    return { wrap, refresh };
  };

  const gOrder = group(T.order, [["raster", T.raster], ["kr", T.kr]], () => state.kind, (v) => {
    const prev = buildOrder(lattice(state.L), state.kind);
    const frac = state.t / prev.order.length;
    state.kind = v;
    state.t = Math.round(frac * (state.L ** 3 - 1));
  });
  const gSide = group(T.side, VIEW_SIDES.map((L) => [L, String(L)]), () => state.L, (v) => {
    const frac = state.t / (state.L ** 3 - 1);
    state.L = v;
    state.t = Math.round(frac * (v ** 3 - 1));
  });
  const resetBtn = el("button", { type: "button", textContent: T.reset });
  resetBtn.addEventListener("click", () => {
    viewKey = "";
    state.yaw = -0.62; state.pitch = 0.42; state.vyaw = state.vpitch = 0; request();
  });
  const row1 = el("div", { className: "controls" }, [gOrder.wrap, gSide.wrap, resetBtn]);

  const playBtn = el("button", { type: "button" });
  playBtn.addEventListener("click", () => {
    const wasPlaying = state.playing;
    cancelPreset();
    if (wasPlaying) { state.playing = false; sync(); }
    else {
      const N = state.L ** 3;
      if (state.t >= N - 1) state.t = 0;
      state.playing = true;
      playPos = state.t;
      lastTime = 0;
      sync();
    }
  });
  const slider = el("input", { type: "range", min: "0", step: "1" });
  slider.setAttribute("aria-label", T.step);
  slider.style.cssText = "flex:1 1 180px;min-width:140px";
  slider.addEventListener("input", () => { cancelPreset(); state.playing = false; state.t = +slider.value; sync(); });
  const stepOut = el("span", { className: "readout" });
  stepOut.style.cssText = "min-width:9.5em;text-align:right";
  const row2 = el("div", { className: "controls" }, [playBtn, slider, stepOut]);
  row2.style.alignItems = "center";

  const canvas = el("canvas", { className: "stage", tabIndex: 0 });
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", T.canvas);
  // pan-y: a vertical swipe scrolls the page; only a sideways drag turns the cube
  canvas.style.cssText = "display:block;width:100%;touch-action:pan-y pinch-zoom;cursor:grab;outline-offset:2px";

  // visual readout redraws while playing, so it is not a live region; `live`
  // gets one summary when the view settles
  const readout = el("div", { className: "readout" });
  readout.setAttribute("aria-hidden", "true");
  readout.style.cssText = "display:flex;flex-wrap:wrap;gap:.2em 1.2em;margin:.35em 0";
  const live = el("div");
  live.setAttribute("aria-live", "polite");
  live.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap";

  const legend = el("div", { className: "caption" });
  legend.style.cssText = "display:flex;flex-wrap:wrap;gap:.15em 1em;margin:.2em 0 .5em";

  root.style.position = "relative";
  root.append(row1, row2, canvas, readout, live, legend);

  // ------------------------------------------------------------ colours
  let C = {};
  const readColors = () => {
    const cs = getComputedStyle(root);
    const v = (n, d) => cs.getPropertyValue(n).trim() || d;
    C = {
      ink: v("--ink", "#1d1d1f"),
      muted: v("--muted", "#777"),
      blue: v("--blue", "#2b5fa8"),
      red: v("--red", "#c0392b"),
      teal: v("--teal", "#2a8c82"),
      gold: v("--gold", "#c9962b"),
      line: v("--line", "#ddd"),
      paper: v("--paper", "#fbfaf6"),
      mono: v("--mono", "ui-monospace, monospace"),
      serif: v("--serif", "Georgia, serif"),
    };
    legend.replaceChildren(
      ...T.legend.map(([c, txt]) => {
        const s = el("span");
        const dot = el("span");
        dot.style.cssText = `display:inline-block;width:.62em;height:.62em;border-radius:50%;margin-right:.4em;vertical-align:.02em;background:${C[c]}`;
        if (c === "gold") dot.style.cssText += `;background:transparent;box-shadow:inset 0 0 0 2px ${C.gold}`;
        if (c === "muted") dot.style.opacity = ".45";
        s.append(dot, txt);
        return s;
      }),
    );
  };
  readColors();

  // ------------------------------------------------------------ sizing
  let W = 0, H = 0, dpr = 1;
  const resize = () => {
    if (!root.clientWidth) return; // hidden chapter: measured again when shown
    const w = root.clientWidth, d = Math.min(window.devicePixelRatio || 1, 2);
    if (w === W && d === dpr) return; // height changes we cause ourselves are ignored
    dpr = d;
    W = w;
    H = Math.round(Math.min(Math.max(W * 0.78, 280), 520));
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.height = H + "px";
    request();
  };

  // ------------------------------------------------------------ 3D draw
  let proj = new Float32Array(0), depth = new Float32Array(0), drawIdx = new Int32Array(0);
  // projection and painter's order depend only on the view, so they are reused
  // across frames while the step plays and recomputed only when the view changes
  let viewKey = "";

  function draw3d() {
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const lat = lattice(state.L);
    const o = buildOrder(lat, state.kind);
    const { N, L, nbr } = lat;
    const t = state.t;

    if (proj.length !== 3 * N) {
      proj = new Float32Array(3 * N);
      depth = new Float32Array(N);
      drawIdx = new Int32Array(N);
    }
    const cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
    const half = L / 2;
    const scale = (Math.min(W, H * 1.05) * 0.4) / (half * Math.sqrt(3));
    const cam = half * 5.2;
    const ox = W / 2, oy = H / 2;
    const project = (X, Y, Z, out, i) => {
      const x1 = cy * X + sy * Z, z1 = -sy * X + cy * Z;
      const y2 = cp * Y - sp * z1, z2 = sp * Y + cp * z1;
      const f = cam / (cam + z2);
      out[3 * i] = ox + x1 * scale * f;
      out[3 * i + 1] = oy - y2 * scale * f;
      out[3 * i + 2] = f;
      return z2;
    };
    const key = `${L}|${state.kind}|${state.yaw}|${state.pitch}|${W}|${H}`;
    if (key !== viewKey) {
      viewKey = key;
      for (let s = 0; s < N; s++) {
        depth[s] = project(o.disp[3 * s], o.disp[3 * s + 1], o.disp[3 * s + 2], proj, s);
        drawIdx[s] = s;
      }
      // far first
      drawIdx.sort((p, q) => depth[q] - depth[p]);
    }

    // box
    const box = new Float32Array(24);
    for (let k = 0; k < 8; k++) {
      const X = (k & 1 ? 1 : -1) * half, Y = (k & 2 ? 1 : -1) * half, Z = (k & 4 ? 1 : -1) * half;
      project(X, Y, Z, box, k);
    }
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let a = 0; a < 8; a++)
      for (const bit of [1, 2, 4]) {
        const b = a | bit;
        if (b === a) continue;
        ctx.moveTo(box[3 * a], box[3 * a + 1]);
        ctx.lineTo(box[3 * b], box[3 * b + 1]);
      }
    ctx.stroke();

    const unit = scale; // pixels per lattice spacing (before perspective)
    const cur = o.order[t];
    const oldP = o.oldest[t];
    const oldS = oldP >= 0 ? o.order[oldP] : -1;
    const oldPartner = oldP >= 0 ? o.lastNbr[oldP] : -1;

    // dots
    let pastCount = 0;
    for (let i = 0; i < N; i++) {
      const s = drawIdx[i];
      const p = o.pos[s];
      const x = proj[3 * s], y = proj[3 * s + 1], f = proj[3 * s + 2];
      const dz = Math.min(1, Math.max(0, (depth[s] / (half * 1.8) + 1) / 2)); // 0 near, 1 far
      const fade = 1 - 0.55 * dz;
      let r, col, alpha, ring = false;
      if (s === cur) continue; // drawn on top
      if (p >= t) {
        r = unit * f * 0.075 + 0.6;
        col = C.muted;
        alpha = 0.32 * fade;
        ring = true;
      } else if (o.lastByPos[p] >= t) {
        pastCount++;
        r = unit * f * 0.17 + 1;
        col = C.blue;
        alpha = 0.95 * fade + 0.05;
      } else {
        r = unit * f * 0.11 + 0.8;
        col = C.muted;
        alpha = 0.38 * fade;
      }
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      if (ring) {
        ctx.fillStyle = col;
        ctx.fill();
      } else {
        ctx.fillStyle = col;
        ctx.fill();
        if (col === C.blue) {
          ctx.globalAlpha = alpha * 0.9;
          ctx.strokeStyle = C.paper;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;

    // bonds of the current spin to already generated neighbours, and the binding bond
    const step = [[0, -1, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]];
    // axis a -> -Y, b -> +Z, c -> +X  (k: 0 a+,1 a-,2 b+,3 b-,4 c+,5 c-)
    const bond = (s, k, n, color, width, dash) => {
      const dx = o.disp[3 * n] - o.disp[3 * s], dy = o.disp[3 * n + 1] - o.disp[3 * s + 1], dz = o.disp[3 * n + 2] - o.disp[3 * s + 2];
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      const wrap = Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 1.5;
      const tmp = new Float32Array(6);
      if (!wrap) {
        ctx.setLineDash(dash ? [4, 4] : []);
        ctx.beginPath();
        ctx.moveTo(proj[3 * s], proj[3 * s + 1]);
        ctx.lineTo(proj[3 * n], proj[3 * n + 1]);
        ctx.stroke();
      } else {
        // wrap-around bond: a half-spacing stub leaving each endpoint through the box face
        const [ux, uy, uz] = step[k];
        project(o.disp[3 * s] + 0.62 * ux, o.disp[3 * s + 1] + 0.62 * uy, o.disp[3 * s + 2] + 0.62 * uz, tmp, 0);
        project(o.disp[3 * n] - 0.62 * ux, o.disp[3 * n + 1] - 0.62 * uy, o.disp[3 * n + 2] - 0.62 * uz, tmp, 1);
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(proj[3 * s], proj[3 * s + 1]);
        ctx.lineTo(tmp[0], tmp[1]);
        ctx.moveTo(proj[3 * n], proj[3 * n + 1]);
        ctx.lineTo(tmp[3], tmp[4]);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    };
    for (let k = 0; k < 6; k++) {
      const n = nbr[6 * cur + k];
      if (o.pos[n] < t) bond(cur, k, n, C.red, 1.6, false);
    }
    if (oldS >= 0) {
      let kk = 0;
      for (let k = 0; k < 6; k++) if (nbr[6 * oldS + k] === oldPartner) kk = k;
      bond(oldS, kk, oldPartner, C.gold, 2.2, o.pos[oldPartner] > t);
      const x = proj[3 * oldS], y = proj[3 * oldS + 1], f = proj[3 * oldS + 2];
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(x, y, unit * f * 0.17 + 4.5, 0, 2 * Math.PI);
      ctx.stroke();
    }
    {
      const x = proj[3 * cur], y = proj[3 * cur + 1], f = proj[3 * cur + 2];
      const r = unit * f * 0.2 + 2.2;
      ctx.fillStyle = C.red;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = C.paper;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.strokeStyle = C.red;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, r + 3, 0, 2 * Math.PI);
      ctx.stroke();
    }

    // axis gizmo
    const gx = 28, gy = H - 26;
    const axes = [[1, 0, 0, "c"], [0, 0, 1, "b"], [0, -1, 0, "a"]];
    ctx.font = `12px ${C.mono}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [X, Y, Z, name] of axes) {
      const x1 = cy * X + sy * Z, z1 = -sy * X + cy * Z;
      const y2 = cp * Y - sp * z1;
      ctx.strokeStyle = C.muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + x1 * 15, gy - y2 * 15);
      ctx.stroke();
      ctx.fillStyle = C.muted;
      ctx.fillText(name, gx + x1 * 22, gy - y2 * 22);
    }
    return pastCount;
  }

  // ------------------------------------------------------------ sync
  function syncStep() {
    slider.value = String(state.t);
    const stepText = T.stepOf(fmt(state.t + 1), fmt(state.L ** 3));
    slider.setAttribute("aria-valuetext", stepText);
    stepOut.textContent = stepText;
    dirty = true;
  }
  function sync() {
    const N = state.L ** 3;
    state.t = Math.max(0, Math.min(N - 1, Math.round(state.t)));
    gOrder.refresh(); gSide.refresh();
    if(root.dataset.order!==state.kind || +root.dataset.side!==state.L){
      root.dataset.order=state.kind;
      root.dataset.side=state.L;
      root.dispatchEvent(new Event('cubechange',{bubbles:true}));
    }
    slider.max = String(N - 1);
    syncStep();
    playBtn.textContent = state.playing ? T.pause : T.play;
    playBtn.setAttribute("aria-pressed", String(state.playing));
    scheduleAnnounce();
    request();
  }

  // one polite summary once the step stops changing; nothing while playing
  let sayTimer = 0, said = "", announceReady = false;
  function scheduleAnnounce() {
    clearTimeout(sayTimer);
    if (state.playing || !announceReady) return;
    sayTimer = setTimeout(() => {
      const lat = lattice(state.L);
      const o = buildOrder(lat, state.kind);
      const t = state.t;
      let past = 0;
      for (let p = 0; p < t; p++) if (o.lastByPos[p] >= t) past++;
      const text = T.say({
        order: state.kind === "kr" ? T.kr : T.raster,
        L: state.L, t: fmt(t + 1), N: fmt(lat.N), look: fmt(o.look[t]), past: fmt(past),
        ra: fmt(buildOrder(lat, "raster").R), kr: fmt(buildOrder(lat, "kr").R),
      });
      if (text !== said) live.textContent = said = text;
    }, 700);
  }

  let shown = "";
  function updateReadout(pastCount) {
    const lat = lattice(state.L);
    const o = buildOrder(lat, state.kind);
    const kr = buildOrder(lat, "kr").R, ra = buildOrder(lat, "raster").R;
    const key = `${state.L}|${state.kind}|${state.t}|${pastCount}`;
    if (key === shown) return; // rotation alone changes nothing here
    shown = key;
    const paperOK = (PAPER_KR[state.L] === undefined || PAPER_KR[state.L] === kr) &&
      (PAPER_RASTER[state.L] === undefined || PAPER_RASTER[state.L] === ra) &&
      ra === state.L * state.L * (state.L - 1);
    const span = (k, v, color) => {
      const s = el("span");
      const b = el("b", { textContent: v });
      if (color) b.style.color = color;
      b.style.fontWeight = "600";
      s.append(k + " ", b);
      return s;
    };
    readout.replaceChildren(
      span(T.look, fmt(o.look[state.t]), C.gold),
      span(T.past, T.pastN(fmt(pastCount)), C.blue),
      span(T.minRaster, fmt(ra), state.kind === "raster" ? C.ink : C.muted),
      span(T.minKR, fmt(kr), state.kind === "kr" ? C.teal : C.muted),
      ...(PAPER_KR[state.L] !== undefined && paperOK ? [el("span", { textContent: `✓ ${T.check}` })] : []),
    );
  }

  // ------------------------------------------------------------ loop
  let raf = 0, lastTime = 0, dirty = true, playPos = 0;
  // a lesson step may play the chain up to `playTarget` and stop there
  let playTarget = -1, relayout = 0;
  function request() {
    dirty = true;
    if (!raf && state.visible) raf = requestAnimationFrame(frame);
  }
  function stop() {
    if (state.playing) { state.playing = false; sync(); }
  }
  function frame(now) {
    raf = 0;
    if (!state.visible) return;
    let more = false;
    if (state.playing) {
      const N = state.L ** 3;
      const dt = lastTime ? Math.min(0.1, (now - lastTime) / 1000) : 0;
      lastTime = now;
      // whole chain in about 14 s regardless of L
      playPos = Math.max(playPos, state.t) + dt * Math.max(N / 14, 6);
      const end = playTarget >= 0 ? Math.min(playTarget, N - 1) : N - 1;
      const next = Math.min(end, Math.floor(playPos));
      if (next !== state.t) {
        state.t = next;
        syncStep();
      }
      if (state.t === end) { playTarget = -1; root.dataset.story = "off"; stop(); }
      more = state.playing;
    }
    if (Math.abs(state.vyaw) + Math.abs(state.vpitch) > 1e-4 && !dragging) {
      state.yaw += state.vyaw;
      state.pitch = clampPitch(state.pitch + state.vpitch);
      state.vyaw *= 0.93;
      state.vpitch *= 0.93;
      more = true;
      dirty = true;
    }
    if (dirty) {
      dirty = false;
      const past = draw3d();
      updateReadout(past);
    }
    if (more && !raf) raf = requestAnimationFrame(frame);
  }
  const clampPitch = (p) => Math.max(-1.45, Math.min(1.45, p));

  // ------------------------------------------------------------ rotation input
  // Mouse: drag turns and tilts at once. Touch and pen: nothing happens until
  // the finger has clearly moved sideways (then it turns the cube, yaw only);
  // a vertical swipe is left to the browser and scrolls the page.
  const SLOP = 9;
  const sideways = (dx, dy) => Math.abs(dx) > SLOP && Math.abs(dx) > 1.3 * Math.abs(dy);
  let dragging = false, tilt = false, pending = null, px = 0, py = 0, lastMove = 0;
  const beginDrag = (e, withTilt) => {
    dragging = true;
    tilt = withTilt;
    px = e.clientX; py = e.clientY;
    state.vyaw = state.vpitch = 0;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  };
  canvas.addEventListener("pointerdown", (e) => {
    if (dragging || pending) return; // a second finger never starts anything
    if (e.pointerType === "mouse") {
      if (e.button === 0) beginDrag(e, true);
    } else pending = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  canvas.addEventListener("pointermove", (e) => {
    if (pending && e.pointerId === pending.id) {
      const dx = e.clientX - pending.x, dy = e.clientY - pending.y;
      if (sideways(dx, dy)) { pending = null; beginDrag(e, false); }
      else if (Math.abs(dy) > SLOP) pending = null; // a scroll: let it go
      return;
    }
    if (!dragging) return;
    const dx = e.clientX - px, dy = tilt ? e.clientY - py : 0;
    px = e.clientX; py = e.clientY;
    const k = 0.0085;
    state.yaw += dx * k;
    state.pitch = clampPitch(state.pitch + dy * k);
    state.vyaw = dx * k;
    state.vpitch = dy * k;
    lastMove = performance.now();
    request();
  });
  const endDrag = (e) => {
    if (pending && e.pointerId === pending.id) pending = null;
    if (!dragging) return;
    dragging = false;
    canvas.style.cursor = "grab";
    if (reduce.matches || performance.now() - lastMove > 80) state.vyaw = state.vpitch = 0;
    request();
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("keydown", (e) => {
    const k = 0.12;
    if (e.key === "ArrowLeft") state.yaw -= k;
    else if (e.key === "ArrowRight") state.yaw += k;
    else if (e.key === "ArrowUp") state.pitch = clampPitch(state.pitch - k);
    else if (e.key === "ArrowDown") state.pitch = clampPitch(state.pitch + k);
    else return;
    e.preventDefault();
    request();
  });

  // ------------------------------------------------------------ lesson steps
  // first step at which the look-back reaches the minimum window R
  const firstMax = (o) => {
    for (let t = 0; t < o.look.length; t++) if (o.look[t] === o.R) return t;
    return 0;
  };
  // any direct change by the reader ends a step's preset playback where it is
  function cancelPreset() {
    if (playTarget >= 0) state.playing = false;
    playTarget = -1;
    root.dataset.story = "off";
  }
  function refreshLayout() {
    W = 0; // force a fresh measurement after the chapter was hidden
    resize();
    cancelAnimationFrame(relayout);
    relayout = requestAnimationFrame(() => { relayout = 0; W = 0; resize(); request(); });
  }
  function enterStep(step) {
    cancelPreset();
    state.vyaw = state.vpitch = 0;
    state.playing = false;
    const preset = { 1: "raster", 2: "kr", 3: "kr" }[step];
    if (preset) {
      state.kind = preset;
      state.L = 12;
      const o = buildOrder(lattice(12), preset);
      const target = firstMax(o);
      if (step === 3 || reduce.matches) {
        // still frame at the step that sets R
        state.t = target;
      } else {
        // generate the cube up to the step that sets R, then stop there
        state.t = 0;
        playPos = 0;
        lastTime = 0;
        playTarget = target;
        state.playing = true;
        root.dataset.story = "on";
      }
    }
    root.dataset.lessonStep = String(step);
    refreshLayout();
    sync();
  }
  function leaveStep() {
    cancelPreset();
    state.playing = false;
    state.vyaw = state.vpitch = 0;
    cancelAnimationFrame(relayout);
    relayout = 0;
    root.dataset.lessonStep = "";
    sync();
  }
  root.addEventListener("lessonstep", (e) => enterStep(Number(e.detail && e.detail.step)));
  root.addEventListener("lessonleave", leaveStep);

  // ------------------------------------------------------------ lifecycle
  const ro = new ResizeObserver(resize);
  ro.observe(root);
  const io = new IntersectionObserver((entries) => {
    const vis = entries[entries.length - 1].isIntersecting;
    state.visible = vis;
    if (vis) { lastTime = 0; request(); }
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  });
  io.observe(root);
  const scheme = window.matchMedia("(prefers-color-scheme: dark)");
  const recolor = () => { readColors(); request(); };
  scheme.addEventListener?.("change", recolor);

  root.dataset.story = "off";
  // start mid-chain so the first view already shows a shell and its effective past
  state.t = Math.round(0.3 * (state.L ** 3 - 1));
  resize();
  sync();
  announceReady = true;

  return () => {
    clearTimeout(sayTimer);
    cancelAnimationFrame(relayout);
    ro.disconnect();
    io.disconnect();
    scheme.removeEventListener?.("change", recolor);
    if (raf) cancelAnimationFrame(raf);
  };
}
