import {diagonal} from './diagonal.js';
import {draws} from './draws.js';
import {learning} from './learning.js';
import {budget,challenge} from './story.js';
import {compare,snapshots} from './comparison.js';
import {race} from './race.js';
import {heatBath} from './heat.js';
import {tex} from './math.js';
import {chain,witness} from './chain.js';
import {unroll} from './unroll.js';
import {ring} from './ring.js';
import {frontier} from './frontier.js';
import {coverSketch, lawSketch} from './field.js';

export function element(tag,cls,text){
  const node=document.createElement(tag);node.className=cls;
  if(text)node.textContent=text;
  return node;
}

// Keep intrinsic text layout stable on short screens without scaling navigation.
export function fit(box,content){
  const resize=()=>{
    const w=box.clientWidth,h=box.clientHeight;
    if(!w||!h||!content.offsetHeight)return;
    const ratio=Math.min(1,h/content.offsetHeight,w/content.scrollWidth);
    content.style.transform=`scale(${ratio})`;
  };
  const observer=new ResizeObserver(resize);
  observer.observe(box);observer.observe(content);
  return resize;
}

export function panels(ko,onAnswer){
  const t=(en,kr)=>ko?kr:en;
  const q=s=>document.querySelector(s);
  const labs=Object.fromEntries([...document.querySelectorAll('[data-lab]')].map(e=>[e.dataset.lab,e]));
  const {magnet,unfold,puzzle,shell,xray,cube}=labs;
  const cover=q('#cover');
  cover.querySelector('.hero').innerHTML=coverSketch(ko);
  const citation=q('#references');
  citation.remove();
  const views=new Map();
  function register(id,node,root=null,prepare=null){
    views.set(id,{node,root,prepare});
  }
  function note(id,...children){
    const box=element('div','note-sheet');
    for(const child of children)box.append(typeof child==='string'?element('p','',child):child);
    register(id,box);
    return box;
  }
  for(const [id,panel] of Object.entries({chain:chain(t),ring:ring(t),span:unroll(t),past:frontier(t),witness:witness(t)})){
    register(id,panel,panel);
  }
  register('snapshots',snapshots(t));
  for(const [id,panel] of Object.entries({diagonal:diagonal(t),draws:draws(t),learning:learning(t),budget:budget(t),challenge:challenge(t)}))register(id,panel,panel);
  const rule=element('figure','blackboard');
  rule.innerHTML=lawSketch(ko);
  const equation=element('figcaption','');
  equation.innerHTML=tex('span');
  rule.append(equation,
    element('p','rule-key',t('π(x) is the turn of site x. Take the maximum over interacting pairs {x, y}.','π(x)는 위치 x의 생성 순번입니다. 직접 상호작용하는 모든 쌍 {x, y}에서 최댓값을 구합니다.')));
  register('law',rule);
  const local=heatBath(t);
  register('heat',local,local);
  const benchmark=race(t);
  register('benchmark',benchmark.box,benchmark.box,benchmark.start);
  register('citation',citation);
  for(const root of [puzzle,magnet,cube,unfold])register(root.dataset.lab,root.parentElement,root);
  register('shell',shell,shell);
  const temp=element('div','constant-window',t('16 × 16 · Row order · R = 15 × 16 = 240','16 × 16 · 가로 순서 · R = 15 × 16 = 240'));
  magnet.before(temp);
  register('temperature',magnet.parentElement,magnet);
  const stats=element('table','seed-results');
  stats.innerHTML=`<thead><tr><th>${t('Seed','학습 시드')}</th><th>ESS</th><th>${t('Reverse KL estimate','역방향 KL 추정값')}</th></tr></thead><tbody><tr><td>125</td><td>0.910</td><td>0.045</td></tr><tr><td>137</td><td>0.909</td><td>0.046</td></tr></tbody>`;
  note('results',element('h3','',t('12³ at criticality · r = 217','임계 온도의 12³ 격자 · r = 217')),stats,
    t('With the first spin fixed, both models reached ESS ≥ 0.9 at all eleven temperatures. Individual bonds were tested separately at 4³ and 8³, not at 12³.','첫 스핀을 고정한 두 모델 모두 평가한 11개 온도에서 ESS가 0.9 이상이었습니다. 개별 결합 검사는 12³이 아니라 4³과 8³에서 따로 했습니다.'),
    t('Recall the 2D quiz: A scored 0.879 and B 0.993. ESS alone did not identify the missing bonds.','앞서 2차원 모델 A와 B의 ESS는 각각 0.879와 0.993이었습니다. 이 수치만으로는 빠진 결합을 특정할 수 없습니다.'));
  note('physical',element('h3','',t('Susceptibility χ','자기 감수성 χ')),
    t('Unweighted · At 12³ the estimates were 1.4% to 2.1% above Wolff at the five temperatures nearest criticality.','보정 전 · 12³에서 임계점에 가장 가까운 다섯 온도의 추정값이 볼프 결과보다 1.4~2.1% 높았습니다.'),
    t('Reweighted · At the critical temperature, χ agreed with Wolff within 1.3 combined standard errors at every size (4³, 8³, 12³).','보정 후 · 임계 온도에서 χ는 4³, 8³, 12³ 모두 볼프 결과와 결합 표준오차 1.3배 이내에서 일치했습니다.'),
    t('Scaling · The four estimates of γ/ν and 1/ν from successive size pairs agreed within 1.5 combined standard errors. These are finite-size slopes, not infinite-volume exponents.','크기 의존성 · 이웃한 두 크기씩 비교한 γ/ν와 1/ν 추정값 네 개는 결합 표준오차 1.5배 이내에서 일치했습니다. 무한계가 아닌 유한 크기에서의 기울기입니다.'));
  const answerRule=element('div','');answerRule.innerHTML=tex('threshold');
  note('recap',answerRule,
    t('Physics · For fixed bonds and order, the exact threshold does not depend on temperature.','물리 · 결합과 순서를 고정하면 유한한 양의 온도에서 정확한 표현의 기준은 같습니다.'),
    t('Cost · At 128², changing the order cut sampling time about fifteenfold at the respective minimum windows.','계산 · 128² 격자에서 순서별 최소 범위를 쓰면 접힌 껍질의 표본 생성 시간은 가로 순서의 약 1/15입니다.'),
    t('Trust · A lost bond can hide in ordinary averages. Check the order before training, then test individual bonds in the learned model.','신뢰성 · 결합이 사라져도 평균에는 드러나지 않을 수 있습니다. 학습 전에는 순서를, 학습 후에는 모델의 결합을 하나씩 검사하세요.')).classList.add('recap');

  const quiz=compare(xray,ko,onAnswer);
  for(const id of ['comparison','map'])register(id,xray.parentElement,xray,()=>{
    quiz.hidden=id==='map';xray.hidden=id==='comparison';
    if(!xray.hidden)xray.dispatchEvent(new Event('activate'));
  });
  const picked=element('small','picked');
  const verdict=note('verdict',picked,element('h3','',t('Evidence first: can’t tell.','자료만으로는 판단 불가')),
    t('A saw 190 spins, B saw 191. The two longest bonds span 191 turns, so only A must lose them.','A는 190칸, B는 191칸을 봤습니다. 가장 긴 두 결합은 191칸이라 A만 구조적으로 둘을 잃습니다.'),
    t('Mean energy: both within 1.5 standard errors. Specific heat: both about 1% high. Neither tells us which links disappeared.','평균 에너지는 둘 다 표준오차 1.5배 안에 들었습니다. 비열은 둘 다 약 1% 높았습니다. 이 차이로 어떤 연결이 사라졌는지 알 수는 없습니다.'),
    t('The first spin was fixed in training. Let’s count the remaining turns across the periodic seam.','학습에서는 첫 스핀을 고정했습니다. 이제 양 끝이 이어지는 곳에서 나머지 스핀들의 순번을 직접 세어 봅시다.'));
  verdict.setAttribute('aria-live','polite');
  note('context',element('h3','',t('Two out of six','여섯 모델 중 두 모델')),
    t('Deviations were usually much larger below the minimum than at or above it. Of 222 models below it, 218 shared a pattern: lower energy, a higher Binder cumulant and weaker long-wave fluctuations.','최소 범위에 못 미치면 기준값과의 차이가 대개 훨씬 컸습니다. 이 모델 222개 중 218개는 에너지가 낮고 빈더 누적량은 높고 장파장 요동은 약했습니다.'),
    t('These ranges are not error bars: we compare models, not repeated measurements. Can we avoid missing bonds by designing a window before moving to three dimensions?','이 비교 범위는 표준오차 막대가 아닙니다. 같은 목표에서 서로 다른 모델의 편차를 비교한 것입니다. 3차원에서도 학습 전에 범위를 설계해 결합 누락을 피할 수 있을까요?'));

  function show(container,id,answer){
    const view=views.get(id);
    temp.hidden=id!=='temperature';
    if(id==='comparison')quiz.selectAnswer(answer);
    if(id==='verdict'){
      const choice=quiz.querySelector(`[data-answer="${answer}"]`);
      const response=answer===4?t('Correct: the measurements alone cannot decide.','맞습니다. 이 측정만으로는 가려낼 수 없습니다.'):
        answer===0?t('You identified A, but the plots alone did not establish it.','실제로는 A가 맞지만 그래프만으로 입증할 수는 없습니다.'):
        t('The measurements alone cannot settle this.','이 측정만으로 결론을 내릴 수 없습니다.');
      picked.textContent=choice?t(`Your choice: ${choice.textContent}. ${response}`,`선택한 답: ${choice.textContent}. ${response}`):t('No choice made','선택하지 않음');
    }
    if(view.node.parentElement!==container)container.replaceChildren(view.node);
    view.prepare?.();
    return view.root;
  }
  return {cover,show,localTemperature:()=>Number(local.querySelector('input').value)};
}
