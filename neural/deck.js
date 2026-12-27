import {guide} from './guide.js';
import {displayEquation} from './math.js';
import {panels} from './pages.js';
import {paperReader} from './paper.js';
import {reader} from '../interactive/reader.js';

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
  const source=paperReader(ko);
  const answer=savedAnswer();
  const solvedKey='neural-sampler:v1:solved';
  let solved=false;
  try {solved=sessionStorage.getItem(solvedKey)==='7';} catch { /* Per-tab storage may be disabled. */ }
  const {cover,show,localTemperature}=panels(ko,(_,choice)=>remember(choice,false));
  function remember(value,revealed){
    answer.choice=value;answer.revealed=revealed;
    try {sessionStorage.setItem(answerKey,`${value}:${Number(revealed)}`);}catch { /* memory only */ }
  }
  let main,steps,routes,current,root,tell,transportTo;
  reader({
    ko,cover,source,
    chapters:guide(ko),
    equation:displayEquation,
    render:(content,view)=>show(content,view,answer.choice),
    detail(s,view){
      const detail={step:view==='temperature'?3:s.step};
      if(s.path==='magnet/4')detail.temperature=localTemperature();
      return detail;
    },
    // A deep link cannot reveal the quiz to someone who has not reached the answer.
    redirect:(target,s)=>s.path.startsWith('xray/')&&s.step>1&&!answer.revealed?routes.get('xray/1'):target,
    narrate:s=>solved&&s.path==='shell/1'?[t('Can we generalize your seven slots?','찾아낸 7칸을 일반화할 수 있을까요?'),
      t('You reached seven on the 4 × 4 torus. Let’s construct an order that works for larger squares too. Start in row order and move the seams until the four neighbors surround site 1.','4 × 4에서 이미 7칸을 찾았습니다. 더 큰 정사각 격자에도 통하는 구성법을 만들어 봅시다. 가로 순서에서 경계를 옮겨 1번의 네 이웃을 모읍니다.')]:null,
    onMove:(delta,s)=>{if(delta>0&&s.view==='comparison')remember(answer.choice,true);},
    alias(path){
      const [key,number]=path.split('/');
      const target=(key==='volume'?'cube':key)+'/'+number;
      return target==='puzzle/1'?'unfold/3':target;
    },
    swipeIgnore:'.xr-svg,.frontier svg,.unroll svg',
    setup(api){
      ({main,steps,routes,current,root,tell}=api);transportTo=api.transport;
      listen();
    },
  });

  function mapCue(){
    if(current().view!=='map')return;
    const model=root().dataset.model;
    const n=model==='at'?4:current().step===5?5:3;
    const s=steps[routes.get('xray/'+n)];tell(s.title,s.copy,s.path);source.show(s.cues);
  }
  function cubeCue(){
    if(current().view!=='cube')return;
    const {order,side}=root().dataset;
    const raster=order==='raster';
    const s=current().chapter.steps[raster?0:1];
    if(+side===12)tell(s.title,s.copy,s.path);
    else tell(s.title,t(`Side ${side}. Switch orders to compare the minimum windows for this same cube.`, `한 변이 ${side}칸입니다. 같은 정육면체에서 순서를 바꿔 최소 기억 범위를 비교하세요.`),s.path);
    source.show(raster?['volume','oldest']:+side===12?['numbers','area','oldest']:['area','oldest']);
  }
  function shellCue(){
    if(current().view!=='shell')return;
    const n=+root().dataset.scene;
    source.show([['periodic','span'],['span','periodic'],['group','outward'],['outward','sort'],['folding','right'],['right','folding'],['optimal','fold','folding']][n]);
  }
  function puzzleCue(){
    if(current().view!=='puzzle')return;
    const activeRoot=root();
    const periodic=activeRoot.querySelector('input[type=checkbox]').checked;
    const mode=activeRoot.querySelector('[data-mode][aria-pressed=true]').dataset.mode;
    const L=+activeRoot.querySelector('select').value;
    const R=activeRoot.querySelector('.score strong').textContent;
    const key=mode==='raster'?(periodic?'periodic':'open'):mode==='fold'&&periodic?'fold':'order';
    const step=current().step;
    if(step===5||step===8)return;
    if(step===6){
      source.show([mode==='row'?'row':key]);
      const explanation={
        raster:t('The top and bottom rows meet across the seam. Turns 1 and 13 are neighbors, twelve turns apart. What if we reverse every other row?', '첫 행과 마지막 행은 경계에서 만납니다. 이웃인 1번과 13번은 12칸 차이입니다. 한 줄씩 방향을 바꾸면 어떨까요?'),
        snake:t('The snake avoids jumping between rows. But it ends directly across the seam from its start. Turns 1 and 16 are neighbors, so the gap grows to 15. Try folding the rows.', '뱀 순서는 다음 줄로 자연스럽게 이어집니다. 하지만 출발점과 도착점이 경계 너머에서 만납니다. 1번과 16번이 이웃이라 오히려 15칸이 필요합니다. 행을 접으면 어떨까요?')
      };
      tell(current().title,explanation[mode]||current().copy);
      return;
    }
    if(step===3||step===7){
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
  function reachCue(){
    if(current().view!=='unfold')return;
    const activeRoot=root();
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
  function listen(){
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
    main.addEventListener('input',e=>{if(e.target.dataset.key)reachCue();});
    main.addEventListener('click',e=>{
      if(current().view!=='unfold')return;
      if(e.target.closest('[data-flat]'))source.show(['span','reach']);
      if(e.target.closest('[data-reset],[data-restart],[data-play],[data-step]')){
        tell(t('Follow the gold tile','금색 칸을 따라가세요'),t('Count back from the turn immediately before the gold tile. The current spin is excluded.','금색 칸은 빼고 바로 직전부터 거꾸로 셉니다. 청록색이 기억 범위입니다.'));
        source.show(['reach','span']);
      }
    });
  }
}
