// Exact two-spin example, J = 1, β = 0.5. Spin 1 is fixed up, spin 2 is free.
// H(s₂) = −J s₁ s₂, so H(↑) = −1 and H(↓) = +1. Nothing here is trained.
export const BETA=0.5;
export const energy=s=>-s;
export const pUp=1/(1+Math.exp(-2*BETA));
export const logZ=Math.log(2*Math.cosh(BETA));
export const meanEnergy=a=>1-2*a;
export const entropy=a=>-(a*Math.log(a)+(1-a)*Math.log(1-a));
export const freeEnergy=a=>BETA*meanEnergy(a)-entropy(a);
export const reverseKL=a=>a*Math.log(a/pUp)+(1-a)*Math.log((1-a)/(1-pUp));

const A_MIN=0.01,A_MAX=0.99;
const W=400,H=196,PAD={l:42,r:12,t:25,b:30};
const Y0=-0.9,Y1=0.6;
const sx=a=>PAD.l+(W-PAD.l-PAD.r)*a;
const sy=y=>PAD.t+(H-PAD.t-PAD.b)*(Y1-y)/(Y1-Y0);
const num=(x,d=3)=>{const r=x.toFixed(d);return Number(r)===0?(0).toFixed(d):x<0?'−'+r.slice(1):r;};
const arrow=s=>s>0?'↑':'↓';
const path=f=>{
  let d='';
  for(let i=0;i<=120;i++){const a=A_MIN+(A_MAX-A_MIN)*i/120;d+=(i?'L':'M')+sx(a).toFixed(1)+' '+sy(f(a)).toFixed(1);}
  return d;
};

