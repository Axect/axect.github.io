import {tex} from '../interactive/equations.js';

// Four-site zero-field Ising ring, H = -K(s1 s2 + s2 s3 + s3 s4 + s4 s1).
// Step 1: spatial conditional of s3 (s2 = s4 = +1 fixed), Eq. (3).
// Step 2: sequential conditional of s3 in order 1,2,3,4 (s4 summed), Eq. (4).
// Step 3: the induced coupling K' = (1/2) ln cosh 2K, with a K slider.
const NS = 'http://www.w3.org/2000/svg';
const P = {1: [58, 54], 2: [178, 54], 3: [178, 160], 4: [58, 160]};
const R = 21;
const KMAX = 1.5;

export const kPrime = K => 0.5 * Math.log(Math.cosh(2 * K));
// p(s3 = +1 | s2 = s4 = +1): exp(2K) / (exp(2K) + exp(-2K)).
export const pSpatial = K => 1 / (1 + Math.exp(-4 * K));
// p(s3 = +1 | s1, s2 = +1) after summing s4: exponent K s2 s3 + K' s1 s3.
export const pSequential = (K, s1) => 1 / (1 + Math.exp(-2 * (K + kPrime(K) * s1)));

const sub = i => `σ<tspan class="ring-sub" dy="4">${i}</tspan><tspan dy="-4">\u200b</tspan>`;
const sign = v => v > 0 ? '+1' : '−1';
const f3 = x => x.toFixed(3);

