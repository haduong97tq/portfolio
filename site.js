(() => {
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const motion=matchMedia('(prefers-reduced-motion: reduce)');

const code=$('.code');
let start=performance.now(),timer;
function timecode(){
 const f=Math.floor((performance.now()-start)*.025);
 code.textContent=[Math.floor(f/90000)%24,Math.floor(f/1500)%60,Math.floor(f/25)%60,f%25].map(v=>String(v).padStart(2,'0')).join(':');
}
function tick(){
 clearInterval(timer);
 if(!motion.matches&&!document.hidden&&code.getBoundingClientRect().bottom>0)timer=setInterval(timecode,80)
}
new IntersectionObserver(tick).observe(code);
document.addEventListener('visibilitychange',tick);motion.addEventListener('change',tick);
const links=$('.links'),menu=$('.hamburger');
function nav(open){menu.setAttribute('aria-expanded',String(open));links.classList.toggle('open',open)}
menu.addEventListener('click',()=>nav(!links.classList.contains('open')));
document.addEventListener('click',e=>{if(!menu.contains(e.target))nav(false)});
document.addEventListener('focusin',e=>{if(!e.target.closest('header'))nav(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&links.classList.contains('open')){nav(false);menu.focus()}});
const anchors=$$('.links a');
function track(){
 const active=$('#kenh').getBoundingClientRect().top<=135||window.innerHeight+scrollY>=document.body.scrollHeight-2?2:$('#du-an').getBoundingClientRect().top<=135?1:0;
 anchors.forEach((a,i)=>{if(i===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
// Load artwork near the viewport. Video sources stay inactive until hover.
const covers = new IntersectionObserver(entries=>{
 for(const {target:img,isIntersecting} of entries){
  if(!isIntersecting)continue;
  covers.unobserve(img);
  img.addEventListener('load',()=>img.classList.add('loaded'),{once:true});
  if(img.dataset.cover)img.srcset=img.dataset.cover;
  img.src=img.dataset.full;
 }
},{rootMargin:'180px 0px'});
$$('img[data-full]').forEach(img=>covers.observe(img));

const header=$('header'),reading=$('.reading'),hero=$('.cover'),spot=$('.spot'),camera=$('.camera'),timeline=$('.timeline');
let scrollFrame=0;
function position(){
 scrollFrame=0;
 const limit=document.documentElement.scrollHeight-innerHeight;
 const part=limit>0?Math.min(1,Math.max(0,scrollY/limit)):0;
 header.classList.toggle('scrolled',scrollY>8);
 reading.style.transform='scaleX('+part+')';
 track();
}
function updatePosition(){if(!scrollFrame)scrollFrame=requestAnimationFrame(position)}
window.addEventListener('scroll',updatePosition,{passive:true});
window.addEventListener('resize',updatePosition);
new ResizeObserver(updatePosition).observe(document.body);
updatePosition();
const inView=new IntersectionObserver(entries=>{
 for(const e of entries)e.target.classList.toggle('asleep',!e.isIntersecting);
});
[hero,$('.strip')].forEach(el=>inView.observe(el));
const pointerOK=matchMedia('(any-hover:hover) and (any-pointer:fine)');
let pendingMove=0;
function resetCover(){
 cancelAnimationFrame(pendingMove);
 spot.classList.remove('on');
 camera.style.translate=timeline.style.translate='';
}
hero.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||!pointerOK.matches||motion.matches||innerWidth<=730)return;
 cancelAnimationFrame(pendingMove);
 pendingMove=requestAnimationFrame(()=>{
  const rect=hero.getBoundingClientRect();
  const x=e.clientX-rect.left,y=e.clientY-rect.top;
  const u=x/rect.width-.5,v=y/rect.height-.5;
  spot.style.transform='translate3d('+x+'px,'+y+'px,0)';
  spot.classList.add('on');
  camera.style.translate=(u*13)+'px '+(v*11)+'px';
  timeline.style.translate=(-u*20)+'px '+(-v*17)+'px';
 });
},{passive:true});
hero.addEventListener('pointerleave',resetCover);
motion.addEventListener('change',resetCover);
for(const btn of $$('.btn')){
 btn.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||!pointerOK.matches||motion.matches)return;
  const r=btn.getBoundingClientRect();
  btn.style.translate=((e.clientX-r.left)/r.width-.5)*8+'px '+((e.clientY-r.top)/r.height-.5)*6+'px';
 });
 btn.addEventListener('pointerleave',()=>btn.style.translate='');
}
function playProgress(item){
 if(activePreview!==item)return;
 const v=item.player;
 if(v.duration>0)item.bar.style.transform='scaleX('+Math.min(v.currentTime/v.duration,1)+')';
 if(!v.paused)item.frame=requestAnimationFrame(()=>playProgress(item));
}

const cards=$$('.work-card'),category=$('.select-genre select'),modal=$('dialog'),screen=$('.film-screen');
// One muted clip at a time. Full-length playback stays in the Drive dialog.

