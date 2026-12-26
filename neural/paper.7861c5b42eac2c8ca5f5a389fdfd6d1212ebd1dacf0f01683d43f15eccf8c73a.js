// Coordinates are in PDF points measured from the top left of arXiv:2612.40083v1.
const source = 'https://arxiv.org/pdf/2612.40083v1';
const entries = JSON.parse(document.getElementById('paper-data').textContent);
const notes={
  klbound:['For a fixed target, the best attainable reverse KL is strictly positive below threshold.','같은 목표 분포에서 범위가 부족하면 역방향 KL의 최솟값도 양수입니다.'],
  diagonal:['Fig. 13. Count free spins only, starting at 1.','그림 13. 고정한 첫 칸을 빼고 1부터 셉니다.'],
  coupling:['The factor ¼ puts this measure in units of the Ising coupling.','4로 나누어 이징 결합 세기와 척도를 맞춥니다.'],
  ranges:['The reference range comes from 51 models on the same target.','같은 목표 분포에서 51개 모델이 보인 편차 범위입니다.'],
  measuredkl:['At criticality the learned distributions still differ from the target.','임계 온도에서 학습된 분포와 목표 분포 사이에 차이가 남았습니다.'],
  susceptibility:['At criticality, compare susceptibility at the same lattice size.','임계 온도에서 같은 크기의 격자끼리 자기 감수성을 비교합니다.'],
  self:['The model supplies draws. The Hamiltonian scores them.','표본은 모델에서 뽑고 에너지는 해밀토니안으로 계산합니다.'],
  free:['At a fixed temperature use the mean score, not a single draw.','온도를 고정하고 한 표본의 점수가 아니라 기댓값을 낮춥니다.'],
  reverse:['The gap is zero exactly when the distributions agree.','두 분포가 일치할 때에만 차이가 0입니다.'],
  joint:['The paper trains one network across temperatures. The example uses one fixed temperature.','예시는 한 온도입니다. 논문에서는 여러 온도에서 하나의 모델을 함께 학습했습니다.'],
  row:['Read the cycle from both ends, alternating sides.','고리의 양쪽을 번갈아 읽습니다.'],
  pi:['The order assigns one turn to every site.','각 위치에 생성 순번을 하나씩 배정합니다.'],
  pastfuture:['The chain rule is exact in any order.','순서를 어떻게 정해도 확률의 연쇄 법칙은 성립합니다.'],
  spatial:['All spins except the one in question are fixed.','관심 있는 스핀 하나를 제외하고 모두 고정합니다.'],
  sequential:['Only spins 1 and 2 are given. Spin 4 must be summed out.','주어진 스핀은 1번과 2번뿐입니다. 4번은 두 경우를 합산합니다.'],
  induced:['The new coupling comes from summing, not from adding a physical bond.','새 물리적 결합을 넣은 것이 아니라, 합산한 결과입니다.'],
  cancel:['A marginal interaction is not an extra bond in the full model.','주변분포의 유효 결합은 전체 모형에 추가된 결합이 아닙니다.'],
  panelA:['Fig. 1(a). Spin 1 drops out on the left but not on the right.','그림 1(a). 왼쪽에서는 1번이 빠지지만 오른쪽에서는 남습니다.'],
  panelB:['Fig. 1(b). The band misses a required spin.','그림 1(b). 파란 띠가 필요한 스핀 하나를 놓칩니다.'],
  panelC:['Fig. 1(c). Same window, different order.','그림 1(c). 같은 범위에서 순서만 바꿨습니다.'],
  ringorder:['At the last turn both physical neighbors are in the past.','마지막 순번에서는 두 이웃 모두 과거에 있습니다.'],
  ringfold:['Site 1 is outside the window, but no longer touches the future or present.','1번은 범위 밖이지만 현재나 미래와 결합되지 않습니다.'],
  effective:['Keep the past endpoints of bonds crossing the cut.','경계를 가로지르는 결합의 과거 쪽 끝을 모읍니다.'],
  screen:['This set suffices. Not every member must matter at every step.','이 집합이면 충분합니다. 매번 모든 원소가 꼭 필요한 것은 아닙니다.'],
  count:['Counting the spins misses how far back they lie.','스핀 수만으로는 얼마나 멀리 있는지 알 수 없습니다.'],
  width:['Same maximum count, different required windows.','최대 개수가 같아도 필요한 범위는 다릅니다.'],
  longest:['A longer bond would contradict the choice of this one.','더 긴 결합이 존재하면 최장 결합이라는 가정에 어긋납니다.'],
  sufficient:['The last R turns contain the entire effective past.','직전 R칸 안에 유효 과거가 모두 포함됩니다.'],
  intro:['One spin at a time. That is where order enters the story.','한 번에 하나씩. 그래서 순서가 중요해집니다.'],
  magnet:['Two possible directions are enough for this experiment.','여기서는 위, 아래 두 방향이면 충분합니다.'],
  temp:['The patches change. The minimum window does not, at any finite positive temperature.','무리는 달라져도 유한한 양의 온도에서 최소 기억 범위는 그대로입니다.'],
  reach:['Count back from just before the current turn. No skipping!','지금 칸은 빼고 바로 직전부터 연속으로 셉니다.'],
  short:['No extra training can bring back a bond outside the window.','기억 밖의 직접 결합은 더 학습해도 되살릴 수 없습니다.'],
  enough:['It can fit. That does not mean training will find it.','표현할 수 있다는 뜻이지, 학습 성공을 보장하지는 않습니다.'],
  law:['r is the window you choose. R is the minimum the order demands.','r은 내가 정한 기억 범위, R은 이 순서에 필요한 최솟값입니다.'],
  assume:['Finite energies and genuine pair interactions matter here.','모든 배치의 에너지가 유한하고 실제로 두 스핀을 잇는 상호작용이어야 합니다.'],
  open:['With open edges, a vertical step spans one row.','끝을 잇지 않으면 위아래 이웃은 한 줄 차이입니다.'],
  periodic:['Joining the top and bottom is expensive in row order.','첫 줄과 끝 줄을 이으면 가로 순서에서 아주 긴 결합이 생깁니다.'],
  order:['Change the reading order. Leave the magnet alone.','자석은 그대로 두고 읽는 순서만 바꿉니다.'],
  fold:['On a periodic square, every link now fits within 2L − 1 turns.','주기적 정사각 격자에서 모든 결합이 2L − 1칸 안에 들어옵니다.'],
  distance:['Measure from the nearest copy of the starting point.','경계 너머까지 생각해 가장 가까운 출발점에서 거리를 잽니다.'],
  sort:['The first sorting key is distance. Ties still matter.','먼저 거리 d로 묶습니다. 같은 거리 안에서 순서가 또 필요합니다.'],
  right:['Larger row offset first, then the right side before the left.','아래에서 위로, 각 줄에서는 오른쪽부터 읽습니다.'],
  optimal:['For L = 4 the longest link spans 2 × 4 − 1 = 7 turns.','한 변이 4칸이면 최대 순번 차이는 2 × 4 − 1 = 7입니다.'],
  bias:['Can a measurement look right while the links are wrong?','측정값만 보고 잘못 배운 결합을 찾을 수 있을까요?'],
  lost:['One step short: the two red links have zero direct interaction.','한 칸이 부족하면 빨간 두 결합의 직접 상호작용이 0이 됩니다.'],
  retained:['With one more step the interactions match closely in this block.','한 칸을 더 보자 이 영역의 상호작용이 목표값에 가까워졌습니다.'],
  detour:['A new interaction can help both pairs stay correlated.','새 결합 하나가 두 쌍의 상관을 유지하는 데 도움을 줍니다.'],
  intervention:['Removing F–K reduced both correlations by about 0.07. It explains only part of the effect.','F와 K가 함께 들어가는 항을 모두 제거하자 두 상관이 각각 약 0.07 줄었습니다. 효과의 일부입니다.'],
  limit:['Look back as far as the most widely separated neighbors.','가장 멀리 늘어난 결합까지 닿아야 합니다.'],
  span:['Neighbors on the sheet can be far apart in the sequence.','격자에서는 이웃, 순서에서는 멀리 떨어져 있습니다.'],
  group:['Gather sites the same distance from the origin.','출발점에서 같은 거리에 있는 칸끼리 묶습니다.'],
  outward:['Visit the nearest shell first.','가까운 껍질부터 바깥으로 갑니다.'],
  folding:['Now fold each shell, pairing its two sides.','각 껍질의 두 쪽을 맞접듯 읽습니다.'],
  oldest:['Keep the oldest spin that still touches a future one.','앞으로 올 스핀과 결합된 가장 오래된 스핀까지 기억합니다.'],
  hidden:['A missing direct link can escape the usual checks.','직접 결합이 사라져도 흔히 쓰는 검사는 놓칠 수 있습니다.'],
  exceptions:['The two cases came from six nearly complete models.','결합을 한두 개만 놓친 여섯 모델 중 두 사례입니다.'],
  probe:['Test the interaction itself, without reference samples.','정답 표본 없이 상호작용 자체를 검사합니다.'],
  correction:['The raw samples slightly overestimated susceptibility.','보정 전에는 자기 감수성을 조금 높게 추정했습니다.'],
  exponents:['Compare the two methods at the same finite sizes.','같은 크기의 유한 격자에서 두 방법을 비교합니다.'],
  accuracy:['How much memory buys a given accuracy?','오차를 조금 허용한다면 얼마나 기억해야 할까요?'],
  volume:['One whole plane is L² sites. The opposite plane is L − 1 planes away.','한 층에 L²개씩, 마주 보는 두 층은 L − 1층 차이입니다.'],
  area:['Change orders and the minimum window grows like area, not volume.','순서를 바꾸면 최소 기억 범위가 부피가 아니라 넓이에 비례합니다.'],
  numbers:['The same 12 × 12 × 12 magnet. A window of 217 instead of 1,584.','같은 12 × 12 × 12 자석에서 1,584칸이 217칸으로 줄었습니다.'],
  train:['Two trained models at size 12, each tested at eleven temperatures.','한 변이 12인 학습 모델 두 개를 각각 11개 온도에서 평가했습니다.'],
  end:['Exact representation is the question. Approximation is a different one.','정확한 표현에 관한 답입니다. 오차를 허용할 때는 다른 질문이 됩니다.'],
  speed:['For the same batch, the speedup grows with grid size.','같은 수의 표본을 만들 때 격자가 클수록 시간 차이가 커집니다.'],
  epoch:['Training time per epoch, measured separately. Rows first, then folded shell.','별도로 측정한 한 에포크의 학습 시간입니다. 가로 순서, 접힌 껍질 순입니다.'],
  cost:['Untrained, single-layer models. This measures sampling, not learning.','학습 전 단일층 모델에서 표본 생성 비용을 비교했습니다.']
};

