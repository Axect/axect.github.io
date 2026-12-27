// Positions are zero based. A span counts steps, not intervening sites.
export function geometry(L, periodic, order) {
  const rank = new Array(L * L);
  order.forEach((v, i) => { rank[v] = i; });
  const edges = [];
  let R = 0;
  for (let v = 0; v < rank.length; v++) {
    for (const stride of [1, L]) {
      const wrap = Math.floor(v / stride) % L === L - 1;
      if (wrap && !periodic) continue;
      const w = v + stride * (wrap ? 1 - L : 1);
      const span = Math.abs(rank[v] - rank[w]);
      edges.push({v, w, span, wrap});
      R = Math.max(R, span);
    }
  }
  return {rank, edges, R};
}

export function sequence(L, type) {
  const ids = Array.from({length: L * L}, (_, i) => i);
  if (type === 'snake') return ids.map(i => Math.floor(i / L) % 2 ? i + L - 1 - 2 * (i % L) : i);
  // Appendix D: rows 0, L−1, 1, L−2, …, raster inside each row.
  if (type === 'row') return Array.from({length: L}, (_, i) => i % 2 ? L - (i + 1) / 2 : i / 2).flatMap(r => ids.slice(r * L, r * L + L));
  if (type === 'random') {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  }
  if (type === 'fold') {
    // Appendix D: the antipode on an even cycle has positive displacement.
    const offset = x => x > L / 2 ? x - L : x;
    const row = i => offset(Math.floor(i / L)), col = i => offset(i % L);
    const shell = i => Math.abs(row(i)) + Math.abs(col(i));
    ids.sort((a, b) => shell(a) - shell(b) || row(b) - row(a) || col(b) - col(a));
  }
  return ids;
}

const fmt = n => String(n).padStart(2, '0');
const range = (key, label, min, max, value) => `<label class="slider">${label}<input type="range" data-key="${key}" min="${min}" max="${max}" value="${value}"><output>${value}</output></label>`;

// The moving ring marks the turn, never a physical interaction.
function moveMarker(marker, x, y, animate) {
  marker.style.transitionDuration = animate ? '260ms' : '0ms';
  marker.style.left = `${x}%`;
  marker.style.top = `${y}%`;
}

