import * as T from './vendor/three.module.js';
import {SKINS} from './roster.js';

const geo={
  box:new T.BoxGeometry(1,1,1),
  ball:new T.IcosahedronGeometry(.5,2),
  cylinder:new T.CylinderGeometry(.5,.5,1,20),
  cone:new T.ConeGeometry(.5,1,16),
  ring:new T.TorusGeometry(.5,.05,8,36)
};
const mats=new Map();
export function material(color,glow=false,smooth=false){
  const k=color+glow+smooth;
  if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color,roughness:smooth?.55:.82,metalness:smooth?.22:.12,flatShading:!smooth,...(glow?{emissive:color,emissiveIntensity:.85}:{})}));
  return mats.get(k);
}
export function shape(parent,type,color,pos,scale,glow=false){
  const m=new T.Mesh(geo[type],material(color,glow,type!=='box'));
  m.position.set(...pos);m.scale.set(...scale);parent.add(m);return m;
}
const box=(p,c,x,y,z,w,h,d,g=false)=>shape(p,'box',c,[x,y,z],[w,h,d],g);
const glassMat=new T.MeshPhysicalMaterial({color:'#dff3f2',transparent:true,opacity:.16,roughness:.08,metalness:.05,transmission:.55,thickness:.6,side:T.DoubleSide});

