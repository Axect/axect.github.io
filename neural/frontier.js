import {geometry, sequence} from './order.js';
import {tex} from '../interactive/equations.js';

// Effective past P_t = past sites (π(x) < t) bonded to a current or future site (π(y) ≥ t).
// All turns are 1-based to match the paper: π(x) ∈ {1, …, N}.
const NS='http://www.w3.org/2000/svg';
const KEYS=['raster','row','shell'];

const cache=new Map();
function analyse(L,key){
  const id=`${L}:${key}`;
  if(cache.has(id))return cache.get(id);
  const order=sequence(L,key==='shell'?'fold':key);
  const N=L*L,{rank,R}=geometry(L,true,order);
  const pi=rank.map(r=>r+1);
  const near=v=>{const r=Math.floor(v/L),c=v%L;return [r*L+(c+1)%L,r*L+(c+L-1)%L,((r+1)%L)*L+c,((r+L-1)%L)*L+c];};
  // Latest-generated neighbor of each site: x stays in P_t while t ≤ partner turn.
  const partner=pi.map((_,v)=>near(v).reduce((a,w)=>pi[w]>pi[a]?w:a));
  const last=partner.map(w=>pi[w]);
  const count=new Int16Array(N+1),oldest=new Int32Array(N+1).fill(-1),width=new Int16Array(N+1);
  // Each site is active from its next turn through its last neighbor's turn.
  const ends=new Int16Array(N+1);
  let first=0;
  for(let t=2;t<=N;t++){
    const end=last[order[t-2]];
    count[t]=count[t-1]-ends[t-1];
    if(end>=t){count[t]++;ends[end]++;}
    while(first<t-1&&last[order[first]]<t)first++;
    if(first<t-1){oldest[t]=order[first];width[t]=t-first-1;}
  }
  const maxCount=Math.max(...count),maxWidth=Math.max(...width);
  const out={L,N,key,order,pi,near,partner,count,oldest,width,maxCount,R,
    reachAt:width.indexOf(maxWidth),countAt:count.indexOf(maxCount)};
  if(maxWidth!==R)console.warn('frontier: max window differs from R',key,maxWidth,R);
  cache.set(id,out);
  return out;
}

const el=(tag,attrs={},parent)=>{
  const n=document.createElementNS(NS,tag);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
  parent?.append(n);
  return n;
};
const Pt='<i>P</i><sub><i>t</i></sub>';

