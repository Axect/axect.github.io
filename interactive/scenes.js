import {reader,element} from './reader.js';

const ko=document.documentElement.lang==='ko';
const cover=document.querySelector('#cover');
const chapters=[{name:ko?'시작':'Start',steps:[{path:'cover/1',view:'cover',action:ko?'처음부터':'Restart'}]}];
const hero=cover.querySelector('.hero');
const contents=element('ol','scene-index');
for(const scene of document.querySelectorAll('#reading > .scene')){
  const name=scene.querySelector('h2').textContent;
  const path=scene.dataset.sceneId+'/1';
  const step={path,title:name,action:scene.dataset.stepLabel||undefined,copy:scene.querySelector('p').textContent,view:scene.querySelector('.scene-panel')};
  chapters.push({name:ko?'본문':'Story',steps:[step]});
  if(!hero.childElementCount){
    const link=element('a','',name);link.href='#'+path;
    const row=element('li','');row.append(link);contents.append(row);
  }
}
if(contents.childElementCount)hero.append(contents);
const paper=document.querySelector('#references');
if(paper){
  paper.remove();
  chapters.push({name:ko?'논문':'Paper',steps:[{path:'paper/1',title:ko?'논문 읽기':'Read the paper',view:paper}]});
}
reader({ko,cover,chapters,render(content,view){content.replaceChildren(view);return view;}});