export function learning(t){
  const root=document.createElement('div');root.className='instrument learning';
  root.innerHTML=`<div class="lv-head"><b></b><small>J = 1 · β = ${BETA} · s₁ = ↑</small></div>
    <div class="lv-pair" aria-hidden="true"><span class="lv-spin fixed">↑</span><i>J = 1</i><span class="lv-spin free">?</span></div>
    <label class="lv-dial"><span>q<sub>θ</sub>(↑) = a</span><input type="range" min="${A_MIN}" max="${A_MAX}" step="0.001" value="0.5"><output></output></label>
    <section class="lv-sample">
      <div class="lv-scale"><i></i><b hidden></b></div>
      <div class="controls"><button data-draw="1"></button><button data-draw="20"></button></div>
      <table class="lv-table"><tbody>
        <tr><th>s₂</th><td data-k="s"></td><th>q<sub>θ</sub>(s₂)</th><td data-k="q"></td></tr>
        <tr><th>H(s)</th><td data-k="h"></td><th>ln q<sub>θ</sub>(s₂)</th><td data-k="lnq"></td></tr>
        <tr class="lv-cost"><th colspan="3">βH(s) + ln q<sub>θ</sub>(s₂)</th><td data-k="cost"></td></tr>
      </tbody></table>
      <div class="lv-strip" aria-hidden="true"></div>
      <div class="lv-mean" aria-live="polite"></div>
      <p class="lv-note"></p>
    </section>
    <div class="lv-figure"><svg class="lv-plot" viewBox="0 0 ${W} ${H}" role="img"></svg></div>
    <div class="lv-bars"></div>
    <div class="lv-read" aria-live="polite"></div>
    <div class="lv-gapctl controls"><button data-snap></button></div>
    <p class="lv-tag"></p>`;
  const q=s=>root.querySelector(s);
  const slider=q('input'),svg=q('.lv-plot');
  let a=0.5,step=1,last=null,draws=[],total=0,count=0,anim=0;

  function stopAnim(){if(anim){cancelAnimationFrame(anim);anim=0;}}
  function setA(v,fromSlider){
    a=Math.min(A_MAX,Math.max(A_MIN,v));
    if(!fromSlider)slider.value=a;
    draws.length=0;total=count=0;last=null;q('.lv-scale b').hidden=true;
    draw();
  }

  function drawSample(){
    const pair=q('.lv-spin.free');
    pair.textContent=last?arrow(last.s):'?';
    pair.classList.toggle('drawn',!!last);
    const cells={s:'?',q:'?',h:'?',lnq:'?',cost:'?'};
    if(last){
      const qs=last.s>0?a:1-a;
      cells.s=arrow(last.s);cells.q=num(qs);cells.h=num(energy(last.s),0);
      cells.lnq=num(Math.log(qs));cells.cost=num(BETA*energy(last.s)+Math.log(qs));
    }
    root.querySelectorAll('.lv-table td').forEach(td=>td.textContent=cells[td.dataset.k]);
    q('.lv-scale i').style.width=`${100*a}%`;
    q('.lv-strip').innerHTML=draws.map(d=>`<span class="${d.s>0?'up':'down'}">${arrow(d.s)}</span>`).join('');
    const n=count;
    q('.lv-mean').textContent=n?
      t(`${n} draws · mean cost ${num(total/n)}`,`${n}번 추출 · 비용 평균 ${num(total/n)}`):
      t('Draw from q to see the cost of one sample.','q에서 하나를 뽑아 그 표본의 비용을 확인하세요.');
  }

  const lossPath=path(freeEnergy),energyPath=path(x=>BETA*meanEnergy(x)),entropyPath=path(x=>-entropy(x));
  function drawPlot(){
    const ax=a,ay=freeEnergy(a),am=pUp,ym=-logZ;
    const ticksX=[0,0.25,0.5,0.75,1].map(v=>`<line x1="${sx(v)}" x2="${sx(v)}" y1="${sy(Y0)}" y2="${sy(Y0)+4}"/><text x="${sx(v)}" y="${sy(Y0)+16}" text-anchor="middle">${v}</text>`).join('');
    const ticksY=[-0.5,0,0.5].map(v=>`<line x1="${PAD.l-4}" x2="${PAD.l}" y1="${sy(v)}" y2="${sy(v)}"/><text x="${PAD.l-7}" y="${sy(v)+4}" text-anchor="end">${num(v,1)}</text>`).join('');
    const axes=`<g class="lv-axis"><path d="M${PAD.l} ${PAD.t}V${sy(Y0)}H${W-PAD.r}"/>${ticksX}${ticksY}<text x="${W-PAD.r}" y="${H-2}" text-anchor="end">a</text></g>`;
    const legend=(x,cls,label)=>`<text x="${x}" y="15" class="lv-lab ${cls}" text-anchor="middle">${label}</text>`;
    const body=step===2?
      `<path class="lv-energy" d="${energyPath}"/><path class="lv-negS" d="${entropyPath}"/>
        <line class="lv-min" x1="${sx(am)}" x2="${sx(am)}" y1="${sy(ym)}" y2="${sy(Y0)}"/>
        ${legend(215,'energy','β⟨H⟩')}${legend(325,'negS','−S')}`:
      `<line class="lv-floor" x1="${PAD.l}" x2="${W-PAD.r}" y1="${sy(ym)}" y2="${sy(ym)}"/>
        <line class="lv-gap" x1="${sx(ax)}" x2="${sx(ax)}" y1="${sy(ay)}" y2="${sy(ym)}"/>
        ${legend(215,'floor','−ln Z')}${legend(325,'gap','D<tspan baseline-shift="sub" font-size="70%">KL</tspan>')}`;
    const curve=`<path class="lv-curve" d="${lossPath}"/>${legend(100,'curve','L<tspan baseline-shift="sub" font-size="70%">β</tspan>')}`;
    const dot=`<circle class="lv-dot" cx="${sx(ax)}" cy="${sy(ay)}" r="6"/>`+(step===2?`<circle class="lv-best" cx="${sx(am)}" cy="${sy(ym)}" r="4"/>`:'');
    svg.innerHTML=axes+body+curve+dot;
    svg.setAttribute('aria-label',t(
      `Curve of L_beta against a. Minimum −ln Z = ${num(ym)} at a = ${num(am)}. Current a = ${num(ax)}, L_beta = ${num(ay)}.`,
      `a에 따른 L_β 곡선. 최솟값 −ln Z = ${num(ym)}, 위치 a = ${num(am)}. 현재 a = ${num(ax)}, L_β = ${num(ay)}.`));
  }

  function drawBars(){
    const rows=[[1,pUp,a],[-1,1-pUp,1-a]];
    q('.lv-bars').innerHTML=`<div class="lv-key"><span class="p">${t('target p','목표 p')}</span><span class="q">${t('model q','모델 q')}<sub>θ</sub></span></div>`+
      rows.map(([s,p,m])=>`<div class="lv-row"><b>${arrow(s)}</b><div class="lv-track"><i class="p" style="width:${100*p}%"></i><i class="q" style="width:${100*m}%"></i></div><span>${num(p,2)} / ${num(m,2)}</span></div>`).join('');
  }

  function drawRead(){
    const L=freeEnergy(a),E=meanEnergy(a),S=entropy(a);
    if(step===2){
      q('.lv-read').innerHTML=`<div class="lv-eq">L<sub>β</sub> = β⟨H⟩ − S = ${num(BETA*E)} − ${num(S)} = <b>${num(L)}</b></div>
        <div class="lv-sub">${t(`Minimum ${num(-logZ)} at a = p(↑) = ${num(pUp)}`,`최솟값 ${num(-logZ)}, 위치 a = p(↑) = ${num(pUp)}`)}</div>`;
    }else if(step===3){
      const kl=reverseKL(a);
      q('.lv-read').innerHTML=`<div class="lv-eq">D<sub>KL</sub>(q‖p) = L<sub>β</sub> + ln Z = ${num(L)} + ${num(logZ)} = <b>${num(L+logZ)}</b></div>
        <div class="lv-sub">${t('direct sum','직접 합')} Σ q ln(q/p) = ${num(kl)}</div>`;
    }
  }

  function draw(){
    q('.lv-head b').textContent=[t('Sample from q','q에서 뽑기'),t('Variational free energy','변분 자유에너지'),t('Reverse KL gap','역방향 KL 발산')][step-1];
    q('label output').textContent=num(a);
    for(const [sel,on] of [['.lv-sample',step===1],['.lv-pair',step===1],['.lv-figure',step>1],['.lv-bars',step>1],['.lv-read',step>1],['.lv-gapctl',step===3]])q(sel).hidden=!on;
    if(step===1)drawSample();
    else{drawPlot();drawBars();drawRead();}
  }

  function sample(n){
    stopAnim();
    for(let i=0;i<n;i++){
      const u=Math.random(),s=u<a?1:-1,qs=s>0?a:1-a;
      last={s,u,cost:BETA*energy(s)+Math.log(qs)};draws.push(last);total+=last.cost;count++;
    }
    if(draws.length>30)draws.splice(0,draws.length-30);
    const mark=q('.lv-scale b');mark.hidden=false;mark.style.left=`${100*last.u}%`;
    drawSample();
  }

  function snap(){
    stopAnim();
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){setA(pUp);return;}
    const from=a,t0=performance.now(),dur=900;
    const tick=now=>{
      const k=Math.min(1,(now-t0)/dur),e=k<.5?2*k*k:1-2*(1-k)*(1-k);
      setA(from+(pUp-from)*e);
      anim=k<1?requestAnimationFrame(tick):0;
    };
    anim=requestAnimationFrame(tick);
  }

  slider.oninput=()=>{stopAnim();setA(+slider.value,true);};
  root.querySelectorAll('[data-draw]').forEach(b=>{
    const n=+b.dataset.draw;b.textContent=n===1?t('Draw one sample','표본 하나 뽑기'):t(`Draw ${n}`,`${n}개 뽑기`);
    b.onclick=()=>sample(n);
  });
  q('[data-snap]').textContent=t(`Set a to p(↑) = ${num(pUp)}`,`a를 p(↑) = ${num(pUp)}로`);
  q('[data-snap]').onclick=snap;
  q('.lv-note').textContent=t('The cost uses only H and q. No samples from the target p appear.','비용에는 H와 q만 들어갑니다. 목표 분포 p의 표본은 쓰지 않습니다.');
  q('.lv-tag').textContent=t('Exact two-state calculation, not a training run','두 상태의 계산 예시입니다. 실제 학습 결과가 아닙니다.');
  q('.lv-scale').setAttribute('aria-hidden','true');

  root.addEventListener('lessonleave',stopAnim);
  root.addEventListener('lessonstep',({detail})=>{
    stopAnim();
    step=[1,2,3].includes(Number(detail&&detail.step))?Number(detail.step):1;
    if(step===1&&!last)sample(1);
    draw();
  });
  draw();
  return root;
}
