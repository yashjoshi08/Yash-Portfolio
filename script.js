const $=s=>document.querySelector(s),$$=s=>document.querySelectorAll(s);
const nav=$('#nav'),bar=$('#progress'),hero=$('.hero>img');
addEventListener('scroll',()=>{
  nav.classList.toggle('solid',scrollY>40);
  const h=document.documentElement.scrollHeight-innerHeight;
  bar.style.width=(h>0?scrollY/h*100:0)+'%';
  if(hero&&innerWidth>800&&scrollY<innerHeight)hero.style.marginTop=(scrollY*.15)+'px';
},{passive:true});
$$('.card').forEach(c=>c.addEventListener('click',()=>c.classList.toggle('open')));
$('#yr').textContent=new Date().getFullYear();

// intro splash (once per session)
const splash=$('#splash');let seen=false;
try{seen=sessionStorage.getItem('intro')}catch(e){}
const start=()=>{splash.classList.add('hide');document.body.classList.add('ready')};
if(seen){splash.style.display='none';document.body.classList.add('ready')}
else{
  const reduceMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduceMotion)start();else setTimeout(start,650);
  try{sessionStorage.setItem('intro','1')}catch(e){}
}

// scroll reveal with stagger
const targets=$$('.row h2,.note,.sg h3,.card,.pcard,.tl-item,.tl-now,.logo-tile,.num,.chips,.contact>*');
targets.forEach(el=>{
  el.classList.add('reveal');
  const sibs=[...el.parentElement.children];
  el.style.transitionDelay=Math.min(sibs.indexOf(el),6)*90+'ms';
});
const count=el=>{
  const to=parseFloat(el.dataset.count),dec=+el.dataset.dec||0,suf=el.dataset.suf||'';
  if(!Number.isFinite(to))return;
  const reduceMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reduceMotion){el.textContent=to.toFixed(dec)+suf;return;}
  const t0=performance.now();
  (function f(t){const p=Math.min((t-t0)/900,1),e=1-Math.pow(1-p,3);
    el.textContent=(to*e).toFixed(dec)+suf;if(p<1)requestAnimationFrame(f)})(t0);
};
if('IntersectionObserver' in window){
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting)return;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-count]').forEach(count);
    io.unobserve(e.target);
  }),{threshold:.15});
  targets.forEach(t=>io.observe(t));
}else{
  targets.forEach(t=>{t.classList.add('in');t.querySelectorAll('[data-count]').forEach(count)});
}
// hero stats count-up after intro
setTimeout(()=>$$('.stats [data-count]').forEach(count),seen?300:1700);
targets.forEach(el=>el.addEventListener('transitionend',e=>{if(e.propertyName==='transform'&&el.classList.contains('in'))el.classList.add('done')}));

// desktop slider arrows (only where a row overflows)
$$('.slider:not(.tiles)').forEach(s=>{
  const w=document.createElement('div');w.className='sw';
  s.parentNode.insertBefore(w,s);w.appendChild(s);
  [['l','\u2039',-1],['r','\u203A',1]].forEach(([k,t,d])=>{
    const b=document.createElement('button');b.className='arrow '+k;b.type='button';
    b.setAttribute('aria-label',d<0?'Scroll left':'Scroll right');b.textContent=t;
    b.addEventListener('click',()=>s.scrollBy({left:d*s.clientWidth*.8,behavior:'smooth'}));
    w.appendChild(b);
  });
  const chk=()=>w.classList.toggle('over',s.scrollWidth>s.clientWidth+4);
  chk();addEventListener('resize',chk);
});


// Subtle pointer ambience and scroll-aware navigation. Both degrade safely.
const finePointer=window.matchMedia&&window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const reducedMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(finePointer&&!reducedMotion){
  let pointerFrame=0;
  addEventListener('pointermove',e=>{
    if(pointerFrame)return;
    pointerFrame=requestAnimationFrame(()=>{
      document.documentElement.style.setProperty('--pointer-x',e.clientX+'px');
      document.documentElement.style.setProperty('--pointer-y',e.clientY+'px');
      document.body.classList.add('pointer-glow');
      pointerFrame=0;
    });
  },{passive:true});
  addEventListener('pointerleave',()=>document.body.classList.remove('pointer-glow'));
}

