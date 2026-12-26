const formulas=JSON.parse(document.getElementById('math-data').textContent);

export function tex(name){
  const {width,height,tex:source}=formulas[name];
  const alt=source.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
  return `<img class="lecture-tex" data-formula="${name}" src="/${document.body.dataset.experience}/equations/${name}.svg" alt="${alt}" style="width:${width}em;aspect-ratio:${width}/${height}">`;
}

