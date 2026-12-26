// Full-screen step reader shared by interactive articles.
// It owns navigation, progress, hash routing, fullscreen, keyboard and swipe
// input, auto-fit, and the lessonstep/lessonleave events on rendered views.
// Everything an article says or draws comes in through the options.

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

const ignored=()=>{};

/**
 * reader({
 *   chapters,          // [{name, steps:[{path:'key/n', title, copy, view, action?, step?, cues?}]}]
 *                      // view 'cover' shows the cover; chapter/position are filled in when absent.
 *   render,            // (content, view, step) => root element | null; root receives lessonstep/lessonleave
 *   ko=false,          // Korean labels for the built-in controls
 *   cover=null,        // element with .cover-inner, optional .hero and .start
 *   main=<main>,       // element that receives the lesson
 *   source=null,       // {panel, bar, show(cues, ...rest), select?} paper panel; omit for none
 *   equation=null,     // (node, path) => void fills the board equation; omit for none
 *   detail,            // (step, view) => lessonstep detail; default {step: step.step}
 *   narrate,           // (step) => [title, copy] | null overrides the step text
 *   redirect,          // (index, step) => index, e.g. to guard a deep link
 *   alias,             // (path) => path maps old or shortcut hashes
 *   onMove,            // (delta, step) => void before a back/next move
 *   swipeIgnore='',    // extra selector whose touches never swipe
 *   setup,             // (api) => void runs before the first route; attach listeners here
 * }) => api {main, steps, routes, current(), root(), go(i, replace), move(delta),
 *            transport(i), tell(title, copy, path), fit()}
 */
