// Freehand paths are drawn once. Only the chalk marks move during a reveal.
const colors=['#19262e','#1663a0','#c44731'];
function ink(d,kind=0,width=3,cls='') {
  return `<path d="${d}" class="${cls}" pathLength="1" stroke="${colors[kind]}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function lecturer(x,y,scale) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    ${ink('M-3 -38 C-32 -41 -36 -5 -12 2 C13 9 23 -16 13 -31 Q7 -41 -3 -38 M-6 4 Q-10 34 -3 61 L-21 101 M-3 61 Q10 83 16 101 M-7 14 Q-31 31 -22 44 M-7 14 L23 23 L53 -4',0,4)}
    ${ink('M50 0 l13 -23 m-9 24 l12 -23',2,3)}
    <path d="M5 -20 v2 m6 -2 v2" stroke="#172631" stroke-width="3" stroke-linecap="round"/>
  </g>`;
}
function drawing(label,content,view='0 0 600 460') {
  return `<svg class="sketch" role="img" aria-label="${label}" viewBox="${view}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
}
export function coverSketch(ko) {
  let out='';
  for(let i=0;i<4;i++) {
    out+=ink(`M${200+97*i} 68 q${i%2?7:-6} 125 1 270`,0,2.4);
    out+=ink(`M196 ${72+88*i} q156 ${i%2?-6:4} 302 1`,0,2.4);
  }
  for(let i=0;i<16;i++) {
    const x=200+(i%4)*97,y=72+Math.floor(i/4)*88;
    const special=i===2||i===6,fill=special?'#ffe166':i>=3&&i<=5?'#bcebdc':'#fffefa';
    const sign=[1,1,-1,1,1,1,0,-1,-1,1,-1,-1,1,-1,1,1][i];
    out+=`<g transform="translate(${x} ${y}) rotate(${(i*7)%11-5})"><path d="M0 -29 C35 -31 41 21 9 28 C-28 37 -42 -17 -11 -28 L1 -29" fill="${fill}" stroke="#152530" stroke-width="3"/>${sign?ink(`M0 ${sign*15} l1 ${-sign*30} m-9 ${sign*10} l9 ${-sign*10} l9 ${sign*11}`,sign>0?1:2,3.8):'<text text-anchor="middle" y="16" font-size="46">?</text>'}</g>`;
  }
  out+=ink('M356 63 C363 15 441 24 435 78 S351 132 354 65 M358 58 Q371 25 409 35',2,3.5,'drawn');
  out+=ink('M443 75 Q577 89 439 158 m12 -21 l-12 21 25 1',2,3.4,'drawn');
  out+=lecturer(69,302,1.31)+ink('M61 230 L37 205 C-39 155 -7 60 88 64 C179 64 193 186 78 205 L61 230',0,2.3);
  out+=`<g class="scrawl" transform="rotate(-6 72 140)" text-anchor="middle"><text x="70" y="125" font-size="26">${ko?'바로 위인데':'Right above'}</text><text x="70" y="161" font-size="26">${ko?'안 보여?':'me?!'}</text></g>`;
  out+=ink('M182 401 Q323 388 526 399',1,3,'drawn');
  out+=`<text class="scrawl" x="354" y="434" text-anchor="middle" font-size="25" fill="#1663a0">${ko?'딱 세 칸만 기억한다면?':'What if you remember only three?'}</text>`;
  return drawing(ko?'세 칸만 기억하는 자석과 바로 위 이웃':'A forgetful magnet and its neighbor',out,'-25 0 595 460');
}
export function lawSketch(ko) {
  let out='';
  for(let i=0;i<4;i++)out+=ink(`M${60+68*i} 251 q128 ${-290+i*18} 272 0`,i===2?2:0,i===2?4:1.6,'drawn');
  for(let i=0;i<8;i++)out+=`<g transform="translate(${60+i*68} 252)"><circle r="24" stroke="#16232a" stroke-width="2" fill="${[2,6].includes(i)?'#ffe166':'#fffefa'}"/><text y="10" text-anchor="middle" font-size="30">${i+1}</text></g>`;
  out+=ink('M193 291 l1 14 275 -2 1 -14',2,3,'drawn');
  out+=`<text x="327" y="356" font-size="43" text-anchor="middle" fill="#bb422f">7 − 3 = 4</text><text x="300" y="72" font-size="34" text-anchor="middle">${ko?'가장 긴 결합을 찾으세요':'Find the longest link'}</text>`;
  return drawing(ko?'가로 4칸 격자의 첫 두 줄':'First two rows of a four-wide grid',out,'0 0 600 400');
}
