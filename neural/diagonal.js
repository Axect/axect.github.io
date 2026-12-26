import {geometry} from './order.js';

// Fig. 13(a): the pinned origin has rank 0, and the 255 free sites have ranks 1…255.
const L=16,N=L*L;
const order=Array.from({length:N},(_,v)=>v);
const row=v=>Math.floor(v/L),col=v=>v%L;
order.sort((v,w)=>row(v)+col(v)-row(w)-col(w)||row(v)-row(w));
const {rank,edges}=geometry(L,true,order);
const free=edges.filter(({v,w})=>v!==0&&w!==0);
const longest=Math.max(...free.map(e=>e.span));
const pairs=free.filter(e=>e.span===longest).map(({v,w})=>[v,w].sort((a,b)=>rank[a]-rank[b]));
const letter=v=>'ABCDEFGHIJKLMNOP'[[14,15,0,1].indexOf(row(v))*4+col(v)-6];
const clamp=x=>Math.max(0,Math.min(1,x));
const chainX=r=>24+432*(r-1)/(N-2);
const duration=7400;

export function diagonal(t){
  const box=document.createElement('div');box.className='instrument diagonal';
  box.innerHTML=`<div class="diag-head"><strong>16 × 16</strong><span>${t('Fixed origin · 255 free spins','첫 칸 고정 · 자유 스핀 255개')}</span></div>
    <div class="diag-buttons">${pairs.map(([a,b],i)=>`<button data-pair="${i}">${letter(b)} ↔ ${letter(a)}</button>`).join('')}
    <button data-reach="190">A · 190</button><button data-reach="191">B · 191</button></div>
    <svg viewBox="0 0 480 294" role="img">
      <g class="diag-window"><rect y="175" height="24" rx="6"/><path/><text y="244"/></g>
      <g class="diag-grid"></g><path class="diag-link"/><g class="diag-points"></g>
      <text class="diag-phase" x="240" y="286"></text>
    </svg>
    <div class="diag-controls"><button data-run></button><input type="range" min="0" max="1000" value="0" aria-label="${t('Scan and unfold','대각선 생성과 펼치기')}"><button data-end>${t('Show span','길이 보기')}</button></div>
    <div class="diag-zoom"></div><div class="diag-diff" aria-live="polite"></div>`;
  const q=s=>box.querySelector(s),svg=q('svg'),play=q('[data-run]'),slider=q('input');
  const grid=q('.diag-grid'),points=q('.diag-points'),band=q('.diag-window'),link=q('.diag-link');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let pair=0,r=190,p=0,frame=0,lastCount=-1,lastMix=-1;
  const x=v=>120+16*col(v),y=v=>22+16*row(v);
  grid.innerHTML=order.map(v=>`<rect x="${x(v)-7}" y="${y(v)-7}" width="14" height="14" rx="2"/>`).join('')+'<text x="120" y="27">×</text>';
  const cells=Array.from(grid.querySelectorAll('rect'));
  points.innerHTML=[0,1].map(()=>'<g><circle r="8"/><path/><text/></g>').join('');
  function endpoints(u){
    const pos=pairs[pair].map((v,i)=>{
      const cx=x(v)*(1-u)+chainX(rank[v])*u,cy=y(v)*(1-u)+187*u;
      const g=points.children[i],side=i?1:-1;
      g.setAttribute('transform',`translate(${cx} ${cy})`);
      const dx=(i?424:56)-cx;
      g.querySelector('path').setAttribute('d',`M${side*9} 0H${(dx-side*41)*(1-u)}`);
      const name=g.querySelector('text');
      name.setAttribute('x',dx);name.setAttribute('y',7-34*u);
      name.textContent=`${letter(v)} · ${rank[v]}`;
      return [cx,cy];
    });
    const [[ax,ay],[bx,by]]=pos;
    link.setAttribute('d',`M${ax} ${ay} Q${(ax+bx)/2} ${(ay+by)/2-292*u} ${bx} ${by}`);
    link.style.opacity=u;
  }
  function update(){
    const [a,b]=pairs[pair],start=rank[b]-r;
    box.dataset.pair=letter(b)+letter(a);box.dataset.reach=r;
    for(const button of box.querySelectorAll('button[data-pair]'))button.setAttribute('aria-pressed',+button.dataset.pair===pair);
    for(const button of box.querySelectorAll('button[data-reach]'))button.setAttribute('aria-pressed',+button.dataset.reach===r);
    const low=chainX(start),high=chainX(rank[b]-1);
    band.querySelector('rect').setAttribute('x',low-.7);band.querySelector('rect').setAttribute('width',high-low+1.4);
    band.querySelector('path').setAttribute('d',`M${low} 202v12H${high}v-12`);
    const label=band.querySelector('text');label.setAttribute('x',(low+high)/2);
    label.textContent=`r = ${r}  ·  ${start} … ${rank[b]-1}`;
    const fits=start<=rank[a];
    link.classList.toggle('miss',!fits);
    q('.diag-zoom').innerHTML=`<small>${t('Window starts','범위 시작')}</small>${[-1,0,1,2].map(d=>`<span class="${d===0?'endpoint ':''}${rank[a]+d>=start?'inside':''}">${d===0?letter(a)+' ':''}${rank[a]+d}</span>`).join('')}`;
    const diff=`${letter(b)} ↔ ${letter(a)} : ${rank[b]} − ${rank[a]} = ${longest}`;
    const state=fits?t(`${letter(a)} is the first spin in view.`,`${letter(a)}가 범위의 첫 칸입니다.`):t(`${letter(a)} falls one turn short.`,`${letter(a)}가 한 칸 밖입니다.`);
    q('.diag-diff').textContent=`${diff} · ${state}`;
    svg.setAttribute('aria-label',`${diff}. ${state}`);
    points.children[0].querySelector('circle').classList.toggle('miss',!fits);
    draw(p,true);
  }
  function draw(value,changed=false){
    p=value;slider.value=Math.round(p*1000);
    const count=Math.floor((N-1)*clamp(p/.62));
    const a=clamp((p-.67)/.33),u=a*a*(3-2*a);
    if(count!==lastCount){
      const lo=Math.max(1,Math.min(lastCount,count)),hi=Math.max(lastCount,count);
      for(let i=lo;i<=hi;i++)cells[i].setAttribute('class',i===count?'cursor':i<count?'done':'');
      lastCount=count;
    }
    if(changed||u!==lastMix)endpoints(u);
    if(u!==lastMix){
      const w=14-12.65*u;
      for(let i=1;i<N;i++){
        const v=order[i];
        cells[i].setAttribute('x',x(v)*(1-u)+chainX(i)*u-w/2);
        cells[i].setAttribute('y',y(v)*(1-u)+187*u-7);
        cells[i].setAttribute('width',w);
      }
      cells[0].style.opacity=grid.lastElementChild.style.opacity=1-u;
      band.style.opacity=u;
      q('.diag-zoom').style.visibility=u>.8?'visible':'hidden';
      lastMix=u;
    }
    const v=order[count];
    q('.diag-phase').textContent=p<.67?t(`Row + column = ${row(v)+col(v)} · turn ${count}`,`행 + 열 = ${row(v)+col(v)} · 순번 ${count}`):t('Same sites in generation order','같은 스핀을 생성 순서대로 펼치기');
  }
  function label(){play.textContent=frame?t('Pause','일시정지'):p===1?t('Replay','다시 재생'):t('Play','재생');}
  function stop(){cancelAnimationFrame(frame);frame=0;label();}
  function run(){
    if(p===1)draw(0);
    const start=performance.now()-p*duration;
    function tick(now){draw(clamp((now-start)/duration));frame=p<1?requestAnimationFrame(tick):0;if(!frame)label();}
    frame=requestAnimationFrame(tick);label();
  }
  play.onclick=()=>frame?stop():run();
  q('[data-end]').onclick=()=>{draw(1);stop();};
  slider.oninput=()=>{draw(+slider.value/1000);stop();};
  for(const b of box.querySelectorAll('[data-pair]'))b.onclick=()=>{pair=+b.dataset.pair;update();};
  for(const b of box.querySelectorAll('[data-reach]'))b.onclick=()=>{r=+b.dataset.reach;stop();p=1;update();label();};
  box.addEventListener('lessonstep',()=>{stop();pair=0;r=190;p=motion.matches?1:0;update();label();if(!motion.matches)run();});
  box.addEventListener('lessonleave',stop);motion.addEventListener('change',stop);
  return box;
}
