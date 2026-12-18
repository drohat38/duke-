import {WestPlan} from "./WestPlan";
import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import geo from './data/west.json';
import './west.css';

type Point=[number,number];
const buildings=geo.buildings as [string,number,Point[]][];
const paths=geo.paths as [string,Point[]][];
const stops=[
  {name:'Chapel',x:10,z:-137,look:[-76,-189],note:'At the end of the quad, look for the limestone trim on the bell tower. Its height here is 210 feet.'},
  {name:'Cameron',x:-239,z:224,look:[-298,273],note:'The stadium sits west of Card Gym. The grassy area outside is where students pitch tents during basketball season.'},
  {name:'Perkins',x:88,z:-231,look:[32,-246],note:'Perkins anchors the library complex north of the quad. Bostock is behind it.'},
  {name:'Bryan Center',x:-99,z:-87,look:[-175,-107],note:'The Bryan Center and West Union sit on opposite sides of this plaza. The model flattens the changes in elevation.'}
];
function inside(x:number,z:number,ring:Point[]){
 let hit=false;
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[i],[c,d]=ring[j];
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;
 }
 return hit;
}
const obstacles=buildings.map(([, ,r])=>{const x=r.map(a=>a[0]),z=r.map(a=>a[1]);return {r,l:Math.min(...x),h:Math.max(...x),t:Math.min(...z),b:Math.max(...z)}});
function clear(x:number,z:number){return Math.abs(x)<512 && z> -420 && z<535 && !obstacles.some(o=>x>=o.l&&x<=o.h&&z>=o.t&&z<=o.b&&inside(x,z,o.r))}
function init(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.13,2600);
 scene.background=new T.Color(0xe4eff1);scene.fog=new T.Fog(0xe4eff1,230,1100);
 scene.add(new T.HemisphereLight(0xfff9ee,0x89909a,1.75));
 const sun=new T.DirectionalLight(0xffebc3,2.1);sun.position.set(450,650,220);scene.add(sun);
 const stone=new T.MeshStandardMaterial({color:0xab9987,roughness:.92}), roof=new T.MeshStandardMaterial({color:0x465269}),trim=new T.MeshStandardMaterial({color:0xf3ddad});
 const boxGeo=new T.BoxGeometry(),plane=new T.PlaneGeometry(1250,1250);
 const ground=new T.Mesh(plane,new T.MeshStandardMaterial({color:0x90ad83}));ground.rotation.x=-Math.PI/2;scene.add(ground);
 const dummy=new T.Object3D();
 const batch=(geom:T.BufferGeometry,mat:T.Material,count:number)=>{
  const mesh=new T.InstancedMesh(geom,mat,count);mesh.count=0;scene.add(mesh);
  return (x:number,y:number,z:number,w:number,h:number,d:number,angle=0)=>{
   if(mesh.count>=count)return;
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,angle,0);dummy.updateMatrix();
   mesh.setMatrixAt(mesh.count++,dummy.matrix);
  }
 };
 const road=batch(boxGeo,new T.MeshStandardMaterial({color:0x8c9295}),6000),walk=batch(boxGeo,trim,9000);
 const glass=batch(boxGeo,new T.MeshStandardMaterial({color:0x304355}),24000);
 const ledge=batch(boxGeo,trim,5000),slate=batch(boxGeo,roof,2000);
 const rows=batch(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({color:0x487553,flatShading:true}),1000);
 const trunk=batch(boxGeo,stone,1000);
 for(const [kind,p]of paths){
  const narrow=['footway','steps','path','cycleway','pedestrian'].includes(kind);
  const width=narrow?2.3:kind==='service'?4:6.5;
  for(let i=1;i<p.length;i++){
   const [x,z]=p[i-1],[u,v]=p[i],len=Math.hypot(u-x,v-z);
   if(!len)continue;
   (narrow?walk:road)((x+u)/2,narrow?.035:.011,(z+v)/2,len+.45,.025,width,-Math.atan2(v-z,u-x));
  }
 }
 for(const [name,levels,p] of buildings){
  const chapel=name==='Duke Chapel', height=chapel?21:name==='Cameron Indoor Stadium'?16:(levels||3)*3.9;
  const shape=new T.Shape(p.map(([x,z])=>new T.Vector2(x,-z)));
  const geo=new T.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);
  scene.add(new T.Mesh(geo,[roof,stone]));
  for(let i=0;i<p.length;i++){
   const [x,z]=p[i],[u,v]=p[(i+1)%p.length],length=Math.hypot(u-x,v-z),ang=-Math.atan2(v-z,u-x);
   if(length<2)continue;
   ledge((x+u)/2,height-.55,(z+v)/2,length,.36,.52,ang);
   for(let j=1;j<=Math.floor(length/3.5);j++){
    const t=j/(Math.floor(length/3.5)+1);
    for(let y=2.1;y<height-1;y+=3.9)glass(x+(u-x)*t,y,z+(v-z)*t,1.35,2,.19,ang);
   }
  }
 }
 // The Chapel tower is based on the published 38-foot square and 210-foot height.
 const tower=new T.Group();tower.position.set(-78,0,-190);tower.rotation.y=-.515;scene.add(tower);
 function box(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){
  const b=new T.Mesh(boxGeo,m);b.position.set(x,y,z);b.scale.set(w,h,d);tower.add(b)
 }
 const shade=new T.MeshStandardMaterial({color:0x374150});
 box(0,30,0,11.58,60,11.58,stone);
 for(const sign of [-1,1]){
  for(const z of [-5.4,5.4]){
   box(5.4*sign,31,z,1.6,62,1.6,trim);
   const pin=new T.Mesh(new T.ConeGeometry(1,2.02,4),roof);pin.position.set(sign*5.4,63,z);tower.add(pin)
  }
  for(const y of [16,32,44,58,60]) box(0,y,0,12.2,.5,12.2,trim);
  for(const z of [-3,-1,1,3])for(const y of [24,38,51]){
    box(5.8*sign,y,z,.18,y===38?7:10,1.32,shade);box(z,y,5.8*sign,1.32,y===38?7:10,.18,shade)
  }
 }
 box(5.85,5,0,.24,10,5,shade);
 for(let i=0;i<4;i++)box(6+i*.16,10+i*.68,0,.35,.72,5-i,shade);
 for(let i=0;i<2;i++)slate(-110,22+i*1.6,-208,54-i*4,2.5,17-i*7,-.515);
 let seed=105;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let i=0;i<1000;i++){
   const x=rand()*990-495,z=rand()*910-420;
   if(!clear(x,z)||Math.abs(z-.56*x+144)<19)continue;
   const near=paths.some(([,p])=>p.some(([a,b],k)=>{
     if(!k)return false;
     const [c,d]=p[k-1],s=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((a-c)**2+(b-d)**2||1)));
     return (a+s*(c-a)-x)**2+(b+s*(d-b)-z)**2<32
   }));
   if(near)continue;
   const r=2+rand()*2.2;trunk(x,2.7,z,.6,5.4,.6);rows(x,4.6+r,z,r,r*1.4,r)
 }
 let x=0,z=0,yaw=0,pitch=0,dist=0,walking=false,frame=0,last=0;
 const keys=new Set<string>();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let start=0,from=new T.Vector3(),rotation=new T.Quaternion();
 function render(now:number){
   frame=0;const dt=Math.min(.06,(now-last)/1000);last=now;
   const dx=Number(keys.has('d'))-Number(keys.has('a')), dz=Number(keys.has('w'))-Number(keys.has('s'));
   yaw+=(Number(keys.has('arrowleft'))-Number(keys.has('arrowright')))*dt*1.5;
   if(dx||dz){
     const speed=dt*(walking?3.5:90),nx=x+speed*(dx*Math.cos(yaw)-dz*Math.sin(yaw)),nz=z-speed*(dz*Math.cos(yaw)+dx*Math.sin(yaw));
     if(clear(nx,z))x=nx;if(clear(x,nz))z=nz;
   }
   const t=start?Math.min(1,(now-start)/1050):1,u=t*t*(3-2*t);
   camera.rotation.set(pitch,yaw,0,'YXZ');
   camera.position.set(x,walking?1.68:0,z);
   if(!walking)camera.translateZ(dist);
   if(t<1){
    camera.position.lerp(from,1-u);
    camera.quaternion.slerp(rotation,1-u);
   }
   renderer.render(scene,camera);
   if(keys.size||t<1)draw()
 }
 function draw(){if(!frame)frame=requestAnimationFrame(render)}
 function set(index:number,walkMode:boolean,animate=true){
   keys.clear();from=camera.position.clone();rotation=camera.quaternion.clone();
   const s=stops[index];walking=walkMode;x=s.x;z=s.z;
   pitch=walking?.14:-.89;dist=canvas.clientWidth<500?370:295;
   yaw=Math.atan2(x-s.look[0],z-s.look[1]);start=animate&&!reduced?performance.now():0;draw();
 }
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw()}
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();set(0,false,false);
 return {set,press(k:string,down:boolean){if(down)keys.add(k);else keys.delete(k);draw()},
  stop(){keys.clear()},drag(dx:number,dy:number){yaw-=dx*.006;pitch=Math.max(walking?-1:-1.45,Math.min(walking?1.32:-.27,pitch-dy*.005));draw()},
  zoom(delta:number){if(!walking){dist=Math.max(55,Math.min(650,dist+delta));draw()}},
  destroy(){observer.disconnect();cancelAnimationFrame(frame);scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();for(const m of [o.material].flat())m.dispose();if(o instanceof T.InstancedMesh)o.dispose()}});renderer.dispose()}
 }
}

