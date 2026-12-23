const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=v=>Math.min(1,Math.max(0,v));
const hero=$('.hero'), sec=$('.projects'), track=$('.track'), proc=$('.proc'), laptop=$('.laptop');
let dist=0;
if(!calm){
  document.documentElement.classList.add('js');
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.15});
  $$('.up,.chips li').forEach((el,i)=>{el.style.transitionDelay=(i%6)*60+'ms';io.observe(el)});
  // count the hero numbers up on load
  $$('[data-n]').forEach(b=>{const n=+b.dataset.n,t0=performance.now();(function tick(t){const p=clamp((t-t0)/1600);b.textContent=Math.round(n*p);if(p<1)requestAnimationFrame(tick)})(t0)});
  // 3D tilt on project thumbnails
  $$('.shot').forEach(s=>{
    s.onpointermove=e=>{const r=s.getBoundingClientRect();s.style.transform=`perspective(800px) rotateY(${((e.clientX-r.left)/r.width-.5)*10}deg) rotateX(${(.5-(e.clientY-r.top)/r.height)*10}deg)`};
    s.onpointerleave=()=>s.style.transform='';
  });
}
function layout(){
  const pin=!calm&&innerWidth>900&&innerHeight>600;
  sec.classList.toggle('pinned',pin);
  dist=pin?Math.max(0,track.scrollWidth-innerWidth):0;
  sec.style.height=pin?dist+innerHeight+'px':'';
  track.style.transform='';
}
function update(){
  const vh=innerHeight;
  $('#bar').style.transform=`scaleX(${scrollY/(document.documentElement.scrollHeight-vh)||0})`;
  if(!calm){
    const p=clamp(scrollY/(hero.offsetHeight-vh));
    $('.giant').style.transform=`scale(${1+p*.7})`;
    $('.giant').style.opacity=1-p*.6;
    $('.person').style.transform=`scale(${1+p*.14})`;
    $('.name').style.transform=`translateY(${-p*60}px)`;
    $('.stats').style.transform=`translateX(${p*40}px)`;
  }
  if(dist) track.style.transform=`translateX(${-clamp(-sec.getBoundingClientRect().top/dist)*dist}px)`;
  const q=calm?1:clamp((vh*.7-proc.getBoundingClientRect().top)/proc.offsetHeight);
  proc.style.setProperty('--p',q);
  $$('.proc li').forEach((li,i)=>li.classList.toggle('on',calm||q>i/5));
  // laptop lid opens as the contact section arrives
  const o=calm?1:clamp((vh-laptop.getBoundingClientRect().top)/(vh*.6));
  laptop.style.setProperty('--open',-(1-o)*85+'deg');
}
let busy=false;
addEventListener('scroll',()=>{if(!busy){busy=true;requestAnimationFrame(()=>{busy=false;update()})}},{passive:true});
addEventListener('resize',()=>{layout();update()});
track.addEventListener('focusin',e=>{if(dist&&e.target.matches(':focus-visible'))scrollTo({top:sec.offsetTop+Math.min(dist,Math.max(0,e.target.closest('.card').offsetLeft-innerWidth*.1)),behavior:'instant'})});
layout();update();

// Cinematic layer: cursor light, depth parallax, rising embers, scroll-driven band
if(!calm){
  let mx=0,my=0;
  addEventListener('pointermove',e=>{
    mx=e.clientX/innerWidth-.5; my=e.clientY/innerHeight-.5;
    $('#glow').style.transform=`translate(${e.clientX}px,${e.clientY}px)`;
  });
  const cv=$('#embers'), c=cv.getContext('2d');
  const dots=Array.from({length:90},()=>({x:Math.random(),y:Math.random(),r:Math.random()*2+.4,v:Math.random()*.0012+.0004}));
  const band=$('.band div');
  let x=0,last=scrollY;
  (function frame(t){
    requestAnimationFrame(frame);
    const speed=Math.abs(scrollY-last); last=scrollY;
    x=(x+1+speed*.3)%(band.offsetWidth/2||1);
    band.style.transform=`translateX(${-x}px)`;
    if(hero.getBoundingClientRect().bottom<0) return;
    if(cv.width!==cv.clientWidth||cv.height!==cv.clientHeight){cv.width=cv.clientWidth;cv.height=cv.clientHeight}
    c.clearRect(0,0,cv.width,cv.height);
    c.fillStyle='#ff3b30';
    for(const d of dots){
      d.y-=d.v*(1+speed*.1); if(d.y<0){d.y=1;d.x=Math.random()}
      c.globalAlpha=d.y*.8;
      c.beginPath(); c.arc(d.x*cv.width+Math.sin(t*.001+d.r*9)*14,d.y*cv.height,d.r,0,7); c.fill();
    }
    $('.giant').style.translate=`${mx*-30}px ${my*-18}px`;
    $('.person').style.marginLeft=`${mx*22}px`;
  })(0);
}

// Reliable resume download across both web servers (http/https) and local files (file://)
const resumeBtn=$('#download-resume');
if(resumeBtn){
  const triggerBlobDownload=(blob,filename)=>{
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;
    a.download=filename;
    a.style.display='none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  };
  const base64ToBlob=(b64,type)=>{
    const bin=atob(b64);
    const bytes=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
    return new Blob([bytes],{type});
  };
  resumeBtn.addEventListener('click',async e=>{
    const filename=resumeBtn.getAttribute('download')||'Harish_Kumar_Resume.pdf';
    const href=resumeBtn.getAttribute('href');
    e.preventDefault();
    if(location.protocol!=='file:'&&href){
      try{
        const res=await fetch(href,{cache:'no-cache'});
        if(res.ok){
          const buf=await res.arrayBuffer();
          triggerBlobDownload(new Blob([buf],{type:'application/pdf'}),filename);
          return;
        }
      }catch{}
    }
    if(window.RESUME_PDF_BASE64){
      try{
        triggerBlobDownload(base64ToBlob(window.RESUME_PDF_BASE64,'application/pdf'),filename);
        return;
      }catch{}
    }
    if(href){
      const fallback=document.createElement('a');
      fallback.href=href;
      fallback.download=filename;
      fallback.target='_blank';
      fallback.rel='noopener';
      document.body.appendChild(fallback);
      fallback.click();
      fallback.remove();
    }
  });
}
