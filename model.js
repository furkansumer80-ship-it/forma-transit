import * as THREE from './vendor/three.module.js';
export function buildSeat(S) {
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z);
function tex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
const t=new T.CanvasTexture(c);t.anisotropy=8;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return t}
const noise=(base,dot,n)=>(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);g.fillStyle=dot;for(let i=0;i<n;i++)g.fillRect(Math.random()*w,Math.random()*h,2,1+Math.random()*2)};
const M=(c,o)=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.85},o));
const kraftT=tex(256,256,noise('#b98d5c','rgba(80,50,20,.18)',2500));
const kraft=M(0xffffff,{map:kraftT});
const edgeT=tex(64,32,(g,w,h)=>{g.fillStyle='#8f6a42';g.fillRect(0,0,w,h);g.strokeStyle='#d6ad79';g.lineWidth=4;g.beginPath();for(let x=0;x<=w;x++)g.lineTo(x,16+9*Math.sin(x/w*Math.PI*4));g.stroke();g.strokeRect(-4,2,72,28)});
const wood=M(0xffffff,{map:tex(128,128,noise('#e2c090','rgba(150,100,50,.35)',500))});
const red=M(0xd61f3c),yel=M(0xf6c718),ora=M(0xf57c1f);

function add(geo,mat,x,y,z,p){const m=new T.Mesh(geo,mat);m.position.set(x||0,y||0,z||0);m.castShadow=m.receiveShadow=true;(p||S).add(m);return m}
// kutu: ince yüzlerde oluklu mukavva dokusu
function box(w,h,d,x,y,z){const s=[w,h,d],thin=s.indexOf(Math.min(...s));
const faces=[[d,h,0],[w,d,1],[w,h,2]];const mats=[];
faces.forEach(([a,b,ax])=>{let m=kraft;if(ax!==thin){const t=edgeT.clone();t.needsUpdate=true;t.wrapS=t.wrapT=T.RepeatWrapping;
const long=Math.max(a,b);t.repeat.set(long*3,1);if(b>a){t.center.set(.5,.5);t.rotation=Math.PI/2;t.repeat.set(long*3,1)}m=M(0xffffff,{map:t})}mats.push(m,m)});
return add(new T.BoxGeometry(w,h,d),mats,x,y,z)}
function poly(pts,depth,mat){const s=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));return add(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),mat)}
function cyl(a,b,r,mat,p,open){const d=b.clone().sub(a),m=add(new T.CylinderGeometry(r,r,d.length(),24,1,!!open),mat,0,0,0,p);
m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m}
const tube=(pts,r,mat,p)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>V(...a))),90,r,10),mat,0,0,0,p);

const labels=[];
function label(text,w,h,x,y,z,ry,rx,rz,p){const t=tex(512,Math.round(512*h/w),(g,W,H)=>{g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#111';g.textAlign='center';g.textBaseline='middle';
const L=text.split('|');let f=H/(L.length+.6);g.font=f+'px "Comic Sans MS",cursive';const mx=Math.max(...L.map(l=>g.measureText(l).width));if(mx>W*.9)f*=W*.9/mx;g.font=f+'px "Comic Sans MS",cursive';
L.forEach((l,i)=>g.fillText(l,W/2,H/2+(i-(L.length-1)/2)*f*1.15))});
const m=add(new T.PlaneGeometry(w,h),M(0xffffff,{map:t}),x,y,z,p);m.rotation.set(rx||0,ry||0,rz||0,'YXZ');m.userData.label=text;labels.push(m);return m}

// masa
const table=M(0xffffff,{map:tex(512,512,(g,w,h)=>{for(let i=0;i<16;i++){g.fillStyle=['#c68b4d','#d29a5c','#bb7f43','#cd9254'][i*7%4];g.fillRect(0,i*32,w,32);noise('transparent','rgba(90,50,20,.25)',0)(g,0,0);g.fillStyle='rgba(90,50,20,.25)';for(let j=0;j<60;j++)g.fillRect(Math.random()*w,i*32+Math.random()*32,20+Math.random()*50,1)}})});


// gövde
box(3.2,.14,3.4,0,1.55,0);box(3.2,1.55,.14,0,.78,1.65);
box(4.8,6.2,.16,0,3.1,-1.85);
[[-1,2.35],[1,2.65]].forEach(([s,h])=>{
 const x=s*2;box(.8,h,.14,x,h/2,s<0?2.05:1.75);box(.8,h,.14,x,h/2,-1.7);
 const zf=s<0?2.05:1.75,len=zf+1.7,zc=(zf-1.7)/2;
 box(.14,h,len,s*2.34,h/2,zc);box(.14,h,len,s*1.66,h/2,zc);box(.82,.14,len+.14,x,h,zc);
 // yan kanat
 const w=poly([[-1.75,h],[-1.35,h],[-.35,4.7],[-.35,6.2],[-1.75,6.2]],.16,kraft);w.rotation.y=-Math.PI/2;w.position.x=s*2.33+.08;
 box(.34,.16,1.5,s*2.28,6.27,-1.15);
 tube([[s*2.33,h+.05,-1.33],[s*2.33,4.7,-.34],[s*2.33,6.17,-.34]],.05,M(0x8f6a42));
});

