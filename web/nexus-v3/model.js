import {AGENTS,TEAMS} from './roster.js';
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
// X City light: H.A.C. white-gold mornings, magenta dusk, neon night.
export function timePalette(hour){
 const keys=[
  {h:0,sky:'#101b34',fog:'#16233d',sun:'#9fb6e8',intensity:.8,ambient:1.5,windows:1},
  {h:6,sky:'#9fc3d6',fog:'#b8ced6',sun:'#ffe0b4',intensity:2.4,ambient:2.0,windows:.1},
  {h:12,sky:'#cfd7dc',fog:'#c6ced4',sun:'#fff4dd',intensity:2.7,ambient:2.1,windows:0},
  {h:17,sky:'#d59aa4',fog:'#d9a79a',sun:'#ffbe96',intensity:2.3,ambient:1.8,windows:.5},
  {h:20,sky:'#1b1b3a',fog:'#22204a',sun:'#9f9fe0',intensity:.9,ambient:1.5,windows:1},
  {h:24,sky:'#101b34',fog:'#16233d',sun:'#9fb6e8',intensity:.8,ambient:1.5,windows:1}
 ];
 hour=((hour%24)+24)%24;let i=0;while(keys[i+1].h<hour)i++;return {a:keys[i],b:keys[i+1],t:(hour-keys[i].h)/(keys[i+1].h-keys[i].h)};
}
export function random(seed=170){return ()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}

// Hero Tower floor plate: four agency bays around a shared plaza, cross corridor between them.
export function createLayout(seed=170){
  const rng=random(seed),walls=[],props=[],seats=[],anchors=[];
  const add=(team,kind,x,z,w,d,extra={})=>{const p={id:`${team.id}-${kind}-${props.length}`,team:team.id,kind,x:x+team.center[0],z:z+team.center[1],w,d,...extra};props.push(p);return p;};
  for(const team of TEAMS){
    const [cx,cz]=team.center,inner=cx<0?1:-1;
    // Bay shell: solid back wall, low front rail, outer wall, inner wall with a door gap.
    walls.push({x:cx,z:cz-6,w:17,d:.3,h:2.6});
    walls.push({x:cx,z:cz+6,w:17,d:.3,h:.6});
    walls.push({x:cx+inner*-8.5,z:cz,w:.3,d:12,h:2.4});
    walls.push({x:cx+inner*8.5,z:cz-3.35,w:.3,d:5.3,h:2.4});
    walls.push({x:cx+inner*8.5,z:cz+4.55,w:.3,d:2.9,h:2.4});
    const workers=AGENTS.filter(a=>a.team===team.id);
    workers.forEach((a,i)=>{
      const x=(i-(workers.length-1)/2)*3.7;
      add(team,'desk',x,-3.7,2.4,1.1);
      add(team,'chair',x,-2.75,.7,.7,{solid:false});
      seats.push({id:a.id,team:team.id,x:x+cx,z:cz-2.62,yaw:Math.PI});
    });
    const water=add(team,'water',6.1,-.4,.95,.95);
    const sofa=add(team,'sofa',-6,3.7,2.5,1.05);
    add(team,'coffee',-3.4,4.3,1.1,.8);
    add(team,'rug',-5.6,3.5,4.6,2.6,{solid:false});
    add(team,'locker',5.9,-5.2,2.6,.7);
    const feature=add(team,'feature',.3,4.2,2.4,1,{theme:team.theme});
    const podium=add(team,'pose',6.2,-4,1.7,1.7,{radius:.92});
    for(const [x,z] of [[-7.2,-5.1],[7.2,4.9],[-2.9,-5.1]])add(team,'plant',x,z,.62,.62,{radius:.5});
    anchors.push(
      {id:water.id,kind:'drink',team:team.id,p:[water.x,water.z+1.15],yaw:Math.PI},
      {id:sofa.id,kind:'lounge',team:team.id,p:[sofa.x,sofa.z-1.15],yaw:0},
      {id:feature.id,kind:'scan',team:team.id,p:[feature.x,feature.z-1.15],yaw:0},
      {id:podium.id,kind:'pose',team:team.id,p:[podium.x,podium.z-1.15],yaw:Math.PI},
      {id:`chat-${team.id}-0`,kind:'chat',team:team.id,p:[cx-.7,cz+1.2],yaw:Math.PI/2},
      {id:`chat-${team.id}-1`,kind:'chat',team:team.id,p:[cx+.7,cz+1.2],yaw:-Math.PI/2}
    );
  }
  // Collision footprints mirror what geometry.js draws; the trust core owns the centre.
  const obstacles=[...walls,...props.filter(p=>p.solid!==false).map(p=>p.kind==='sofa'?{x:p.x,z:p.z,w:p.w,d:p.d}:p),{x:0,z:0,radius:2.2}];
  return {teams:TEAMS,walls,props,seats,anchors,obstacles,bounds:{x0:-23,x1:23,z0:-16,z1:16}};
}