const texCache=new Map();
function texture(kind){
  if(texCache.has(kind))return texCache.get(kind);
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  if(kind==='marble'){
    x.fillStyle='#f2efe6';x.fillRect(0,0,256,256);
    for(let i=0;i<26;i++){
      x.strokeStyle=`rgba(${188+Math.random()*30|0},${176+Math.random()*26|0},${146+Math.random()*30|0},${(.1+Math.random()*.16).toFixed(2)})`;
      x.lineWidth=.6+Math.random()*1.8;x.beginPath();
      let px=Math.random()*256,py=Math.random()*256;x.moveTo(px,py);
      for(let s=0;s<5;s++){px+=Math.random()*60-30;py+=Math.random()*60-30;x.lineTo(px,py);}x.stroke();
    }
    for(let i=0;i<900;i++){x.fillStyle=`rgba(255,255,255,${(Math.random()*.25).toFixed(2)})`;x.fillRect(Math.random()*256,Math.random()*256,2,2);}
  }else if(kind==='arena'){
    x.fillStyle='#9a9184';x.fillRect(0,0,256,256);
    x.strokeStyle='rgba(64,58,50,.4)';x.lineWidth=2;
    for(let i=0;i<=256;i+=42){x.beginPath();x.moveTo(0,i);x.lineTo(256,i);x.stroke();x.beginPath();x.moveTo(i,0);x.lineTo(i,256);x.stroke();}
    for(let i=0;i<2600;i++){const v=180-Math.random()*46;x.fillStyle=`rgba(${v},${v-8},${v-18},${(Math.random()*.4).toFixed(2)})`;x.fillRect(Math.random()*256,Math.random()*256,2,2);}
  }else if(kind==='night'){
    x.fillStyle='#101a2c';x.fillRect(0,0,256,256);
    for(let i=0;i<700;i++){x.fillStyle=`rgba(${90+Math.random()*120|0},${110+Math.random()*120|0},${160+Math.random()*90|0},${(Math.random()*.24).toFixed(2)})`;x.fillRect(Math.random()*256,Math.random()*256,1.5,1.5);}
  }else{
    x.fillStyle='#16283c';x.fillRect(0,0,256,256);
    for(let i=0;i<2600;i++){const v=40+Math.random()*60;x.fillStyle=`rgba(${v*.5|0},${v*.8|0},${v},${(Math.random()*.35).toFixed(2)})`;x.fillRect(Math.random()*256,Math.random()*256,1+Math.random()*3,1);}
  }
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  t.repeat.set(kind==='marble'?6:kind==='arena'?5:8,kind==='marble'?4:kind==='arena'?4:8);
  texCache.set(kind,t);return t;
}
function surf(parent,kind,x,y,z,w,h,d,tint='#ffffff',repeat=1){
  const t=texture(kind).clone();t.needsUpdate=true;t.repeat.set(6*repeat,4*repeat);t.colorSpace=T.SRGBColorSpace;
  const m=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({map:t,color:tint,roughness:.5,metalness:.1}));
  m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
}
function canvasTex(draw,w=512,h=256){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return {canvas:c,texture:t};
}
function sign(parent,text,sub,x,y,z,w,h,accent='#d9b25f',bg='#0d1a2b'){
  const {texture:t}=canvasTex((g,W,H)=>{
    g.fillStyle=bg;g.fillRect(0,0,W,H);
    g.strokeStyle=accent;g.lineWidth=6;g.strokeRect(8,8,W-16,H-16);
    g.fillStyle='#ffffff';g.font='bold 74px Inter,system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
    g.fillText(text,W/2,H*(sub?.43:.5));
    if(sub){g.fillStyle=accent;g.font='500 38px Inter,system-ui,sans-serif';g.fillText(sub,W/2,H*.73);}
  });
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true}));
  m.position.set(x,y,z);parent.add(m);return m;
}
function rail(p,x1,z1,x2,z2,y=.55){
  const dx=x2-x1,dz=z2-z1,len=Math.hypot(dx,dz),n=Math.max(2,Math.round(len/2));
  for(let i=0;i<=n;i++){const t=i/n;box(p,'#e9e4d6',x1+dx*t,y/2,z1+dz*t,.08,y,.08);}
  box(p,'#d9b25f',(x1+x2)/2,y,(z1+z2)/2,Math.abs(dx)||.06,.05,Math.abs(dz)||.06);
}
function plant(p,x,z,s=1){
  const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);p.add(g);
  shape(g,'cylinder','#f2efe6',[0,.28,0],[.46,.56,.46]);
  shape(g,'cylinder','#d9b25f',[0,.55,0],[.5,.05,.5]);
  for(let i=0;i<4;i++)shape(g,'ball',i%2?'#57907a':'#3f7361',[Math.sin(i*2.1)*.2,1+i*.17,Math.cos(i*2.1)*.2],[.72,.86,.66]);
}
function heroDesk(g,team){
  box(g,'#fbf9f2',0,.86,0,2.4,.1,1.1);
  box(g,'#e4e0d4',0,.8,0,2.3,.05,1.0);
  box(g,'#d9b25f',0,.915,-.5,2.4,.02,.05);
  for(const x of [-1.05,1.05])for(const z of [-.4,.4])box(g,'#cfcabd',x,.42,z,.08,.84,.08);
  box(g,'#e9e4d6',0,.42,0,2,.06,.06);
  // work surface: holo screen + wrist trust pad
  box(g,'#101c2c',-.4,1.24,-.18,.9,.62,.06);
  box(g,team.color,-.4,1.24,-.14,.82,.52,.02,true);
  for(let i=0;i<3;i++)box(g,'#cfe9ff',-.4,1.38-i*.14,-.1,.5-i*.08,.02,.01,true);
  box(g,'#2a3444',-.4,.93,.2,.62,.03,.26);
  box(g,'#f2efe6',.62,.93,.02,.36,.04,.3);
  shape(g,'ball','#d9b25f',[.62,.97,.02],[.16,.05,.16],true);
  shape(g,'cylinder','#e9e4d6',[.95,1.02,-.28],[.1,.16,.1]);
  box(g,'#f0cd83',.95,1.12,-.28,.14,.03,.14,true);
}
function chair(g){
  box(g,'#f7f5ee',0,.5,0,.62,.09,.62);
  box(g,'#e4e0d4',0,.78,-.24,.6,.55,.08);
  box(g,'#d9b25f',0,.55,-.26,.62,.03,.04);
  shape(g,'cylinder','#cfcabd',[0,.24,0],[.08,.4,.08]);
  for(const x of [-.24,.24])for(const z of [-.24,.24])box(g,'#bfbaad',x,.06,z,.05,.1,.05);
}
function hydration(g){
  box(g,'#f7f5ee',0,.5,0,1.05,.1,1.05);
  box(g,'#e4e0d4',0,.26,0,.5,.5,.5);
  shape(g,'cylinder','#cfe9ff',[0,.86,0],[.34,.62,.34]);
  shape(g,'ball','#8fd8ff',[0,1.16,0],[.3,.1,.3],true);
  for(let i=0;i<3;i++)shape(g,'cylinder','#f2efe6',[-.28+i*.28,.66,.42],[.09,.16,.09]);
  box(g,'#101c2c',0,.62,-.42,.54,.22,.04);
  box(g,'#8fd8ff',0,.62,-.4,.4,.02,.01,true);
}
function coffee(g){
  box(g,'#f7f5ee',0,.42,0,1.1,.1,.8);
  box(g,'#d9b25f',0,.48,0,1.12,.02,.82);
  for(const x of [-.45,.45])box(g,'#cfcabd',x,.2,0,.06,.4,.06);
  shape(g,'ball','#2a3444',[0,.58,0],[.34,.22,.34]);
  box(g,'#e9e4d6',0,.52,.3,.3,.02,.2);
}
function sofa(g,team){
  box(g,'#f7f5ee',0,.42,0,2.4,.4,.95);
  box(g,team.color,0,.56,-.32,2.3,.2,.34);
  for(const x of [-1.15,1.15])box(g,'#f7f5ee',x,.62,0,.14,.5,1);
  box(g,'#e4e0d4',0,.24,0,2.4,.1,.95);
  for(const x of [-.62,.62])shape(g,'ball',team.color,[x,.62,.12],[.5,.18,.5]);
}
function locker(g,team){
  box(g,'#f7f5ee',0,1.1,0,2.6,2.2,.7);
  for(let i=0;i<3;i++){
    box(g,'#101c2c',-.82+i*.82,.9,0,.7,1.4,.03);
    box(g,team.color,-.82+i*.82,1.55,0,.5,.04,.02,true);
    shape(g,'cylinder','#cfe9ff',[-.82+i*.82,.45,0],[.14,.6,.14]);
  }
  box(g,'#d9b25f',0,2.2,0,2.62,.06,.72);
}
function feature(g,team){
  if(team.theme==='control'){
    box(g,'#f7f5ee',0,.42,0,2.4,.1,1);
    for(const x of [-1,.98])box(g,'#cfcabd',x,.2,0,.08,.4,.9);
    box(g,'#101c2c',0,1.5,-.3,2.2,1.2,.08);
    for(let i=0;i<4;i++){box(g,team.color,-.7+i*.46,.9+i*.22,-.24,.3,.06,.02,true);}
    box(g,'#2a3444',0,.95,.1,.7,.05,.5);
  }else if(team.theme==='lab'){
    box(g,'#f7f5ee',0,.5,0,2.4,.1,1);
    for(const x of [-1,.98])box(g,'#cfcabd',x,.25,0,.08,.5,.9);
    shape(g,'cylinder','#d9b25f',[0,.6,0],[.5,.1,.5]);
    const cube=new T.Group();cube.position.set(0,1.5,0);g.add(cube);
    box(cube,team.color,0,0,0,.7,.7,.7,true);
    box(cube,'#ffffff',0,0,0,.78,.05,.05,true);
    box(cube,'#ffffff',0,0,0,.05,.78,.05,true);
    box(cube,'#ffffff',0,0,0,.05,.05,.78,true);
  }else if(team.theme==='social'){
    for(const x of [-.9,.9]){box(g,'#cfcabd',x,.9,0,.07,1.8,.07);shape(g,'ball',team.color,[x,1.8,0],[.3,.3,.3],true);}
    box(g,'#f7f5ee',0,.42,0,2.2,.1,1);
    box(g,'#101c2c',0,1.06,0,.9,.5,.06);
    box(g,team.color,0,1.06,.05,.8,.4,.02,true);
    box(g,'#d9b25f',0,1.26,0,1,.05,.1);
  }else{
    for(let i=0;i<3;i++){
      box(g,'#f7f5ee',-.9+i*.9,.06,0,.8,.1,.8);
      const slab=box(g,'#101c2c',-.9+i*.9,.6,0,.62,.9,.05);
      slab.rotation.x=-.16;
      box(g,team.color,-.9+i*.9,.75,.04,.4,.05,.02,true);
      box(g,'#cfe9ff',-.9+i*.9,.45,.04,.3,.3,.01,true);
    }
  }
}
function podium(g,team){
  shape(g,'cylinder','#f7f5ee',[0,.12,0],[1.7,.24,1.7]);
  shape(g,'cylinder','#e4e0d4',[0,.26,0],[1.4,.06,1.4]);
  const ring=shape(g,'ring','#d9b25f',[0,.3,0],[2.6,.9,2.6],true);ring.rotation.x=Math.PI/2;
  box(g,team.color,0,.31,0,.5,.02,.5,true);
  for(const a of [0,2.094,4.188])shape(g,'cylinder','#d9b25f',[Math.cos(a)*.62,.36,Math.sin(a)*.62],[.06,.16,.06],true);
}
function prop(root,p,color){
  const g=new T.Group();g.position.set(p.x,0,p.z);root.add(g);
  if(p.kind==='desk')heroDesk(g,{color});
  else if(p.kind==='chair')chair(g);
  else if(p.kind==='plant')plant(g,0,0);
  else if(p.kind==='rug'){box(g,'#e9e4d6',0,.015,0,p.w,.02,p.d);box(g,color,0,.02,0,p.w-.3,.008,p.d-.3,true);}
  else if(p.kind==='water')hydration(g);
  else if(p.kind==='coffee')coffee(g);
  else if(p.kind==='sofa')sofa(g,{color});
  else if(p.kind==='locker')locker(g,{color});
  else if(p.kind==='feature')feature(g,{theme:p.theme,color});
  else if(p.kind==='pose')podium(g,{color});
}