let activePreview=null;
function stopPreview(){
 const item=activePreview;
 if(!item)return;
 activePreview=null;
 clearTimeout(item.timer);
 cancelAnimationFrame(item.frame);
 item.bar.style.transform='scaleX(0)';
 item.button.classList.remove('previewing');
 if(!item.player)return;
 const player=item.player;
 player.pause();
 player.removeAttribute('src');
 player.load();
 player.remove();
}
function preview(button,event){
 if(event.pointerType!=='mouse'||event.buttons||modal.open||document.hidden||motion.matches)return;
 if(activePreview?.button===button)return;
 stopPreview();
 const src=button.dataset.src;
 if(!src)return;
 const item={button,player:null,timer:null,frame:null,bar:button.querySelector('.playline i')};
 activePreview=item;
 item.timer=setTimeout(()=>{
   if(activePreview!==item)return;
   if(!button.matches(':hover')||modal.open||button.closest('article').hidden||document.hidden){stopPreview();return}
   const player=document.createElement('video');
   item.player=player;
   player.className='preview-clip';
   player.ariaHidden='true';
   player.tabIndex=-1;
   player.muted=true;player.defaultMuted=true;player.playsInline=true;player.loop=true;
   player.disablePictureInPicture=true;player.disableRemotePlayback=true;
   const ready=()=>{if(activePreview===item){button.classList.add('previewing');cancelAnimationFrame(item.frame);playProgress(item)}};
   const fail=()=>{if(activePreview===item)stopPreview()};
   player.addEventListener('error',fail,{once:true});
   player.addEventListener('playing',ready);
   button.appendChild(player);
   player.src=src;
   player.play().catch(fail);
 },85);
}
for(const button of $$('button[data-video]')){
 button.addEventListener('pointerenter',e=>preview(button,e));
 for(const name of ['pointerleave','pointercancel']){
   button.addEventListener(name,()=>{if(activePreview?.button===button)stopPreview()});
 }
}
window.addEventListener('blur',stopPreview);
window.addEventListener('pagehide',stopPreview);
document.addEventListener('visibilitychange',stopPreview);
motion.addEventListener('change',stopPreview);
document.addEventListener('keydown',e=>{if(e.key==='Escape')stopPreview()});

let current;
const visible=()=>cards.filter(c=>!c.hidden).map(c=>c.querySelector('button'));
function reveal(el){
 if(motion.matches||el.matches(':focus-within')||!el.animate)return;
 if(el.classList.contains('work-card')){el.getAnimations().forEach(a=>a.cancel());el.animate([{transform:'translateY(10px)',opacity:.1},{transform:'none',opacity:1}],{duration:325,delay:+el.dataset.revealStep*34,fill:'backwards',easing:'ease-out'});return}
 el.animate([{transform:'translateY(25px)',opacity:.06},{transform:'translateY(0)',opacity:1}],{duration:580,delay:Number(el.dataset.revealStep||0)*47,easing:'cubic-bezier(.21,.79,.26,1)',fill:'backwards'});
}
const io=new IntersectionObserver(entries=>{
 for(const item of entries)if(item.isIntersecting){io.unobserve(item.target);reveal(item.target)}
},{threshold:.03});
$$('[data-reveal-step],.heading,.reel-name,.contact .wrap').forEach(el=>io.observe(el));
function filter(key){
 stopPreview();
 category.value=key;
 let n=0;
 cards.forEach(c=>{
  c.hidden=key!=='all'&&c.dataset.group!==key&&c.dataset.kind!==key;
  if(!c.hidden){c.dataset.revealStep=n++%5;io.observe(c)}
 });
 $$('.reel-row').forEach(r=>r.hidden=!r.querySelector('.work-card:not([hidden])'));
 $('.count').textContent=n+' video';updatePosition();
}
category.addEventListener('change',()=>filter(category.value));
function hash(){
 const key=location.hash.slice(1);
 if(key==='asia-sky'){if(!category.querySelector('[value=asia-sky]'))category.add(new Option('Asia Sky','asia-sky'));filter(key);$('#du-an').scrollIntoView()}else if([...category.options].some(o=>o.value===key)){filter(key);$('#du-an').scrollIntoView()}
}
window.addEventListener('hashchange',hash);hash();
function show(b){
 stopPreview();
 current=b;
 $('#film-title').textContent=b.dataset.title;
 const url='https://drive.google.com/file/d/'+encodeURIComponent(b.dataset.video)+'/';
 $('.source').href=url+'view';
 const frame=document.createElement('iframe');
 frame.title=b.dataset.title;frame.allow='autoplay; fullscreen';frame.allowFullscreen=true;frame.src=url+'preview';
 screen.replaceChildren(frame);
 $('.prev').disabled=$('.next').disabled=visible().length===1;
 if(!modal.open)modal.showModal()
}
function move(step){const list=visible();if(list.length>1)show(list[(list.indexOf(current)+step+list.length)%list.length])}
$$('[data-video]').forEach(b=>b.onclick=()=>show(b));
$('.prev').onclick=()=>move(-1);$('.next').onclick=()=>move(1);
modal.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)});
modal.addEventListener('click',e=>{
 if(e.target!==modal)return;
 const r=modal.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()
});
modal.addEventListener('close',()=>{screen.replaceChildren();current?.focus({preventScroll:true})});
})();