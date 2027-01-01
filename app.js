import * as T from './vendor/three.module.js';
import { OrbitControls } from './vendor/OrbitControls.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { buildSeat } from './model.js';

const features = [
  {name:'Ergonomik oturma', text:'Biçimlendirilmiş oturma alanı ve sırtlık, günlük yolculuklarda rahat bir oturuş sağlamayı amaçlıyor.', point:[0,1.72,.45], eye:[-6,5,8]},
  {name:'Katlanır çubuk masa', text:'Yana monte edilen katlanır yüzey; atıştırmalıklar, telefon ve küçük eşyalar için yer sunuyor. Kullanılmadığında katlanarak yan alanı boşaltıyor.', point:[-3.1,2.65,1.05], eye:[-9,5,7]},
  {name:'USB ve elektrik paneli', text:'Prototip, uyumlu cihazları şarj etmeye yönelik USB ve priz fikrini gösteriyor. Elektrik altyapısının geliştirilmesi ve test edilmesi gerekir.', point:[2,2.8,.9], eye:[8,5,8]},
  {name:'Koltuk altı eşya alanı', text:'Koltuk önündeki esnek ip cep, kişisel eşyaları bir arada ve kolayca ulaşılabilecek yerde tutmaya yardımcı oluyor.', point:[0,.8,2], eye:[-4,3,8]},
  {name:'Boyun ve baş desteği', text:'Üst destek bölümü, baş ve boyun için yaslanma alanı sunarak oturuşu daha rahat hâle getirmeyi amaçlıyor.', point:[0,5.4,-1.05], eye:[-5,6,7]},
  {name:'Hava kanalı', text:'Prototipin üst yanındaki pipet kanalı, hava dolaşımı fikrini temsil ediyor. Hava akışının geliştirilmesi ve test edilmesi gerekiyor.', point:[2.15,4.8,-1.6], eye:[7,6,5]}
];
const pad = n => String(n+1).padStart(2,'0');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const gltfLoader=new GLTFLoader();
let seatAssetPromise;
const loadSeatAsset=()=>seatAssetPromise??=(gltfLoader.loadAsync('./models/karton-koltuk.glb').then(gltf=>gltf.scene));
let detail, selected = 0, folded = false, showLabels = false;