function facsimile(key,full=false) {
  const {page,marks,region,text}=entries[key];
  const [x,y,w,h]=full?[0,0,612,792]:region;
  const figure=document.createElement('span');
  figure.className='facsimile';
  figure.style.aspectRatio=`${w}/${h}`;
  const image=new Image();
  image.src=`/neural/paper/${full?page:key}.webp`;
  image.alt=`arXiv:2612.40083v1, p. ${page}: ${text}`;
  figure.append(image);
  marks.forEach(([a,b,c,d],i)=>{
    const ink=document.createElement('i');
    const top=Math.max(y,b),bottom=Math.min(y+h,d);
    ink.style.cssText=`left:${100*(a-x)/w}%;top:${100*(top-y)/h}%;width:${100*(c-a)/w}%;height:${100*(bottom-top)/h}%;--delay:${i*110}ms`;
    figure.append(ink);
  });
  return figure;
}

export function paperReader(ko) {
  const t=(en,kr)=>ko?kr:en;
  const panel=document.createElement('aside');panel.className='paper-evidence';
  panel.setAttribute('aria-label',t('Interactive paper excerpt','실험에 해당하는 논문 원문'));
  panel.innerHTML=`<div class="paper-top"><span></span><button class="expand-page">${t('See full page','지면 확대')} ⤢</button></div>
    <button class="cutout"></button><div class="annotation" aria-live="polite"></div>
    <div class="picks"></div>`;
  const dlg=document.createElement('dialog');dlg.className='source-dialog';
  dlg.innerHTML=`<form method="dialog"><a target="_blank" rel="noopener"></a><button type="button" class="zoom">+ / −</button><button>${t('Close','닫기')} ×</button></form><div class="page-scroll"></div>`;
  document.body.append(dlg);
  dlg.setAttribute('aria-label',t('Original paper page','논문 원본 지면'));
  dlg.querySelector('.zoom').setAttribute('aria-label',t('Toggle zoom','확대 및 축소'));
  const scroll=dlg.querySelector('.page-scroll');
  const bar=document.createElement('button');
  bar.className='mobile-cite';bar.hidden=true;
  const sheet=document.createElement('dialog');
  sheet.className='paper-sheet';
  sheet.innerHTML=`<form method="dialog"><strong>${t('From the paper','논문에서 보기')}</strong><button>${t('Close','닫기')} ×</button></form><div class="sheet-content"></div>`;
  sheet.setAttribute('aria-label',t('Source and explanation','논문과 해설'));
  document.body.append(sheet);
  const find=s=>panel.querySelector(s);
  const labels={
    intro:t('Start','시작'),temp:t('Heat','온도'),reach:t('Definition','정의'),short:t('Too short','부족하면'),enough:t('Training','학습'),law:t('Theorem','정리'),assume:t('Assumptions','가정'),open:t('Open','열린 경계'),periodic:t('Wrap','주기 경계'),order:t('Order','순서'),fold:t('Fold','접기'),distance:t('Distance','거리'),sort:t('Sort','정렬'),right:t('Ties','같은 거리'),optimal:t('Result','결과'),bias:t('Bias','편향'),lost:'A',retained:'B',detour:t('Detour','우회로'),volume:t('Volume','부피'),area:t('Area','넓이'),numbers:'12³',train:t('Results','실험값'),end:t('Conclusion','결론'),cost:t('Cost','비용'),
    span:t('Span','순번 차이'),limit:t('Longest link','가장 긴 결합'),group:t('Group','묶기'),outward:t('Outward','바깥으로'),folding:t('Fold each shell','각 껍질 접기'),hidden:t('What failed?','무엇이 틀렸나'),accuracy:t('Open question','열린 질문'),oldest:t('Oldest spin','가장 오래된 칸'),probe:t('Test','검사'),correction:t('Weighting','보정'),exponents:t('Exponents','임계지수'),exceptions:t('Two of six','여섯 중 둘'),intervention:t('Intervention','개입 실험')
  };
  labels.reverse=t('Reverse KL','역방향 KL');labels.joint=t('Temperatures','여러 온도');labels.row=t('Row order','행 순서');
  Object.assign(labels,{klbound:t('KL bound','KL 하한'),diagonal:t('Diagonal','대각선'),coupling:t('Normalization','정규화'),ranges:t('Reference range','비교 기준'),measuredkl:t('Measured KL','KL 추정값'),susceptibility:t('Susceptibility','자기 감수성')});
  labels.cancel=t('Cancellation','상쇄');labels.panelA='Fig. 1(a)';labels.panelB='Fig. 1(b)';labels.panelC='Fig. 1(c)';
  labels.speed=t('Speed','속도');labels.epoch=t('Training time','학습 시간');
  Object.assign(labels,{pi:t('Order','순서'),pastfuture:t('Past','과거'),spatial:t('Fix','고정'),sequential:t('Sum','합산'),induced:t('Coupling','유효 결합'),ringorder:t('Last turn','마지막 순번'),ringfold:t('Fold','접기'),effective:t('Effective past','유효 과거'),screen:t('Screening','차단'),count:t('Count','개수'),width:t('Range','범위'),longest:t('Necessity','필요성'),sufficient:t('Sufficiency','충분성')});
  let current='',keys=[],home;
  function select(key){
    if(!keys.includes(key)||key===current)return;
    current=key;
    const entry=entries[key];
    find('.paper-top span').textContent=`arXiv:2612.40083v1  /  p. ${entry.page}`;
    find('.cutout').replaceChildren(facsimile(key));
    find('.cutout').setAttribute('aria-label',`${t('Expand page','지면 확대')} ${entry.page}. ${entry.text}`);
    find('.annotation').textContent=notes[key][+ko];
    bar.textContent=t(`Paper p. ${entry.page} ↗`,`논문 p. ${entry.page} ↗`);
    panel.querySelectorAll('[data-cue]').forEach(b=>b.setAttribute('aria-pressed',key===b.dataset.cue));
  }
  function show(options,key=options[0]){
    keys=options;
    const choices=find('.picks');choices.replaceChildren();
    bar.hidden=panel.hidden=!keys.length;
    if(!keys.length){
      current='';
      find('.cutout').replaceChildren();
      find('.cutout').removeAttribute('aria-label');
      find('.annotation').textContent=find('.paper-top span').textContent=bar.textContent='';
      return;
    }
    if(keys.length>1)for(const id of keys){
      const button=document.createElement('button');button.textContent=labels[id];button.dataset.cue=id;
      button.onclick=()=>select(id);choices.append(button);
    }
    if(current===key)current='';
    select(key);
  }
  function center(){
    const marker=scroll.querySelector('i');
    const column=entries[current].region;
    const page=scroll.firstElementChild;
    if(current.startsWith('panel')&&scroll.classList.contains('zoomed')){
      // Fig. 1 starts at 55 PDF points. Fit the diagram and caption in one view.
      const scale=Math.min(scroll.clientHeight/321,scroll.clientWidth/259);
      page.style.width=`${612*scale}px`;
      scroll.scrollTop=48*scale;
    }else{
      page.style.removeProperty('width');
      scroll.scrollTop=marker.offsetTop-scroll.clientHeight*.35;
    }
    scroll.scrollLeft=(column[0]+column[2]/2)*scroll.firstElementChild.clientWidth/612-scroll.clientWidth/2;
  }
  function expand(){
    const page=entries[current].page,link=dlg.querySelector('a');
    link.href=source+'#page='+page;link.textContent=`arXiv:2612.40083v1 · p. ${page} ↗`;
    scroll.classList.add('zoomed');scroll.replaceChildren(facsimile(current,true));
    dlg.showModal();center();
  }
  bar.onclick=()=>{
    home=panel.parentElement;
    sheet.querySelector('.sheet-content').append(panel);
    sheet.showModal();
  };
  sheet.onclose=()=>home.append(panel);
  dlg.querySelector('.zoom').onclick=()=>{scroll.classList.toggle('zoomed');center();};
  find('.expand-page').onclick=find('.cutout').onclick=expand;
  return {panel,bar,show,select};
}
