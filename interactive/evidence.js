function facsimile(entries,paper,base,key,full=false) {
  const {page,marks,region,text}=entries[key];
  const [x,y,w,h]=full?[0,0,...(entries[key].size??[612,792])]:region;
  const figure=document.createElement('span');
  figure.className='facsimile';
  figure.style.aspectRatio=`${w}/${h}`;
  const image=new Image();
  image.src=`${base}/${full?page:key}.webp`;
  image.alt=`arXiv:${paper}, p. ${page}: ${text}`;
  figure.append(image);
  marks.forEach(([a,b,c,d],i)=>{
    const ink=document.createElement('i');
    const top=Math.max(y,b),bottom=Math.min(y+h,d);
    ink.style.cssText=`left:${100*(a-x)/w}%;top:${100*(top-y)/h}%;width:${100*(c-a)/w}%;height:${100*(bottom-top)/h}%;--delay:${i*110}ms`;
    figure.append(ink);
  });
  return figure;
}

export function evidence({ko,notes,labels,focus={},paper=document.body.dataset.paper,base='/'+document.body.dataset.experience+'/paper',entries=JSON.parse(document.getElementById('paper-data').textContent)}) {
  const source='https://arxiv.org/pdf/'+paper;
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
  let current='',keys=[],home;
  function select(key){
    if(!keys.includes(key)||key===current)return;
    current=key;
    const entry=entries[key];
    find('.paper-top span').textContent=`arXiv:${paper}  /  p. ${entry.page}`;
    find('.cutout').replaceChildren(facsimile(entries,paper,base,key));
    find('.cutout').setAttribute('aria-label',`${t('Expand page','지면 확대')} ${entry.page}. ${entry.text}`);
    find('.annotation').textContent=notes[key][+ko];
    bar.textContent=t(`Paper p. ${entry.page} ↗`,`논문 p. ${entry.page} ↗`);
    panel.querySelectorAll('[data-cue]').forEach(b=>b.setAttribute('aria-pressed',key===b.dataset.cue));
  }
  function show(options=[],key=options[0]){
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
    const {region:column,size:[widthPt]=[612]}=entries[current];
    const page=scroll.firstElementChild;
    if(focus[current]&&scroll.classList.contains('zoomed')){
      const {top,width,height}=focus[current];
      const scale=Math.min(scroll.clientHeight/height,scroll.clientWidth/width);
      page.style.width=`${widthPt*scale}px`;
      scroll.scrollTop=top*scale;
    }else{
      page.style.removeProperty('width');
      scroll.scrollTop=marker.offsetTop-scroll.clientHeight*.35;
    }
    scroll.scrollLeft=(column[0]+column[2]/2)*scroll.firstElementChild.clientWidth/widthPt-scroll.clientWidth/2;
  }
  function expand(){
    const page=entries[current].page,link=dlg.querySelector('a');
    link.href=source+'#page='+page;link.textContent=`arXiv:${paper} · p. ${page} ↗`;
    scroll.classList.add('zoomed');scroll.replaceChildren(facsimile(entries,paper,base,current,true));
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