export function West(){
 const [active,A]=useState(document.body.hasAttribute("data-map")),[error,E]=useState(false),[walking,W]=useState(false),[loc,L]=useState(0);
 const last=useRef<Point>([0,0]);
 const ref=useRef<HTMLCanvasElement>(null),ctl=useRef<ReturnType<typeof init>|null>(null);
 useEffect(()=>{
  if(!active||!ref.current)return;
  try{ctl.current=init(ref.current)}catch{E(true)}
  return ()=>{ctl.current?.destroy();ctl.current=null}
 },[active]);
 const select=(index:number,w:boolean)=>{W(w);L(index);ctl.current?.set(index,w)};
 return <div className="west">
 <div className="westhead"><div><small>DUKE UNIVERSITY</small><h2>West Campus</h2></div>
 {!active?<button onClick={()=>A(true)}>Explore in 3D ↗</button>:!error&&<button onClick={()=>select(loc,!walking)}>{walking?'View miniature':'Walk here'}</button>}</div>
 {(!active||error)&&<WestPlan/>}
 {active&&!error&&<>
 <div className="westscene">
 <canvas tabIndex={0} aria-label="West Campus model. Drag to turn. W A S D to move." ref={ref}
 onPointerDown={e=>{last.current=[e.clientX,e.clientY];e.currentTarget.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){ctl.current?.drag(e.clientX-last.current[0],e.clientY-last.current[1]);last.current=[e.clientX,e.clientY]}}}
 onKeyDown={e=>{if(['w','a','s','d','arrowleft','arrowright'].includes(e.key.toLowerCase())){e.preventDefault();ctl.current?.press(e.key.toLowerCase(),true)}}}
 onKeyUp={e=>ctl.current?.press(e.key.toLowerCase(),false)} onBlur={()=>ctl.current?.stop()}/>
 <div className="westnav">{(walking?[['a','←'],['w','↑'],['s','↓'],['d','→']]:[['+','+'],['−','−']]).map(([k,v])=><button key={k} aria-label={({a:'Step left',d:'Step right',w:'Forward',s:'Back','+':'Zoom in','−':'Zoom out'} as Record<string,string>)[k]}
 onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);if(walking)ctl.current?.press(k,true)}}
 onLostPointerCapture={()=>ctl.current?.press(k,false)}
 onClick={e=>{if(!walking)ctl.current?.zoom(k==='+'?-50:50);else if(!e.detail){ctl.current?.press(k,true);setTimeout(()=>ctl.current?.press(k,false),200)}}}>{v}</button>)}</div>
 </div>
 <div className="weststops">{stops.map((s,i)=><button key={s.name} aria-pressed={loc===i} onClick={()=>select(i,walking)}>{s.name}</button>)}</div>
 <p>{stops[loc].note}</p><p>Drag to look around. {walking?'Hold the arrows or use WASD to move.':'Use + and − to zoom. Select Walk here for eye level.'}</p>
 </>}
 {error&&<p>3D is unavailable on this device. The campus index below still works.</p>}
 <p className="westcredit">Footprints and paths © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (ODbL). Approximate ground scale. <a href="https://chapel.duke.edu/about-chapel/history-architecture/">Tower dimensions</a> from Duke. Flat terrain, illustrative trees, facades and other heights. For exploration only.</p>
 </div>
}