export function frontier(t){
  const names={raster:t('Raster','가로'),row:t('Folded row','접힌 행'),shell:t('Folded shell','접힌 껍질')};
  const root=document.createElement('div');
  root.className='instrument frontier';
  root.innerHTML=`<div class="labline fr-head"><strong></strong><span></span></div>
    <div class="fr-def"><span>${tex('past')}</span>
      <span class="fr-rdef">${tex('width')}</span></div>
    <div class="fr-main">
      <svg class="fr-grid" role="img"></svg>
      <div class="fr-side">
        <div class="fr-probe">
          <div class="controls">${[1,2,5].map(n=>`<button data-probe="${n}">${n}${t("","번")}</button>`).join('')}</div>
          <p aria-live="polite"></p>
        </div>
        <div class="fr-read">
          <div class="fr-count"><small>${t('Effective past','유효 과거')}</small><b>|${Pt}| = <span></span></b></div>
          <div class="fr-width"><small>${t('Window back to its oldest site','가장 오래된 칸까지의 창')}</small><b><span></span></b></div>
          <p class="fr-why"></p>
        </div>
        <div class="fr-table" role="group" aria-label="${t('Generation order','생성 순서')}">
          <div class="fr-thead"><span></span><span>max<sub><i>t</i></sub> |${Pt}|</span><span><i>R</i>(π)</span></div>
          ${KEYS.map(k=>`<button type="button" data-order="${k}"><span>${names[k]}</span><b></b><b></b></button>`).join('')}
        </div>
      </div>
    </div>
    <svg class="fr-chain" viewBox="0 0 520 66" aria-hidden="true">
      <path class="fr-arc"/><g class="fr-cells"></g><rect class="fr-frame" x="0" y="18" width="520" height="26"/><path class="fr-tick"/><path class="fr-brace"/><text class="fr-brace-label" y="64" text-anchor="middle"></text>
    </svg>
    <div class="fr-key"><span class="k-current">${t('current','현재')}</span><span class="k-active">${Pt}</span><span class="k-screened">${t('screened past','가려진 과거')}</span><span class="k-future">${t('future','미래')}</span><span class="k-oldest">${t('oldest','가장 오래된 칸')}</span></div>
    <div class="fr-plot">
      <div class="fr-line"><span>|${Pt}|</span><svg viewBox="0 0 400 30" preserveAspectRatio="none"></svg><b></b></div>
      <div class="fr-line"><span><i>t</i> − min π</span><svg viewBox="0 0 400 30" preserveAspectRatio="none"></svg><b></b></div>
    </div>
    <div class="fr-time">
      <label><i>t</i> = <output></output><input type="range" min="1" value="1" aria-label="${t('Generation step t','생성 단계 t')}"></label>
      <button type="button" data-jump="reach" aria-label="${t('Go to the widest window','가장 넓은 창으로 이동')}">→ <i>R</i>(π)</button>
      <button type="button" data-jump="count" aria-label="${t('Go to the largest effective past','가장 큰 유효 과거로 이동')}">→ max |${Pt}|</button>
    </div>`;
  const $=s=>root.querySelector(s);
  const grid=$('.fr-grid'),cells=$('.fr-cells'),slider=$('.fr-time input');
  const lines=[...root.querySelectorAll('.fr-line')];
  const state={step:1,L:4,key:'raster',keys:['raster'],t:13};
  let built=0,gridCells=[],chainCells=[],rings=null;

  function build(L){
    built=L;
    const N=L*L;
    grid.replaceChildren();
    grid.setAttribute('viewBox',`-0.1 -0.1 ${L+.2} ${L+.2}`);
    grid.classList.toggle('fine',L>4);
    gridCells=Array.from({length:N},(_,v)=>{
      const g=el('g',{transform:`translate(${v%L} ${Math.floor(v/L)})`,'data-site':v},grid);
      el('rect',{x:.06,y:.06,width:.88,height:.88,rx:L>4?.12:.14},g);
      const label=L>4?null:el('text',{x:50,y:64,transform:'scale(.01)','text-anchor':'middle'},g);
      return {g,label};
    });
    // Dashed frame: opposite edges are joined (periodic).
    el('rect',{class:'fr-wrap',x:-.04,y:-.04,width:L+.08,height:L+.08,rx:.2},grid);
    rings={
      oldest:el('rect',{class:'fr-ring',width:1,height:1,rx:.18},grid),
      partner:el('rect',{class:'fr-ring partner',width:1,height:1,rx:.18},grid)
    };
    cells.replaceChildren();
    $('.fr-chain').classList.toggle('fine',L>4);
    const w=520/N;
    chainCells=Array.from({length:N},(_,i)=>{
      const g=el('g',{transform:`translate(${i*w} 18)`,'data-turn':i+1},cells);
      el('rect',{width:w,height:26},g);
      if(N<=16)el('text',{x:w/2,y:18,'text-anchor':'middle'},g).textContent=i+1;
      return g;
    });
    slider.max=N;
  }

  const kind=(d,x,t)=>{
    const p=d.pi[x];
    return p===t?'current':p>t?'future':d.pi[d.partner[x]]>=t?'active':'screened';
  };

  function inspect(d){
    const n=state.probe,site=d.order[n-1];
    const neighbors=d.near(site).map(v=>d.pi[v]).sort((a,b)=>a-b);
    for(const b of root.querySelectorAll('[data-probe]'))b.setAttribute('aria-pressed',+b.dataset.probe===n);
    gridCells[site].g.classList.add('probe');
    for(const i of neighbors)gridCells[d.order[i-1]].g.classList.add('neighbor');
    const next=neighbors.find(i=>i>=state.t);
    const note=next===undefined?t('All four are in the past. This spin is outside the effective past.', '모두 이미 뽑은 칸입니다. 유효 과거에 속하지 않습니다.'):
      next===state.t?t('13 is the current spin. Its neighbor 1 belongs to the effective past.', '현재 뽑을 13번과 이웃하므로 1번은 유효 과거입니다.'):
      t('14 is still in the future. Spin 2 counts even though it is not a neighbor of 13.', '14번은 아직 미래입니다. 2번은 13번의 이웃이 아니어도 유효 과거에 속합니다.');
    $('.fr-probe p').textContent=t('Neighbors of '+n+': ',n+'번의 이웃: ')+neighbors.join(', ')+'. '+note;
    grid.setAttribute('aria-label',$('.fr-probe p').textContent);
  }
  $('.fr-probe').addEventListener('click',e=>{
    if(!e.target.dataset.probe)return;
    state.probe=+e.target.dataset.probe;
    draw();
  });

  function draw(){
    const {L,key,keys}=state;
    if(built!==L)build(L);
    const d=analyse(L,key),N=d.N;
    const t1=state.t=Math.min(Math.max(1,state.t),N);
    const oldest=d.oldest[t1],part=oldest<0?-1:d.partner[oldest];
    $('.fr-head strong').textContent=`${L} × ${L} ${t('periodic','주기 경계')}`;
    $('.fr-head span').textContent=names[key];
    for(let v=0;v<N;v++){
      const k=kind(d,v,t1);
      gridCells[v].g.setAttribute('class',k);
      if(gridCells[v].label)gridCells[v].label.textContent=d.pi[v];
      chainCells[d.pi[v]-1].setAttribute('class',k);
    }
    if(state.step===4){inspect(d);return;}
    const place=(ring,v)=>{
      ring.style.display=v<0?'none':'';
      if(v>=0){ring.setAttribute('x',v%L);ring.setAttribute('y',Math.floor(v/L));}
    };
    place(rings.oldest,oldest);
    place(rings.partner,part===-1||d.pi[part]===t1?-1:part);
    // Chain: brace from the oldest effective-past site to t; arc to its latest neighbor.
    const w=520/N,cx=p=>(p-.5)*w;
    $('.fr-tick').setAttribute('d',`M${cx(t1)} 17 l-5 -8 h10 z`);
    if(oldest<0){
      $('.fr-arc').removeAttribute('d');$('.fr-brace').removeAttribute('d');$('.fr-brace-label').textContent='';
    } else {
      const a=cx(d.pi[oldest]),b=cx(t1),c=cx(d.pi[part]);
      $('.fr-arc').setAttribute('d',`M${a} 17 Q${(a+c)/2} ${-10} ${c} 17`);
      $('.fr-brace').setAttribute('d',`M${a} 46 v4 H${b} v-4`);
      const label=$('.fr-brace-label');
      label.textContent=d.width[t1];
      label.setAttribute('x',Math.min(505,Math.max(15,(a+b)/2)));
    }
    // Readouts.
    const hitR=d.width[t1]===d.R,hitC=d.count[t1]===d.maxCount;
    $('.fr-count span').textContent=d.count[t1]+(state.step>1&&hitC?` = max`:'');
    $('.fr-width span').innerHTML=oldest<0?t('Empty · 0','빈 집합 · 0'):`<i>t</i> − min π(${Pt}) = ${t1} − ${d.pi[oldest]} = ${d.width[t1]}${state.step>1&&hitR?' = <i>R</i>(π)':''}`;
    $('.fr-count').classList.toggle('hit',state.step>1&&hitC);
    $('.fr-width').classList.toggle('hit',state.step>1&&hitR);
    $('.fr-why').innerHTML=oldest<0?t('No past yet.','아직 과거가 없습니다.'):
      t(`Oldest: π = ${d.pi[oldest]}, bonded to π = ${d.pi[part]} ≥ <i>t</i>`,`가장 오래된 칸 π = ${d.pi[oldest]}, π = ${d.pi[part]} ≥ <i>t</i>와 결합`);
    grid.setAttribute('aria-label',`t = ${t1}. |P_t| = ${d.count[t1]}. t − min π(P_t) = ${d.width[t1]}.`);
    // Table and plots.
    root.querySelectorAll('[data-order]').forEach(b=>{
      const k=b.dataset.order,on=keys.includes(k);
      b.hidden=!on;
      if(!on)return;
      const e=analyse(L,k);
      b.setAttribute('aria-pressed',k===key);
      b.children[1].textContent=e.maxCount;
      b.children[2].textContent=e.R;
    });
    const all=keys.map(k=>analyse(L,k));
    if(state.step>1)[['count','maxCount'],['width','R']].forEach(([field,top],i)=>{
      const svg=lines[i].querySelector('svg');
      const x=((t1-1)/(N-1)*400).toFixed(1);
      const signature=`${state.step}:${key}`;
      if(svg.dataset.series===signature){
        const cursor=svg.lastElementChild;
        cursor.setAttribute('x1',x);cursor.setAttribute('x2',x);
        return;
      }
      svg.dataset.series=signature;
      const vmax=Math.max(...all.map(e=>e[top]));
      svg.replaceChildren();
      const pts=e=>Array.from({length:N},(_,j)=>`${(j/(N-1)*400).toFixed(1)},${(28-e[field][j+1]/vmax*26).toFixed(1)}`).join(' ');
      for(const e of all)el('polyline',{points:pts(e),class:e.key===key?'now':'other','vector-effect':'non-scaling-stroke'},svg);
      el('line',{x1:x,x2:x,y1:0,y2:30,class:'cursor','vector-effect':'non-scaling-stroke'},svg);
      lines[i].querySelector('b').textContent=`max ${d[top]}`;
    });
    slider.value=t1;
    $('.fr-time output').textContent=t1;
  }

  // Step presets: the only place the scene is reset.
  const presets={
    4:()=>({L:4,key:'raster',keys:['raster'],t:13,probe:1}),
    1:()=>({L:4,key:'raster',keys:['raster'],t:13}),
    2:()=>({L:4,key:'raster',keys:['raster'],t:13}),
    3:()=>({L:16,key:'raster',keys:KEYS,t:analyse(16,'raster').reachAt})
  };
  root.addEventListener('lessonstep',({detail})=>{
    const step=detail?.step;
    if(!presets[step])return;
    Object.assign(state,presets[step](),{step});
    root.dataset.step=step;
    draw();
  });

  slider.addEventListener('input',()=>{state.t=+slider.value;draw();});
  grid.addEventListener('click',e=>{
    const g=e.target.closest('[data-site]');
    if(!g||state.step===4)return;
    state.t=analyse(state.L,state.key).pi[+g.dataset.site];
    draw();
  });
  $('.fr-table').addEventListener('click',e=>{
    const b=e.target.closest('[data-order]');
    if(!b)return;
    state.key=b.dataset.order;
    // Step 3 compares maxima: jump straight to the witness of R(π).
    if(state.step===3)state.t=analyse(state.L,state.key).reachAt;
    draw();
  });
  $('.fr-time').addEventListener('click',e=>{
    const j=e.target.closest('[data-jump]')?.dataset.jump;
    if(!j)return;
    const d=analyse(state.L,state.key);
    state.t=j==='reach'?d.reachAt:d.countAt;
    draw();
  });
  // Scrub along the chain or the plots.
  // Chain cells are bins (floor); plot points sit on t = 1 … N (round).
  const scrub=(node,binned)=>{
    const set=e=>{
      const r=node.getBoundingClientRect(),N=state.L*state.L;
      const f=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width));
      state.t=binned?Math.min(N,Math.floor(f*N)+1):Math.round(f*(N-1))+1;
      draw();
    };
    node.addEventListener('pointerdown',e=>{node.setPointerCapture(e.pointerId);set(e);});
    node.addEventListener('pointermove',e=>{if(node.hasPointerCapture(e.pointerId))set(e);});
  };
  scrub($('.fr-chain'),true);
  lines.forEach(l=>scrub(l.querySelector('svg'),false));

  Object.assign(state,presets[1](),{step:1});
  root.dataset.step=1;
  draw();
  return root;
}
