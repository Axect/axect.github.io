// Hidden bias, X-rayed: an A/B toggle between the two diagonal-order models (A: r = 190 = R - 1, B: r = 191 = R)
// on a 4 x 4 map of the seam block. Measured values from the trained samplers of arXiv:2612.40083 (periodic 16 x 16
// Ising at T_c, training seed 125): Fig. 6 and Sec. III B, seam-block conditional interactions over 2,048 backgrounds.
// Lesson step 5 adds the F-K detour that stands in for the two lost links.

const NS = 'http://www.w3.org/2000/svg';
const LET = 'ABCDEFGHIJKLMNOP';
const MINUS = '\u2212';

// Seam block, 120 pairs (i < j, lexicographic) of the sites A..P = rows (14, 15, 0, 1) x columns (6, 7, 8, 9).
// lab: b target bond, a target bond touching a missing bond, u target bond beyond reach at r = R - 1,
// n not a target bond. below/at: [<C> - K_xy, SD of C over backgrounds] in units of K, at r = R - 1 and r = R.
const SD = {
  lab: 'bnnbnnnnnnnnnnnbnnannnnnnnnnnbnnannnnnnnnnnnnbnnnnnnnnannbnnnnnnnannunnnnnnannunnnnnnnnbnnnnannbnnnannannannannnnbbnnbnb',
  below: [[-.0042,.0228],[.0019,.0051],[.0008,.0041],[-.0005,.0151],[-.0016,.0057],[-.0007,.0086],[.0004,.0015],[.0061,.0301],[.0075,.0288],[.0011,.0197],[-.0017,.0156],[-.0009,.0016],[-.0003,.0035],[-.0011,.0052],[.0008,.0028],[-.0125,.0245],[0,.0037],[-.072,.0541],[.0367,.0523],[-.003,.0058],[0,.0064],[-.0035,.0259],[.2507,.0673],[-.1034,.0562],[-.0051,.0216],[-.0156,.0164],[-.07,.0512],[-.0035,.0037],[.0009,.0041],[-.0087,.0233],[-.0161,.03],[-.0635,.0621],[.0397,.0463],[-.0004,.0031],[0,0],[.0693,.0316],[.2182,.064],[-.1039,.0549],[-.006,.0079],[-.0369,.0301],[-.0679,.0504],[-.0007,.0028],[-.0009,.0025],[-.0046,.0265],[.0046,.0331],[.0005,.0106],[0,0],[0,0],[.0665,.0259],[-.0238,.033],[-0,0],[-.0072,.0082],[-.0156,.0197],[-.0004,.0013],[.0782,.0734],[.0156,.0134],[-.0005,.0011],[-.0031,.0171],[.2625,.0552],[-.1253,.0621],[-.0145,.0243],[-.0209,.0191],[-.0806,.0539],[-.0054,.0079],[.0008,.0048],[.0868,.0736],[.0004,.0013],[0,0],[-1,0],[.4754,.1561],[-.1362,.0627],[.0531,.0384],[.1735,.0941],[-.0864,.0524],[-.0027,.007],[-.005,.0086],[-0,0],[-0,0],[-1,0],[.2137,.1095],[0,0],[.0637,.041],[.209,.0918],[.0017,.0021],[-0,0],[0,0],[-0,0],[-.0002,.0108],[-0,0],[-0,0],[0,.0007],[.0011,.0009],[-.009,.0364],[.0026,.0254],[.0009,.0163],[-.0029,.0095],[-.0064,.0084],[.0031,.0089],[-.0013,.0041],[.1002,.0527],[.0122,.0279],[.0109,.0244],[.0479,.0231],[-.0072,.0097],[.0045,.0086],[.0868,.0523],[-.0278,.0318],[-.0649,.0626],[.0485,.021],[-.0007,.0067],[-.0012,.0044],[-.0302,.0327],[-.0716,.0581],[-.0031,.0083],[-.0156,.0183],[.0004,.0024],[.001,.0016],[-.0175,.0182],[.0012,.0027],[-.0088,.0085]],
  at: [[-.0001,.018],[.0003,.0024],[.0002,.0013],[-.0015,.0049],[.0006,.0026],[.0013,.0025],[.0002,.0005],[.0081,.0204],[-.0022,.0185],[-.0012,.0125],[.0006,.0102],[.0003,.0006],[-.0006,.001],[-.0005,.0012],[.0015,.0014],[0,.0173],[.0003,.0026],[.0027,.0176],[-.0018,.0051],[.0014,.0028],[.0007,.0026],[.0049,.0206],[.0062,.0207],[.0009,.0193],[.0002,.0126],[.0004,.0005],[.0001,.0005],[-.0004,.0014],[-.0003,.001],[.0003,.0171],[.0063,.019],[.003,.0171],[-.0013,.005],[.0006,.0023],[-0,0],[.0078,.0203],[.0054,.0206],[-.0027,.0185],[.0002,.0002],[-.0002,.0004],[-0,.0006],[-.0006,.0009],[.0005,.0008],[.0056,.0188],[.0046,.0175],[-.0013,.005],[-0,0],[0,0],[.0061,.0206],[.0065,.0196],[-0,0],[.0004,.0002],[-0,.0005],[0,.0006],[-.0002,.0049],[-.0013,.0012],[.0007,.0007],[-.0013,.0048],[.0013,.0176],[.0005,.0119],[-.0008,.0086],[.0018,.0007],[-.0005,.0005],[-.0014,.0018],[.0003,.0012],[-.0006,.0057],[-.0006,.0017],[0,0],[-.0014,.0057],[.0032,.0178],[.0007,.0105],[.0003,.0002],[.0018,.0006],[-.0007,.0005],[-.0008,.0013],[-.0003,.0048],[0,0],[-0,0],[-.0019,.005],[.0029,.0173],[-0,0],[.0003,.0003],[.0015,.0007],[-.0005,.0005],[-0,0],[0,0],[-0,0],[-.0008,.0054],[-0,0],[-0,0],[.0008,.0003],[.0018,.0007],[-.0005,.0251],[.0003,.0183],[.0017,.0135],[-.0027,.0075],[.0002,.0051],[.001,.0052],[-.0013,.0034],[-.001,.0249],[.0013,.0183],[.0006,.0132],[-.0028,.007],[.0001,.0046],[.0015,.0045],[-.0015,.0251],[-.0019,.0182],[.0004,.0142],[-.0024,.0076],[.0004,.0044],[.0004,.0026],[-.0027,.0201],[.0008,.014],[-.0026,.0073],[-.0015,.0066],[.0002,.0035],[.001,.0019],[-.0013,.0065],[-.0006,.0032],[-.0013,.0069]],
};
const R = 191; // minimum memory window of the diagonal order

