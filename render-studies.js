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
  full:[[-.3,2.8,0],[-8,4.8,13]],
  prototype:[[-.2,2.8,0],[8,4.5,13]],
  0:[[0,2.1,0],[-7,5,9]],1:[[-2.4,2.5,.7],[-6,4.2,7]],
  2:[[1.8,2.5,.6],[5,4,7]],3:[[0,1,1.8],[-4,2.4,6]],
  4:[[0,5,-1],[-5,2,7]],5:[[1.8,4.7,-1.4],[5,2,7]]
};
fs.mkdirSync('studies',{recursive:true});
for(const [name,[target,offset]] of Object.entries(studies)){
  seat.labels.forEach(x=>x.visible=name==='prototype');
  const camera=new T.PerspectiveCamera(35,1.65,.1,100);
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
      if(facing<=0)return;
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
  fs.writeFileSync('studies/'+name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 990 600"><rect width="990" height="600" fill="#292823"/>'+faces.map(f=>f.svg).join('')+'</svg>');
}