// The floor plate of Hero Tower: H.A.C. white marble, gold inlay, Hero Tower pylons.
export function buildEnvironment(layout){
  const root=new T.Group();
  const solid=new T.Group(),glassy=new T.Group();
  root.add(solid,glassy);

  // District 1 island: Hero Tower sits in the middle of the lake.
  const water=new T.Mesh(new T.PlaneGeometry(520,520),new T.MeshStandardMaterial({map:texture('water'),color:'#2c4a63',roughness:.28,metalness:.45}));
  water.rotation.x=-Math.PI/2;water.position.y=-.62;root.add(water);
  const island=new T.Mesh(new T.CylinderGeometry(36,38,1.6,64),new T.MeshStandardMaterial({color:'#e6e2d6',roughness:.6,metalness:.15}));
  island.position.y=-1.0;root.add(island);
  const skirt=new T.Mesh(new T.CylinderGeometry(30,31,.9,48),new T.MeshStandardMaterial({color:'#efece2',roughness:.7}));
  skirt.position.y=-.45;root.add(skirt);
  for(let i=0;i<3;i++){
    const r=34-i*2.4;
    const ring=new T.Mesh(new T.TorusGeometry(r,.09,6,72),new T.MeshBasicMaterial({color:i===1?'#f0cd83':'#d9b25f'}));
    ring.rotation.x=-Math.PI/2;ring.position.set(0,-.02,-.0);root.add(ring);
  }

  // Main plaza floor + H.A.C. gold inlay.
  surf(solid,'marble',0,-.06,0,46,.16,32,'#f4f1e7');
  surf(solid,'arena',0,-.03,0,7.2,.06,7.2,'#a9a294');
  const centreRing=new T.Mesh(new T.TorusGeometry(4.6,.1,8,72),new T.MeshBasicMaterial({color:'#d9b25f'}));
  centreRing.rotation.x=-Math.PI/2;centreRing.position.y=.02;solid.add(centreRing);
  const centreRing2=new T.Mesh(new T.TorusGeometry(5.3,.05,6,72),new T.MeshBasicMaterial({color:'#f0cd83'}));
  centreRing2.rotation.x=-Math.PI/2;centreRing2.position.y=.02;solid.add(centreRing2);
  // Cross corridor gold lines toward each agency wing.
  for(const [x,z,w,d] of [[0,-10,.16,12],[0,10,.16,12],[-14,0,12,.16],[14,0,12,.16]])
    box(solid,'#d9b25f',x,.03,z,w,.01,d);

  // Agency bays: white marble pod, gold trim, glass shell, agency sign, banner.
  for(const team of layout.teams){
    const [cx,cz]=team.center;
    surf(solid,'marble',cx,.02,cz,17.4,.14,12.4,'#f7f4ea');
    box(solid,'#d9b25f',cx,.1,cz-6.1,17.4,.05,.1);
    box(solid,team.color,cx,.1,cz+6.1,17.4,.05,.08,true);
    // glass shell
    for(const [gx,gz,gw,gd] of [[cx,cz-6,17,.08],[cx,cz+6,17,.08],[cx-8.5,cz,.08,12],[cx+8.5,cz-3.3,.08,5.2],[cx+8.5,cz+4.6,.08,2.8]]){
      const pane=new T.Mesh(new T.BoxGeometry(gw,2.4,gd),glassMat);
      pane.position.set(gx,1.3,gz);glassy.add(pane);
    }
    // gold mullions
    for(let i=-3;i<=3;i++){
      box(solid,'#d9b25f',cx+i*2.7,1.3,cz-6,.06,2.7,.06);
      box(solid,'#e4e0d4',cx+i*2.7,2.62,cz-6,.08,.08,.1);
    }
    box(solid,'#f7f4ea',cx,2.66,cz-6,17.2,.12,.16);
    box(solid,team.color,cx,2.74,cz-6,17.2,.04,.1,true);
    sign(solid,team.agency,team.name.replace(/^[^·]*·\s*/, '').toUpperCase(),cx,2.1,cz-5.88,4.4,1.05,team.color);
    // banner poles at bay entrance
    for(const s of [-1,1])box(solid,'#d9b25f',cx+s*8.3,1.1,cz+5.9,.09,2.2,.09);
    // plants
    for(const p of layout.props.filter(p=>p.team===team.id))prop(solid,p,team.color);
  }

  // Central plinth for the trust core (the core itself is built in buildBrain).
  shape(solid,'cylinder','#f7f4ea',[0,.14,0],[4.4,.28,4.4]);
  shape(solid,'cylinder','#e4e0d4',[0,.29,0],[3.9,.06,3.9]);
  const coreRing=shape(solid,'ring','#d9b25f',[0,.3,0],[7,.9,7],true);coreRing.rotation.x=Math.PI/2;

  // Hero Tower pylons on the plaza corners + H.A.C. light spires.
  for(const [px,pz] of [[-22.4,-15.4],[22.4,-15.4],[-22.4,15.4],[22.4,15.4]]){
    shape(solid,'cylinder','#f7f4ea',[px,4.6,pz],[1.5,9.2,1.5]);
    for(const y of [1.6,4.6,7.6])shape(solid,'cylinder','#d9b25f',[px,y,pz],[1.6,.12,1.6]);
    shape(solid,'ball','#f0cd83',[px,9.3,pz],[.7,.4,.7],true);
  }
  // Railing along the open plaza edges.
  rail(solid,-23,-15.6,-23,15.6);
  rail(solid,23,-15.6,23,15.6);

  // Sponsor + ranking signage facing the plaza.
  sign(solid,'X CITY','DISTRICT 1 · HERO TOWER',0,2.9,-9.6,6.4,1.5,'#d9b25f','#0c1727');
  sign(solid,'HEROES','TOP TEN · 21ST TOURNAMENT',0,2.9,9.6,5.2,1.3,'#f0a3cf','#0c1727');

  // Bench islands between wings (H.A.C. waiting pods).
  for(const [bx,bz] of [[-6.4,-3.4],[6.4,3.4],[-6.4,3.4],[6.4,-3.4]]){
    shape(solid,'cylinder','#f7f4ea',[bx,.22,bz],[1.5,.44,1.5]);
    shape(solid,'cylinder','#d9b25f',[bx,.45,bz],[1.55,.04,1.55]);
    plant(solid,bx,bz,1.1);
  }

  return batch(root,solid,glassy);
}
// Opaque geometry is instanced by geometry+material; glass and signs stay separate.
function batch(root,solid,glassy){
  const groups=new Map();solid.updateMatrixWorld(true);
  solid.traverse(o=>{
    if(!o.isMesh)return;
    if(o.material.transparent||o.material.map)return;
    const key=o.geometry.uuid+o.material.uuid;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(o);
  });
  const out=new T.Group();out.add(glassy);
  for(const list of groups.values()){
    if(list.length<2){out.add(list[0]);continue;}
    const mesh=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
    list.forEach((m,i)=>mesh.setMatrixAt(i,m.matrixWorld));
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();out.add(mesh);
  }
  const loose=[];solid.traverse(o=>{if(o.isMesh&&(o.material.transparent||o.material.map))loose.push(o);});
  for(const m of loose)out.add(m);
  return out;
}

