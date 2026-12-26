// Same diagonal order, seed 125, T_c and evaluation protocol as Fig. 5.
// Each hex string encodes one original physical spin array in row-major order.
const data=JSON.parse(document.getElementById('sample-data').textContent);
const colors=['#155c9b','#ac4025'];
const letters=['A','B'];
const hidden='position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap';
const cells=data.side**2;
const spin=(bits,i)=>parseInt(bits[i>>2],16)&(8>>(i%4));
// both models drew with the same random numbers, so many snapshot pairs coincide cell for cell
const differ=data.models[0].samples.map((a,k)=>{
  const b=data.models[1].samples[k];let n=0;
  for(let i=0;i<cells;i++)if(!spin(a,i)!==!spin(b,i))n++;
  return n;
});
const same=differ.filter(n=>!n).length;

function paint(canvas,model,index){
  const ctx=canvas.getContext('2d');
  const bits=model.samples[index];
  const stride=canvas.width/data.side;
  for(let i=0;i<cells;i++){
    ctx.fillStyle=spin(bits,i)?'#243844':'#f1e8cd';
    ctx.fillRect(i%data.side*stride,Math.floor(i/data.side)*stride,stride,stride);
  }
}

// A descriptive mean of the displayed draws, not an equilibrium estimate.
export function snapshots(t){
  const root=document.createElement('div');root.className='instrument snapshots';
  const model=data.models[1];
  root.innerHTML=`<div class="labline"><strong>${t('One magnet, many configurations','같은 자석, 서로 다른 배치')}</strong><button>${t('Next set','다음 묶음')} ↻</button></div>
    <div class="snapshot-row">${[0,1,2].map(()=>'<figure><canvas width="192" height="192" role="img"></canvas><figcaption></figcaption></figure>').join('')}</div>
    <p aria-live="polite"></p><small>${t('Three draws from a trained model at criticality. This is not a test of equilibrium.','임계 온도에서 학습 모델이 뽑은 세 배치입니다. 평형을 검증하는 실험은 아닙니다.')}</small>`;
  let offset=0;
  function show(){
    let total=0;
    root.querySelectorAll('figure').forEach((figure,j)=>{
      const index=(offset+j)%model.samples.length;
      const canvas=figure.querySelector('canvas');
      paint(canvas,model,index);
      let m=0;
      for(let i=0;i<cells;i++)m+=spin(model.samples[index],i)?1:-1;
      const magnitude=Math.abs(m)/cells;total+=magnitude;
      const caption=`|m| = ${magnitude.toFixed(3)}`;
      figure.querySelector('figcaption').textContent=caption;
      canvas.setAttribute('aria-label',caption);
    });
    root.querySelector('p').textContent=t(`Mean |m| of these three: ${(total/3).toFixed(3)}`,`세 배치의 |m| 평균: ${(total/3).toFixed(3)}`);
  }
  root.querySelector('button').onclick=()=>{offset=(offset+3)%model.samples.length;show();};
  show();return root;
}
const pct=v=>`${v<0?'−':'+'}${Math.abs(v).toFixed(3)}%`;
function table(caption,head,rows){
  return `<table style="${hidden}"><caption>${caption}</caption><tr>${head.map(h=>`<th scope="col">${h}</th>`).join('')}</tr>${rows.map(r=>`<tr><th scope="row">${r[0]}</th>${r.slice(1).map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
}

function deviations(ko){
  const labels=ko?['에너지','비열','자화 요동','장파장 요동','빈더 누적량']:['Energy','Specific heat','Spin fluct.','Long waves','Binder cumulant'];
  const x=v=>270+46*v;
  let body='';
  for(let tick=-2;tick<=2;tick++){
    const u=x(tick);
    body+=`<path d="M${u} 8 V174" stroke="${tick?'#d5d9d8':'#243844'}" stroke-dasharray="${tick?'3 3':'none'}"/><text x="${u}" y="194" text-anchor="middle">${tick}%</text>`;
  }
  const rows=[];
  labels.forEach((label,i)=>{
    const y=22+33*i;
    body+=`<text x="0" y="${y+5}">${label}</text>`;
    const row=[label];
    data.models.forEach((model,j)=>{
      const [v,sem]=model.metrics[i],pos=x(v),r=y+(j?5:-5);
      const title=`${label} ${letters[j]}: ${pct(v)} ± ${sem.toFixed(3)}%`;
      row.push(`${pct(v)} ± ${sem.toFixed(3)}%`);
      body+=`<g stroke="${colors[j]}" fill="${colors[j]}"><title>${title}</title><path stroke-width="2" d="M${x(v-sem)} ${r}H${x(v+sem)}M${x(v-sem)} ${r-3}v6M${x(v+sem)} ${r-3}v6"/>${j?`<rect x="${pos-3.5}" y="${r-3.5}" width="7" height="7"/>`:`<circle cx="${pos}" cy="${r}" r="4"/>`}</g>`;
    });
    rows.push(row);
  });
  const summary=ko?'다섯 관측량이 기준값에서 벗어난 정도(%)와 표준오차. A는 원, B는 네모. 아래 표에 같은 값이 있습니다.':'Deviation of five observables from the reference (%) with standard errors. A circles, B squares. The table below lists the same values.';
  return `<svg class="ab-plot" viewBox="0 0 400 202" role="img" aria-label="${summary}" focusable="false">${body}</svg>`+
    table(ko?'기준값 대비 편차':'Deviation from reference',[ko?'관측량':'Observable','A','B'],rows);
}

function histogram(ko){
  const bins=data.models[0].energyHistogram.length,w=344/bins;
  const y=p=>170-p*10;
  let body='';
  for(const p of [0,5,10,15])body+=`<path d="M45 ${y(p)}H389" stroke="#cfd4d5"/><text x="39" y="${y(p)+5}" text-anchor="end">${p}%</text>`;
  for(const e of [-2,-1.5,-1,-.5,0])body+=`<text x="${45+(e+2)*172}" y="193" text-anchor="middle">${e}</text>`;
  data.models.forEach((model,j)=>{
    const path=model.energyHistogram.map((count,i)=>`L${45+w*(i+.5)} ${y(count*100/data.n)}`).join(' ');
    body+=`<path d="M45 170 ${path} L389 170" fill="${colors[j]}" fill-opacity=".08" stroke="${colors[j]}" stroke-width="2.6" ${j?'stroke-dasharray="6 4"':''}/>`;
  });
  // histogram bins span the axis from −2 to 0 in equal steps
  const rows=data.models[0].energyHistogram.map((_,i)=>{
    const lo=-2+2*i/bins,hi=-2+2*(i+1)/bins;
    return [`${lo.toFixed(3)} … ${hi.toFixed(3)}`,...data.models.map(m=>`${(m.energyHistogram[i]*100/data.n).toFixed(2)}%`)];
  }).filter(r=>r[1]!=='0.00%'||r[2]!=='0.00%');
  const summary=ko?'스핀당 에너지 분포. 실선 A, 점선 B. 아래 표에 구간별 비율이 있습니다.':'Distribution of energy per spin. A solid, B dashed. The table below lists the share per bin.';
  return `<svg class="ab-plot" viewBox="0 0 400 202" role="img" aria-label="${summary}" focusable="false">${body}</svg>`+
    table(ko?'에너지 구간별 표본 비율':'Share of samples per energy bin',[ko?'스핀당 에너지':'Energy per spin','A','B'],rows);
}

export function compare(root,ko,reveal){
  const t=(en,kr)=>ko?kr:en;
  const total=data.models[0].samples.length;
  let index=0;
  const panel=document.createElement('section');panel.className='prediction';
  panel.innerHTML=`<div class="ab-head"><b>${t('Same magnet. Two samplers.','같은 자석, 두 모델')}</b><button type="button" class="resample">${t('Next pair','다른 표본')} ↻</button></div>
    <div class="sample-row">${letters.map((letter,j)=>`<figure><figcaption style="color:${colors[j]}">${j?'■':'●'}<br>${letter}</figcaption><canvas width="192" height="192" role="img"></canvas></figure>`).join('')}</div>
    <div class="sample-info caption" aria-live="polite"></div>
    <p class="sample-info caption sample-note">${t(`Both models used the same random numbers, so ${same} of ${total} pairs match in every cell. Matching pictures are not evidence.`,`두 모델은 같은 난수를 썼습니다. 그래서 ${total}쌍 중 ${same}쌍은 모든 칸이 같습니다. 그림이 같다는 것은 근거가 아닙니다.`)}</p>
    <div class="chart-switch" role="group" aria-label="${t('Chart','그래프')}">${[t('Five averages','다섯 관측량'),t('Energy distribution','에너지 분포')].map((s,i)=>`<button type="button" data-plot="${i}">${s}</button>`).join('')}</div>
    <div class="chart-body"></div><p class="chart-note caption"></p>
    <fieldset><legend>${t('From what is shown here alone, did either model miss an interaction?','여기 보이는 정보만으로, 상호작용을 놓친 모델이 있을까요?')}</legend>
    <div class="choices">${[t('A only','A만'),t('B only','B만'),t('Both','둘 다'),t('Neither','둘 다 아님'),t('Can’t tell','판단 불가')].map((label,i)=>`<button type="button" data-answer="${i}" aria-pressed="false">${label}</button>`).join('')}</div></fieldset>`;
  root.before(panel);
  const shots=panel.querySelectorAll('canvas');
  function render(){
    shots.forEach((canvas,j)=>{
      paint(canvas,data.models[j],index);
      canvas.setAttribute('aria-label',t(`Model ${letters[j]}, snapshot ${index+1} of ${total}, 16 × 16 spins`,`모델 ${letters[j]}, ${total}장 중 ${index+1}번째 표본, 16 × 16`));
    });
    const d=differ[index];
    panel.querySelector('.sample-info').textContent=t(
      `Pair ${index+1} of ${total} · ${d?`${d} of ${cells} cells differ`:`identical in all ${cells} cells`} · dark ↑, light ↓`,
      `${total}쌍 중 ${index+1}번째 · ${d?`${cells}칸 중 ${d}칸 다름`:`${cells}칸 모두 같음`} · 어두운 칸 ↑, 밝은 칸 ↓`);
  }
  panel.querySelector('.resample').onclick=()=>{index=(index+1)%total;render();};
  render();
  const charts=[deviations(ko),histogram(ko)];
  const labels=[t('0% means a match. Lines show ±1 standard error from 32,768 samples per model.', '0%면 기준값과 같습니다. 가로선은 모델별 32,768장으로 구한 표준오차 1배입니다.'),t('Energy per spin → · Share of 32,768 samples per bin ↑. A solid, B dashed.','가로는 스핀당 에너지, 세로는 32,768장 중 각 구간의 비율입니다. 실선 A, 점선 B.')];
  const buttons=panel.querySelectorAll('[data-plot]');
  function plot(i){
    panel.querySelector('.chart-body').innerHTML=charts[i];
    panel.querySelector('.chart-note').textContent=labels[i];
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
  }
  buttons.forEach((b,i)=>b.onclick=()=>plot(i));plot(0);
  const choices=[...panel.querySelectorAll('[data-answer]')];
  // records the choice only; the caller decides what happens next
  panel.selectAnswer=i=>{
    const k=Number.isInteger(i)&&i>=0&&i<choices.length?i:-1;
    choices.forEach((o,j)=>o.setAttribute('aria-pressed',j===k));
    panel.dataset.answer=String(k);
  };
  panel.selectAnswer(-1);
  choices.forEach((b,i)=>b.onclick=()=>{
    panel.selectAnswer(i);
    reveal(b.textContent,i);
  });
  return panel;
}
