import {geometry, sequence} from './order.js';

// Keep the physical site IDs unchanged when sliding the seams. Only ranks change.
const L=4;
const offset=x=>x>L/2 ? x-L : x;
const row=v=>offset(Math.floor(v/L)), col=v=>offset(v%L);
const distance=v=>Math.abs(row(v))+Math.abs(col(v));
const raster=sequence(L,'raster');
const grouped=raster.slice().sort((a,b)=>distance(a)-distance(b));
const folded=sequence(L,'fold');
const rows=geometry(L,true,raster), shells=geometry(L,true,grouped), fold=geometry(L,true,folded);
const longest=g=>g.edges.find(e=>e.span===g.R);
const difference=(g,{v,w})=>`${Math.max(g.rank[v],g.rank[w])+1} − ${Math.min(g.rank[v],g.rank[w])+1} = ${Math.abs(g.rank[v]-g.rank[w])}`;
const shellsByDistance=Array.from({length:distance(folded.at(-1))+1},(_,d)=>folded.filter(v=>distance(v)===d));

export default function mount(root,ko) {
  const t=(en,kr)=>ko?kr:en;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const scenes=[t('Find the seam','이웃 찾기'),t('Slide','경계 옮기기'),t('Distance','거리 세기'),t('Shells','거리순'),t('Fold','접기'),t('Compare','비교하기'),t('Return','원래 격자')];
  const names=[t('Rows','가로'),t('By distance','거리별'),t('Folded shell','접힌 껍질')];
  root.innerHTML=`<div class="shell-visual instrument">
    <div class="labline"><strong></strong><span></span></div>
    <svg viewBox="0 0 320 320" class="stage" role="img">
      <defs><clipPath id="shell-crop"><rect width="320" height="320"/></clipPath></defs>
      <g clip-path="url(#shell-crop)"><g class="shell-sheet"></g></g>
      <g class="fold-guide" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round">
        <path d="M120 2V24 M120 56V104 M120 136V184 M120 216V264 M120 296V318" stroke-dasharray="3 6" opacity=".52"/>
        <g class="swing"><path d="M200 21 Q120 45 40 21 M52 18 L40 21 L47 32"/></g>
      </g>
    </svg>
    <div class="shell-math"></div>
    <div class="shell-stats" aria-label="${t('Minimum window','최소 기억 범위')}">${names.map((label,i)=>`<div>${label}<b>R = ${[rows,shells,fold][i].R}</b></div>`).join('')}</div>
    <div class="controls"><button data-prev-turn hidden></button><button data-run></button><button data-next-turn hidden></button></div></div>`;
  const $=s=>root.querySelector(s), sheet=$('.shell-sheet'), run=$('[data-run]');
  const prev=$('[data-prev-turn]'), next=$('[data-next-turn]'), arrow=$('.swing');
  const cells=[];
  // Extra copies enter on the opposite edge during a one-cell torus translation.
  for(let y=-1;y<L;y++) for(let x=-1;x<L;x++) {
    const v=((y+L)%L)*L+(x+L)%L;
    const g=document.createElementNS('http://www.w3.org/2000/svg','g');
    g.setAttribute('transform',`translate(${80*x+40} ${80*y+40})`);
    g.innerHTML='<rect x="-37" y="-37" width="74" height="74" rx="10"/><text y="8" text-anchor="middle"></text><circle r="25"/>';
    sheet.append(g);
    cells.push({v,g,label:g.querySelector('text')});
  }
  let scene=0, frame=0, timer=null, lesson=0, emitted=-1;
  const stop=()=>{clearTimeout(timer); timer=null;};
  const lastFrame=i=>i===2?shellsByDistance.length-1:i===4?folded.length-1:0;
  function draw(animate=false) {
    const g=scene<2?rows:scene===3?shells:fold;
    const pair=scene<=1?longest(rows):scene===6?longest(fold):longest(shells);
    const centered=scene!==0 && scene!==6;
    sheet.style.transition=animate && !reduced.matches?'transform .9s ease-in-out':'none';
    sheet.style.transform=centered?'translate(80px,80px)':'translate(0,0)';
    const current=folded[frame];
    const d=scene===2?frame:distance(current);
    $('.fold-guide').style.display=scene===4?'':'none';
    const across=scene===4 && frame>0 && distance(folded[frame-1])===d && row(folded[frame-1])===row(current);
    arrow.classList.toggle('show',across);
    if(across)arrow.setAttribute('transform','translate(0 '+(120+80*row(current))+')');
    for(const {v,g:cell,label} of cells) {
      let state='';
      let number=g.rank[v]+1;
      if(scene===2){
        const dist=distance(v);
        state=dist===frame?'active':dist<frame?'past':'waiting';
        number=dist>frame?'':dist;
      } else if(scene===4){
        const k=fold.rank[v];
        state=k===frame?'cursor':distance(v)<d?'past':k<frame?'active':'waiting';
        if(k>frame)number='';
      } else if(v===pair.v || v===pair.w) state='focus';
      else if(scene===1 && distance(v)===1) state='active';
      else if(scene===3 || scene===5) state=distance(v)===2?'past':'';
      cell.setAttribute('class',state);
      label.textContent=number;
    }
    $('.labline strong').textContent=scene===2?t('Steps from start','출발점에서의 거리'):t('Turn number','생성 순번');
    $('.labline span').textContent=scene===2 || scene===4?t(`Shell ${d}`,`거리 ${d}`):scenes[scene];
    const math=$('.shell-math');
    if(scene===2) {
      const count=shellsByDistance[d].length;
      math.textContent=t(`Sites at distance ${d}: ${count}`,`거리 ${d}인 칸: ${count}개`);
    } else if(scene===4){
      const turns=shellsByDistance[d].map(v=>fold.rank[v]<=frame?fold.rank[v]+1:'·');
      math.textContent=turns.join(' → ');
      $('.labline strong').textContent=t('Turn ','생성 순번 ')+(frame+1)+' / '+folded.length;
    }
    else math.textContent=t('Highlighted pair: ','표시한 두 이웃: ')+difference(g,pair);
    $('svg').setAttribute('aria-label',`${scenes[scene]}. ${math.textContent}`);
    if(emitted!==scene) {
      emitted=scene;
      root.dataset.scene=scene;
      root.dispatchEvent(new Event('shellchange',{bubbles:true}));
    }
    root.querySelectorAll('.shell-stats div').forEach((b,i)=>{
      b.classList.toggle('unknown',scene<[0,3,4][i]);
      b.classList.toggle('active',i===(scene<3?0:scene===3?1:2));
      if(i===2)b.querySelector('b').textContent='R = '+(scene===4 && frame<folded.length-1?'?':fold.R);
    });
    prev.hidden=next.hidden=lesson!==4;
    if(lesson===4){
      prev.textContent=index>folded.length?t('← Compare','← 비교'):t('← Step','← 한 칸');
      next.textContent=index===folded.length-1?t('Compare →','비교 →'):index>=folded.length?t('Grid →','격자 →'):t('Step →','한 칸 →');
    }
    prev.disabled=index===0;
    next.disabled=lesson===4 && index===segments[3].length-1;
    run.textContent=lesson!==4||next.disabled?t('Replay','다시 재생'):timer?t('Pause','일시정지'):t('Play','재생');
  }
  // Guided lesson steps. Each entry is [scene, frame, ms to hold before the next entry].
  const frames=(s,ms)=>Array.from({length:lastFrame(s)+1},(_,f)=>[s,f,ms]);
  const segments=[
    [[0,0,1600],[1,0,0]],
    frames(2,800),
    [[3,0,0]],
    [...folded.map((v,i)=>[4,i,i+1<folded.length && distance(v)===distance(folded[i+1])?700:1500]),[5,0,3000],[6,0,0]]
  ];
  let index=0;
  function show(i,playing){
    stop();
    const list=segments[lesson-1];
    const [s,f,ms]=list[i];
    const slide=playing && i>0 && s!==scene;
    index=i;scene=s;frame=f;
    if(playing && i+1<list.length)timer=setTimeout(()=>show(i+1,true),ms);
    draw(slide);
    if(s===2 && f===2)root.dispatchEvent(new Event('shelloutward',{bubbles:true}));
  }
  function start(){
    const last=segments[lesson-1].length-1;
    show(reduced.matches && lesson!==4?last:0,!reduced.matches);
  }
  prev.onclick=()=>show(index-1,false);
  next.onclick=()=>show(index+1,false);
  run.onclick=()=>{
    if(lesson!==4)start();
    else if(timer)pause();
    else show(next.disabled?0:index,true);
  };
  root.addEventListener('lessonstep',e=>{
    const n=e.detail?.step;
    if(!(n>=1 && n<=segments.length)) return;
    lesson=n;
    emitted=-1;
    start();
  });
  root.addEventListener('lessonleave',()=>{stop(); draw();});
  function pause(){if(timer){stop();draw();}}
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause();});
  reduced.addEventListener('change',pause);
  draw();
}
