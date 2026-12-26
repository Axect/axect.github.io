import {tex} from '../interactive/equations.js';

// Site labels stay fixed. Only the permutation from sites to turns changes.
const orders=[[1,2,3,4],[1,4,2,3]];
const bonds=[[1,2],[2,3],[3,4],[4,1]];
const formula=body=>`<div class="chain-eq">${body}</div>`;

export function chain(t){
  const root=document.createElement('div');root.className='instrument chain-demo';
  root.innerHTML=`<div class="controls">${orders.map((order,i)=>`<button data-order="${i}">${order.join(' → ')}</button>`).join('')}</div>
    <div class="chain-fn"></div><svg viewBox="0 0 450 198" role="img"></svg>
    <div class="chain-turns"></div><div class="bond-lengths"></div><div class="chain-read" aria-live="polite"></div>`;
  const q=s=>root.querySelector(s),svg=q('svg');
  const buttons=root.querySelectorAll('button');
  let mode=0,step,turn=3;
  function draw(){
    const order=orders[mode],rank=x=>order.indexOf(x)+1;
    const gap=([x,y])=>Math.abs(rank(x)-rank(y));
    const R=Math.max(...bonds.map(gap));
    const x=i=>48+118*i;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',mode===i));
    const arcs=bonds.map(edge=>{
      const [a,b]=edge.map(v=>rank(v)-1).sort((a,b)=>a-b);
      const longest=step===3&&gap(edge)===R;
      return `<path d="M${x(a)} 125 Q${(x(a)+x(b))/2} ${125-70*gap(edge)} ${x(b)} 125" fill="none" stroke="var(--${longest?'red':'ink'})" stroke-width="${longest?4:2}"/>`;
    }).join('');
    const current=order[turn-1];
    const nodes=order.map((v,i)=>{
      const seen=step!==3&&i<turn-1;
      return `<g transform="translate(${x(i)} 125)"><circle r="31" stroke="var(--ink)" stroke-width="2" fill="${step!==3&&i===turn-1?'var(--marker)':seen?'#bce3d9':'white'}"/><text y="10">σ${'₀₁₂₃₄'[v]}</text><image x="-45" y="42" width="90" height="24" href="/${document.body.dataset.experience}/equations/rank-${v}-${i+1}.svg"/></g>`;
    }).join('');
    svg.innerHTML=arcs+nodes;
    svg.setAttribute('aria-label',`${order.map((v,i)=>`π(${v}) = ${i+1}`).join(', ')}. ${step===3?`R = ${R}`:`t = π(${current}) = ${turn}`}`);
    q('.chain-fn').innerHTML=tex(['','order','product','span'][step]);
    q('.chain-turns').hidden=step===3;
    q('.bond-lengths').hidden=step!==3;
    if(step===3){
      q('.bond-lengths').innerHTML=bonds.map(edge=>{
        const [x,y]=edge.map(rank);
        return `<div class="${gap(edge)===R?'max-span':''}"><b>${edge.join(' ↔ ')}</b><br>|${x} − ${y}| = ${gap(edge)}</div>`;
      }).join('');
      q('.chain-read').innerHTML=tex(mode?'fold-max':'row-max')+t('Red arcs attain the maximum. Switch the order and compare.','빨간 호가 최댓값을 만드는 결합입니다. 순서를 바꿔 비교하세요.');
      return;
    }
    for(const b of q('.chain-turns').children)b.setAttribute('aria-pressed',Number(b.value)===turn);
    const help=step===1?t('Select a turn. Gold marks the current site, teal marks the past.','순번을 골라 보세요. 노란색은 현재 위치, 청록색은 이미 뽑은 위치입니다.'):t('This is the factor at the selected turn. White spins are still unknown.','선택한 순번에 해당하는 인자입니다. 흰색 스핀은 아직 정해지지 않았습니다.');
    const kind=step===1?'map':'factor';
    q('.chain-read').innerHTML=tex(kind+'-'+order.join('')+'-'+turn)+help;
  }
  for(let i=1;i<=4;i++){
    const button=document.createElement('button');button.textContent=`t = ${i}`;button.value=i;
    button.onclick=()=>{turn=i;draw();};q('.chain-turns').append(button);
  }
  buttons.forEach((b,i)=>b.onclick=()=>{mode=i;draw();});
  root.addEventListener('lessonstep',e=>{
    step=e.detail.step;
    draw();
  });
  return root;
}

// ECT* folded-row example. Labels are generation positions, not site IDs.
export function witness(t){
  const root=document.createElement('div');root.className='instrument proof-demo';
  root.innerHTML=`<div class="proof-title"></div><div class="proof-grid"></div><div class="controls"><button></button></div><div class="proof-report" aria-live="polite"></div>`;
  const q=s=>root.querySelector(s),button=q('button');
  let necessary,flipped;
  function draw(){
    const now=necessary?10:14,r=necessary?7:8;
    q('.proof-title').innerHTML=formula(`t = ${now} &nbsp; · &nbsp; r = ${r} &nbsp; · &nbsp; R(π) = 8`);
    q('.proof-grid').innerHTML=[1,2,3,4,9,10,11,12,13,14,15,16,5,6,7,8].map(n=>{
      const state=n===now?'current':n>now?'future':n>=now-r?'inside':necessary&&n===2?'outside':'old';
      return `<span class="${state}">${n}${n===2&&necessary?flipped?' ↓':' ↑':''}</span>`;
    }).join('');
    button.parentElement.hidden=!necessary;
    button.textContent=t('Flip spin 2','2번 스핀 뒤집기');
    q('.proof-report').innerHTML=necessary?
      tex(flipped?'q10-down':'q10-up')+t('The model on the left sees the same inputs. On the right, flipping spin 2 reverses the sign in the exponent of the target bond weight.','왼쪽 모델이 보는 입력은 그대로입니다. 오른쪽은 목표 분포에서 2번과 10번의 결합 가중치입니다. 2번을 뒤집으면 지수의 부호가 바뀝니다.'):
      tex('sufficient')+t('The window covers 6 to 13. A bond from 1 to 5 into the ungenerated region would span at least 14 − 5 = 9.','청록색 범위는 6번부터 13번입니다. 1번부터 5번 중 하나가 14번 이후와 연결되면 길이가 최소 14 − 5 = 9가 됩니다.');
  }
  button.onclick=()=>{flipped=!flipped;draw();};
  root.addEventListener('lessonstep',e=>{necessary=e.detail.step===2;flipped=false;draw();});
  return root;
}
