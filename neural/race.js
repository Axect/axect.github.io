// Fig. 9, sampling2d_b1024.csv. Each row: raster and folded-shell mean ms,
// then peak allocated MiB in the same order. No interpolation between sizes.
const samples={
  16:[61.131,42.766,65.7,52.6],
  64:[4155.476,791.865,1616.9,217.5],
  128:[60619.504,4070.113,23335.4,683.5]
};

export function race(t){
  const box=document.createElement('div');box.className='instrument race';
  const sizes=Object.keys(samples);
  box.innerHTML=`<div class="controls">${sizes.map(n=>`<button data-size="${n}">${n}²</button>`).join('')}<button data-replay>${t('Replay','다시 재생')} ↻</button></div>
    <h3>${t('In the same time…','같은 시간 동안…')} <b></b></h3>
    <div class="race-clock" aria-hidden="true"><i></i></div>
    ${[t('Rows','한 줄씩'),t('Folded shell','접힌 껍질')].map(name=>`<div class="race-lane"><strong>${name}</strong><span></span><div class="prints" aria-hidden="true"></div></div>`).join('')}
    <p>${t('One square = 1,024 samples. Animation scaled to measured times.','한 칸은 표본 1,024장입니다. 실측 시간 비율을 재생합니다.')}</p>
    <h4>${t('Peak memory vs. rows','가로 순서 대비 최대 메모리')} <b></b></h4>
    <div class="ram"></div><div class="ram"></div>
    <p>${t('Sampling only. Untrained single-layer models at their minimum windows, RTX 5090, FP32.','학습 전 단일층 모델을 각 순서의 최소 범위로 설정한 표본 생성 실험입니다. RTX 5090, FP32.')}</p>
    <p>${t('Training is a separate measurement. At 32² one epoch fell from 40.9 to 16.1 s. At 8² it rose from 2.0 to 2.2 s.','학습은 별도로 측정했습니다. 한 에포크가 32²에서는 40.9초에서 16.1초로 줄었지만 8²에서는 2.0초에서 2.2초로 늘었습니다.')}</p>`;
  const q=s=>box.querySelector(s),lanes=box.querySelectorAll('.race-lane'),memory=box.querySelectorAll('.ram');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const time=ms=>ms<1000?`${ms.toFixed(1)} ms`:`${(ms/1000).toFixed(2)} s`;
  const factor=v=>v.toFixed(v>=10?0:1);
  function stop(){for(const a of box.getAnimations({subtree:true}))a.cancel();}
  function play(){
    stop();
    if(reduced.matches)return;
    const duration=4200;
    q('.race-clock i').animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration});
    for(const lane of lanes)lane.querySelector('.prints').animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration});
  }
  function show(n){
    const [slow,fast,large,small]=samples[n],ratio=slow/fast;
    box.dataset.size=n;
    for(const b of box.querySelectorAll('[data-size]'))b.setAttribute('aria-pressed',b.dataset.size===String(n));
    q('h3 b').textContent=`≈ ${factor(ratio)}×`;
    q('h4 b').textContent=`≈ ${(100*small/large).toFixed(1)}%`;
    lanes.forEach((lane,i)=>{
      const count=i?ratio:1,amount=i?small:large;
      lane.querySelector('span').textContent=`${time(i?fast:slow)} / ${t('batch','묶음')}`;
      const strip=lane.querySelector('.prints');
      strip.style.width=`${100*count/15}%`;
      strip.replaceChildren();
      for(let j=0;j<count;j++){
        const stamp=document.createElement('i');
        stamp.style.flex=`0 0 ${100/count}%`;
        strip.append(stamp);
      }
      memory[i].style.setProperty('--used',`${100*amount/large}%`);
      memory[i].textContent=`${lane.querySelector('strong').textContent} · ${amount.toLocaleString('en-US')} MiB`;
    });
    box.dispatchEvent(new Event('racechange',{bubbles:true}));
    play();
  }
  for(const b of box.querySelectorAll('[data-size]'))b.onclick=()=>show(+b.dataset.size);
  q('[data-replay]').onclick=play;
  const motion=()=>{stop();q('[data-replay]').hidden=reduced.matches;};
  motion();reduced.addEventListener('change',motion);
  box.addEventListener('lessonleave',stop);
  return {box,start:()=>show(128)};
}