const sectionLinks=[...document.querySelectorAll('.nav nav a[href^="#"]')];
const observedSections=sectionLinks
  .map(link=>document.querySelector(link.getAttribute('href')))
  .filter(Boolean);
if('IntersectionObserver' in window&&sectionLinks.length&&observedSections.length){
  const activeSections=new IntersectionObserver(entries=>{
    entries.forEach(entry=>{
      if(!entry.isIntersecting)return;
      sectionLinks.forEach(link=>{
        if(link.getAttribute('href')==='#'+entry.target.id){
          link.setAttribute('aria-current','location');
        }else{
          link.removeAttribute('aria-current');
        }
      });
    });
  },{rootMargin:'-22% 0px -62% 0px',threshold:0});
  observedSections.forEach(section=>activeSections.observe(section));
}


// Accessible mobile navigation
const navToggle=$('.nav-toggle');
const primaryNavigation=$('#primary-navigation');
if(navToggle&&primaryNavigation){
  const closeNavigation=()=>{
    nav.classList.remove('menu-open');
    navToggle.setAttribute('aria-expanded','false');
    navToggle.setAttribute('aria-label','Open navigation menu');
  };
  navToggle.addEventListener('click',()=>{
    const isOpen=navToggle.getAttribute('aria-expanded')==='true';
    nav.classList.toggle('menu-open',!isOpen);
    navToggle.setAttribute('aria-expanded',String(!isOpen));
    navToggle.setAttribute('aria-label',isOpen?'Open navigation menu':'Close navigation menu');
  });
  primaryNavigation.querySelectorAll('a').forEach(link=>link.addEventListener('click',closeNavigation));
  document.addEventListener('keydown',event=>{if(event.key==='Escape')closeNavigation()});
  document.addEventListener('click',event=>{
    if(!nav.contains(event.target))closeNavigation();
  });
  addEventListener('resize',()=>{if(innerWidth>800)closeNavigation()});
}


/* Lightweight pointer-driven depth for project cards and hero imagery */
(function cinematicDepth(){
  const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine=window.matchMedia&&window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if(reduce||!fine)return;
  const cards=[...document.querySelectorAll('.pcard')];
  cards.forEach(card=>{
    let frame=0;
    card.addEventListener('pointermove',event=>{
      if(frame)return;
      frame=requestAnimationFrame(()=>{
        const rect=card.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width;
        const y=(event.clientY-rect.top)/rect.height;
        card.style.setProperty('--card-x',(x*100).toFixed(1)+'%');
        card.style.setProperty('--card-y',(y*100).toFixed(1)+'%');
        card.style.transform='perspective(1000px) rotateX('+((.5-y)*3.2).toFixed(2)+'deg) rotateY('+((x-.5)*3.8).toFixed(2)+'deg) translateY(-3px)';
        frame=0;
      });
    },{passive:true});
    card.addEventListener('pointerleave',()=>{
      card.style.transform='';
      card.style.removeProperty('--card-x');
      card.style.removeProperty('--card-y');
    });
  });
  const heroImage=document.querySelector('.hero>img');
  if(heroImage){
    let frame=0;
    addEventListener('pointermove',event=>{
      if(innerWidth<=800||frame)return;
      frame=requestAnimationFrame(()=>{
        const x=(event.clientX/innerWidth-.5)*2;
        const y=(event.clientY/innerHeight-.5)*2;
        heroImage.style.setProperty('--hero-shift-x',(x*5).toFixed(1)+'px');
        heroImage.style.setProperty('--hero-shift-y',(y*4).toFixed(1)+'px');
        frame=0;
      });
    },{passive:true});
    addEventListener('pointerleave',()=>{
      heroImage.style.removeProperty('--hero-shift-x');
      heroImage.style.removeProperty('--hero-shift-y');
    });
  }
})();