export class Navigation {
  constructor(layout,step=.35,radius=.42){this.layout=layout;this.step=step;this.radius=radius;}
  free(p){const b=this.layout.bounds,r=this.radius;return p[0]>b.x0+r&&p[0]<b.x1-r&&p[1]>b.z0+r&&p[1]<b.z1-r&&!this.layout.obstacles.some(o=>o.radius?distance(p,[o.x,o.z])<o.radius+r:Math.abs(p[0]-o.x)<o.w/2+r&&Math.abs(p[1]-o.z)<o.d/2+r);}
  segment(a,b){let n=Math.max(1,Math.ceil(distance(a,b)/.1));for(let i=0;i<=n;i++){let t=i/n;if(!this.free([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))return false;}return true;}
  path(start,end){
    if(!this.free(start)||!this.free(end))return null;
    if(this.segment(start,end))return [end.slice()];
    const s=this.step,key=p=>`${p[0]},${p[1]}`,point=p=>p.map(n=>n*s);
    // Snap exact endpoints only onto cells that can actually see them.
    const nearest=p=>{let cells=[];const c=p.map(n=>Math.round(n/s));for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){const k=[c[0]+x,c[1]+z],v=point(k);if(this.segment(p,v))cells.push(k);}return cells.sort((a,b)=>distance(point(a),p)-distance(point(b),p))[0];};
    const a=nearest(start),b=nearest(end);if(!a||!b)return null;
    let open=[a],cost=new Map([[key(a),0]]),prev=new Map(),closed=new Set();
    while(open.length){
      open.sort((u,v)=>(cost.get(key(u))+distance(u,b))-(cost.get(key(v))+distance(v,b)));
      const cur=open.shift(),ck=key(cur);if(closed.has(ck))continue;
      if(ck===key(b)){let out=[end.slice()],p=cur;while(p){out.push(point(p));p=prev.get(key(p));}return out.reverse();}
      closed.add(ck);
      for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
        const n=[cur[0]+dx,cur[1]+dz],nk=key(n),g=cost.get(ck)+Math.hypot(dx,dz);
        if(closed.has(nk)||!this.segment(point(cur),point(n)))continue;
        if(g<(cost.get(nk)??Infinity)){cost.set(nk,g);prev.set(nk,cur);open.push(n);}
      }
    }return null;
  }
}

const SPEED=1.75, NEAR=.6, PERSONAL=1.05;
const angleLerp=(cur,next,k)=>{let d=((next-cur+Math.PI*3)%(Math.PI*2))-Math.PI;return cur+d*k;};