// Shared brain, restyled as the H.A.C. trust core + live ranking hologram.
export function buildBrain(){
  const g=new T.Group();
  shape(g,'cylinder','#f7f4ea',[0,.2,0],[3.6,.4,3.6]);
  shape(g,'cylinder','#e4e0d4',[0,.44,0],[3.1,.1,3.1]);
  const ring=shape(g,'ring','#d9b25f',[0,.52,0],[6.4,1,6.4],true);ring.rotation.x=Math.PI/2;
  shape(g,'cylinder','#eef0ea',[0,1.7,0],[.9,2.6,.9]);
  for(const y of [.9,1.8,2.7])shape(g,'cylinder','#d9b25f',[0,y,0],[1.02,.09,1.02]);
  const column=new T.Mesh(new T.CylinderGeometry(1.25,1.45,2.5,28,1,true),new T.MeshPhysicalMaterial({color:'#ffe6b0',transparent:true,opacity:.14,roughness:.1,metalness:0,side:T.DoubleSide,transmission:.6}));
  column.position.y=1.75;g.add(column);
  shape(g,'ball','#ffe6b0',[0,3.05,0],[.5,.3,.5],true);

  const {canvas,texture:t}=canvasTex(()=>{},512,512);
  const holo=new T.Mesh(new T.PlaneGeometry(3.4,3.4),new T.MeshBasicMaterial({map:t,transparent:true,side:T.DoubleSide,depthWrite:false}));
  holo.position.y=4.35;g.add(holo);
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5])shape(g,'ball','#ffe0a8',[Math.cos(a)*1.55,3.4,Math.sin(a)*1.55],[.14,.14,.14],true);
  return {group:g,ring,holo,canvas,ctx:canvas.getContext('2d'),texture:t};
}

