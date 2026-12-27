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


/* Immersive ambient scene: animated wireframe constellation with scroll depth */
(function(){
 const canvas=document.getElementById('ambient-scene');
 if(!canvas||!canvas.getContext)return;
 const ctx=canvas.getContext('2d',{alpha:true});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const coarse=matchMedia('(pointer: coarse)').matches;
 let w=0,h=0,dpr=1,points=[],raf=0,last=0,scroll=0,px=.5,py=.5;
 const resize=()=>{
  dpr=Math.min(devicePixelRatio||1,1.6);w=innerWidth;h=innerHeight;
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  canvas.style.width=w+'px';canvas.style.height=h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);
  const count=Math.min(95,Math.max(34,Math.round(w*h/14500)));
  points=Array.from({length:count},(_,i)=>({x:Math.random()*w,y:Math.random()*h,z:.25+Math.random()*.75,r:.5+Math.random()*1.2,a:Math.random()*Math.PI*2,s:.0003+Math.random()*.0005}));
 };
 const draw=(time)=>{
  if(document.hidden){raf=0;return}
  if(time-last<32&&!reduced){raf=requestAnimationFrame(draw);return}last=time;
  ctx.clearRect(0,0,w,h);
  const drift=scroll*.00016,ox=(px-.5)*20,oy=(py-.5)*16;
  const nodes=points.map(p=>{
   const wave=Math.sin(time*p.s+p.a);
   return {x:p.x+ox+wave*12,y:p.y+oy+Math.cos(time*p.s+p.a)*10-scroll*.035*p.z,z:p.z,r:p.r};
  });
  const max=coarse?105:145;
  for(let i=0;i<nodes.length;i++)for(let k=i+1;k<nodes.length;k++){
   const a=nodes[i],b=nodes[k],dx=a.x-b.x,dy=a.y-b.y,dist=Math.hypot(dx,dy);
   if(dist<max){ctx.strokeStyle='rgba(103,205,224,'+((1-dist/max)*.15*Math.min(a.z,b.z))+')';ctx.lineWidth=.65;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
  }
  nodes.forEach((p,i)=>{
   ctx.beginPath();ctx.fillStyle=i%9===0?'rgba(211,185,137,.72)':'rgba(119,222,237,'+(.22+p.z*.42)+')';ctx.arc(p.x,p.y,p.r*p.z,0,Math.PI*2);ctx.fill();
  });
  // A slow orbital wireframe on the right side, kept behind the content.
  const cx=w*(w<700?.78:.78),cy=h*(w<700?.30:.48),radius=Math.min(w,h)*.19;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(time*.000035+drift);
  for(let ring=0;ring<3;ring++){
   ctx.beginPath();ctx.ellipse(0,0,radius*(1-ring*.18),radius*(.3+ring*.08),ring*.75,0,Math.PI*2);
   ctx.strokeStyle='rgba(105,208,228,'+(0.11-ring*.022)+')';ctx.lineWidth=1;ctx.stroke();
  }
  ctx.restore();
  if(!reduced)raf=requestAnimationFrame(draw);
 };
 addEventListener('resize',resize,{passive:true});
 addEventListener('scroll',()=>{scroll=scrollY},{passive:true});
 if(!coarse)addEventListener('pointermove',e=>{px=e.clientX/w;py=e.clientY/h},{passive:true});
 resize();draw(0);
 if(reduced){canvas.style.opacity='.3'}
})();