// oturak ve sırtlık kâğıtları
add(new T.BoxGeometry(3.16,.04,3.05),yel,0,1.64,.18);
add(new T.BoxGeometry(2.2,.04,3.07),red,0,1.665,.19);
const back=new T.Group();back.position.set(0,1.69,-1.34);back.rotation.x=-.075;S.add(back);
add(new T.BoxGeometry(2.9,3.95,.06),red,0,1.98,-.03,back);
[-1,1].forEach(s=>{const m=poly([[s*1.45,0],[s*.8,0],[s*.8,2.25],[s*1.25,2.9],[s*1.45,3.2]],.02,yel);back.add(m);m.position.z=.005});

// başlık: köpükler ve turuncu kâğıt
const foamT=tex(128,128,noise('#fff','rgba(0,0,0,.2)',900));
[[0xf46a8e,5.75],[0xf4c93f,5.25],[0x2f9fd6,4.75]].forEach(([c,y])=>[-1,1].forEach(s=>{
 const mat=M(c,{map:foamT,bumpMap:foamT,bumpScale:.08,roughness:1});const a=V(s*.8,y,-1.38),b=V(s*1.6,y,-1.38);cyl(a,b,.24,mat);
 [a,b].forEach(p=>add(new T.SphereGeometry(.238,20,14),mat,p.x,p.y,p.z).scale.x=.35)}));
const oc=poly([[-1.62,4.65],[-1.25,4.55],[-.92,4.75],[-.82,5.45],[-.95,5.9],[-1.3,6.02],[-1.62,5.9]],1.9,ora);oc.rotation.y=-Math.PI/2;oc.position.x=.95;

// pipet hava kanalı
const straw=M(0xf5d21c,{roughness:.35});
[[1.72,-1.66,5.86],[1.95,-1.6,5.66]].forEach(([x,z,y])=>{tube([[x,2.6,z],[x,4,z],[x,y-.3,z],[x+.06,y-.07,z+.03],[x+.25,y,z+.12],[2.2,y-.06,-1.25]],.07,straw);
 for(let i=0;i<6;i++)add(new T.TorusGeometry(.072,.014,8,20),straw,x,y-.65+i*.06,z).rotation.x=Math.PI/2;});
cyl(V(2.12,5.76,-1.5),V(2.28,5.76,-.75),.34,wood,S,true).material=M(0xffffff,{map:wood.map,side:T.DoubleSide});
const rim=add(new T.TorusGeometry(.28,.065,12,32),wood,2.28,5.76,-.75);rim.rotation.y=.21;
// şönil (tüylü tel)
function fuzzy(pts,color,r,multi,p){const curve=new T.CatmullRomCurve3(pts.map(a=>V(...a))),cols=multi?[0x2266dd,0xe8342f,0xf5b81c,0x8b3fc4,0x1fa55a]:[color];
 const bins=cols.map(()=>[]),n=2600;for(let i=0;i<n;i++){const u=i/n,c=curve.getPointAt(u),t=curve.getTangentAt(u);
 const v=V(Math.random()-.5,Math.random()-.5,Math.random()-.5).cross(t).normalize().multiplyScalar(r*(.8+Math.random()*.4));
 bins[Math.floor(u*28)%cols.length].push(c,c.clone().add(v))}
 bins.forEach((b,i)=>{(p||S).add(new T.LineSegments(new T.BufferGeometry().setFromPoints(b),new T.LineBasicMaterial({color:cols[i]})))});
 tube(pts,r*.4,M(multi?0x8b3fc4:color),p)}
[0,.22].forEach(d=>fuzzy([[2.1+d,5.74,-1],[2.2+d,5.75,-.6],[2.3+d,5.92,-.4],[2.45+d,5.82,-.28],[2.48+d,5.55,-.3]],0x189fe0,.09));