const OUTFITS={
  nice:{skin:'#f0d3bb',shirt:'#fbfaf4',pants:'#fbfaf4',boots:'#f7f4ea',gloves:'#f7f4ea',trim:'#d9b25f',cape:'#fbfaf4'},
  cyan:{skin:'#f3d8c2',shirt:'#f7f8f5',pants:'#4f8fd8',boots:'#fbfaf4',gloves:'#f3d8c2',trim:'#8ed6a4'},
  dragon:{skin:'#e8bd93',shirt:'#e0663f',pants:'#6b46b8',boots:'#e8bd93',gloves:'#e8bd93',trim:'#f2d6a0'},
  esoul:{skin:'#e2bfa4',shirt:'#22304f',pants:'#1b2434',boots:'#1b2434',gloves:'#1b2434',trim:'#79d7ff'},
  ghost:{skin:'#f0e3d8',shirt:'#171a20',pants:'#171a20',boots:'#101318',gloves:'#171a20',trim:'#d9b25f',cape:'#171a20'},
  johnny:{skin:'#f0cfae',shirt:'#1e1f24',pants:'#c85a2a',boots:'#f0cfae',gloves:'#f0cfae',trim:'#f7efe3'},
  queen:{skin:'#f2dcc8',shirt:'#f7f5ee',pants:'#f7f5ee',boots:'#f7f5ee',gloves:'#d9b25f',trim:'#d9b25f'},
  loli:{skin:'#f5d9c2',shirt:'#f2f3f5',pants:'#f2f3f5',boots:'#e9eaee',gloves:'#e9eaee',trim:'#ff7fb5'}
};

