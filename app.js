import * as T from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { buildSeat } from './model.js';

const features = [
  {name:'Ergonomic seating', headline:'COMFORT, RECONSIDERED.', text:'The shaped seat and backrest are designed to support a comfortable sitting position during everyday journeys.', point:[0,1.72,.45], eye:[-6,5,8]},
  {name:'Foldable stick table', headline:'YOUR SPACE. YOUR TABLE.', text:'A side-mounted folding surface provides a place for snacks, a phone and small belongings. Fold it away to open the space beside the seat.', point:[-3.1,2.65,1.05], eye:[-9,5,7]},
  {name:'USB / electrical panel', headline:'POWER FOR THE JOURNEY.', text:'The prototype represents a USB and electrical outlet concept for charging compatible devices. Electrical infrastructure would require development and testing.', point:[2,2.8,.9], eye:[8,5,8]},
  {name:'Under-seat storage', headline:'EVERYTHING IN ITS PLACE.', text:'A flexible string pocket at the front of the seat helps keep personal belongings together and within reach.', point:[0,.8,2], eye:[-4,3,8]},
  {name:'Neck and head support', headline:'SUPPORT THROUGH THE JOURNEY.', text:'The upper support is intended to make the seated position more comfortable by providing a place to rest the head and neck.', point:[0,5.4,-1.05], eye:[-5,6,7]},
  {name:'Air channel', headline:'A BREATH OF FRESH DESIGN.', text:'The straw channel represents an air circulation idea in the upper side of the prototype. Its airflow performance remains to be developed and tested.', point:[2.15,4.8,-1.6], eye:[7,6,5]}
];
const pad = n => String(n+1).padStart(2,'0');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
let detail, selected = 0, folded = false, showLabels = false;