export function puzzle(root, ko) {
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const t = (en, kr) => ko ? kr : en;
  const modes = {raster:t('Rows','가로'), snake:t('Snake','뱀'), random:t('Shuffle','섞기'), custom:t('Your turn','직접 배치'), row:t('Folded rows','접힌 행'), fold:t('Folded shell','접힌 껍질')};
  // Lesson stage: 0 = free (essay), 1–2 open/periodic raster, 3 reader's puzzle, 4 folded shell, 5 folded rows, 6 compare, 7 challenge, 8 reveal.
  let L = 4, periodic = true, mode = 'raster', selected = null, order = sequence(L,mode), stage = 0;
  root.innerHTML = `<div class="controls presets">${Object.entries(modes).map(([m,label]) => `<button data-mode="${m}">${label}</button>`).join('')}</div>
    <div class="arena"><div class="board"><div class="tiles"></div>
      <svg class="route" viewBox="0 0 100 100" aria-hidden="true"><path/><path/></svg>
      <span class="turn-marker" aria-hidden="true" hidden></span></div>
      <div class="score"><small>${t('Longest span','최장 거리')}</small><strong></strong><div class="caption"></div></div></div>
    <div class="tour controls">
      <button data-tour></button><button data-next>${t('Step','한 칸')} →</button>
      <button data-all>${t('Show all','전체 보기')}</button>
      <output aria-live="off"></output>
    </div>
    <div class="caption">${t('Arrow = last move, not a bond. Ring = current turn.', '화살표는 결합이 아닌 이동 경로, 원은 현재 칸입니다.')}</div>
    <div class="controls"><label>${t('Side','한 변')} <select>${[4,5,6,8].map(n=>`<option value="${n}">${n} × ${n}</option>`).join('')}</select></label>
    <label><input type="checkbox" checked> ${t('Wrap edges','주기적 경계')}</label><button data-reset>${t('Reset','초기화')}</button></div>
    <p class="caption" aria-live="polite"></p>`;
  const history=[];
  const undo=document.createElement('button');
  undo.textContent=t('Undo','되돌리기');
  root.querySelector('[data-reset]').before(undo);
  const ties=document.createElement('button');
  ties.className='ties';
  ties.setAttribute('aria-live','polite');
  root.querySelector('.score').append(ties);
  const grid = root.querySelector('.tiles'), status = root.querySelector('p');
  const presets=root.querySelector('.presets'), resetButton=root.querySelector('[data-reset]');
  const locked=()=>stage===2||stage===5||stage===6||stage===8;
  let example='row';
  const play=root.querySelector('[data-tour]'), progress=root.querySelector('.tour output');
  const marker=root.querySelector('.turn-marker'), paths=root.querySelectorAll('.route path');
  let turn=-1, timer=null;
  function showTurn(animate=false) {
    const all=turn<0, end=turn===order.length-1;
    play.textContent=timer?t('Pause','일시정지'):end?t('Replay','다시 재생'):all?t('Play order','순서 재생'):t('Resume','이어서 재생');
    progress.value=all?'':`${fmt(turn+1)} / ${order.length}`;
    marker.hidden=all;
    ties.hidden=!all;
    paths.forEach(p=>p.removeAttribute('d'));
    order.forEach((v,i)=>{
      const cell=grid.children[v];
      cell.classList.toggle('pending-turn',!all && i>turn);
      cell.classList.toggle('current-turn',i===turn);
    });
    if(all) return;
    const center=v=>[100*((v%L)+.5)/L,100*(Math.floor(v/L)+.5)/L];
    const [x,y]=center(order[turn]);
    moveMarker(marker,x,y,animate && !reducedMotion.matches);
    if(turn===0) return;
    // Show only the latest hop. Long jumps can cross unvisited sites.
    const [a,b]=center(order[turn-1]);
    const length=Math.hypot(x-a,y-b), dx=(x-a)/length, dy=(y-b)/length;
    const tipX=x-dx*36/L, tipY=y-dy*36/L;
    const head=10/L;
    paths[0].setAttribute('d',`M${a+dx*24/L} ${b+dy*24/L} L${tipX} ${tipY}`);
    paths[1].setAttribute('d',`M${tipX-(dx+dy)*head} ${tipY-(dy-dx)*head} L${tipX} ${tipY} L${tipX-(dx-dy)*head} ${tipY-(dy+dx)*head}`);
  }
  function pause() { clearInterval(timer); timer=null; }
  function next() {
    turn=(turn+1)%order.length;
    if(turn===order.length-1) pause();
    showTurn(turn>0);
  }
  function start() {
    if(selected!==null) {selected=null; render();}
    if(turn===order.length-1 || turn<0) turn=0;
    timer=setInterval(next, L<=4?670:460);
    showTurn();
  }
  play.onclick=()=>{if(timer){pause();showTurn();}else start();};
  root.querySelector('[data-next]').onclick=()=>{
    if(selected!==null) {selected=null; render();}
    pause();
    next();
  };
  root.querySelector('[data-all]').onclick=()=>{pause();turn=-1;showTurn();};
  function pauseTour(){if(timer){pause();showTurn();}}
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pauseTour();});
  reducedMotion.addEventListener('change',pauseTour);
  function render() {
    pause();
    turn=-1;
    marker.parentElement.style.setProperty('--L',L);
    const {R, rank, edges} = geometry(L, periodic, order);
    const longest = edges.filter(e=>e.span===R);

    undo.disabled=selected===null && history.length===0;
    for (const b of root.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode===mode);
    if(grid.children.length !== order.length) grid.innerHTML = order.map(()=>'<button></button>').join('');
    grid.style.pointerEvents=locked()?'none':'';
    for (const cell of grid.children) cell.setAttribute('aria-disabled', locked());
    rank.forEach((r, v) => {
      const cell = grid.children[v];
      cell.textContent = r + 1;
      cell.className = v === selected ? 'chosen' : '';
      cell.style.setProperty('--heat', (r / order.length * 38 + 4) + '%');
      cell.setAttribute('aria-label', t(`Row ${Math.floor(v/L)+1}, column ${v%L+1}, step ${r+1}`,`${Math.floor(v/L)+1}행 ${v%L+1}열, ${r+1}번째`));
    });
    root.querySelector('.score strong').textContent = R;
    function highlight(i){
      const {v,w,wrap}=longest[i];
      for(const cell of grid.children)cell.classList.remove('far');
      for(const site of [v,w])grid.children[site].classList.add('far');
      const a=Math.min(rank[v],rank[w])+1;
      root.querySelector('.score .caption').textContent=`${a+R} − ${a} = ${R}`+(wrap?t(' · seam',' · 경계 너머'):'');
      ties.disabled=longest.length===1;
      ties.textContent=t(`Bond ${i+1}/${longest.length}`,`최장 결합 ${i+1}/${longest.length}`)+(ties.disabled?'':' ↻');
      ties.onclick=()=>highlight((i+1)%longest.length);
    }
    highlight(0);
    const best = periodic ? 2*L-1 : L;
    const hint = selected !== null ? t('Choose a second tile to swap.', '바꿀 칸을 하나 더 고르세요.') : t('Tap any two tiles to swap their turns.', '두 칸을 누르면 순서가 바뀝니다.');
    if(locked()) status.textContent=longest.length===1?t('Red marks the longest bond.', '빨간 테두리가 가장 긴 결합입니다.'):t('Red marks one longest bond. ↻ shows the next tie.', '빨간 테두리는 최장 결합 한 쌍입니다. ↻로 다른 쌍을 보세요.');
    else if(stage===3||stage===7) status.textContent = R===best
      ? t(`You reached ${R}. No order can do better on this wrapped square. ${hint}`, `${R}칸에 도달했습니다. 양 끝을 이은 이 격자에서는 어떤 순서도 이보다 짧을 수 없습니다. ${hint}`)
      : t(`Can you shorten the longest bond? ${hint}`, `가장 긴 결합을 더 줄일 수 있을까요? ${hint}`);
    else {
      const goal = R===best ? t('Minimum reached!', '최솟값에 도달했습니다!') :
        t(`Try a span of ${R-1}. Best possible: ${best}.`,`먼저 ${R-1}까지 줄여 보세요. 최솟값은 ${best}입니다.`);
      status.textContent = `${goal} ${hint}`;
    }
    showTurn();
    root.dispatchEvent(new Event('puzzlechange',{bubbles:true}));
  }
  // The manual layout survives Back/Next and a reload within this essay only.
  const storeKey=()=>`neural-essay:${location.pathname}:puzzle${stage===7?":challenge":""}`;
  // Keep the two challenges independent.
  function save() {
    if(stage!==3 && stage!==7) return;
    try { sessionStorage.setItem(storeKey(),JSON.stringify({L,periodic,mode,order,history})); } catch {}
  }
  function load() {
    let saved;
    try { saved=JSON.parse(sessionStorage.getItem(storeKey())); } catch { return false; }
    if(!saved || saved.L!==4 || !saved.periodic || !modes[saved.mode] || saved.mode==='fold' || (stage===3 && saved.mode==='row') || !Array.isArray(saved.order)) return false;
    const n=saved.L*saved.L;
    if(saved.order.length!==n || new Set(saved.order).size!==n || saved.order.some(v=>!Number.isInteger(v) || v<0 || v>=n)) return false;
    L=saved.L; periodic=!!saved.periodic; mode=saved.mode; order=saved.order.slice();
    history.length=0;
    if(Array.isArray(saved.history)) history.push(...saved.history.filter(p=>Array.isArray(p) && p.length===2 && p.every(i=>Number.isInteger(i) && i>=0 && i<n)));
    return true;
  }
  const box=root.querySelector('input[type=checkbox]'), side=root.querySelector('select');
  function setLayout(n,wrap,m) {
    L=n; periodic=wrap; mode=m; selected=null; history.length=0; order=sequence(L,m);
  }
  // Hidden controls stay in the DOM: the deck reads the select, checkbox and pressed mode.
  function showControls() {
    const free=stage===0||stage===4;
    presets.hidden=locked() && stage!==6;
    for(const b of presets.children){
      const m=b.dataset.mode;
      b.hidden=stage===6?!['raster','snake','row'].includes(m):stage===7||(stage===3&&(m==='fold'||m==='row'));
    }
    side.closest('label').hidden=box.closest('label').hidden=!free;
    undo.hidden=resetButton.hidden=locked();
    resetButton.parentElement.hidden=locked();
  }
  function lessonStep(n) {
    pause();
    stage=n;
    if(n===2) {
      setLayout(4,true,'raster');
    } else if(n===6){
      setLayout(4,true,example);
    } else if(n===3||n===7) {
      if(!load() || (n===7 && !history.length && mode!=='custom')) setLayout(4,true,n===7?example:'raster');
      selected=null;
    } else setLayout(4,true,n===5?'row':'fold');
    sync();
    showControls();
    render();

  }
  function sync(){box.checked=periodic; side.value=L;}
  root.addEventListener('lessonstep',e=>{
    const n=e.detail?.step;
    if(n>=2 && n<=8) lessonStep(n);
  });
  root.addEventListener('lessonleave',pauseTour);
  function reset(m) {
    mode=m;
    selected=null;
    if(m!=='custom') { history.length=0; order=sequence(L,m); }
    render();
  }
  function swap(i,j) { [order[i],order[j]]=[order[j],order[i]]; }
  undo.onclick=()=>{
    if(selected!==null) selected=null;
    else swap(...history.pop());
    render();
    save();
  };
  root.querySelector('.presets').onclick = e => {
    if(!e.target.dataset.mode) return;
    if(stage===6) example=e.target.dataset.mode;
    reset(e.target.dataset.mode);
    save();
    if(stage!==6 && mode!=='custom' && !reducedMotion.matches) start();
  };
  side.onchange = e => { L=+e.target.value; reset(mode==='custom'?'raster':mode); save(); };
  box.onchange = e => { periodic=e.target.checked; selected=null; render(); save(); };
  root.querySelector('[data-reset]').onclick = () => { L=4; periodic=true; sync(); reset(stage===7?example:'raster'); save(); };
  grid.onclick = e => {
    if(e.target.tagName !== 'BUTTON' || locked()) return;
    mode='custom';
    const site = +e.target.textContent - 1;
    if(selected===null) selected=order[site];
    else {
      const prev=order.indexOf(selected);
      if(prev!==site) { history.push([prev,site]); swap(prev,site); }
      selected=null;
    }
    render();
    save();
  };
  render();
}