function makeViewer(el, isDetail=false) {
  let renderer;
  try { renderer = new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true}); }
  catch {
    const fallback=document.createElement('img');fallback.src='./studies/full.svg';
    fallback.alt='Illustration of the supplied seat model';fallback.className='static-fallback';
    el.append(fallback);
    const msg = document.querySelector('.webgl-message'); msg.hidden=false;
    msg.textContent='Sabit model görünümü · 3B kontroller için WebGL gerekir';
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
  const modelRoot=new T.Group();scene.add(modelRoot);
  const seat=buildSeat(modelRoot);
  const originalMaterials=new Map();let glbModel=null,glbDesk=null;
  function setFeatureHighlight(index){
    if(!glbModel)return;
    for(const [mesh,material] of originalMaterials)mesh.material=material;
    const point=new T.Vector3(...features[index].point),radii=[2.05,2.0,1.15,1.35,2.05,1.45];
    glbModel.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const box=new T.Box3().setFromObject(mesh),center=box.getCenter(new T.Vector3());
      if(center.distanceTo(point)>radii[index])return;
      const tint=m=>{const copy=m.clone();if(copy.emissive){copy.emissive.set(0x19a85c);copy.emissiveIntensity=.32}return copy};
      mesh.material=Array.isArray(mesh.material)?mesh.material.map(tint):tint(mesh.material);
    });
  }
  loadSeatAsset().then(source=>{
    glbModel=source.clone(true);glbModel.traverse(mesh=>{if(mesh.isMesh){mesh.material=Array.isArray(mesh.material)?mesh.material.map(m=>m.clone()):mesh.material.clone();originalMaterials.set(mesh,mesh.material)}});
    glbModel.updateMatrixWorld(true);
    for(const child of [...glbModel.children]){const bounds=new T.Box3().setFromObject(child),size=bounds.getSize(new T.Vector3());if((size.x>7||size.z>6.5)&&size.y<1)glbModel.remove(child)}
    glbModel.updateMatrixWorld(true);
    const deskParts=[];
    glbModel.traverse(mesh=>{if(!mesh.isMesh)return;const b=new T.Box3().setFromObject(mesh),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());if(c.x>-3.95&&c.x<-1.05&&c.y>2.25&&c.y<2.95&&c.z>.05&&c.z<3.25&&s.y<.55)deskParts.push(mesh)});
    if(deskParts.length){glbDesk=new T.Group();glbDesk.position.set(-2.4,2.56,0);glbModel.add(glbDesk);deskParts.forEach(mesh=>glbDesk.attach(mesh))}
    modelRoot.traverse(node=>{if(node.isMesh){node.geometry?.dispose();for(const material of (Array.isArray(node.material)?node.material:[node.material])){for(const value of Object.values(material||{}))if(value?.isTexture)value.dispose();material?.dispose()}}});
    modelRoot.clear();modelRoot.add(glbModel);
    seat.labels.length=0;
    if(isDetail)setFeatureHighlight(selected);
    renderSoon();
    if(!isDetail)shots();
  }).catch(error=>console.error('Koltuk GLB yüklenemedi:',error));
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
    if(isDetail){const nextFold=foldValue+(Number(folded)-foldValue)*.12;moving=moving||Math.abs(nextFold-foldValue)>.002;foldValue=nextFold;if(glbDesk){glbDesk.rotation.z=foldValue*Math.PI/2;glbDesk.position.x=-2.4-foldValue*.3}else if(!glbModel){seat.desk.rotation.z=foldValue*Math.PI/2;seat.desk.position.x=-2.4-foldValue*.3}}
    moving=moving||controls.autoRotate;
    controls.update();renderer.render(scene,camera);
    if(isDetail){
      const w=el.clientWidth,h=el.clientHeight;
      const activePoint=new T.Vector3(...features[selected].point).project(camera);
      const callout=$('#callout-label'),lineSvg=$('#callout-lines');
      if(activePoint.z<=1&&Math.abs(activePoint.x)<=1.1&&Math.abs(activePoint.y)<=1.1){
        const x=(activePoint.x*.5+.5)*w,y=(-activePoint.y*.5+.5)*h;
        const right=x<w*.58,anchorX=right?Math.min(w-18,x+Math.min(150,w*.24)):Math.max(18,x-Math.min(150,w*.24));
        const anchorY=Math.max(30,Math.min(h-30,y-42));
        lineSvg.setAttribute('viewBox','0 0 '+w+' '+h);
        lineSvg.innerHTML='<path d="M '+x+' '+y+' L '+anchorX+' '+anchorY+'"/><circle cx="'+x+'" cy="'+y+'" r="3"/>';
        callout.textContent=features[selected].name;
        callout.style.left=(right?anchorX:Math.max(12,anchorX-145))+'px';callout.style.top=anchorY+'px';
      }else{lineSvg.innerHTML='';callout.textContent=''}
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
      full:{target:[-.3,2.8,0],offset:[-6.7,3.9,10.5],labels:false},
      prototype:{target:[-.2,2.8,0],offset:[6.7,3.8,10.5],labels:true},
      0:{target:[-.15,2.45,.1],offset:[-4.3,2.6,6.1]},
      1:{target:[-2.25,2.45,.85],offset:[-3.5,2.5,4.7]},
      2:{target:[2,2.72,.9],offset:[3.15,2,3.45]},
      3:{target:[0,1.05,1.9],offset:[-2.65,1.6,3.55]},
      4:{target:[0,5.55,-1.35],offset:[-2.55,1.5,3.65]},
      5:{target:[2.2,5.05,-1.1],offset:[3.05,1.5,3.75]}
    };
    const oldSize=renderer.getSize(new T.Vector2()),oldRatio=renderer.getPixelRatio();
    const bg=scene.background;floor.visible=false;
    renderer.setPixelRatio(1);renderer.setSize(990,600,false);
    scene.background=new T.Color(0x292823);
    for(const [key,entry] of Object.entries(entries)){
      seat.labels.forEach(l=>l.visible=!!entry.labels);
      if(glbModel&&/^\d$/.test(key))setFeatureHighlight(Number(key));else if(glbModel)for(const [mesh,mat] of originalMaterials)mesh.material=mat;
      const target=new T.Vector3(...entry.target);
      shotCamera.position.copy(target).add(new T.Vector3(...entry.offset));shotCamera.lookAt(target);
      renderer.render(scene,shotCamera);
      const url=renderer.domElement.toDataURL('image/jpeg',.89);
      all('[data-shot="'+key+'"]').forEach(img=>img.src=url);
    }
    seat.labels.forEach(l=>l.visible=false);if(glbModel)for(const [mesh,mat] of originalMaterials)mesh.material=mat;floor.visible=true;scene.background=bg;
    renderer.setPixelRatio(oldRatio);renderer.setSize(oldSize.x,oldSize.y,false);
  }
  return {reset,focus,controls,camera,seat,shots,setFeatureHighlight};
}

const list=$('#feature-list'), spots=$('#hotspots'), studies=$('#studies');
features.forEach((f,i)=>{
  const item=document.createElement('div');item.className='feature-item';
  item.innerHTML='<button aria-pressed="false"><b>'+pad(i)+'</b><h3>'+f.name+'</h3></button><p>'+f.text+'</p>';
  item.querySelector('button').onclick=()=>select(i,true);list.append(item);
  const b=document.createElement('button');b.className='hotspot';b.textContent=pad(i);b.setAttribute('aria-label',f.name);
  b.onclick=()=>select(i,true);spots.append(b);
  const article=document.createElement('article');article.className='study reveal';
  article.innerHTML='<div class="study-image"><img data-shot="'+i+'" loading="lazy" decoding="async" alt="Koltuk bütünü içinde yeşil renkle vurgulanan bölüm: '+f.name+'"></div><div class="study-copy"><span class="study-number">ÖZELLİK / '+pad(i)+'</span><h3>'+f.name+'</h3><p>'+f.text+'</p></div>';
  studies.append(article);
});
function select(i,focus=false){
  selected=i;
  const storyLabel=$('#story-progress-label');
  if(storyLabel)storyLabel.textContent=pad(i)+' / '+pad(features.length);
  const storyFill=$('#story-progress-fill');
  if(storyFill)storyFill.style.transform='scaleX('+((i+1)/features.length)+')';
  all('.feature-item').forEach((el,j)=>{el.classList.toggle('selected',j===i);el.querySelector('button').setAttribute('aria-pressed',j===i)});
  all('.hotspot').forEach((el,j)=>{el.classList.toggle('selected',j===i);el.setAttribute('aria-pressed',j===i)});
  if(focus&&detail){detail.focus(i);detail.setFeatureHighlight(i);$('#rotate').setAttribute('aria-pressed','false')}
}
select(0);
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
$('#fold').onclick=()=>{folded=!folded;$('#fold').setAttribute('aria-pressed',folded);$('#fold').textContent=folded?'Masayı aç':'Masayı katla';detail?.controls.dispatchEvent({type:'change'})};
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