export class OfficeSimulation {
  constructor(layout=createLayout(),seed=92){
    this.layout=layout;this.nav=new Navigation(layout);this.random=random(seed);this.time=0;this.claims=new Map();this.nextChat=6;this.onChat=()=>{};
    const home=[0,0];
    this.agents=AGENTS.map((a,i)=>{const seat=layout.seats.find(s=>s.id===a.id);return {...a,p:[seat.x,seat.z],yaw:Math.PI,seat,mode:'typing',busy:false,route:[],goal:null,until:1.5+i*.9,phase:i*1.37,blocked:0,legPhase:0,trust:2400+i*317,home};});
  }
  release(a){if(a.goal&&a.goal.id)this.claims.delete(a.goal.id);a.goal=null;}
  go(a,target,mode,duration=10){
    const route=this.nav.path(a.p,target.p);if(!route)return false;
    this.release(a);a.route=route;a.goal={...target,mode,duration};
    if(target.id)this.claims.set(target.id,a.id);
    a.mode='walk';a.blocked=0;return true;
  }
  setBusy(id,busy){
    const a=this.agents.find(a=>a.id===id);if(!a||a.busy===busy)return;
    a.busy=busy;this.release(a);a.route=[];
    if(busy){a.until=Infinity;a.mode='typing';this.go(a,{p:[a.seat.x,a.seat.z],yaw:Math.PI},'typing',Infinity);}
    else{a.mode='typing';a.until=this.time+2.2;}
  }
  pair(){
    const idle=this.agents.filter(a=>!a.busy&&!a.route.length&&a.mode!=='chat'&&a.mode!=='walk');
    if(idle.length<2)return;
    const a=idle[Math.floor(this.random()*idle.length)];
    const b=idle.find(x=>x!==a&&x.team===a.team)||idle.find(x=>x!==a);
    if(!b)return;
    const anchors=this.layout.anchors.filter(x=>x.team===a.team&&x.kind==='chat');
    if(anchors.some(x=>this.claims.has(x.id)))return;
    if(!this.nav.path(a.p,anchors[0].p)||!this.nav.path(b.p,anchors[1].p))return;
    if(!this.go(a,anchors[0],'chat',16+this.random()*8))return;
    if(!this.go(b,anchors[1],'chat',16+this.random()*8)){this.release(a);a.route=[];a.mode='idle';return;}
    a.partner=b.id;b.partner=a.id;
  }
  // One steering step. Separation only pushes sideways/forward, so agents flow around each other
  // instead of stopping nose-to-nose in a doorway.
  steer(a,target,dt){
    const other=this.agents.find(b=>b!==a&&distance(target,b.p)<NEAR);
    if(other)return false;
    const dx=target[0]-a.p[0],dz=target[1]-a.p[1],len=Math.hypot(dx,dz)||1;
    let vx=dx/len,vz=dz/len;
    for(const b of this.agents){
      if(b===a)continue;
      const ox=a.p[0]-b.p[0],oz=a.p[1]-b.p[1],d=Math.hypot(ox,oz);
      if(d>PERSONAL||d<1e-4)continue;
      const ahead=(ox*dx+oz*dz)/Math.max(.001,len)>-.2;
      if(!ahead)continue;
      const push=(PERSONAL-d)/PERSONAL;
      // Tangential slide: pick the side the neighbour is not already drifting toward.
      vx+=(-oz/d)*push*1.25;vz+=(ox/d)*push*1.25;
    }
    const vlen=Math.hypot(vx,vz)||1;vx/=vlen;vz/=vlen;
    const step=Math.min(len,SPEED*dt);
    const cand=[a.p[0]+vx*step,a.p[1]+vz*step];
    const crowd=this.agents.some(b=>b!==a&&distance(cand,b.p)<NEAR);
    if(!crowd&&this.nav.free(cand)){
      a.p=cand;
      a.yaw=angleLerp(a.yaw,Math.atan2(vx,vz),1-Math.exp(-dt*10));
      a.legPhase+=dt*7;
      a.blocked=0;return true;
    }
    // Sidestep 55° left/right once the direct line is pinched.
    for(const s of [1,-1]){
      const rx=vx*Math.cos(s*.96)-vz*Math.sin(s*.96),rz=vx*Math.sin(s*.96)+vz*Math.cos(s*.96);
      const side=[a.p[0]+rx*step,a.p[1]+rz*step];
      if(!this.agents.some(b=>b!==a&&distance(side,b.p)<NEAR)&&this.nav.free(side)){
        a.p=side;a.yaw=angleLerp(a.yaw,Math.atan2(rx,rz),1-Math.exp(-dt*8));a.legPhase+=dt*6;a.blocked=0;return true;
      }
    }
    a.blocked+=dt;return false;
  }
  repath(a){
    const blockers=this.agents.filter(b=>b!==a).map(b=>({x:b.p[0],z:b.p[1],radius:.55}));
    const dyn=new Navigation({...this.layout,obstacles:[...this.layout.obstacles,...blockers]},.3,.44);
    const route=dyn.path(a.p,a.goal.p);
    if(route){a.route=route;a.blocked=0;return true;}
    return false;
  }
  tick(dt){
    this.time+=clamp(dt,0,.1);dt=clamp(dt,0,.1);
    if(this.time>this.nextChat){this.pair();this.nextChat=this.time+22+this.random()*14;}
    const used=new Set();
    for(const a of this.agents){
      a.trust+=Math.sin(this.time*.35+a.phase)*.6+(a.busy?1.1:0);
      if(a.route.length){
        const p=a.route[0],d=distance(a.p,p);
        if(d<.14){a.route.shift();if(!a.route.length)this.arrive(a);continue;}
        if(!this.steer(a,p,dt)){
          if(a.blocked>1.4&&this.repath(a))continue;
          if(a.blocked>4){this.release(a);a.route=[];a.mode='idle';a.until=this.time+1.5;}
        }
        continue;
      }
      if(a.mode==='chat'){
        const b=this.agents.find(b=>b.id===a.partner);
        if(!b||b.busy||this.time>a.until||b.mode!=='chat'){this.release(a);a.mode='idle';a.until=this.time+2;a.spoke=false;}
        else{
          a.yaw=angleLerp(a.yaw,Math.atan2(b.p[0]-a.p[0],b.p[1]-a.p[1]),1-Math.exp(-dt*6));
          if(!a.spoke){a.spoke=true;if(a.id<b.id)this.onChat(a,b);}
        }
        continue;
      }
      if(!a.busy&&this.time>a.until){
        this.release(a);
        const options=this.layout.anchors.filter(x=>x.team===a.team&&x.kind!=='chat'&&!this.claims.has(x.id)&&!this.agents.some(b=>b!==a&&distance(x.p,b.p)<1.2));
        if(!options.length||this.random()<.22){a.mode=a.mode==='typing'?'trust':'typing';a.until=this.time+2+this.random()*3;continue;}
        const target=options[Math.floor(this.random()*options.length)];
        if(!this.go(a,target,target.kind,7+this.random()*10)){a.mode='idle';a.until=this.time+2.5;}
      }
    }
  }
  arrive(a){
    const g=a.goal;a.mode=g.mode;a.yaw=g.yaw??a.yaw;a.until=this.time+g.duration;
    if(g.mode==='chat'){a.spoke=false;}
    if(g.mode==='typing'){a.p=[a.seat.x,a.seat.z];a.yaw=Math.PI;}
  }
}
