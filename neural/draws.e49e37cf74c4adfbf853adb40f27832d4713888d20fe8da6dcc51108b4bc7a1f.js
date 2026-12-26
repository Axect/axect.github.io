// Exact illustration on a 9-spin open Ising chain at zero field, coupling K = J/T = 0.7:
// P(s) ∝ exp(K Σ s_i s_{i+1}). Both rows use exact conditionals of this one chain.
// Top: one single-site Gibbs (heat-bath) sweep of an existing chain, P(↑ | neighbours) = σ(2K h).
// Bottom: exact left-to-right draw, P(s_1 = ↑) = 1/2, then P(s_i = s_{i-1}) = σ(2K).
// No training and no learned model anywhere.
const N=9,K=0.7,START=[1,-1,-1,1,-1,1,1,-1,1];
const sigma=x=>1/(1+Math.exp(-x));
const arrow=s=>s>0?'↑':s<0?'↓':'?';
const pct=p=>`${(100*p).toFixed(1)}%`;

export function draws(t){
  const root=document.createElement('div');root.className='instrument draws';
  const row=kind=>`<div class="draws-row" data-row="${kind}" role="img">${Array.from({length:N},(_,i)=>`<span class="draws-cell" data-i="${i}"><b></b><small>${i+1}</small></span>`).join('')}</div>`;
  root.innerHTML=`<div class="labline draws-head"><span>${t('Same chain, two ways to draw','같은 사슬, 두 가지 뽑기')}</span><small class="draws-tag">${t('exact illustration · not a learned model','정확한 예시 · 학습된 모델 아님')}</small></div>
    <p class="draws-chain">${t(`9 spins in a line, open ends, no field, K = ${K}`,`9개 스핀 한 줄, 열린 양 끝, 외부장 없음, K = ${K}`)}</p>
    <section class="draws-lane" data-lane="gibbs">
      <h4>${t('Local update','국소 갱신')} <small>${t('revisit one site of an existing chain','이미 있는 사슬의 한 자리씩 다시 뽑기')}</small></h4>
      ${row('gibbs')}
      <div class="draws-readout" aria-live="polite"></div>
    </section>
    <section class="draws-lane" data-lane="exact">
      <h4>${t('Exact draw','정확한 뽑기')} <small>${t('fill blanks from the left, each spin once','빈칸을 왼쪽부터 한 번씩 채우기')}</small></h4>
      ${row('exact')}
      <div class="draws-readout" aria-live="polite"></div>
    </section>
    <div class="draws-progress" aria-hidden="true"><i></i></div>
    <div class="controls draws-controls"><button data-play aria-pressed="false"></button><button data-step>${t('Step','한 칸')} →</button><button data-replay>${t('Replay','다시')} ↻</button><span class="draws-count"></span></div>
    <p class="draws-verdict" aria-live="polite"></p>
    <p class="caption draws-note">${t('Both rows use exact conditional probabilities of this chain. Starting from this pattern, one sweep need not reach equilibrium; one left-to-right pass is an exact sample.','두 줄 모두 이 사슬의 정확한 조건부 확률을 씁니다. 이 배치에서 한 바퀴 갱신한다고 평형이 보장되지는 않습니다. 왼쪽부터 한 번 채운 결과는 정확한 표본입니다.')}</p>`;
  const q=s=>root.querySelector(s);
  const lanes={gibbs:q('[data-lane=gibbs]'),exact:q('[data-lane=exact]')};
  const cells=k=>lanes[k].querySelectorAll('.draws-cell');
  const playButton=q('[data-play]'),stepButton=q('[data-step]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let gibbs,exact,changed,site,timer=0,active=false;

  function paint(kind,state,current,given){
    cells(kind).forEach((c,i)=>{
      c.dataset.s=state[i];
      c.querySelector('b').textContent=arrow(state[i]);
      c.classList.toggle('current',i===current);
      c.classList.toggle('given',given.includes(i));
      c.classList.toggle('changed',kind==='gibbs'&&changed[i]);
    });
    lanes[kind].querySelector('.draws-row').setAttribute('aria-label',state.map(arrow).join(' '));
  }
  function render(gibbsText,exactText){
    const last=site-1;
    const gGiven=last>=0&&site<=N?[last-1,last+1].filter(j=>j>=0&&j<N):[];
    const eGiven=last>0&&site<=N?[last-1]:[];
    paint('gibbs',gibbs,last,gGiven);
    paint('exact',exact,last,eGiven);
    lanes.gibbs.querySelector('.draws-readout').innerHTML=gibbsText;
    lanes.exact.querySelector('.draws-readout').innerHTML=exactText;
    q('.draws-progress i').style.width=`${100*site/N}%`;
    q('.draws-count').textContent=`${t('site','자리')} ${Math.min(site,N)} / ${N}`;
    stepButton.disabled=site>=N;
    const done=site>=N,flips=changed.filter(Boolean).length;
    root.dataset.done=done;
    q('.draws-verdict').innerHTML=done
      ?t(`<b>One sweep:</b> top changed ${flips} of ${N} spins; its state still depends on where it started. <b>One pass:</b> bottom is a complete exact sample.`,`<b>한 바퀴:</b> 위 줄은 ${N}개 중 ${flips}개가 바뀌었고, 결과는 아직 시작 상태에 따라 달라집니다. <b>한 번 생성:</b> 아래 줄은 완성된 정확한 표본입니다.`)
      :'';
  }
  function reset(){
    gibbs=START.slice();exact=Array(N).fill(0);changed=Array(N).fill(false);site=0;
    render(t('Start: an existing chain. Each step resamples one site from its available neighbors.','시작: 이미 있는 사슬. 한 단계마다 한 자리를 이웃에 맞춰 다시 뽑습니다.'),
      t('Start: all blank. Each step fixes the next spin and never revisits it.','시작: 모두 빈칸. 한 단계마다 다음 스핀을 정하고 다시 고치지 않습니다.'));
  }
  function step(){
    if(site>=N)return stop();
    const i=site;
    // Gibbs at site i with h = sum of present neighbours (open ends have one).
    const h=(i>0?gibbs[i-1]:0)+(i<N-1?gibbs[i+1]:0);
    const pg=sigma(2*K*h),ug=Math.random(),sg=ug<pg?1:-1;
    changed[i]=sg!==gibbs[i];
    const before=gibbs[i];gibbs[i]=sg;
    const nb=[i>0?arrow(gibbs[i-1]):'',i<N-1?arrow(gibbs[i+1]):''].filter(Boolean).join(' ');
    const gText=`${t('site','자리')} ${i+1} · ${t('neighbours','이웃')} ${nb} → P(↑) = <b>${pct(pg)}</b> · ${arrow(before)} → <b>${arrow(sg)}</b> ${changed[i]?`<em>${t('flipped','뒤집힘')}</em>`:t('(kept)','(그대로)')}`;
    // Exact chain rule: first spin is fair, later spins copy the left one with σ(2K).
    let pe,eText;
    if(i===0){
      pe=.5;exact[0]=Math.random()<pe?1:-1;
      eText=`${t('site','자리')} 1 · ${t('no neighbour yet','아직 이웃 없음')} → P(↑) = <b>50.0%</b> → <b>${arrow(exact[0])}</b>`;
    }else{
      pe=sigma(2*K);const copy=Math.random()<pe;exact[i]=copy?exact[i-1]:-exact[i-1];
      eText=`${t('site','자리')} ${i+1} · ${t('left','왼쪽')} ${arrow(exact[i-1])} → P(${t('same','같음')}) = <b>${pct(pe)}</b> → <b>${arrow(exact[i])}</b> ${copy?t('(copied)','(따라감)'):`<em>${t('opposite','반대')}</em>`}`;
    }
    site++;
    render(gText,eText);
    if(site>=N)stop();
  }
  function setPlaying(on){
    playButton.setAttribute('aria-pressed',on);
    playButton.textContent=on?t('Pause','멈춤')+' ❚❚':t('Play','재생')+' ▶';
  }
  function stop(){clearInterval(timer);timer=0;setPlaying(false);}
  function play(){
    if(site>=N)reset();
    stop();setPlaying(true);
    timer=setInterval(step,reduced.matches?1600:1100);
  }
  playButton.onclick=()=>timer?stop():play();
  stepButton.onclick=()=>{stop();step();};
  q('[data-replay]').onclick=()=>{reset();reduced.matches?stop():play();};
  root.addEventListener('lessonstep',()=>{
    if(active)return;
    active=true;reset();
    reduced.matches?stop():play();
  });
  root.addEventListener('lessonleave',()=>{active=false;stop();});
  reduced.addEventListener('change',()=>{if(reduced.matches)stop();});
  reset();setPlaying(false);
  return root;
}
