import {tex} from '../interactive/equations.js';

const displays={
  'why/1':'magnetization','budget/1':'window',
  'learn/1':'score','learn/2':'variational','learn/3':'reverse',
  'magnet/1':'boltzmann','magnet/2':'ising','magnet/3':'heat','unfold/2':'log',
  'past/4':'screening','law/1':'threshold','puzzle/4':'minimum','xray/3':'odds',
  'cube/1':'volume','cube/2':'area','cube/3':'ess'
};

export function displayEquation(host,path){
  const key=displays[path];
  if(host.dataset.equation===(key||''))return;
  host.hidden=!key;
  host.dataset.equation=key||'';
  host.innerHTML=key?tex(key):'';
}