export function unfold(root, ko) {
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const t = (en, kr) => ko ? kr : en;
  const {edges,R} = geometry(4,false,sequence(4,'raster'));
  let step=6, r=3, flat=0, timer, frame;
  root.innerHTML = `<div class="labline"><span>${t('Window','기억 범위')} <strong class="reach-value"></strong></span><span>${t('Longest bond','최장 결합')} <strong>${R}</strong></span><span class="readout"></span></div>
    <p class="caption">${t('Count backward from the turn just before gold. Only teal spins are visible.', '금색 칸의 바로 전 순번부터 거꾸로 셉니다. 청록색 칸만 볼 수 있습니다.')}</p>
    <div class="scan-board">
      <svg class="stage strip" viewBox="0 0 540 330" role="img"></svg>
      <span class="turn-marker" aria-hidden="true"></span>
    </div>
    <div class="key"><span>${t('In memory','기억 안')}</span><span>${t('Missed neighbor','놓친 이웃')}</span><span>${t('Now · excluded','현재 · 제외')}</span></div>
    <div class="window-panel">
      <div class="window-info"></div>
      <div class="sequence" aria-hidden="true">${spinsLane()}<b></b></div>
      ${range('r',t('Window r','기억 범위 r'),1,15,r)}
      ${range('step',t('Turn t','현재 순번 t'),1,16,step+1)}
    </div>
    <div class="controls"><button data-flat></button><button data-play></button><button data-step>${t('Step','한 칸')} →</button><button data-restart>${t('From 1','1번부터')}</button><button data-reset>${t('Reset','초기화')}</button></div>
    <div class="result" aria-live="polite"></div>`;
  const $ = sel => root.querySelector(sel), svg=$('svg');
  function spinsLane() {
    return Array.from({length:16},(_,i)=>`<span>${i+1}</span>`).join('');
  }
  function windowInfo() {
    const first=Math.max(0,step-r);
    const count=step-first;
    const lane=$('.sequence');
    for(let i=0;i<16;i++) {
      lane.children[i].className=i===step?'now':i>step?'future':i>=first?'seen':i===step-4?'missed':'';
    }
    const brace=lane.lastElementChild;
    brace.hidden=count===0;
    if(count) {
      brace.style.left=`${100*first/16}%`;
      brace.style.width=`${100*count/16}%`;
    }
    const interval=count>1 ? `${first+1}…${step}` : count===1 ? `${step}` : '∅';
    $('.window-info').textContent=t(`Before ${step+1}: ${interval} · ${count} of ${r} slots used`,`${step+1}번 직전: ${interval} · ${r}칸 중 ${count}칸 사용`);
  }
  const point = v => [141+86*(v%4)+(27+32.4*v-141-86*(v%4))*flat, 36+86*Math.floor(v/4)+(240-36-86*Math.floor(v/4))*flat];
  function draw(animate=false) {
    const visible = v => v < step && v >= step-r;
    const pts = Array.from({length:16},(_,i)=>point(i));
    let html='';
    for(const {v,w,span} of edges) {
      const [x,y]=pts[v], [u,z]=pts[w];
      const lost=span>r, active=w===step;
      const color=lost?'var(--red)':active?'var(--teal)':'var(--muted)';
      const path=`M${x} ${y} Q${(x+u)/2} ${(y+z)/2 - flat*(span===1?-55:238)} ${u} ${z}`;
      html+=`<path d="${path}" fill="none" stroke="${color}" stroke-width="${active?4:1.8}" opacity="${active?1:lost?.78:.38}" ${lost?'stroke-dasharray="6 5"':''}/>`;
    }
    const size = 23 - flat*8;
    pts.forEach(([x,y],v)=>{
      const next=v===step, past=v<step, lost=step-v===4 && r<4;
      const color=next?'var(--gold)':visible(v)?'var(--teal)':lost?'var(--red)':past?'var(--line)':'var(--paper)';
      const fontSize=26-flat*3;
      html+=`<circle cx="${x}" cy="${y}" r="${size}" fill="${color}" stroke="${next?'var(--ink)':past?color:'var(--line)'}" stroke-width="2"/><text x="${x}" y="${y+fontSize*.35}" font-size="${fontSize}" font-weight="600" letter-spacing="-1" text-anchor="middle" fill="${visible(v)||lost?'white':'var(--ink)'}">${v+1}</text>`;
    });
    svg.innerHTML=html;
    const marker=$('.turn-marker');
    marker.style.width=`${100*(size*2+10)/540}%`;
    moveMarker(marker,100*pts[step][0]/540,100*pts[step][1]/330,animate && !reducedMotion.matches);
  }
  function render(animate=false) {
    draw(animate);
    const count=edges.filter(e=>e.span>r).length;
    windowInfo();
    const span=step>=4?4:1;
    const comparison=`${step+1} − ${step+1-span} = ${span} ${span>r?'>':'≤'} r (${r})`;
    const which=step>=4?t('Above','위쪽 이웃'):t('Left','왼쪽 이웃');
    const note=step===0?t('First spin. No past yet.','첫 칸입니다. 아직 과거가 없습니다.'):
      `${which}: ${comparison}. `+(span>r?t('Outside the window.','기억 범위 밖입니다.'):t('Inside the window.','기억 범위 안입니다.'));
    svg.setAttribute('aria-label',note);
    $('.reach-value').textContent=`r = ${r}`;
    $('.readout').textContent=`t = ${fmt(step+1)} / 16`;
    $('.result').textContent=note+' '+(count?t(`${count} of 24 bonds exceed the window.`,`전체 결합 24개 중 ${count}개가 범위를 벗어납니다.`):t(`All 24 bonds fit.`,`24개가 모두 들어옵니다.`));
    for(const input of root.querySelectorAll('input')) {
      input.value=input.dataset.key==='r'?r:step+1;
      input.nextElementSibling.value=input.value;
    }
    $('[data-play]').textContent=timer?t('Pause','정지'):t('Play','재생');
    $('[data-flat]').textContent=flat>=.5?t('Refold','접기'):t('Unfold','펼치기');
  }
  function stop(){clearInterval(timer); timer=null;}
  root.oninput=e=>{
    stop();
    if(e.target.dataset.key==='r') r=+e.target.value;
    else step=+e.target.value-1;
    render();
  };
  function advance(){
    step=(step+1)%16;
    render(step>0);
  }
  $('[data-step]').onclick=()=>{stop(); advance();};
  function playFrom(i) {
    stop();
    step=i;
    timer=setInterval(()=>{if(step===14) stop(); advance();},700);
    render();
  }
  $('[data-restart]').onclick=()=>playFrom(0);
  $('[data-play]').onclick=()=>{
    if(timer) { stop(); render(); }
    else playFrom(step===15?0:step);
  };
  function pauseScan(){if(timer){stop();render();}}
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pauseScan();});
  reducedMotion.addEventListener('change',pauseScan);
  $('[data-reset]').onclick=()=>{stop(); cancelAnimationFrame(frame); step=6; r=3; flat=0; render();};
  function morph(to) {
    cancelAnimationFrame(frame);
    const from=flat,start=performance.now();
    const reduced=reducedMotion.matches;
    function tick(now){
      const p=reduced?1:Math.min(1,Math.max(0,(now-start)/930));
      flat=from+(to-from)*p*p*(3-2*p);
      if(p<1) {draw();frame=requestAnimationFrame(tick);} else {frame=0;render();}
    }
    frame=requestAnimationFrame(tick);
  }
  $('[data-flat]').onclick=()=>morph(flat<.5?1:0);
  // Lesson steps all look at turn 7, whose upper neighbor 3 is four turns back.
  function lessonStep(n) {
    stop();
    cancelAnimationFrame(frame);
    step=6;
    r=n===3?4:3;
    flat=0;
    render();
    if(n===2) morph(1);
  }
  root.addEventListener('lessonstep',e=>{
    const n=e.detail?.step;
    if(n>=1 && n<=3) lessonStep(n);
  });
  root.addEventListener('lessonleave',()=>{
    stop();
    if(frame) {
      cancelAnimationFrame(frame);
      frame=0;
      flat=flat<.5?0:1;
    }
    render();
  });
  render();
}