function makeViewer(el, isDetail=false) {
  let renderer;
  try { renderer = new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}); }
  catch {
    const fallback=document.createElement('img');fallback.src='./studies/full.svg';
    fallback.alt='Illustration of the supplied seat model';fallback.className='static-fallback';
    el.append(fallback);
    const msg = document.querySelector('.webgl-message'); msg.hidden=false;
    msg.textContent='Static model view · 3D controls require WebGL';
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.outputColorSpace=T.SRGBColorSpace;
  el.append(renderer.domElement);
  const scene=new T.Scene();
  scene.add(new T.HemisphereLight(0xf3f5f7,0x777777,2));
  const key=new T.DirectionalLight(0xf5f6f7,2.7);
  key.position.set(5,12,8); key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-9,right:9,top:9,bottom:-9});
  key.shadow.bias=-.0005; scene.add(key);
  const rim=new T.DirectionalLight(0xd9dfe3,1.35);rim.position.set(-7,7,-7);scene.add(rim);
  const seat=buildSeat(scene);
  seat.labels.forEach(l=>l.visible=false);
  const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.ShadowMaterial({opacity:.24}));
  floor.rotation.x=-Math.PI/2; floor.position.y=-.025; floor.receiveShadow=true;scene.add(floor);
  const camera=new T.PerspectiveCamera(35,1,.1,100);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.08;
  controls.enableZoom=false;
  renderer.domElement.style.touchAction='pan-y';
  controls.enablePan=false;controls.minDistance=5;controls.maxDistance=28;
  controls.minPolarAngle=.22;controls.maxPolarAngle=1.55;controls.autoRotateSpeed=1.2;
  let visible=false, targetGoal=null, positionGoal=null, foldValue=0, active=false, interacted=false, frame=0;
  function renderSoon(){
    if(frame||!visible||!active)return;
    frame=requestAnimationFrame(tick);
  }
  function reset(smooth=true) {
    controls.autoRotate=false;
    const target=new T.Vector3(-.25,2.75,0);
    const distance=Math.max(15,11.5/Math.min(camera.aspect,1.4));
    const pos=target.clone().add(new T.Vector3(-.5,.34,.84).multiplyScalar(distance));
    if(smooth&&!reduced.matches){targetGoal=target;positionGoal=pos}
    else {controls.target.copy(target);camera.position.copy(pos);controls.update()}
    renderSoon();
  }
  function resize(){
    const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
    const initial=!active;active=true;
    renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
    if(initial)reset(false);
    renderSoon();
  }
  new ResizeObserver(resize).observe(el);resize();
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)renderSoon()},{rootMargin:'80px'}).observe(el);
  controls.addEventListener('change',renderSoon);
  controls.addEventListener('start',()=>{interacted=true;targetGoal=null;positionGoal=null;controls.autoRotate=false;if(isDetail)$('#rotate').setAttribute('aria-pressed','false')});
  function focus(i){
    const f=features[i];controls.autoRotate=false;
    const target=new T.Vector3(...f.point);
    const pos=target.clone().add(new T.Vector3(...f.eye).normalize().multiplyScalar(i===0?11:8));
    if(reduced.matches){controls.target.copy(target);camera.position.copy(pos);controls.update()}
    else {targetGoal=target;positionGoal=pos}
    renderSoon();
  }
  function tick(){
    frame=0;
    if(!visible||!active)return;
    let moving=false;
    if(!isDetail&&!interacted&&!reduced.matches&&!targetGoal){
      const bounds=el.closest('.hero').getBoundingClientRect();
      const heroStart=bounds.top+scrollY;
      const progress=Math.max(0,Math.min(1,(scrollY-heroStart)/(innerHeight*.82)));
      const angle=-.54+progress*.32, distance=Math.max(15,11.5/Math.min(camera.aspect,1.4));
      camera.position.set(controls.target.x+Math.sin(angle)*distance,controls.target.y+distance*.34,Math.cos(angle)*distance);
    }
    if(targetGoal){
      controls.target.lerp(targetGoal,.085);camera.position.lerp(positionGoal,.085);
      if(camera.position.distanceTo(positionGoal)<.015){targetGoal=null;positionGoal=null}
      else moving=true;
    }
    if(isDetail){const nextFold=foldValue+(Number(folded)-foldValue)*.12;moving=moving||Math.abs(nextFold-foldValue)>.002;foldValue=nextFold;seat.desk.rotation.z=foldValue*Math.PI/2;seat.desk.position.x=-2.4-foldValue*.3}
    moving=moving||controls.autoRotate;
    controls.update();renderer.render(scene,camera);
    if(isDetail){
      const w=el.clientWidth,h=el.clientHeight;
      all('.hotspot').forEach((b,i)=>{
        const p=new T.Vector3(...features[i].point).project(camera);
        b.style.left=(p.x*.5+.5)*w+'px';b.style.top=(-p.y*.5+.5)*h+'px';
        b.style.visibility=p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1?'hidden':'visible';
      });
    }
    if(moving&&!frame)frame=requestAnimationFrame(tick);
  }
  addEventListener('scroll',()=>{if(!isDetail&&!interacted)renderSoon()},{passive:true});
  function shots(){
    const shotCamera=new T.PerspectiveCamera(35,1.65,.1,100);
    const entries={
      full:{target:[-.3,2.8,0],offset:[-8,4.8,13],labels:false},
      prototype:{target:[-.2,2.8,0],offset:[8,4.5,13],labels:true},
      0:{target:[0,2.1,0],offset:[-7,5,9]},
      1:{target:[-2.4,2.5,.7],offset:[-6,4.2,7]},
      2:{target:[1.8,2.5,.6],offset:[5,4,7]},
      3:{target:[0,1,1.8],offset:[-4,2.4,6]},
      4:{target:[0,5,-1],offset:[-5,2,7]},
      5:{target:[1.8,4.7,-1.4],offset:[5,2,7]}
    };
    const oldSize=renderer.getSize(new T.Vector2()),oldRatio=renderer.getPixelRatio();
    const bg=scene.background;floor.visible=false;
    renderer.setPixelRatio(1);renderer.setSize(990,600,false);
    scene.background=new T.Color(0x292823);
    for(const [key,entry] of Object.entries(entries)){
      seat.labels.forEach(l=>l.visible=!!entry.labels);
      const target=new T.Vector3(...entry.target);
      shotCamera.position.copy(target).add(new T.Vector3(...entry.offset));shotCamera.lookAt(target);
      renderer.render(scene,shotCamera);
      const url=renderer.domElement.toDataURL('image/jpeg',.89);
      all('[data-shot="'+key+'"]').forEach(img=>img.src=url);
    }
    seat.labels.forEach(l=>l.visible=false);floor.visible=true;scene.background=bg;
    renderer.setPixelRatio(oldRatio);renderer.setSize(oldSize.x,oldSize.y,false);
  }
  return {reset,focus,controls,camera,seat,shots};
}

