const preference = matchMedia('(prefers-reduced-motion: reduce)');
const sections = [...document.querySelectorAll('.intro,.converter,.library .row,.about-copy,#how,#faq,.services .section>h1')];
const cards = [...document.querySelectorAll('.card')];
let pending = false;
function paint() {
  pending = false;
  const height = window.innerHeight;
  const nodes = sections.concat(cards);
  const bounds = nodes.map(node => node.getBoundingClientRect());
  nodes.forEach((node,i) => {
    if(preference.matches){
      node.style.removeProperty('--reveal');
      return;
    }
    const rect = bounds[i];
    const entrance = (height - rect.top) / Math.min(135,height*.18);
    const exit = rect.bottom / Math.min(155,rect.height*.65,height*.2);
    const progress = Math.max(0,Math.min(1,entrance,exit));
    node.style.setProperty('--reveal',progress.toFixed(3));
  });
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(paint)}}
sections.concat(cards).forEach(node=>node.classList.add('scroll-motion'));
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',schedule);
window.addEventListener('load',schedule);
document.addEventListener('toggle',schedule,true);
preference.addEventListener('change',schedule);
paint();
