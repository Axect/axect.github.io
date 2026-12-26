import {tex} from '../interactive/equations.js';

// J = k_B = 1, the same units as the lattice simulation.
export const probabilityUp=(h,T)=>1/(1+Math.exp(-2*h/T));

export function heatBath(t){
  const box=document.createElement('div');box.className='instrument heat-bath';
  const labels=[t('North','위쪽'),t('East','오른쪽'),t('South','아래쪽'),t('West','왼쪽')];
  box.innerHTML=`<div class="heat-head">${t('Flip any neighbor','이웃을 눌러 뒤집으세요')} <small>J = k<sub>B</sub> = 1</small></div>
    <div class="heat-model"><div class="heat-cross">
      ${labels.map(name=>`<button class="heat-neighbor" aria-label="${name}"></button>`).join('')}
      <output class="heat-center"></output>
    </div><div class="heat-values"><b></b><div></div><div></div></div></div>
    <div class="heat-energy">${tex('local')}<div class="heat-delta"></div><button>${t('Flip the center','중심 뒤집기')}</button></div>
    <div class="heat-sampling"><label>T <input type="range" min="0.5" max="5" step="0.1" value="2"><output></output></label>
    <div class="heat-chances"><b></b><b></b></div><div class="heat-scale"><i></i><b hidden></b></div>
    <button>${t('Draw one spin','스핀 한 번 뽑기')}</button><div class="heat-outcome" aria-live="polite"></div></div>`;
  const q=s=>box.querySelector(s),buttons=box.querySelectorAll('.heat-neighbor');
  const values=q('.heat-values').children,odds=q('.heat-chances').children,slider=q('input');
  const neighbors=[1,1,1,-1];
  let spin=1,field,p;
  const signed=x=>x>0?'+'+x:x<0?'−'+Math.abs(x):'0';
  function center(){
    q('.heat-center').textContent=spin===1?'↑':spin===-1?'↓':'?';
    values[1].classList.toggle('picked',spin===1);
    values[2].classList.toggle('picked',spin===-1);
    q('.heat-delta').textContent=`ΔH = 2J s hᵢ = ${signed(2*spin*field)}`;
  }
  function refresh(){
    field=neighbors.reduce((sum,v)=>sum+v,0);
    buttons.forEach((b,i)=>{
      b.textContent=neighbors[i]>0?'↑':'↓';
      b.setAttribute('aria-pressed',neighbors[i]>0);
      b.setAttribute('aria-label',`${labels[i]}: ${signed(neighbors[i])}`);
    });
    values[0].textContent=`hᵢ = ${signed(field)}`;
    values[1].textContent=`Hᵢ(↑) = ${signed(-field)}`;
    values[2].textContent=`Hᵢ(↓) = ${signed(field)}`;
    p=probabilityUp(field,+slider.value);
    q('label output').textContent=Number(slider.value).toFixed(1);
    odds[0].textContent=`↑ ${(100*p).toFixed(2)}%`;
    odds[1].textContent=`↓ ${(100*(1-p)).toFixed(2)}%`;
    q('.heat-scale i').style.width=`${100*p}%`;
    q('.heat-scale b').hidden=true;
    q('.heat-outcome').textContent=t('Draw u uniformly between 0 and 1.','0과 1 사이의 균등난수 u를 뽑습니다.');
    if(!q('.heat-sampling').hidden)spin=0;
    center();
  }
  buttons.forEach((b,i)=>b.onclick=()=>{neighbors[i]*=-1;refresh();});
  q('.heat-energy button').onclick=()=>{spin*=-1;center();};
  slider.oninput=refresh;
  q('.heat-sampling button').onclick=()=>{
    const u=Math.random();spin=u<p?1:-1;
    const marker=q('.heat-scale b');marker.hidden=false;marker.style.left=`${100*u}%`;
    const digits=Math.abs(u-p)<.001?6:3;
    q('.heat-outcome').textContent=`u = ${u.toFixed(digits)} ${spin>0?'<':'≥'} ${p.toFixed(digits)}  →  ${spin>0?'↑':'↓'}`;
    center();
  };
  box.addEventListener('lessonstep',({detail})=>{
    q('.heat-energy').hidden=detail.step!==2;
    q('.heat-sampling').hidden=detail.step!==3;
    spin=1;refresh();
  });
  return box;
}