export function buildAvatar(skinId,teamColor='#d9b25f'){
  const skin=SKINS[skinId]||SKINS.nice,o=OUTFITS[skinId]||OUTFITS.nice;
  const g=new T.Group(),hips=new T.Group();g.add(hips);hips.position.y=.98;
  const has=(id)=>skinId===id;

  // torso
  box(hips,o.shirt,0,.26,0,.46,.55,.3);
  box(hips,o.shirt,0,.26,.155,.2,.42,.02);
  box(hips,o.trim,0,-.02,0,.47,.06,.32);
  // hips / skirt / armor
  if(has('queen')){const sk=shape(hips,'cone',o.shirt,[0,-.3,0],[.62,.6,.52]);sk.rotation.x=Math.PI;}
  if(has('loli'))box(hips,'#e9eaee',0,-.05,0,.5,.12,.36);
  if(has('esoul')){
    box(hips,'#22304f',0,.3,.16,.5,.44,.1);
    box(hips,o.trim,0,.32,.22,.16,.1,.02,true);
    for(const s of [-1,1])box(hips,'#2b3d63',s*.24,.24,.03,.12,.28,.36);
  }
  if(has('nice')){
    box(hips,'#d9b25f',0,.26,.16,.03,.44,.01);
    box(hips,'#d9b25f',0,.05,.16,.4,.03,.01);
    box(hips,'#5aa9e6',0,.36,.17,.1,.12,.03,true);
    box(hips,'#fbfaf4',0,.55,.02,.28,.09,.24); // collar
  }
  if(has('cyan')){
    box(hips,o.trim,0,.34,.16,.16,.16,.02,true);
    for(const [dx,dy] of [[0,.06],[0,-.06],[.06,0],[-.06,0]])box(hips,o.trim,dx,.34+dy,.165,.06,.06,.01,true);
  }
  if(has('dragon')){
    box(hips,'#e8bd93',0,.28,.16,.16,.4,.02);
    for(const s of [-1,1])box(hips,'#f7f2e6',s*.12,.32,.17,.02,.2,.01);
    box(hips,'#f7f2e6',0,.4,.17,.2,.02,.01);
    box(hips,'#2a2320',0,.26,.16,.03,.4,.02);
  }
  if(has('johnny')){
    box(hips,'#c85a2a',0,.36,.02,.52,.2,.36);
    for(const s of [-1,1])box(hips,'#c85a2a',s*.26,.3,.05,.1,.3,.3);
  }
  if(has('ghost')){
    box(hips,'#171a20',0,.4,.02,.5,.22,.34);
    box(hips,'#d9b25f',0,.52,.02,.54,.06,.36);
    box(hips,'#d9b25f',0,.28,.16,.03,.42,.01);
  }
  if(has('queen')){
    box(hips,'#d9b25f',0,.3,.16,.34,.04,.02);
    box(hips,'#1e1f24',0,.12,.16,.2,.02,.02);
  }

  // head
  const head=new T.Group();head.position.y=.76;hips.add(head);
  const face=has('loli')?'#1b1e26':(has('esoul')?'#141b26':o.skin);
  shape(head,'ball',face,[0,0,0],[.47,.52,.43]);
  // eyes
  if(!has('esoul')&&!has('loli'))for(const x of [-.11,.11])box(head,'#26333e',x,-.015,.205,.045,.045,.025);
  if(has('loli')){
    box(head,'#ff7fb5',0,-.02,.2,.12,.03,.01,true);
    box(head,'#ff7fb5',0,-.1,.2,.09,.02,.01,true);
  }
  if(has('esoul')){
    box(head,'#2b3d63',0,.02,.16,.44,.3,.14);
    box(head,'#79d7ff',0,.05,.235,.3,.04,.02,true);
  }
  // hair per canon style
  const hr=skin.hair;
  if(skin.style==='slick'){
    shape(head,'ball',hr,[0,.16,-.02],[.5,.3,.45]);
    const q=shape(head,'box',hr,[.08,.25,.1],[.4,.16,.3]);q.rotation.z=-.2;
  }else if(skin.style==='long'){
    shape(head,'ball',hr,[0,.16,-.02],[.5,.3,.46]);
    box(head,hr,0,.02,-.22,.44,.62,.2);
    box(head,hr,0,-.3,-.2,.4,.28,.16);
    for(const x of [-.2,.2])box(head,hr,x,-.05,.14,.08,.32,.1);
  }else if(skin.style==='mohawk'){
    for(let i=0;i<6;i++){const m=shape(head,'cone',hr,[0,.28-i*.02,-.12+i*.07],[.2,.22+i%2*.08,.2]);m.rotation.x=.2;}
    box(head,'#f2d6a0',.21,.02,.04,.03,.1,.03);
  }else if(skin.style==='helmet'){
    shape(head,'ball','#22304f',[0,.06,-.01],[.52,.5,.48]);
    box(head,'#22304f',0,.0,.2,.4,.16,.06);
  }else if(skin.style==='mid'){
    shape(head,'ball',hr,[0,.16,-.02],[.5,.3,.46]);
    for(const x of [-.2,.2])box(head,hr,x,.02,.1,.1,.4,.12);
    box(head,hr,0,-.16,-.2,.36,.3,.14);
  }else if(skin.style==='fox'){
    shape(head,'ball',hr,[0,.16,-.02],[.5,.3,.46]);
    for(const s of [-1,1]){
      const ear=shape(head,'cone','#f7efe3',[s*.24,.34,-.03],[.2,.34,.16]);ear.rotation.z=s*.18;
      shape(head,'cone','#c85a2a',[s*.24,.32,-.02],[.11,.22,.1]);
    }
    box(head,'#f7efe3',-.09,.08,.18,.22,.18,.1);
  }else if(skin.style==='braid'){
    shape(head,'ball',hr,[0,.16,-.02],[.5,.3,.46]);
    box(head,hr,0,.0,-.24,.2,.7,.2);
    shape(head,'ball',hr,[0,-.36,-.26],[.18,.2,.18]);
    // crown
    for(const s of [-1,0,1]){const c=shape(head,'cone','#d9b25f',[s*.16,.36,.02],[.09,.22,.09],true);c.rotation.z=s*.16;}
  }else if(skin.style==='ponytail'){
    shape(head,'ball',hr,[0,.16,-.02],[.5,.3,.46]);
    box(head,hr,0,.1,-.26,.16,.4,.14);
    shape(head,'ball',hr,[0,-.1,-.34],[.22,.22,.16]);
    // helmet rim (lion-dance cap) + visor
    box(head,'#f2f3f5',0,.24,.02,.5,.12,.46);
    box(head,'#ff7fb5',0,.3,.02,.52,.04,.47,true);
  }
  // face gear
  if(has('ghost')){box(head,'#d9b25f',0,-.09,.2,.34,.22,.12);for(const x of [-.09,.09])box(head,'#231d14',x,-.08,.27,.05,.02,.01);box(head,'#d9b25f',0,-.22,.1,.4,.1,.3);}
  if(has('johnny'))box(head,'#f7efe3',0,.27,.18,.34,.14,.06);
  if(has('nice'))box(head,'#f7f4ea',0,.22,.2,.3,.06,.08);

  // cape (secondary motion)
  let cape=null;
  if(o.cape){
    cape=new T.Group();cape.position.set(0,.48,-.16);hips.add(cape);
    const c=box(cape,o.cape,0,-.35,-.02,.56,.7,.06);
    c.rotation.x=-.06;
    if(has('ghost')){
      box(cape,'#d9b25f',0,-.68,0,.56,.03,.06);
      for(let i=0;i<5;i++)box(cape,'#171a20',-.24+i*.12,-.74,.01,.07,.1,.04);
      box(cape,'#d9b25f',0,-.02,0,.1,.1,.08,true);
    }else{
      box(cape,'#d9b25f',0,-.68,0,.56,.03,.06);
      box(cape,'#5aa9e6',0,.02,.06,.08,.08,.04,true);
    }
  }
  // arms
  const arms=[],legs=[];
  for(const side of [-1,1]){
    const arm=new T.Group();arm.position.set(side*.3,.45,0);hips.add(arm);
    const sleeve=has('dragon')?o.skin:o.shirt;
    shape(arm,'ball',has('loli')?'#f2f3f5':sleeve,[0,.02,0],[.2,.18,.22]);
    box(arm,has('loli')?'#f2f3f5':sleeve,0,-.17,0,.15,.34,.17);
    if(has('nice')){
      box(arm,'#d9b25f',0,-.16,0,.17,.03,.18);
      if(side>0)box(arm,'#d9b25f',0,-.02,0,.19,.12,.2);
    }
    if(has('queen')||has('esoul')||has('loli'))box(arm,has('queen')?'#d9b25f':'#cfd6e0',0,.02,0,.22,.16,.24);
    if(has('cyan'))box(arm,'#f3d8c2',0,-.05,0,.16,.3,.18);
    if(has('ghost')||has('johnny'))box(arm,o.trim,0,-.32,0,.17,.04,.18);
    if(has('dragon'))box(arm,'#f7f2e6',side*.06,-.1,.09,.02,.2,.01);
    const fore=new T.Group();fore.position.y=-.32;arm.add(fore);
    const foreColor=has('queen')?'#d9b25f':has('esoul')&&side>0?'#3a3f4a':sleeve;
    box(fore,foreColor,0,-.14,0,.13,.28,.14);
    if(has('ghost'))box(fore,'#d9b25f',0,-.24,0,.14,.04,.15);
    if(has('dragon'))box(fore,'#2a2320',0,-.2,0,.15,.04,.15);
    shape(fore,'ball',has('esoul')&&side>0?'#3a3f4a':o.gloves,[0,-.3,0],[.15,.17,.16]);
    arms.push({arm,fore});
    // legs
    const thigh=new T.Group();thigh.position.set(side*.14,-.05,0);hips.add(thigh);
    box(thigh,has('loli')?'#f2f3f5':o.pants,0,-.22,0,.19,.44,.2);
    if(has('dragon'))box(thigh,'#8a5bd6',0,-.22,0,.05,.42,.21);
    if(has('queen'))box(thigh,'#d9b25f',0,-.12,0,.055,.42,.21);
    const shin=new T.Group();shin.position.y=-.43;thigh.add(shin);
    box(shin,has('loli')?'#f2f3f5':o.pants,0,-.275,0,.17,.55,.18);
    if(has('esoul'))box(shin,'#2b3d63',0,-.2,0,.2,.3,.2);
    if(has('loli'))box(shin,'#ff7fb5',0,-.3,0,.19,.12,.2);
    const bare=has('dragon')||has('johnny');
    box(shin,bare?o.skin:o.boots,0,-.46,.08,.23,.16,.36);
    if(has('nice')||has('queen'))box(shin,'#d9b25f',0,-.52,.1,.24,.03,.36);
    legs.push({thigh,shin});
  }
  // props
  if(has('queen')){
    const s=new T.Group();s.position.set(.32,.08,-.22);s.rotation.set(.12,0,-.3);hips.add(s);
    shape(s,'cylinder','#f7f4ea',[0,0,0],[.05,2,.05]);
    shape(s,'cone','#d9b25f',[0,1.05,0],[.12,.34,.12]);
    shape(s,'cylinder','#d9b25f',[0,.25,0],[.08,.1,.08],true);
  }
  if(has('cyan')){
    const b=new T.Group();b.position.set(-.28,.24,-.22);b.rotation.z=.5;hips.add(b);
    shape(b,'cylinder','#f7f4ea',[0,0,0],[.1,1.1,.05]);
    box(b,'#8ed6a4',0,.5,0,.16,.16,.06,true);
  }
  if(has('loli'))box(hips,'#ff7fb5',0,.45,-.18,.2,.16,.08,true);

  const cup=shape(arms[1].fore,'cylinder','#fbf8ef',[0,-.3,.08],[.13,.2,.13]);cup.visible=false;
  return {root:g,hips,head,arms,legs,cup,cape,wrist:arms[1].fore};
}

