import {unfold, puzzle} from './order.js';
import {present} from './deck.js';

const ko = document.documentElement.lang === 'ko';

async function loadLab(el) {
  const module=await import(`./${el.dataset.lab}.js`);
  module.default(el,ko);
}

const mounted=[];
for (const el of document.querySelectorAll('[data-lab]')) {
  const name=el.dataset.lab;
  if(name==='unfold') unfold(el,ko);
  else if(name==='puzzle') puzzle(el,ko);
  else mounted.push(loadLab(el));
}

await Promise.all(mounted);
present(ko);