export function reader(options){
  const {chapters,render,ko=false,cover=null,source=null,equation:drawEquation=null,
    detail=s=>({step:s.step}),narrate=()=>null,redirect=i=>i,alias=p=>p,onMove=ignored,
    swipeIgnore='',setup=ignored}=options;
  const t=(en,kr)=>ko?kr:en;
  for(const chapter of chapters)for(const [i,s] of chapter.steps.entries()){
    s.chapter??=chapter;s.position??=i+1;
  }
  const steps=chapters.flatMap(group=>group.steps);
  const routes=new Map(steps.map((s,i)=>[s.path,i]));
  const link=document.querySelector('.lang'),other=link?.href;
  const main=options.main??document.querySelector('main');main.tabIndex=-1;
  let index=-1,activeRoot=null;
  const current=()=>steps[index];

  const full=element('button','full');
  if(document.fullscreenEnabled){
    document.querySelector('nav')?.append(full);
    const label=()=>{full.textContent=document.fullscreenElement?t('Exit ⤢','종료 ⤢'):t('Full screen ⤢','전체 화면 ⤢');};
    label();document.addEventListener('fullscreenchange',label);
    full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{full.hidden=true;}};
  }
  const lesson=element('section','lesson');
  const fixed=element('div','fixed-board'),board=element('div','board-copy');
  const label=element('div','eyebrow'),title=element('h2','step-heading'),copy=element('p','step-copy');
  board.append(label,title,copy);fixed.append(board);
  const rail=element('div','subdeck'),pane=element('div','sub-viewport'),content=element('div','sub-content');
  pane.append(content);rail.append(pane);
  lesson.append(...(cover?[cover]:[]),fixed,rail);main.replaceChildren(lesson);
  const fitCover=cover?fit(cover,cover.querySelector('.cover-inner')??cover):ignored;
  const fitBoard=fit(fixed,board),fitLab=fit(pane,content);
  const transport=element('div','transport');
  const back=element('button','back',t('← Back','← 이전'));
  const forward=element('button','forward');
  const track=element('div','tracks'),counter=element('span','counter');
  counter.setAttribute('aria-live','polite');
  const progress=element('div','progress-stack');
  progress.append(counter,track);
  for(const [number,chapter] of chapters.entries()){
    const b=element('button','');b.dataset.index=number;
    b.title=`${number+1}. ${chapter.steps.length===1&&chapter.steps[0].title||chapter.name}`;b.setAttribute('aria-label',b.title);
    b.onclick=()=>go(steps.indexOf(chapter.steps[0]));track.append(b);
  }
  transport.append(back,progress,forward);document.body.append(transport);
  const mobileBar=element('div','mobile-board');
  const mobileTitle=element('strong',''),mobileText=element('span','');
  mobileBar.append(mobileTitle,...(source?[source.bar]:[]),mobileText);main.prepend(mobileBar);
  const phone=matchMedia('(max-width:860px) and (orientation:portrait)');
  const equation=drawEquation?element('div','lecture-equation'):null;
  function fitScene(){fitCover();fitBoard();fitLab();}
  function placeEquation(){
    equation&&(phone.matches?mobileText:copy).before(equation);
    fitScene();
  }
  phone.addEventListener('change',placeEquation);
  placeEquation();
  function tell(heading,description,path=current().path){
    if(equation)drawEquation(equation,path);
    title.textContent=heading;copy.textContent=description;
    mobileTitle.textContent=heading;mobileText.textContent=description;
  }
  function leave(){
    activeRoot?.dispatchEvent(new Event('lessonleave'));
    activeRoot=null;
  }
  function renderLab(view){
    const s=current();
    activeRoot=render(content,view,s)??null;
    lesson.dataset.view=view;
    if(activeRoot)activeRoot.dispatchEvent(new CustomEvent('lessonstep',{detail:detail(s,view)}));
    fitScene();
  }
  function transportTo(target,replace=false){
    index=target;
    const s=current(),{chapter,position}=s;
    lesson.dataset.slide=s.path.split('/')[0];
    const chapterLabel=chapter.steps.length===1?chapter.name:`${chapter.name} ${position}/${chapter.steps.length}`;
    label.textContent=chapterLabel;
    for(const [i,b] of [...track.children].entries())b.setAttribute('aria-current',chapters[i]===chapter?'step':'false');
    counter.textContent=`${chapterLabel} · ${t('Total','전체')} ${index+1}/${steps.length}`;
    back.disabled=index===0;
    const next=steps[(index+1)%steps.length];
    forward.textContent=`${next.action??t('Next','다음')} ${index===steps.length-1?'↺':'→'}`;
    const hash='#'+s.path;
    if(replace)history.replaceState(history.state,'',hash);
    else if(location.hash!==hash)history.pushState({from:location.hash},'',hash);
    if(link)link.href=other+hash;
  }
  function go(target,replace=false){
    if(target<0||target>=steps.length)return;
    target=redirect(target,steps[target]);
    const s=steps[target];
    leave();transportTo(target,replace);
    const {view,cues}=s;
    const opening=Boolean(cover)&&view==='cover';
    if(cover)cover.hidden=!opening;
    fixed.hidden=rail.hidden=opening;
    if(source)(opening?cover.querySelector('.hero')??cover:board).append(source.panel);
    const told=narrate(s);
    if(told)tell(...told);else tell(s.title??'',s.copy??'');
    source?.show(cues);
    mobileBar.hidden=opening;
    if(opening){content.replaceChildren();fitCover();}
    else renderLab(view);
    if(!phone.matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      board.animate([{opacity:.25,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:260});
    }
    main.focus({preventScroll:true});
  }
  function move(delta){
    if(document.querySelector('dialog[open]'))return;
    onMove(delta,current());
    const next=index+delta;
    if(delta<0&&next>=0&&history.state?.from==='#'+steps[next].path)history.back();
    else go(next===steps.length?0:next);
  }
  back.onclick=()=>move(-1);forward.onclick=()=>move(1);
  const start=cover?.querySelector('.start');
  if(start)start.onclick=e=>{e.preventDefault();move(1);};

  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.target.closest('input,select,textarea,canvas,svg[tabindex],summary,[contenteditable=true]'))return;
    if(e.key===' '&&e.target.closest('button,a'))return;
    if(['ArrowRight','ArrowDown','PageDown',' ','ArrowLeft','ArrowUp','PageUp','Home','End'].includes(e.key)){
      e.preventDefault();if(e.repeat)return;
      if(e.key==='Home')go(0);
      else if(e.key==='End')go(steps.length-1);
      else move(['ArrowLeft','ArrowUp','PageUp'].includes(e.key)?-1:1);
    }
  });
  const still='canvas,input,button,select,a,summary'+(swipeIgnore?','+swipeIgnore:'');
  let origin;
  main.addEventListener('touchstart',e=>{
    origin=e.touches.length===1&&!e.target.closest(still)?e.touches[0]:null;
  },{passive:true});
  main.addEventListener('touchcancel',()=>origin=null);
  main.addEventListener('touchend',e=>{
    if(!origin)return;
    const dx=origin.clientX-e.changedTouches[0].clientX,dy=origin.clientY-e.changedTouches[0].clientY;origin=null;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)move(Math.sign(dx));
  });
  function fromHash(){
    const [key,number='1']=location.hash.slice(1).split('/');
    go(routes.get(alias(key+'/'+number))??routes.get(key+'/1')??0,true);
  }
  const api={main,steps,routes,current,root:()=>activeRoot,go,move,transport:transportTo,tell,fit:fitScene};
  setup(api);
  document.documentElement.classList.add('presenting');
  addEventListener('hashchange',fromHash);fromHash();
  return api;
}