/* Cinematic section arrival, progress markers and subtle page-wipe on navigation */
(function(){
 const sections=[...document.querySelectorAll('.cinematic-section')];
 if('IntersectionObserver'in window){
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){entry.target.classList.add('scene-in');observer.unobserve(entry.target)}
  }),{threshold:.12});
  sections.forEach(s=>observer.observe(s));
 }
 const wipe=document.querySelector('.page-wipe');
 if(wipe&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.querySelectorAll('a[href^="#"]').forEach(link=>{
   link.addEventListener('click',()=>{
    wipe.classList.remove('active');void wipe.offsetWidth;wipe.classList.add('active');
   });
  });
 }
 // Tilt follows the cursor only on fine pointers. Touch devices retain a clean static card.
 if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  document.querySelectorAll('.pcard').forEach(card=>{
   card.addEventListener('pointermove',e=>{
    const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
    card.style.setProperty('--tilt-x',(-y*4).toFixed(2)+'deg');
    card.style.setProperty('--tilt-y',(x*5).toFixed(2)+'deg');
    card.style.transform='perspective(1100px) rotateX(var(--tilt-x)) rotateY(var(--tilt-y)) translateY(-6px)';
   });
   card.addEventListener('pointerleave',()=>{card.style.transform='';card.style.removeProperty('--tilt-x');card.style.removeProperty('--tilt-y')});
  });
 }
})();


/* Interactive skills constellation: keyboard and pointer accessible domain selector */
(function(){
 const data={
  cloud:{number:'DOMAIN / 01',title:'Cloud Infrastructure',description:'Designing and operating AWS infrastructure with a focus on secure access, availability and cost-aware architecture.',tags:['EC2','VPC','IAM','S3','RDS','DynamoDB','Lambda','EKS','CloudFormation','CloudWatch','Route 53','ALB','Auto Scaling','Cost Optimisation']},
  delivery:{number:'DOMAIN / 02',title:'CI/CD & Infrastructure as Code',description:'Automating delivery workflows and repeatable infrastructure provisioning across development, staging and production environments.',tags:['Jenkins','GitHub Actions','Terraform','Ansible','Release Engineering','Configuration Management','Remote State']},
  containers:{number:'DOMAIN / 03',title:'Containers & GitOps',description:'Building container workflows and Kubernetes delivery practices with declarative deployments and controlled rollout strategies.',tags:['Docker','Kubernetes','EKS','Helm','ArgoCD','ECR','Zero-Downtime Rolling Updates']},
  observability:{number:'DOMAIN / 04',title:'Observability & SRE',description:'Improving service visibility and incident response through metrics, dashboards, alerting and operational analysis.',tags:['Prometheus','Grafana','CloudWatch','SLA/SLO Monitoring','On-Call Support','Root Cause Analysis','Incident Response']},
  security:{number:'DOMAIN / 05',title:'DevSecOps',description:'Embedding security checks into delivery pipelines and applying least-privilege access and secrets-management practices.',tags:['SonarQube','Trivy','OWASP Dependency-Check','Least-Privilege IAM','Secrets Management']},
  ai:{number:'DOMAIN / 06',title:'AI-Assisted Engineering',description:'Using AI development assistants to accelerate implementation, troubleshoot code and support day-to-day engineering workflows.',tags:['Claude Code','Cursor','GitHub Copilot','ChatGPT']},
  tools:{number:'DOMAIN / 07',title:'Scripting & Engineering Tools',description:'Working across Linux environments, scripting, source control and relational database administration.',tags:['Python','Bash','Linux','Git','MySQL']}
 };
 const nodes=[...document.querySelectorAll('.skill-node')],title=document.getElementById('skill-title'),description=document.getElementById('skill-description'),number=document.getElementById('skill-number'),tags=document.getElementById('skill-tags');
 if(!nodes.length||!title||!description||!number||!tags)return;
 function select(node){
  const item=data[node.dataset.skill];if(!item)return;
  nodes.forEach(n=>{const active=n===node;n.classList.toggle('is-active',active);n.setAttribute('aria-pressed',String(active))});
  number.textContent=item.number;title.textContent=item.title;description.textContent=item.description;
  tags.replaceChildren(...item.tags.map(tag=>{const span=document.createElement('span');span.textContent=tag;return span}));
 }
 nodes.forEach((node,index)=>{node.addEventListener('click',()=>select(node));node.addEventListener('keydown',event=>{if(!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp'].includes(event.key))return;event.preventDefault();const delta=['ArrowRight','ArrowDown'].includes(event.key)?1:-1;nodes[(index+delta+nodes.length)%nodes.length].focus()})});
})();