const list=$('#feature-list'), spots=$('#hotspots'), studies=$('#studies');
features.forEach((f,i)=>{
  const item=document.createElement('div');item.className='feature-item';
  item.innerHTML='<button aria-pressed="false"><b>'+pad(i)+'</b><h3>'+f.name+'</h3></button><p>'+f.text+'</p>';
  item.querySelector('button').onclick=()=>select(i,true);list.append(item);
  const b=document.createElement('button');b.className='hotspot';b.textContent=pad(i);b.setAttribute('aria-label',f.name);
  b.onclick=()=>select(i,true);spots.append(b);
  const article=document.createElement('article');article.className='study reveal';
  article.innerHTML='<div class="study-image"><img data-shot="'+i+'" loading="lazy" decoding="async" alt="3D detail of '+f.name+'"></div><div class="study-copy"><span class="study-number">FEATURE / '+pad(i)+'</span><h3>'+f.headline+'</h3><p>'+f.text+'</p></div>';
  studies.append(article);
});
function select(i,focus=false){
  selected=i;
  const storyLabel=$('#story-progress-label');
  if(storyLabel)storyLabel.textContent=pad(i)+' / '+pad(features.length-1);
  const storyFill=$('#story-progress-fill');
  if(storyFill)storyFill.style.transform='scaleX('+((i+1)/features.length)+')';
  all('.feature-item').forEach((el,j)=>{el.classList.toggle('selected',j===i);el.querySelector('button').setAttribute('aria-pressed',j===i)});
  all('.hotspot').forEach((el,j)=>{el.classList.toggle('selected',j===i);el.setAttribute('aria-pressed',j===i)});
  if(focus&&detail){detail.focus(i);$('#rotate').setAttribute('aria-pressed','false')}
}
select(0);
const featureObserver=new IntersectionObserver(entries=>{
  if(!detail)return;
  entries.forEach(entry=>{
    if(entry.isIntersecting){
      const i=[...list.children].indexOf(entry.target);
      if(i!==selected)select(i,true);
    }
  });
},{rootMargin:'-38% 0px -38% 0px'});
[...list.children].forEach(item=>featureObserver.observe(item));
const hero=makeViewer($('#hero-view'));
all('[data-shot]').forEach(img=>{img.src='./studies/'+img.dataset.shot+'.svg'});
new IntersectionObserver((entries,observer)=>{
  if(entries[0].isIntersecting){detail=makeViewer($('#detail-view'),true);observer.disconnect()}
},{rootMargin:'250px'}).observe($('#detail-view'));
$('#reset').onclick=()=>{if(!detail)return;detail.reset();$('#rotate').setAttribute('aria-pressed','false')};
$('#rotate').onclick=()=>{if(!detail)return;detail.controls.autoRotate=!detail.controls.autoRotate;$('#rotate').setAttribute('aria-pressed',detail.controls.autoRotate);detail.controls.dispatchEvent({type:'change'})};
function zoomBy(factor){
  if(!detail)return;
  const v=detail.camera.position.clone().sub(detail.controls.target).multiplyScalar(factor);
  if(v.length()<5||v.length()>28)return;
  detail.camera.position.copy(detail.controls.target).add(v);
  detail.controls.update();
  detail.controls.dispatchEvent({type:'change'});
}
$('#zoom').onclick=()=>zoomBy(.8);
$('#zoom-out').onclick=()=>zoomBy(1.25);
$('#fold').onclick=()=>{folded=!folded;$('#fold').setAttribute('aria-pressed',folded);$('#fold').textContent=folded?'Unfold table':'Fold table';detail?.controls.dispatchEvent({type:'change'})};
$('#labels').onclick=()=>{showLabels=!showLabels;$('#labels').setAttribute('aria-pressed',showLabels);detail?.seat.labels.forEach(l=>l.visible=showLabels);detail?.controls.dispatchEvent({type:'change'})};
const menu=$('.menu');menu.onclick=()=>{const open=$('#nav').classList.toggle('open');menu.setAttribute('aria-expanded',open)};
all('#nav a').forEach(a=>a.onclick=()=>{$('#nav').classList.remove('open');menu.setAttribute('aria-expanded','false')});
const revealObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');revealObserver.unobserve(e.target)}}),{threshold:.08});
if(!reduced.matches){document.documentElement.classList.add('js-motion');all('.reveal').forEach(e=>revealObserver.observe(e))}
const navObserver=new IntersectionObserver(entries=>entries.forEach(e=>{
  if(e.isIntersecting)all('#nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+e.target.id));
}),{rootMargin:'-20% 0px -60% 0px'});
all('main section[id]').forEach(s=>navObserver.observe(s));
function progress(){
  const max=document.documentElement.scrollHeight-innerHeight;
  $('.progress').style.width=(max>0?scrollY/max*100:0)+'%';
}
addEventListener('scroll',progress,{passive:true});progress();
