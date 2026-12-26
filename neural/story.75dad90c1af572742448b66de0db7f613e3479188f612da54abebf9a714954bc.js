import {geometry,sequence} from './order.js';

// Count input positions in an ideal contiguous-window sampler, not GPU operations.
export function budget(t){
  const box=document.createElement('div');box.className='instrument history-cost';
  const N=16;
  box.innerHTML=`<div class="labline"><strong>${t('16 spins · attention inputs','16개 스핀 · 참조하는 과거')}</strong><output></output></div>
    <svg viewBox="0 0 360 295" role="img"></svg>
    <label>${t('Window','기억 범위')} r <input type="range" min="1" max="15" value="3"></label>
    <div class="cost-key">${t('Blue: read · Gray: skipped · Yellow: current','파랑: 참조 · 회색: 생략 · 노랑: 현재')}</div>
    <p aria-live="polite"></p>`;
  const svg=box.querySelector('svg'),slider=box.querySelector('input');
  const cells=[];
  let content=`<text x="193" y="16">${t('Earlier turn','앞선 순번')}</text>`;
  for(let i=0;i<N;i++){
    const y=30+16*i;
    content+=`<text x="39" y="${y+10}">t=${i+1}</text>`;
    for(let j=0;j<=i;j++){
      content+=`<rect x="${55+18*j}" y="${y}" width="16" height="14" rx="2"/>`;
      cells.push(i-j);
    }
  }
  svg.innerHTML=content;
  const rects=svg.querySelectorAll('rect');
  function update(){
    const r=+slider.value;
    rects.forEach((rect,i)=>rect.setAttribute('fill',cells[i]===0?'var(--marker)':cells[i]<=r?'var(--blue)':'var(--line)'));
    const count=r*N-r*(r+1)/2;
    box.querySelector('output').textContent=`r = ${r}`;
    const text=t(`Across all 16 turns: ${count} past inputs instead of 120 with full history.`, `16번의 생성에서 참조하는 과거 스핀은 총 ${count}개입니다. 전부 보면 120개입니다.`);
    svg.setAttribute('aria-label',text);box.querySelector('p').textContent=text;
  }
  slider.oninput=update;
  box.addEventListener('lessonstep',()=>{slider.value=3;update();});
  return box;
}

export function challenge(t){
  const box=document.createElement('div');box.className='instrument margin-test';
  const {edges,rank,R}=geometry(4,true,sequence(4,'fold'));
  const starts=edges.filter(e=>e.span===R).map(e=>1+Math.min(rank[e.v],rank[e.w])).sort((a,b)=>a-b);
  box.innerHTML=`<div class="labline"><b>${t('Periodic 4 × 4 · folded shell','4 × 4 주기 격자 · 접힌 껍질')}</b><span>R = 7</span></div>
    <div class="controls long-pairs">${starts.map(n=>`<button data-start="${n}">${n} ↔ ${n+R}</button>`).join('')}</div>
    <svg viewBox="0 0 436 190" role="img">
      <rect y="90" height="78" rx="12" fill="#d5e5f6"/>
      <path d="M36 125 Q218 -79 400 125" stroke-width="4" fill="none"/>
      ${Array.from({length:8},(_,i)=>`<g transform="translate(${36+i*52} 125)"><circle r="21" stroke="var(--ink)" stroke-width="2" fill="${i===7?'var(--marker)':'white'}"/><text y="7">${i+7}</text></g>`).join('')}
    </svg>
    <div class="controls windows"><button>r = 7</button><button>r = 6</button></div><p aria-live="polite"></p>`;
  const buttons=box.querySelectorAll('.windows button'),pairs=box.querySelectorAll('[data-start]');
  let first=7,windowSize=6;
  function set(r){
    windowSize=r;
    pairs.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.start===first));
    box.querySelectorAll('svg text').forEach((e,i)=>e.textContent=first+i);
    const fits=r===7;
    const band=box.querySelector('rect');band.setAttribute('x',fits?10:62);band.setAttribute('width',r*52);
    const path=box.querySelector('path');path.setAttribute('stroke',fits?'var(--teal)':'var(--red)');path.setAttribute('stroke-dasharray',fits?'none':'7 5');
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',r===7-i));
    const text=fits?t(`Turn ${first+R} sees ${first}. Every bond fits.`,`${first+R}번에서 ${first}번이 보입니다. 모든 결합이 들어옵니다.`):t(`Turn ${first+R} misses ${first}. All four longest bonds fall outside.`,`${first+R}번에서 ${first}번을 놓칩니다. 최장 결합 네 개가 모두 벗어납니다.`);
    box.querySelector('p').textContent=text;box.querySelector('svg').setAttribute('aria-label',text);
  }
  buttons.forEach((b,i)=>b.onclick=()=>set(7-i));
  pairs.forEach(b=>b.onclick=()=>{first=+b.dataset.start;set(windowSize);});
  box.addEventListener('lessonstep',()=>{first=7;set(6);});return box;
}