// ---------------------------------------------------------------------------------------------------- helpers
function S(tag, attrs = {}, kids = []) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
  for (const k of [].concat(kids)) if (k != null) e.append(k);
  return e;
}
function H(tag, props = {}, kids = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k in e) e[k] = v;
    else e.setAttribute(k, v);
  }
  for (const k of [].concat(kids)) if (k != null) e.append(k);
  return e;
}
const T = (x, y, s, cls, extra = {}) => S('text', { x, y, class: cls, ...extra }, [s]);
const sgn = (x, d = 3) => (x < 0 ? MINUS : x > 0 ? '+' : '') + Math.abs(x).toFixed(d);
const num = (x, d = 3) => (x < 0 ? MINUS : '') + Math.abs(x).toFixed(d);
const pairIndex = (i, j) => i * 16 - (i * (i + 1)) / 2 + (j - i - 1);

function segmented(options, value, onPick, label) {
  const group = H('div', { className: 'xr-seg', role: 'group', 'aria-label': label });
  const buttons = options.map(([key, text]) => {
    const b = H('button', { type: 'button', textContent: text });
    b.setAttribute('aria-pressed', String(key === value));
    b.onclick = () => onPick(key);
    group.append(b);
    return [key, b];
  });
  group.set = v => buttons.forEach(([k, b]) => b.setAttribute('aria-pressed', String(k === v)));
  return group;
}