// USB / priz paneli
const usb=tex(512,640,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,512,640);g.strokeStyle=g.fillStyle='#111';g.lineWidth=14;g.textAlign='center';g.font='70px "Comic Sans MS",cursive';
g.beginPath();g.moveTo(180,60);g.lineTo(330,60);g.arc(330,100,40,-1.57,1.57);g.lineTo(180,140);g.arc(180,100,40,1.57,4.71);g.stroke();g.fillRect(190,90,130,18);
g.fillText('USB-C',256,230);g.beginPath();g.arc(256,400,125,0,7);g.stroke();g.fillRect(190,370,30,60);g.fillRect(292,370,30,60);g.fillText('220V',256,610)});
const up=add(new T.PlaneGeometry(.68,.9),M(0xffffff,{map:usb}),2,2.73,.9);up.rotation.x=-Math.PI/2;up.userData.label='USB-C|220V';labels.push(up);
fuzzy([[2.06,2.72,.98],[2.1,3.25,.95],[2.55,3.4,.95],[2.98,2.8,1],[3.1,1.7,1.1],[3.2,.7,1.2],[3,.14,1.5],[2.7,.12,1.8]],0,.13,true);
// telefon tutucu
const stick=(len,w,mat,p)=>{const s=new T.Shape(),a=len/2-w/2,r=w/2;s.absarc(a,0,r,-Math.PI/2,Math.PI/2,false);s.absarc(-a,0,r,Math.PI/2,Math.PI*1.5,false);
 return add(new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:false,curveSegments:16}),mat,0,0,0,p)};
[1.84,2.12].forEach(x=>{const m=stick(.75,.22,wood);m.rotation.set(-.2,0,Math.PI/2);m.position.set(x,3.08,-.2)});
stick(.7,.2,wood).position.set(1.98,2.82,.02);box(.6,.07,.35,1.98,2.76,-.05);

// katlanır çubuk masa
const desk=new T.Group();desk.position.set(-2.4,2.56,0);S.add(desk);
const grain=tex(256,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);for(let i=0;i<45;i++){g.strokeStyle='rgba(60,30,10,'+(.05+Math.random()*.18)+')';g.lineWidth=.5+Math.random()*1.5;const y=Math.random()*h;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+5-Math.random()*10,w*.7,y+5-Math.random()*10,w,y);g.stroke()}},.5,3);
[0x1597d4,0xe63950,0xf47b20,0xf4c914,0x2fa84f,0x7a3fa8].forEach((c,i)=>{const m=stick(2.7,.33,M(c,{map:grain,roughness:.65}),desk);m.rotation.x=-Math.PI/2;m.position.set(-.75+(i>3?.14:0),0,1.85-i*.35)});
[-1.85,-.15].forEach(x=>{add(new T.BoxGeometry(.15,.12,2.35),wood,x,-.06,1,desk);
 for(let i=0;i<6;i++){const g=add(new T.SphereGeometry(.07,10,8),M(0xffffff,{transparent:true,opacity:.45,roughness:.15}),x,-.005,1.85-i*.35,desk);g.scale.set(1.3,.25,1)}});
const hole=add(new T.TorusGeometry(.125,.028,10,28),M(0x4a2c14),.4,.075,.1,desk);hole.rotation.x=Math.PI/2;
const ring=add(new T.TorusGeometry(.32,.016,8,64),M(0x111111),-1.45,.078,1.33,desk);ring.rotation.x=Math.PI/2;ring.scale.y=.9;
label('Katlanır|Çubuk Masa',1.35,.62,-.6,.09,1.15,.22,-Math.PI/2,0,desk);
cyl(V(-2,2.3,.1),V(-2,3.18,.1),.11,wood);
add(new T.SphereGeometry(.11,20,10,0,Math.PI*2,0,Math.PI/2),wood,-2,3.18,.1).scale.y=.35;
add(new T.TorusGeometry(.14,.045,10,28),M(0xffffff,{transparent:true,opacity:.45,roughness:.15}),-2,2.45,.1).rotation.x=Math.PI/2;

// ip eşya cebi
[.3,1.33].forEach(y=>cyl(V(-1.62,y,2.02),V(1.75,y,1.9),.085,wood));
const green=M(0x35c4a4,{map:foamT}),pink=M(0xf05a9d,{map:foamT});
[.56,.82,1.07].forEach(y=>tube([[-1.6,y,1.98],[0,y-.04,1.95],[1.68,y,1.86]],.035,green));
[-1.1,-.5,.1,.7,1.3].forEach((x,i)=>{const z=1.96-(x+1.6)*.035,m=i%2?green:pink;
 tube([[x,.3,z+.1],[x+.03,.8,z+.04],[x,1.33,z+.1]],.04,m);
 [.3,1.33].forEach(y=>{const k=add(new T.TorusGeometry(.1,.043,8,20),m,x,y,z+.01);k.rotation.y=Math.PI/2;add(new T.SphereGeometry(.072,12,8),m,x,y+(y<1?.11:-.11),z+.09)})});

// etiketler
label('Kapsül Karton|Gövde',1.25,.55,-2.16,4.6,-.9,Math.PI/2,0,-1.3);
label('Pipet Hava|Kanalı',.72,.72,2.08,4.5,-1.755);
label('USB/Priz|Paneli',.72,.55,2,2.25,1.835);
label('İp Eşya|Cebi',.72,.55,-2,.62,2.135);


return {desk,labels};
}
