import {tex} from '../interactive/equations.js';

// Fig. 1: a spin keeps its physical identity, even when its turn changes.
const bonds=[[1,2],[2,3],[3,4],[4,1]];
const natural=[1,2,3,4],folded=[1,4,2,3];
const square=[[132,52],[318,52],[318,220],[132,220]];
const at=i=>51+116*i;
const clamp=x=>Math.min(1,Math.max(0,x));
const mix=(a,b,u)=>a+(b-a)*u;
const id=i=>'₀₁₂₃₄'[i];
function layout(order,closed=false,induced=false){
  const rank=natural.map(v=>order.indexOf(v));
  const points=closed?square:rank.map(i=>[at(i),159]);
  const gaps=bonds.map(([a,b])=>Math.abs(rank[a-1]-rank[b-1]));
  const R=Math.max(...gaps),now=induced?3:order[3];
  const required=induced?[1,2]:order.filter(v=>Math.abs(v-now)%2===1);
  return {order,rank,closed,induced,points,gaps,R,now,required};
}
const scenes=[layout(natural,true,true),layout(natural,true),layout(natural),layout(folded)];

export function unroll(t){
  const box=document.createElement('div');box.className='instrument unroll';
  box.innerHTML=`<div class="labline"><strong></strong><span></span></div>
    <div class="controls un-presets"><button data-shape="ring">${t('Ring','고리로 접기')}</button><button data-shape="line">${t('Unroll','펼치기')}</button><button data-shape="fold">1 → 4 → 2 → 3</button></div>
    <svg viewBox="0 0 450 284" role="group">
      <g class="un-window"><rect x="125" y="114" width="200" height="106" rx="13" fill="#d5e5f6"/><path d="M125 225 v10 H325 v-10"/><text x="225" y="263">r = 2</text></g>
      ${bonds.map(()=>'<path class="un-bond"/>').join('')}
      <path class="un-induced" d="M132 52 L318 220"/><text class="un-k" x="245" y="115">K′</text>
      ${natural.map(v=>`<g class="un-site" role="button" tabindex="0" data-site="${v}"><circle r="31"/><circle class="un-now" r="25"/><text y="9">σ${id(v)}</text><image class="un-rank" x="-43" width="86" height="22"/></g>`).join('')}
    </svg>
    <div class="un-key"></div><div class="un-result" aria-live="polite"></div>
    <div class="controls"><button class="un-play" type="button"></button><input type="range" min="0" max="1000" value="0" aria-label="${t('Animation position','애니메이션 위치')}"></div>`;
  const q=s=>box.querySelector(s),svg=q('svg'),nodes=[...svg.querySelectorAll('.un-site')],edges=[...svg.querySelectorAll('.un-bond')];
  const slider=q('input'),play=q('.un-play'),windowBand=q('.un-window');
  const ranks=nodes.map(g=>g.querySelector('.un-rank'));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let from,to,frame=0,progress=0,drag=null,selected=null,step=1;
  function label(){play.textContent=frame?t('Pause','일시정지'):progress>0&&progress<1?t('Continue','이어서 보기'):t('Replay','다시 재생');}
  function stop(){cancelAnimationFrame(frame);frame=0;label();}
  function explain(manual){
    const {order,now,required,closed,R}=to;
    const seq=order.join(' → '),same=order.join('')==='1234',fold=order.join('')==='1423';
    const panel=closed?1:same?2:fold?3:0;
    if(manual&&!closed&&panel)step=panel;
    q('strong').textContent=panel?['','Fig. 1(a) → (b)','Fig. 1(b)','Fig. 1(c)'][panel]:t('Your order','내 생성 순서');
    q('.labline span').textContent=seq;
    q('.un-key').textContent=closed?t('Pull a spin sideways to unroll the ring.','스핀 하나를 옆으로 끌어 고리를 펼쳐 보세요.'):t('Drag a spin to a new turn, or tap two spins.','스핀을 원하는 순번으로 끌거나 두 스핀을 차례로 누르세요.');
    q('[data-shape=ring]').setAttribute('aria-pressed',closed);
    q('[data-shape=line]').textContent=closed?t('Unroll','펼치기'):'1 → 2 → 3 → 4';
    q('[data-shape=line]').setAttribute('aria-pressed',!closed&&same);
    q('[data-shape=fold]').setAttribute('aria-pressed',!closed&&fold);
    const missed=required.includes(order[0]);
    const text=closed?t(`Spin ${now} needs the two blue spins, ${required.join(' and ')}.`,`이중 원 ${now}번에는 파란색 ${required.join('번과 ')}번이 필요합니다.`):missed?t(`Spin ${now} needs ${order[0]}, outside the band.`,`현재 ${now}번에 필요한 ${order[0]}번이 띠 밖에 있습니다.`):t(`Both neighbors of spin ${now} are inside the band.`,`현재 ${now}번의 두 이웃은 모두 띠 안에 있습니다.`);
    const result=closed&&!manual?'p(σ₁, σ₂, σ₃) p(σ₄ | σ₁, σ₂, σ₃)':`r = 2 ${R===2?'=':'<'} R(π) = ${R}`;
    const definition=!closed||manual?tex('span'):'';
    const value=closed&&!manual?'restore':R===2?'enough':'short';
    q('.un-result').innerHTML=definition+tex(value)+text;
    svg.setAttribute('aria-label',`${seq}. ${result}. ${text}`);
    nodes.forEach((g,i)=>{
      const turn=to.rank[i]+1;
      g.setAttribute('aria-label',t(`Spin ${i+1}, turn ${turn}. Enter to select, arrows to move.`,`스핀 ${i+1}, 순번 ${turn}. 엔터로 선택하고 방향키로 옮깁니다.`));
      g.setAttribute('aria-pressed',selected===i+1);
    });
    if(manual)box.dispatchEvent(new CustomEvent('orderexplore',{bubbles:true,detail:{seq,R,closed,panel:same||fold?panel:0}}));
  }
  function draw(p,pointer=null){
    progress=p;slider.value=Math.round(p*1000);
    const u=p*p*(3-2*p),scene=u<.5?from:to;
    const positions=to.points.map(([x,y],i)=>{
      const [a,b]=from.points[i];
      if(pointer&&drag.site===i+1)return [pointer,124];
      const lift=from.closed!==to.closed?(i===3?36:0):x<a?82:x>a?-38:0;
      return [mix(a,x,u),mix(b,y,u)+lift*Math.sin(Math.PI*u)];
    });
    const band=mix(+!from.closed,+!to.closed,u);
    windowBand.style.opacity=band;
    q('.un-induced').style.opacity=q('.un-k').style.opacity=from.induced?1-u:0;
    edges.forEach((edge,i)=>{
      const [a,b]=bonds[i], [x,y]=positions[a-1], [xx,yy]=positions[b-1];
      const height=mix(from.closed?0:from.gaps[i],to.closed?0:to.gaps[i],u);
      edge.setAttribute('d',`M${x} ${y} Q${(x+xx)/2} ${Math.max(-110,(y+yy)/2-height*88)} ${xx} ${yy}`);
      edge.style.opacity=from.induced&&i>=2?.15+.85*u:1;
      edge.classList.toggle('longest',!scene.closed&&scene.gaps[i]===scene.R);
    });
    nodes.forEach((g,i)=>{
      g.setAttribute('transform',`translate(${positions[i].join(' ')})`);
      g.classList.toggle('current',i+1===scene.now);
      g.classList.toggle('required',scene.required.includes(i+1));
      g.style.opacity=from.induced&&i===3?.25+.75*u:1;
      const rank=scene.rank[i]+1;
      if(ranks[i].dataset.turn!==String(rank)){
        ranks[i].dataset.turn=rank;
        ranks[i].setAttribute('href',`/${document.body.dataset.experience}/equations/rank-${i+1}-${rank}.svg`);
      }
      ranks[i].setAttribute('y',scene.closed?'-53':'36');
      ranks[i].style.opacity=from===to||from.induced?1:Math.abs(1-2*u);
    });
  }
  function run(duration=2800){
    stop();if(progress===1)draw(0);
    const start=performance.now()-progress*duration;
    function tick(time){
      draw(clamp((time-start)/duration));
      frame=progress===1?0:requestAnimationFrame(tick);
      if(!frame)label();
    }
    frame=requestAnimationFrame(tick);label();
  }
  function change(target){
    stop();selected=null;from=to;to=target;explain(true);
    if(reduced.matches)draw(1);else{draw(0);run(1050);}
  }
  function insert(order,site,index){
    const result=order.filter(v=>v!==site);
    result.splice(index,0,site);return result;
  }
  function pick(site){
    if(to.closed){change(layout(to.order));return;}
    if(selected&&selected!==site){change(layout(insert(to.order,selected,to.rank[site-1])));return;}
    selected=selected===site?null:site;
    nodes.forEach((g,i)=>g.setAttribute('aria-pressed',selected===i+1));
  }
  const localX=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x;
  svg.addEventListener('pointerdown',e=>{
    const g=e.target.closest('.un-site');if(!g||!e.isPrimary||e.button!==0)return;
    stop();draw(1);
    drag={id:e.pointerId,site:+g.dataset.site,start:localX(e),base:to,moved:false};
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const x=localX(e),delta=Math.abs(x-drag.start);
    if(!drag.moved&&delta<7)return;
    if(!drag.moved){
      drag.moved=true;selected=null;from=drag.base;
      if(from.closed)to=layout(from.order);
      explain(true);
    }
    if(from.closed){
      draw(clamp(delta/145));
    }else{
      const index=Math.max(0,Math.min(3,Math.round((x-at(0))/116)));
      if(to.rank[drag.site-1]!==index){to=layout(insert(from.order,drag.site,index));explain(true);}
      draw(1,Math.max(32,Math.min(418,x)));
    }
  });
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    const {site,moved,base}=drag;drag=null;
    if(e.type==='pointercancel'){to=base;draw(1);explain(true);}
    else if(!moved)pick(site);
    else if(base.closed){explain(true);if(!reduced.matches&&progress<1)run(780);else draw(1);}
    else{draw(1);explain(true);}
    label();
  }
  svg.addEventListener('pointerup',release);svg.addEventListener('pointercancel',release);
  nodes.forEach((g,i)=>g.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Enter',' '].includes(e.key))return;
    e.preventDefault();
    if(e.key==='Enter'||e.key===' ')pick(i+1);
    else{
      const index=Math.max(0,Math.min(3,to.rank[i]+(e.key==='ArrowLeft'?-1:1)));
      change(layout(insert(to.order,i+1,index)));
    }
  }));
  q('[data-shape=ring]').onclick=()=>change(layout(to.order,true));
  q('[data-shape=line]').onclick=()=>change(to.closed?layout(to.order):scenes[2]);
  q('[data-shape=fold]').onclick=()=>change(scenes[3]);
  play.onclick=()=>frame?stop():run();
  slider.oninput=()=>{draw(+slider.value/1000);stop();};
  box.addEventListener('lessonleave',()=>{stop();drag=null;});
  box.addEventListener('lessonstep',({detail})=>{
    step=detail.step;stop();selected=null;from=scenes[step-1];to=scenes[step];
    explain(false);draw(reduced.matches?1:0);label();if(!reduced.matches)run();
  });
  return box;
}