// ------------------------------------------------------------------------------------------------------ mount
export default function mount(root, ko) {
  const t = (k, e) => (ko ? k : e);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  root.classList.add('xr');
  root.textContent = '';

  let W = Math.max(280, Math.min(680, root.clientWidth || 640));
  // narrow stages use larger SVG text (see xray.css)
  const narrowStage = () => W < 520;
  let visible = true;
  const anims = new Set();
  let raf = 0;
  function tick(now) {
    raf = 0;
    for (const a of [...anims]) {
      const u = Math.max(0, Math.min(1, (now - a.t0) / a.dur));
      a.step(1 - (1 - u) ** 3);
      if (u >= 1) anims.delete(a);
    }
    if (anims.size && visible) raf = requestAnimationFrame(tick);
  }
  function animate(step, dur = 480) {
    for (const a of anims) if (a.step === step) anims.delete(a);
    if (reduce.matches || !visible) { step(1); return; }
    anims.add({ step, t0: performance.now(), dur });
    if (!raf) raf = requestAnimationFrame(tick);
  }
  // finish every running tween at its end state and stop the frame loop
  function settle() {
    const run = [...anims];
    anims.clear();
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    for (const a of run) a.step(1);
  }
  const rendered = () => visible && root.getClientRects().length > 0 && !root.closest('[hidden]');

  const SM = { m: 'below', detour: false };
  let smFrom = null, smU = 1, detU = 1, detPlayed = true;
  const modelName = m => t(`모델 ${m === 'below' ? 'A' : 'B'}`, `Model ${m === 'below' ? 'A' : 'B'}`);
  const headS = H('div', { className: 'xr-head' }, [
    H('span', { className: 'xr-tag xr-data', textContent: t('측정값', 'Measured') }),
    H('span', { textContent: t('학습된 두 모델, 대각선 순서, 16×16 이징 모형, 임계 온도', 'Two trained models, diagonal order, 16×16 Ising model at the critical temperature') }),
  ]);
  const segAB = segmented([
    ['below', t(`모델 A · 기억 범위 ${R - 1}`, `Model A · memory window ${R - 1}`)],
    ['at', t(`모델 B · 기억 범위 ${R}`, `Model B · memory window ${R}`)],
  ], SM.m, v => setModel(v, true), t('비교할 모델', 'Model to show'));
  const smStep = u => { smU = u; drawSimple(); if (u >= 1) smFrom = null; };
  const stageS = S('svg', { class: 'stage xr-svg', role: 'img' });
  const swatch = cls => H('span', { className: `xr-sw ${cls}`, 'aria-hidden': 'true' });
  const keyS = H('ul', { className: 'xr-key' }, [
    H('li', {}, [swatch('xr-sw-bond'), t('원래 규칙에 있는 결합', 'original bond')]),
    H('li', {}, [swatch('xr-sw-lost'), t('모델이 놓친 결합', 'missing bond')]),
    H('li', {}, [swatch('xr-sw-new'), t('새 상호작용: 같은 방향 선호', 'new interaction: favours alignment')]),
    H('li', {}, [swatch('xr-sw-anti'), t('새 상호작용: 반대 방향 선호', 'new interaction: favours opposite spins')]),
  ]);
  const partS = H('section', { className: 'xr-part' }, [headS, H('div', { className: 'controls' }, [segAB]), stageS, keyS]);

  // pairs that acquire an interaction above 0.1 K in model A, strongest first
  const NEW = [];
  for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) {
    const k = pairIndex(i, j);
    if (SD.lab[k] === 'n' && Math.abs(SD.below[k][0]) > 0.1) NEW.push([i, j, k]);
  }
  NEW.sort((a, b) => Math.abs(SD.below[b[2]][0]) - Math.abs(SD.below[a[2]][0]));
  const relative = value => t(`원래 결합 세기의 ${value}배`,`${value} × target coupling`);
  const pname = (i, j) => `${LET[i]}–${LET[j]}`;
  const [F_, G_, J_, K_] = [5, 6, 9, 10];
  const FK = pairIndex(F_, K_);

  function drawSimple() {
    const svg = stageS;
    svg.textContent = '';
    const to = SM.m === 'below' ? 1 : 0;
    const wA = smFrom && smU < 1 ? (smFrom === 'below' ? 1 : 0) * (1 - smU) + to * smU : to; // 1 = model A
    const d = Math.max(62, Math.min(96, Math.floor((W - 110) / 3)));
    const x0 = (W - 3 * d) / 2, y0 = 26;
    const det = SM.detour && SM.m === 'below';
    const Hh = y0 + 3 * d + 30 + (det ? 76 : 0);
    svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
    svg.setAttribute('aria-label', t(
      `${modelName(SM.m)}의 이음매 지도. ${SM.m === 'below' ? `F–J와 G–K 결합이 사라지고 새 상호작용 ${NEW.length}개가 생겼습니다.` : '원래 결합이 모두 남아 있고 큰 새 상호작용은 없습니다.'}` +
        (det ? ` 새 F–K 결합이 다리가 됩니다. F에서 K를 거쳐 J로, G에서 F를 거쳐 K로 가는 우회로가 끊긴 F–J와 G–K를 대신합니다.` : ''),
      `Seam map of ${modelName(SM.m)}. ${SM.m === 'below' ? `F–J and G–K are lost and ${NEW.length} new interactions appear.` : 'All original links remain and no large new interaction appears.'}` +
        (det ? ' The new F–K link acts as a bridge: the detours F to K to J and G to F to K stand in for the lost F–J and G–K.' : '')));
    // detour phases: gold F–K halo, then F→K→J, then G→F→K
    const ph = (a, b) => (det ? Math.max(0, Math.min(1, (detU - a) / (b - a))) : 0);
    const at = i => [x0 + (i % 4) * d, y0 + Math.floor(i / 4) * d];
    const ys = y0 + 1.5 * d;
    svg.append(S('line', { x1: x0 - d * 0.5, x2: x0 + 3 * d + d * 0.5, y1: ys, y2: ys, class: 'xr-seam' }));
    svg.append(T(W - 3, ys - 6, t('이음매', 'seam'), 'xr-mini', { 'text-anchor': 'end' }));
    // new interactions: fixed set from model A, faded by the value of the shown mix
    for (const [i, j, k] of NEW) {
      const v = SD.below[k][0] * wA + SD.at[k][0] * (1 - wA);
      const [x1, y1] = at(i), [x2, y2] = at(j);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
      const bend = Math.hypot(dx, dy) > d * 1.5 ? 0.14 : 0;
      svg.append(S('path', {
        d: `M${x1},${y1}Q${mx - dy * bend},${my + dx * bend} ${x2},${y2}`,
        class: v > 0 ? 'xr-new' : 'xr-new xr-anti',
        'stroke-width': (1.2 + 9 * Math.min(Math.abs(v), 0.5)).toFixed(2),
        'stroke-opacity': (Math.min(0.9, Math.abs(v) / 0.25) * (det && k !== FK ? 1 - 0.7 * ph(0, 0.4) : 1)).toFixed(2),
      }, [S('title', {}, [`${pname(i, j)}: ${relative(sgn(v, 2))}`])]));
    }
    if (det) {
      const [x1, y1] = at(F_), [x2, y2] = at(K_);
      svg.prepend(S('line', { x1, y1, x2, y2, class: 'xr-detour', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': (1 - ph(0, 0.4)).toFixed(3) }));
    }
    // original links inside the block
    for (let i = 0; i < 16; i++) for (let j = i + 1; j < 16; j++) {
      const k = pairIndex(i, j), lab = SD.lab[k];
      if (!'bau'.includes(lab)) continue;
      const [x1, y1] = at(i), [x2, y2] = at(j);
      const tip = S('title', {}, [`${pname(i, j)}: ${relative(num(1 + SD[SM.m][k][0], 2))}`]);
      if (lab === 'u') {
        svg.append(S('line', { x1, y1, x2, y2, class: 'xr-bond', 'stroke-opacity': (1 - wA).toFixed(2) }));
        svg.append(S('line', { x1, y1, x2, y2, class: 'xr-lost', 'stroke-opacity': wA.toFixed(2) }, [tip]));
        if (wA > 0.5) svg.append(T((x1 + x2) / 2 + 7, (y1 + y2) / 2 - 7, '0', 'xr-lostl', { 'fill-opacity': ((wA - 0.5) * 2).toFixed(2) }));
      } else svg.append(S('line', { x1, y1, x2, y2, class: 'xr-bond xr-bondthin' }, [tip]));
    }
    if (det) {
      // each route runs inside its triangle, pulled from the sites toward the centroid
      const routes = [[[F_, K_, J_], ph(0.3, 0.7)], [[G_, F_, K_], ph(0.55, 0.95)]];
      for (const [sites, u] of routes) {
        if (u <= 0) continue;
        const pts = sites.map(at), cx = pts.reduce((s, p) => s + p[0], 0) / 3, cy = pts.reduce((s, p) => s + p[1], 0) / 3;
        const q = pts.map(([x, y]) => [x + (cx - x) * 0.42, y + (cy - y) * 0.42]);
        svg.append(S('polyline', { points: q.map(p => p.join(',')).join(' '), class: 'xr-route', pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': (1 - u).toFixed(3) }));
        if (u >= 1) {
          const [[ax, ay], [bx, by]] = q.slice(1), l = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / l, uy = (by - ay) / l;
          svg.append(S('path', { d: `M${bx + ux * 4},${by + uy * 4}L${bx - ux * 7 - uy * 5},${by - uy * 7 + ux * 5}L${bx - ux * 7 + uy * 5},${by - uy * 7 - ux * 5}Z`, class: 'xr-arrow' }));
        }
      }
      const fk = SD.below[FK][0], ly = y0 + 3 * d + 34;
      [[t(`F와 K: 원래 결합 세기의 ${num(fk,2)}배`, `F to K: ${num(fk,2)} × target coupling`), 'xr-routel xr-routeg', ph(0, 0.4)],
        [t('F와 J의 우회로: F → K → J', 'F to J via F → K → J'), 'xr-routel', ph(0.3, 0.7)],
        [t('G와 K의 우회로: G → F → K', 'G to K via G → F → K'), 'xr-routel', ph(0.55, 0.95)]]
        .forEach(([s, cls, u], n) => svg.append(T(W / 2, ly + n * 22, s, cls, { 'text-anchor': 'middle', 'fill-opacity': u.toFixed(2) })));
    }
    const rs = narrowStage() ? 13 : 14;
    for (let i = 0; i < 16; i++) {
      const [x, y] = at(i);
      svg.append(S('circle', { cx: x, cy: y, r: rs, class: det && [F_, G_, J_, K_].includes(i) ? 'xr-site xr-site-hot' : 'xr-site' }), T(x, y + 4.5, LET[i], 'xr-sitel', { 'text-anchor': 'middle' }));
    }
  }
  const detStep = u => { detU = u; drawSimple(); };
  // play the detour once per step entry, and only where the reader can see it
  function playDetour() {
    if (!SM.detour || detPlayed) return;
    if (!rendered() || reduce.matches) { detU = 1; drawSimple(); detPlayed = rendered(); return; }
    detPlayed = true;
    detStep(0);
    animate(detStep, 1500);
  }
  function setModel(m, tween) {
    if (m === SM.m) return;
    smFrom = SM.m; SM.m = m; segAB.set(m); announce();
    if (tween) { smStep(0); animate(smStep, 560); } else { smFrom = null; smU = 1; drawSimple(); }
  }
  function announce() {
    root.dataset.model = SM.m;
    root.dispatchEvent(new Event('modelchange', { bubbles: true }));
  }

  root.addEventListener('activate', () => { drawSimple(); playDetour(); });
  // lesson steps of this chapter: 3 model A, 4 model B, 5 model A with the F–K detour, otherwise model A
  root.addEventListener('lessonstep', e => {
    const step = e.detail && e.detail.step;
    settle();
    SM.detour = step === 5;
    detPlayed = !SM.detour;
    detU = SM.detour ? 0 : 1;
    const m = step === 4 ? 'at' : 'below';
    if (m !== SM.m) setModel(m, rendered());
    else { smFrom = null; smU = 1; drawSimple(); }
    if (SM.detour) requestAnimationFrame(() => { if (SM.detour && !detPlayed) playDetour(); });
  });
  root.addEventListener('lessonleave', () => {
    settle();
    detPlayed = true;
  });

  root.append(partS);

  // ---------------------------------------------------------------------------------------- lifecycle
  new ResizeObserver(() => {
    const w = Math.max(280, Math.min(680, root.clientWidth || 640));
    if (Math.abs(w - W) < 1) return;
    W = w;
    root.classList.toggle('xr-narrow', narrowStage());
    drawSimple();
  }).observe(root);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible) settle();
    else playDetour();
  }).observe(root);
  root.classList.toggle('xr-narrow', narrowStage());
  drawSimple();
  announce();
}