export function poseAvatar(rig,a,time,reduced=false){
  const seated=a.mode==='typing'||a.mode==='lounge'||a.mode==='scan';
  const walk=a.mode==='walk',t=reduced?0:time,phase=a.phase||0;
  rig.root.position.set(a.p[0],0,a.p[1]);rig.root.rotation.y=a.yaw;
  const gait=a.legPhase||t*7;
  const breathe=reduced?0:Math.sin(t*1.6+phase)*.012;
  const standing=walk?.99:.97;
  rig.hips.position.y=(seated?.62:standing)+(walk&&!reduced?Math.abs(Math.sin(gait))*.045:breathe);
  rig.hips.rotation.x=seated?(a.mode==='lounge'?-.16:.06):0;
  rig.hips.rotation.z=walk&&!reduced?Math.sin(gait)*.035:reduced?0:Math.sin(t*.55+phase)*.022;

  if(reduced)rig.head.rotation.set(0,0,0);
  else if(a.mode==='chat')rig.head.rotation.set(Math.sin(t*1.2+phase)*.06,Math.sin(t*.9+phase)*.18,0);
  else if(a.mode==='typing')rig.head.rotation.set(.18+Math.sin(t*2+phase)*.03,Math.sin(t*.5+phase)*.05,0);
  else if(a.mode==='trust')rig.head.rotation.set(.16,Math.sin(t*.7+phase)*.06,.06);
  else if(a.mode==='stretch')rig.head.rotation.set(-.22,0,0);
  else if(a.mode==='pose')rig.head.rotation.set(-.05,Math.sin(t*.5+phase)*.14,0);
  else if(a.mode==='scan')rig.head.rotation.set(.1,0,0);
  else if(walk)rig.head.rotation.set(0,Math.sin(t*1.1+phase)*.05,0);
  else rig.head.rotation.set(Math.sin(t*.8+phase)*.04,Math.sin(t*.35+phase)*.2,0);

  rig.legs.forEach(({thigh,shin},i)=>{
    const leg=gait+i*Math.PI;
    thigh.rotation.x=seated?(a.mode==='lounge'?-1.15:-1.45):walk?Math.sin(leg)*.52:0;
    shin.rotation.x=seated?(a.mode==='lounge'?.8:1.4):walk?Math.max(0,Math.sin(leg-.6))*.85:0;
    thigh.rotation.z=seated?0:walk?Math.sin(leg)*.02:(i?-.03:.03);
  });

  rig.arms.forEach(({arm,fore},i)=>{
    arm.rotation.set(0,0,0);fore.rotation.x=0;
    if(a.mode==='typing'){
      arm.rotation.x=-1.12+Math.sin(t*10+phase+i*2.4)*.04;
      arm.rotation.z=(i?1:-1)*.12;
      fore.rotation.x=-.42+Math.max(0,Math.sin(t*12+phase+i*Math.PI))*.12;
    }else if(a.mode==='scan'){
      arm.rotation.x=-.85;arm.rotation.z=(i?1:-1)*.16;fore.rotation.x=-.5+Math.sin(t*1.4+i)*.05;
    }else if(a.mode==='trust'&&i===1){
      arm.rotation.x=-1.5;arm.rotation.z=-.34;fore.rotation.x=-1.25;
    }else if(a.mode==='trust'){
      arm.rotation.x=.02;arm.rotation.z=.05;
    }else if(a.mode==='drink'&&i===1){
      arm.rotation.x=-1.7-Math.sin(t*1.1+phase)*.12;fore.rotation.x=-.8;
    }else if(a.mode==='drink'){
      arm.rotation.x=.04;arm.rotation.z=.05;
    }else if(a.mode==='lounge'){
      arm.rotation.x=-.3;arm.rotation.z=(i?1:-1)*.42;fore.rotation.x=-.25;
    }else if(a.mode==='stretch'){
      arm.rotation.x=-2.5;arm.rotation.z=(i?1:-1)*.16;fore.rotation.x=-.15;
    }else if(a.mode==='pose'){
      if(i===0){arm.rotation.x=-.35;arm.rotation.z=.75;fore.rotation.x=-.5;}
      else{arm.rotation.x=.18;arm.rotation.z=-.22;}
    }else if(a.mode==='chat'){
      const g=i===0?Math.sin(t*2.1+phase)*.18:Math.sin(t*1.5+phase)*.07;
      arm.rotation.x=-.32-g*.5;arm.rotation.z=(i?1:-1)*(.2+g*.4);fore.rotation.x=-.5-g*.25;
    }else if(walk){
      arm.rotation.x=Math.sin(gait+i*Math.PI)*-.36;fore.rotation.x=-.24;
    }else{
      arm.rotation.x=.03+Math.sin(t*1.5+phase+i)*.025;
      arm.rotation.z=(i?1:-1)*.055;
    }
  });
  if(rig.cape){
    const flare=walk?.24:a.mode==='pose'?.5:.1;
    rig.cape.rotation.x=flare+(reduced?0:Math.sin(t*1.4+phase)*.03);
    rig.cape.rotation.z=walk&&!reduced?Math.sin(gait)*.05:0;
  }
  rig.cup.visible=a.mode==='drink';
}
export function disposeShared(){for(const g of Object.values(geo))g.dispose();for(const m of mats.values())m.dispose();mats.clear();glassMat.dispose();}
