import {guide} from './guide.js';
import {displayEquation} from './math.js';
import {panels,element,fit} from './pages.js';
import {paperReader} from './paper.js';

const answerKey='neural-sampler:v1:prediction';
function savedAnswer(){
  try {
    const stored=sessionStorage.getItem(answerKey);
    if(stored!==null&&/^(?:-1|[0-4]):[01]$/.test(stored)){
      const [choice,revealed]=stored.split(':');
      return {choice:Number(choice),revealed:revealed==='1'};
    }
  } catch { /* Per-tab storage can be disabled. The in-memory answer still works. */ }
  return {choice:-1,revealed:false};
}

export function present(ko){
  const t=(en,kr)=>ko?kr:en;
  const chapters=guide(ko),steps=chapters.flatMap(group=>group.steps);
  const routes=new Map(steps.map((s,i)=>[s.path,i]));
  const source=paperReader(ko);
  const link=document.querySelector('.lang'),other=link.href;
  const main=document.querySelector('main');main.tabIndex=-1;
  let index=-1,activeRoot=null;
  const answer=savedAnswer();
  const solvedKey='neural-sampler:v1:solved';
  let solved=false;
  try {solved=sessionStorage.getItem(solvedKey)==='7';} catch { /* Per-tab storage may be disabled. */ }
  const {cover,show,localTemperature}=panels(ko,(_,choice)=>remember(choice,false));
  const current=()=>steps[index];
  function remember(value,revealed){
    answer.choice=value;answer.revealed=revealed;
    try {sessionStorage.setItem(answerKey,`${value}:${Number(revealed)}`);}catch { /* memory only */ }
  }
  const full=element('button','full');
  if(document.fullscreenEnabled){
    document.querySelector('nav').append(full);
    const label=()=>{full.textContent=document.fullscreenElement?t('Exit ⤢','종료 ⤢'):t('Full screen ⤢','전체 화면 ⤢');};
    label();document.addEventListener('fullscreenchange',label);
    full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{full.hidden=true;}};
  }
  const lesson=element('section','lesson');
  const fixed=element('div','fixed-board'),board=element('div','board-copy');
  const label=element('div','eyebrow'),title=element('h2','step-heading'),copy=element('p','step-copy');
  board.append(label,title,copy);fixed.append(board);
  const rail=element('div','subdeck'),pane=element('div','sub-viewport'),content=element('div','sub-content');
  pane.append(content);rail.append(pane);
  lesson.append(cover,fixed,rail);main.replaceChildren(lesson);
  const fitCover=fit(cover,cover.querySelector('.cover-inner'));
  const fitBoard=fit(fixed,board),fitLab=fit(pane,content);
  const transport=element('div','transport');
  const back=element('button','back',t('← Back','← 이전'));
  const forward=element('button','forward');
  const track=element('div','tracks'),counter=element('span','counter');
  counter.setAttribute('aria-live','polite');
  const progress=element('div','progress-stack');
  progress.append(counter,track);
  for(const [number,chapter] of chapters.entries()){
    const b=element('button','');b.dataset.index=number;
    b.title=`${number+1}. ${chapter.name}`;b.setAttribute('aria-label',b.title);
    b.onclick=()=>go(steps.indexOf(chapter.steps[0]));track.append(b);
  }
  transport.append(back,progress,forward);document.body.append(transport);
  const mobileBar=element('div','mobile-board');
  const mobileTitle=element('strong',''),mobileText=element('span','');
  mobileBar.append(mobileTitle,source.bar,mobileText);main.prepend(mobileBar);
  const phone=matchMedia('(max-width:860px) and (orientation:portrait)');
  const equation=element('div','lecture-equation');
  function fitScene(){fitCover();fitBoard();fitLab();}
  function placeEquation(){
    (phone.matches?mobileText:copy).before(equation);
    fitScene();
  }
  phone.addEventListener('change',placeEquation);
  placeEquation();
  function tell(heading,description,path=current().path){
    displayEquation(equation,path);
    title.textContent=heading;copy.textContent=description;
    mobileTitle.textContent=heading;mobileText.textContent=description;
  }
  function leave(){
    activeRoot?.dispatchEvent(new Event('lessonleave'));
    activeRoot=null;
  }
  function renderLab(id){
    const s=current();
    activeRoot=show(content,id,answer.choice);
    lesson.dataset.view=id;
    if(activeRoot){
      const step=id==='temperature'?3:s.step;
      const detail={step};
      if(s.path==='magnet/4')detail.temperature=localTemperature();
      activeRoot.dispatchEvent(new CustomEvent('lessonstep',{detail}));
    }
    fitScene();
  }
  function transportTo(target,replace=false){
    index=target;
    const s=current(),{chapter,position}=s;
    lesson.dataset.slide=s.path.split('/')[0];
    label.textContent=`${chapter.name}  ·  ${position} / ${chapter.steps.length}`;
    for(const [i,b] of [...track.children].entries())b.setAttribute('aria-current',chapters[i]===chapter?'step':'false');
    counter.textContent=`${chapter.name} ${position}/${chapter.steps.length} · ${t('Total','전체')} ${index+1}/${steps.length}`;
    back.disabled=index===0;
    const next=steps[(index+1)%steps.length];
    forward.textContent=`${next.action} ${index===steps.length-1?'↺':'→'}`;
    const hash='#'+s.path;
    if(replace)history.replaceState(history.state,'',hash);
    else if(location.hash!==hash)history.pushState({from:location.hash},'',hash);
    link.href=other+hash;
  }
  function go(target,replace=false){
    if(target<0||target>=steps.length)return;
    let s=steps[target];
    // A deep link cannot reveal the quiz to someone who has not reached the answer.
    if(s.path.startsWith('xray/')&&s.step>1&&!answer.revealed){target=routes.get('xray/1');s=steps[target];}
    leave();transportTo(target,replace);
    const {view,cues}=s;
    const opening=view==='cover';
    cover.hidden=!opening;fixed.hidden=rail.hidden=opening;
    (opening?cover.querySelector('.hero'):board).append(source.panel);
    if(solved&&s.path==='shell/1'){
      tell(t('Can we generalize your seven slots?','찾아낸 7칸을 일반화할 수 있을까요?'),
        t('You reached seven on the 4 × 4 torus. Let’s construct an order that works for larger squares too. Start in row order and move the seams until the four neighbors surround site 1.','4 × 4에서 이미 7칸을 찾았습니다. 더 큰 정사각 격자에도 통하는 구성법을 만들어 봅시다. 가로 순서에서 경계를 옮겨 1번의 네 이웃을 모읍니다.'));
    }else tell(s.title,s.copy);
    source.show(cues);
    mobileBar.hidden=opening;
    if(opening){content.replaceChildren();fitCover();}
    else renderLab(view);
    if(!phone.matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      board.animate([{opacity:.25,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:260});
    }
    main.focus({preventScroll:true});
  }
  function move(delta){
    if(document.querySelector('dialog[open]'))return;
    if(delta>0&&current().view==='comparison')remember(answer.choice,true);
    const next=index+delta;
    if(delta<0&&next>=0&&history.state?.from==='#'+steps[next].path)history.back();
    else go(next===steps.length?0:next);
  }
  back.onclick=()=>move(-1);forward.onclick=()=>move(1);
  cover.querySelector('.start').onclick=e=>{e.preventDefault();move(1);};

  function mapCue(){
    if(current().view!=='map')return;
    const model=activeRoot.dataset.model;
    const n=model==='at'?4:current().step===5?5:3;
    const s=steps[routes.get('xray/'+n)];tell(s.title,s.copy,s.path);source.show(s.cues);
  }
  function cubeCue(){
    if(current().view!=='cube')return;
    const {order,side}=activeRoot.dataset;
    const raster=order==='raster';
    const s=current().chapter.steps[raster?0:1];
    if(+side===12)tell(s.title,s.copy,s.path);
    else tell(s.title,t(`Side ${side}. Switch orders to compare the minimum windows for this same cube.`, `한 변이 ${side}칸입니다. 같은 정육면체에서 순서를 바꿔 최소 기억 범위를 비교하세요.`),s.path);
    source.show(raster?['volume','oldest']:+side===12?['numbers','area','oldest']:['area','oldest']);
  }
  function shellCue(){
    if(current().view!=='shell')return;
    const n=+activeRoot.dataset.scene;
    source.show([['periodic','span'],['span','periodic'],['group','outward'],['outward','sort'],['folding','right'],['right','folding'],['optimal','fold','folding']][n]);
  }
  function puzzleCue(){
    if(current().view!=='puzzle')return;
    const periodic=activeRoot.querySelector('input[type=checkbox]').checked;
    const mode=activeRoot.querySelector('[data-mode][aria-pressed=true]').dataset.mode;
    const L=+activeRoot.querySelector('select').value;
    const R=activeRoot.querySelector('.score strong').textContent;
    const key=mode==='raster'?(periodic?'periodic':'open'):mode==='fold'&&periodic?'fold':'order';
    const step=current().step;
    if(step===5)return;
    if(step===3){
      source.show(['order']);
      if(+R===7){
        solved=true;
        try {sessionStorage.setItem(solvedKey,'7');} catch { /* Keep the in-memory result. */ }
        tell(t('You found an optimal order','최적 순서를 찾았습니다'),t('No order needs fewer than seven slots on this grid. Can we find a systematic rule that works for larger squares too?','이 격자에서 7칸보다 짧게 만드는 순서는 없습니다. 더 큰 정사각 격자에도 통하는 규칙을 찾을 수 있을까요?'));
      }else tell(current().title,current().copy);
      return;
    }
    source.show(step===4&&key==='fold'?current().cues:[key]);
    if(!(L===4&&key===['','open','periodic','','fold'][step])){
      tell(t('Your order','내가 정한 순서'),t(`The largest gap on this ${L} × ${L} grid is now ${R}.`, `이 ${L} × ${L} 격자에서 가장 큰 순번 차이는 지금 ${R}칸입니다.`),periodic?current().path:'');
    }else tell(current().title,current().copy);
  }
  main.addEventListener('shelloutward',()=>{if(current().view==='shell')source.select('outward');});
  main.addEventListener('orderexplore',e=>{
    const {seq,R,closed,panel}=e.detail;
    if(panel&&!closed){
      // A manual fold has already shown this panel. Next continues from it.
      transportTo(routes.get('span/'+panel));
      const s=current();
      tell(s.title,s.copy);source.show(s.cues);
    }else{
      tell(closed?t('Back to the ring','같은 고리로 돌아오면'):t('Your order','내가 만든 순서'),
        t(`Order ${seq} gives R(π) = ${R}. The four physical bonds stay fixed. Move a spin to another turn and check whether both neighbors of the last spin fit in the two preceding slots.`,
          `생성 순서 ${seq}에서 R(π) = ${R}입니다. 물리적 결합 네 개는 그대로입니다. 순번을 바꿔 마지막 스핀의 두 이웃이 직전 두 칸에 들어오는지 확인해 보세요.`));
      source.show(['span','order']);
    }
  });
  main.addEventListener('puzzlechange',puzzleCue);
  main.addEventListener('shellchange',shellCue);
  main.addEventListener('modelchange',mapCue);
  main.addEventListener('cubechange',cubeCue);
  main.addEventListener('racechange',e=>{
    const n=+e.target.dataset.size;
    source.show(current().cues,n===128?'cost':'speed');
    if(n===128){tell(current().title,current().copy);return;}
    tell(t(`Race on a ${n} × ${n} grid`,`${n} × ${n} 격자에서 겨루기`),
      t(`Rows need ${(n*(n-1)).toLocaleString('en-US')} slots, folded shells need ${2*n-1}. Change the grid size to see how the gap grows.`,`한 줄씩 읽으면 ${(n*(n-1)).toLocaleString('en-US')}칸, 껍질을 접으면 ${2*n-1}칸이 필요합니다. 격자를 키워 차이가 어떻게 벌어지는지 보세요.`));
  });
  function reachCue(){
    if(current().view!=='unfold')return;
    const r=+activeRoot.querySelector('[data-key=r]').value;
    const turn=+activeRoot.querySelector('[data-key=step]').value;
    if(turn===7&&r===(current().step===3?4:3)){
      tell(current().title,current().copy);
      source.show(current().cues);
      return;
    }
    tell(t('Your window','내가 정한 기억 범위'),t(`Turn ${turn}, r = ${r}. The longest bond on the entire grid still spans four turns.`,`${turn}번을 정할 때 r = ${r}입니다. 격자 전체에서 가장 긴 결합은 여전히 네 칸입니다.`));
    source.show(r<4?['short','reach']:['enough','law']);
  }
  main.addEventListener('input',e=>{if(e.target.dataset.key)reachCue();});
  main.addEventListener('click',e=>{
    if(current().view!=='unfold')return;
    if(e.target.closest('[data-flat]'))source.show(['span','reach']);
    if(e.target.closest('[data-reset],[data-restart],[data-play],[data-step]')){
      tell(t('Follow the gold tile','금색 칸을 따라가세요'),t('Count back from the turn immediately before the gold tile. The current spin is excluded.','금색 칸은 빼고 바로 직전부터 거꾸로 셉니다. 청록색이 기억 범위입니다.'));
      source.show(['reach','span']);
    }
  });
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.target.closest('input,select,textarea,canvas,svg[tabindex],[contenteditable=true]'))return;
    if(e.key===' '&&e.target.closest('button,a'))return;
    if(['ArrowRight','ArrowDown','PageDown',' ','ArrowLeft','ArrowUp','PageUp','Home','End'].includes(e.key)){
      e.preventDefault();if(e.repeat)return;
      if(e.key==='Home')go(0);
      else if(e.key==='End')go(steps.length-1);
      else move(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)?-1:1);
    }
  });
  let origin;
  main.addEventListener('touchstart',e=>{
    origin=e.touches.length===1&&!e.target.closest('canvas,input,button,select,.xr-svg,.frontier svg,.unroll svg,a')?e.touches[0]:null;
  },{passive:true});
  main.addEventListener('touchcancel',()=>origin=null);
  main.addEventListener('touchend',e=>{
    if(!origin)return;
    const dx=origin.clientX-e.changedTouches[0].clientX,dy=origin.clientY-e.changedTouches[0].clientY;origin=null;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)move(Math.sign(dx));
  });
  function fromHash(){
    const [key,number='1']=location.hash.slice(1).split('/');
    const path=(key==='volume'?'cube':key)+'/'+number;
    const target=path==='puzzle/1'?'unfold/3':path;
    go(routes.get(target)??routes.get(key+'/1')??0,true);
  }
  document.documentElement.classList.add('presenting');
  addEventListener('hashchange',fromHash);fromHash();
}