export function ring(t) {
  const root = document.createElement('div');
  root.className = 'instrument ring-lab';
  const legend = (y, kind, text) => `<g class="ring-key ${kind}" transform="translate(232 ${y})"><circle r="7"/>${kind === 'k-current' ? '<circle r="4.2"/>' : ''}<text x="14" y="4">${text}</text></g>`;
  root.innerHTML = `
    <div class="ring-top labline"><span class="ring-stage"></span><button class="ring-replay" type="button">${t('Replay','다시 재생')} ↻</button></div>
    <svg class="ring-svg" viewBox="0 0 360 212" role="img" aria-label="${t('Four-spin Ising ring', '스핀 네 개의 이징 고리')}">
      <path class="ring-path" d="M58 54 L58 160 L178 160"/>
      ${[[1, 2], [2, 3], [3, 4], [4, 1]].map(([a, b]) => `<line class="ring-bond b${a}${b}" x1="${P[a][0]}" y1="${P[a][1]}" x2="${P[b][0]}" y2="${P[b][1]}"/>`).join('')}
      <path class="ring-arc" d="M73 69 Q140 82 163 145"/>
      <text class="ring-arclabel" x="126" y="82"></text>
      <text class="ring-pathlabel" x="72" y="140">${t('indirect path', '우회 경로')}</text>
      ${[1, 2, 3, 4].map(i => `<g class="ring-site s${i}" transform="translate(${P[i][0]} ${P[i][1]})">
        <circle class="ring-halo" r="${R + 5}"/><circle class="ring-disc" r="${R}"/><circle class="ring-inner" r="${R - 4.5}"/>
        <text class="ring-val" y="6"></text></g>`).join('')}
      <text class="ring-name n1" x="58" y="20">${sub(1)} <tspan class="ring-role"></tspan></text>
      <text class="ring-name n2" x="178" y="20">${sub(2)} <tspan class="ring-role"></tspan></text>
      <text class="ring-name n3" x="178" y="204">${sub(3)} <tspan class="ring-role"></tspan></text>
      <text class="ring-name n4" x="58" y="204">${sub(4)} <tspan class="ring-role"></tspan></text>
      <g class="ring-side ring-legend">
        ${legend(18, 'k-current', t('current', '현재'))}
        ${legend(40, 'k-dep', t('affects spin 3', '3번에 영향'))}
        <g class="ring-swap">${legend(62, 'k-given', t('given, drops out', '주어졌지만 빠짐'))}</g>
        <g class="ring-swap2">${legend(62, 'k-summed', t('summed (future)', '합산 (미래)'))}</g>
      </g>
      <g class="ring-side ring-odds" transform="translate(224 96)">
        <rect class="ring-card" width="128" height="86" rx="8"/>
        <text x="10" y="22">${t('odds', '오즈')} p₊ / p₋</text>
        <text x="10" y="46" class="ring-mono">= e<tspan dy="-7" font-size="70%">2K(σ₂+σ₄)</tspan></text>
        <text x="10" y="70" class="ring-mono ring-oddsval"></text>
      </g>
      <g class="ring-side ring-sums" transform="translate(224 92)">
        <rect class="ring-card" width="132" height="108" rx="8"/>
        <text x="8" y="20" textLength="114" lengthAdjust="spacingAndGlyphs">2 cosh[K(σ₁+σ₃)]</text>
        ${[1, -1].map((s3, j) => `<g transform="translate(8 ${46 + j * 34})"><text class="ring-mono" y="0">σ₃ = ${sign(s3)}</text>
          <text class="ring-mono ring-sumval s${j}" x="116" y="0" text-anchor="end"></text>
          <rect class="ring-mini-track" y="6" width="116" height="10" rx="3"/><rect class="ring-mini m${j}" y="6" height="10" rx="3"/></g>`).join('')}
      </g>
      <g class="ring-side ring-plot" transform="translate(236 14)">
        <path class="ring-axis" d="M0 0 V150 H112"/>
        <path class="ring-curve"/>
        <line class="ring-drop"/>
        <circle class="ring-dot" r="4.5"/>
        <text class="ring-tick" x="-4" y="154" text-anchor="end">0</text>
        <text class="ring-tick" x="112" y="166" text-anchor="end">K = ${KMAX}</text>
        <text class="ring-axlabel" x="8" y="12">K′(K)</text>
      </g>
    </svg>
    <div class="ring-eq" aria-live="off"></div>
    <div class="ring-bars" aria-live="polite">
      <div class="ring-head"></div>
      ${[1, -1].map(v => `<div class="ring-row" data-s1="${v}"><span class="ring-who">σ₁ = ${sign(v)}</span><span class="ring-track"><i></i><b></b></span><output></output></div>`).join('')}
      <div class="ring-diff"></div>
    </div>
    <div class="controls ring-controls">
      <button type="button" class="ring-flip"></button>
      <label class="ring-k"><span>K</span><input type="range" min="0" max="${KMAX}" step="0.05" value="0.5" aria-label="K"><output>0.50</output></label>
    </div>`;

  const $ = s => root.querySelector(s);
  const $$ = s => [...root.querySelectorAll(s)];
  const equation=['','spatial','sequential','induced'];
  const eqBox = $('.ring-eq'), flip = $('.ring-flip'), slider = $('.ring-k input'), kOut = $('.ring-k output');
  const site = i => $(`.ring-site.s${i}`);
  const role = i => $(`.ring-name.n${i} .ring-role`);
  const s1Node = site(1);
  s1Node.setAttribute('tabindex', '0');
  s1Node.setAttribute('role', 'button');

  // K'(K) curve, fixed axes: x in [0, KMAX], y in [0, K'(KMAX)].
  const W = 112, H = 150, YMAX = kPrime(KMAX);
  const px = K => K / KMAX * W, py = k => H - k / YMAX * (H - 18);
  $('.ring-curve').setAttribute('d', Array.from({length: 61}, (_, i) => {
    const K = KMAX * i / 60;
    return `${i ? 'L' : 'M'}${px(K).toFixed(1)} ${py(kPrime(K)).toFixed(1)}`;
  }).join(' '));

  const state = {step: 1, s1: 1, K: 0.5};

  function render() {
    const {step, s1, K} = state;
    const kp = kPrime(K);
    $('.ring-stage').textContent=step===1?t('Fig. 1(a) · fixed neighbors','Fig. 1(a) · 이웃 고정'):'Fig. 1(a) · 1 → 2 → 3 → 4';
    root.dataset.step = step;
    root.dataset.s1 = s1 > 0 ? 'up' : 'down';
    root.dataset.k0 = K === 0 ? 'yes' : 'no';

    // Sites
    const val = {1: sign(s1), 2: '+1', 3: '?', 4: step === 1 ? '+1' : '±1'};
    for (const i of [1, 2, 3, 4]) site(i).querySelector('.ring-val').textContent = val[i];
    const cls = step === 1
      ? {1: 'given', 2: 'dep', 3: 'current', 4: 'dep'}
      : {1: 'dep', 2: 'dep', 3: 'current', 4: step === 2 ? 'summed' : 'gone'};
    for (const i of [1, 2, 3, 4]) site(i).setAttribute('class', `ring-site s${i} ${cls[i]}`);
    const roles = {
      given: t('given', '주어짐'), dep: t('fixed', '고정'), current: t('current', '현재'),
      summed: t('summed', '합산'), gone: t('summed out', '합산됨'),
    };
    for (const i of [1, 2, 3, 4]) role(i).textContent = roles[cls[i]];

    // Arc and side panel
    $('.ring-arclabel').textContent = step === 3 ? `K′ = ${kp.toFixed(2)}` : step === 2 ? t('induced', '유도됨') : '';
    $('.ring-arc').style.strokeWidth = step === 3 ? (1.2 + 3.2 * kp / YMAX).toFixed(2) : '';
    $('.ring-oddsval').innerHTML = `= e<tspan dy="-7" font-size="70%">4K</tspan><tspan dy="7"> = ${Math.exp(4 * K).toFixed(2)}</tspan>`;
    s1Node.setAttribute('aria-label', t(`Spin 1 is ${sign(s1)}; flip`, `스핀 1 = ${sign(s1)}; 뒤집기`));
    const sums = [1, -1].map(s3 => 2 * Math.cosh(K * (s1 + s3)));
    const smax = Math.max(...sums);
    sums.forEach((v, j) => {
      $(`.ring-sumval.s${j}`).textContent = v.toFixed(2);
      $(`.ring-mini.m${j}`).setAttribute('width', (116 * v / smax).toFixed(1));
    });
    const dot = $('.ring-dot'), drop = $('.ring-drop');
    dot.setAttribute('cx', px(K)); dot.setAttribute('cy', py(kp));
    drop.setAttribute('x1', px(K)); drop.setAttribute('x2', px(K));
    drop.setAttribute('y1', py(kp)); drop.setAttribute('y2', H);

    // Equations
    if(eqBox.dataset.step!==String(step)){
      eqBox.innerHTML=`<div class="ring-eqline">${tex(equation[step])}<span class="ring-tag">(${step===1?3:4})</span></div>`;
      eqBox.dataset.step=step;
    }

    // Probabilities
    $('.ring-head').innerHTML = step === 1
      ? `P(σ<sub>3</sub> = +1 | σ<sub>1</sub>, σ<sub>2</sub> = σ<sub>4</sub> = +1)`
      : `P(σ<sub>3</sub> = +1 | σ<sub>1</sub>, σ<sub>2</sub> = +1)`;
    const prob = v => step === 1 ? pSpatial(K) : pSequential(K, v);
    for (const row of $$('.ring-row')) {
      const v = Number(row.dataset.s1), p = prob(v);
      row.classList.toggle('on', v === s1);
      row.querySelector('i').style.width = `${(100 * p).toFixed(1)}%`;
      row.querySelector('output').textContent = f3(p);
    }
    const gap = prob(1) - prob(-1);
    $('.ring-diff').innerHTML = step === 1
      ? t('Same value for both σ<sub>1</sub>: fixed σ<sub>2</sub>, σ<sub>4</sub> screen it.', '두 σ<sub>1</sub>에서 같은 값: 고정된 σ<sub>2</sub>, σ<sub>4</sub>가 가립니다.')
      : K === 0
        ? t('K = 0: no bonds, K′ = 0, gap 0.', 'K = 0: 결합이 없어 K′ = 0, 차이 0.')
        : step === 2
          ? t(`Gap ${f3(gap)}: σ<sub>1</sub> reaches σ<sub>3</sub> through the summed σ<sub>4</sub>.`, `차이 ${f3(gap)}: σ<sub>1</sub>이 합산된 σ<sub>4</sub>를 거쳐 σ<sub>3</sub>에 닿습니다.`)
          : t(`Gap ${f3(gap)} from K′ = ${f3(kp)} > 0.`, `차이 ${f3(gap)}, K′ = ${f3(kp)} > 0 때문.`);

    // Controls
    flip.innerHTML = t(`Flip σ<sub>1</sub> → ${sign(-s1)}`, `σ<sub>1</sub> 뒤집기 → ${sign(-s1)}`);
    flip.setAttribute('aria-label', t(`Flip spin 1, now ${sign(s1)}`, `스핀 1 뒤집기, 현재 ${sign(s1)}`));
    slider.hidden = step !== 3;
    slider.value = K;
    kOut.textContent = K.toFixed(2);
    root.classList.remove('ring-pulse');
  }

  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let effects=[];
  function stop(){
    for(const animation of effects)animation.cancel();
    effects=[];
  }
  function illustrate(){
    stop();
    if(motion.matches)return;
    const reveal=(selector,delay,duration=650)=>{
      effects.push($(selector).animate([{opacity:0},{opacity:getComputedStyle($(selector)).opacity}],{duration,delay,fill:'backwards'}));
    };
    if(state.step===1){
      for(const [i,s] of ['.s2','.s4','.s3'].entries())reveal('.ring-site'+s,i*360);
    }else if(state.step===2){
      const path=$('.ring-path'),length=path.getTotalLength();
      effects.push(path.animate([{strokeDasharray:`${length}`,strokeDashoffset:length},{strokeDasharray:`${length}`,strokeDashoffset:0}],{duration:1250}));
      reveal('.ring-pathlabel',520);reveal('.ring-sums',850);
      reveal('.ring-arc',1350);reveal('.ring-arclabel',1350);
    }else{
      for(const sel of ['.b34','.b41','.ring-site.s4']){
        effects.push($(sel).animate([{opacity:1},{opacity:getComputedStyle($(sel)).opacity}],{duration:900}));
      }
      reveal('.ring-arc',650);reveal('.ring-arclabel',750);reveal('.ring-plot',1150);
    }
  }
  $('.ring-replay').onclick=illustrate;
  root.addEventListener('lessonleave',stop);
  motion.addEventListener('change',stop);
  function toggle() {
    stop();
    state.s1 = -state.s1;
    render();
    void root.offsetWidth;
    root.classList.add('ring-pulse');
  }

  flip.addEventListener('click', toggle);
  s1Node.addEventListener('click', toggle);
  s1Node.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
  });
  slider.addEventListener('input', () => { stop();state.K = Number(slider.value); render(); });
  root.addEventListener('lessonstep', ({detail}) => {
    const step = Number(detail && detail.step);
    state.step = step >= 1 && step <= 3 ? step : 1;
    state.K = 0.5;
    render();
    illustrate();
  });
  render();
  return root;
}
