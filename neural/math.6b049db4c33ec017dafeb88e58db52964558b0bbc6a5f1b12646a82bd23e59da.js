// The source and measured dimensions come from scripts/neural_equations.py.
const formulas=JSON.parse(document.getElementById('math-data').textContent);

export function tex(name){
  const {width,height,tex:source}=formulas[name];
  const alt=source.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  return `<img class="lecture-tex" data-formula="${name}" src="/neural/equations/${name}.svg" alt="${alt}" style="width:${width}em;aspect-ratio:${width}/${height}">`;
}

const displays={
  'why/1':'magnetization','budget/1':'window',
  'learn/1':'score','learn/2':'variational','learn/3':'reverse',
  'magnet/1':'boltzmann','magnet/2':'ising','magnet/3':'heat','unfold/2':'log',
  'law/1':'threshold','puzzle/4':'minimum','xray/3':'odds',
  'cube/1':'volume','cube/2':'area','cube/3':'ess'
};

export function displayEquation(host,path){
  const key=displays[path];
  if(host.dataset.equation===(key||''))return;
  host.hidden=!key;
  host.dataset.equation=key||'';
  host.innerHTML=key?tex(key):'';
}
