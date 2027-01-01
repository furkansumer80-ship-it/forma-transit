// Generate lightweight, local illustrations from the supplied seat geometry.
import * as T from './vendor/three.module.js';
import { buildSeat } from './model.js';
import fs from 'node:fs';
const context=new Proxy({measureText:s=>({width:s.length*20})},{get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>context})};
const scene=new T.Scene(), seat=buildSeat(scene);
seat.labels.forEach(x=>x.visible=false);
scene.updateMatrixWorld(true);
const studies={
  full:[[-.3,2.8,0],[-6.7,3.9,10.5]],
  prototype:[[-.2,2.8,0],[6.7,3.8,10.5]],
  0:[[-.15,2.45,.1],[-4.3,2.6,6.1]],
  1:[[-2.25,2.45,.85],[-3.5,2.5,4.7]],
  2:[[2.0,2.72,.9],[3.15,2.0,3.45]],
  3:[[0,1.05,1.9],[-2.65,1.6,3.55]],
  4:[[0,5.55,-1.35],[-2.55,1.5,3.65]],
  5:[[2.2,5.05,-1.1],[3.05,1.5,3.75]]
};
const featurePoints=[[0,2.05,.15],[-2.55,2.45,.75],[1.9,2.7,.7],[0,1.05,1.75],[0,5,-1],[1.9,4.65,-1.45]];
const highlightRadii=[2.05,2.0,1.15,1.35,2.05,1.45];
const originalMaterials=new Map();
scene.traverse(node=>{if(node.isMesh)originalMaterials.set(node,node.material)});
fs.mkdirSync('studies',{recursive:true});
for(const [name,[target,offset]] of Object.entries(studies)){
  for(const [mesh,material] of originalMaterials)mesh.material=material;
  if(/^\d$/.test(name)){
    const focusPoint=new T.Vector3(...featurePoints[Number(name)]),radius=highlightRadii[Number(name)];
    scene.updateMatrixWorld(true);
    for(const [mesh,material] of originalMaterials){
      if(!mesh.geometry?.attributes?.position)continue;
      if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
      const center=mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld);
      if(center.distanceTo(focusPoint)>radius)continue;
      const tint=m=>{
        if(!m?.color)return m;
        const copy=m.clone();
        if(copy.emissive){copy.emissive.set(0x19a85c);copy.emissiveIntensity=.32}
        return copy;
      };
      mesh.material=Array.isArray(material)?material.map(tint):tint(material);
    }
  }
  seat.labels.forEach(x=>x.visible=name==='prototype');
  const camera=new T.PerspectiveCamera(name==='full'||name==='prototype'?35:39,1.65,.1,100);
  const center=new T.Vector3(...target);
  camera.position.copy(center).add(new T.Vector3(...offset));camera.lookAt(center);camera.updateMatrixWorld(true);
  const light=new T.Vector3(5,12,8).normalize(), faces=[];
  scene.traverseVisible(mesh=>{
    if(!mesh.isMesh)return;
    const geo=mesh.geometry, pos=geo.attributes.position, idx=geo.index;
    if(mesh.userData.label){
      const {width:w,height:h}=geo.parameters;
      const project=(x,y)=>{
        const p=new T.Vector3(x,y,0).applyMatrix4(mesh.matrixWorld).project(camera);
        return [(p.x*.5+.5)*990,(-p.y*.5+.5)*600,p.z];
      };
      const a=project(-w/2,h/2),b=project(w/2,h/2),c=project(-w/2,-h/2);
      const normal=new T.Vector3(0,0,1).transformDirection(mesh.matrixWorld);
      const origin=new T.Vector3().setFromMatrixPosition(mesh.matrixWorld);
      if(normal.dot(camera.position.clone().sub(origin))<=0)return;
      const matrix=[(b[0]-a[0])/100,(b[1]-a[1])/100,(c[0]-a[0])/100,(c[1]-a[1])/100,a[0],a[1]].join(' ');
      const lines=mesh.userData.label.split('|');
      const words=lines.map((s,i)=>'<text x="50" y="'+(50+(i-(lines.length-1)/2)*22+5)+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="15" fill="#222">'+s+'</text>').join('');
      faces.push({z:(a[2]+b[2]+c[2])/3,svg:'<g transform="matrix('+matrix+')"><rect width="100" height="100" fill="white"/>'+words+'</g>'});
      return;
    }
    const count=idx?idx.count:pos.count;
    for(let n=0;n<count;n+=3){
      const points=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(pos,idx?idx.getX(n+j):n+j).applyMatrix4(mesh.matrixWorld));
      const normal=points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize();
      const mid=points[0].clone().add(points[1]).add(points[2]).multiplyScalar(1/3);
      const facing=normal.dot(camera.position.clone().sub(mid));
      if(facing<=0)continue;
      const mat=Array.isArray(mesh.material)?mesh.material[geo.groups.find(g=>n>=g.start&&n<g.start+g.count)?.materialIndex||0]:mesh.material;
      if(!mat?.color)return;
      const color=mat.map && mat.color.getHex()===0xffffff?new T.Color(0xb98d5c):mat.color.clone();
      color.multiplyScalar(.52+.48*Math.max(0,normal.dot(light)));
      const projected=points.map(p=>p.project(camera));
      if(projected.every(p=>p.x< -1)||projected.every(p=>p.x>1)||projected.every(p=>p.y< -1)||projected.every(p=>p.y>1))continue;
      const xy=projected.map(p=>[(p.x*.5+.5)*990,(-p.y*.5+.5)*600].map(v=>v.toFixed(1)).join(',')).join(' ');
      faces.push({z:projected.reduce((a,p)=>a+p.z,0)/3,svg:'<polygon points="'+xy+'" fill="#'+color.getHexString()+'" stroke="#'+color.getHexString()+'" stroke-width=".45"/>'});
    }
  });
  faces.sort((a,b)=>b.z-a.z);
  let focus='';
  fs.writeFileSync('studies/'+name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 990 600"><defs><radialGradient id="bg"><stop stop-color="#1e3854"/><stop offset="1" stop-color="#0b111c"/></radialGradient></defs><rect width="990" height="600" fill="url(#bg)"/>'+faces.map(f=>f.svg).join('')+focus+'</svg>');
}
