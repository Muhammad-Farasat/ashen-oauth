import * as T from 'three'
import {walls,shrines,relics,dist} from './combat.js'
const pi=Math.PI
let seed=42
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
export const loading=new T.LoadingManager()
const tex=new T.TextureLoader(loading)
function material(name,color,repeats=1){
 let m=new T.MeshStandardMaterial({color,roughness:.84})
 if(name)for(let k of ['map','normalMap']){
 const t=tex.load('assets/'+name+'_'+(k==='map'?'diff':'nor_gl')+'_1k.jpg')
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...(Array.isArray(repeats)?repeats:[repeats,repeats]))
 if(k==='map')t.colorSpace=T.SRGBColorSpace
 m[k]=t
 }
 return m
}
function canvas(w,draw){
 let c=document.createElement('canvas');c.width=c.height=w;draw(c.getContext('2d'),w)
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
const soft=canvas(128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 g.addColorStop(0,'#fff');g.addColorStop(.24,'#ffffff88');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)
})
export function glow(scene,color,x,y,z,size,add=true){
 let s=new T.Sprite(new T.SpriteMaterial({map:soft,color,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending}))
 s.position.set(x,y,z);s.scale.setScalar(size);scene.add(s);return s
}
export function world(scene){
 const stone=material('castle_brick_01',0x928e85),rock=material('rock_face_03',0x77736a),wood=material('bark_brown_01',0x695044),roof=material('rusty_metal_02',0x49454a),road=material('cobblestone_floor_01',0xa39a8e,[2,29]),soil=material('rock_face_03',0x61594a,[12,30]),banner=material(null,0x69171d),gold=material(null,0xcf9d4b)
 let fire=new T.MeshBasicMaterial({color:0xffda84}),glass=new T.MeshBasicMaterial({color:0xe29e61})
 const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,10),cone=new T.ConeGeometry(.5,1,8),boulder=new T.DodecahedronGeometry(.5,0)
 let dummy=new T.Object3D(),batches=new Map(),flames=[],mist=[],treasure=[]
 function put(g,m,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 let key=[g.id,m.id,Math.floor(z/32)].join('/')
 if(!batches.has(key))batches.set(key,{g,m,list:[]})
 dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix()
 batches.get(key).list.push(dummy.matrix.clone())
 }
 function block(x,y,z,w,h,d,m=stone,solid=false,rz=0){
 put(box,m,x,y,z,w,h,d,0,0,rz);if(solid)walls.push([x,z,w/2,d/2])
 }
 function floor(m,w,d,y,z){
 let o=new T.Mesh(new T.PlaneGeometry(w,d),m);o.position.set(0,y,z);o.rotation.x=-pi/2;o.receiveShadow=true;scene.add(o)
 }
 floor(soil,60,145,-.035,-54);floor(road,6,130,0,-54)
 floor(material('cobblestone_floor_01',0x928c88,[7,16]),28,64,-.01,-85)
 for(let z=4;z>-88;z-=1.1)for(let s of [-1,1]){
 let x=s*(3+rand()*.25)
 put(box,rock,x,.01,z,.35,.14,1.06,.08*rand(),rand()*.16)
 }
 function torch(x,z,y=1.58){
 put(cyl,wood,x,y/2,z,.105,y,.105)
 put(cyl,roof,x,y-.14,z,.26,.24,.26)
 put(cone,fire,x,y+.13,z,.22,.56,.22,0,0,.16)
 flames.push(glow(scene,0xff711d,x,y+.12,z,2.95))
 }
 function pillar(x,z,h,w=1){
 block(x,h/2,z,w,h,w,stone,true)
 for(let [y,k] of [[.25,1.55],[.58,1.22],[h-.45,1.25],[h-.13,1.55]]){
 block(x,y,z,w*k,.25,w*k,rock)
 }
 for(let s of [-1,1])put(cyl,stone,x+s*w*.45,h/2,z+w*.46,w*.34,h,w*.34)
 }
 function arch(x,z,w,h){
 for(let s of [-1,1]){
 pillar(x+s*w,z,h,1.1)
 for(let i=0;i<10;i++){
 let t=(i+.5)*.10472
 block(x+s*w*(2*Math.cos(t)-1),h+2*w*Math.sin(t),z,.74,w*.211,1.16,stone,false,s*t)
 block(x+s*w*(2.15*Math.cos(t)-1),h+2.15*w*Math.sin(t),z,.145,w*.224,1.32,rock,false,s*t)
 }
 }
 }
 function tower(x,z,h,r){
 for(let y=0;y<h;y+=3)put(cyl,stone,x,y+1.5,z,r,3,r)
 for(let y=3;y<=h;y+=6)put(cyl,rock,x,y,z,1.09*r,.35,r*1.09)
 put(cone,roof,x,h+r,z,r*1.12,r*2.25,r*1.12)
 put(cone,gold,x,h+r*2.2,z,.18,2,.18)
 for(let i=0;i<8;i++){
 let a=i*pi/4;block(x+r*.48*Math.cos(a),h+.38,z+r*.48*Math.sin(a),.65,1,.62)
 }
 }
 function flag(x,z,y){
 block(x,y,z,1.24,4,.05,banner)
 block(x,y+.41,z+.04,.055,2.25,.03,gold)
 for(let s of [-1,1])block(x+s*.22,y+.52,z+.04,.044,1,.04,gold,false,s*.46)
 for(let i=0;i<10;i++)block(x-.557+i*.124,y-2,z,.124,rand()*.84,.04,banner)
 }
 for(let z of [-22,-53,-87,-112]){
 let cathedral=z<=-87,h=cathedral?7:z===-22?3.3:4.5
 arch(0,z,3.25,h)
 for(let s of [-1,1]){
 torch(s*2.38,z+1.04)
 for(let i=0;i<6;i++){
 let x=s*(4.8+i*2)
 for(let y=1.45;y<h+(cathedral?7:1);y+=2.9)block(x,y,z,2,2.9,1.65,stone,y<2)
 block(x,Math.ceil((h+(cathedral?7:1)-1.45)/2.9)*2.9+.53,z,1.1,1.2,1.7)
 }
 if(z!==-22){
 tower(s*8,z,cathedral?21:9,5);flag(s*5,z+1.06,h-.55)
 if(cathedral)tower(s*4,z,18,1.7)
 }
 }
 if(cathedral){
 block(0,16,z,7,7,1,stone)
 let disc=new T.Mesh(new T.CircleGeometry(2.57,40),glass);disc.position.set(0,15.65,z+.61);scene.add(disc)
 for(let i=0;i<12;i++)block(0,15.65,z+.74,.107,5.34,.21,roof,false,i*pi/12)
 for(let r of [.55,1.75,2.55]){
 let ring=new T.Mesh(new T.TorusGeometry(r,.12,6,42),stone);ring.position.set(0,15.65,z+.8);scene.add(ring)
 }
 glow(scene,0xffac52,0,15.65,z+1,12)
 }
 }
 for(let s of [-1,1]){
 for(let z=-55;z>-115;z-=4){
 for(let i=0;i<(z<-87?5:2);i++)block(s*13,i*3+1.5,z,1,3,4,stone,i===0)
 if(z<-87){
 pillar(s*7,z,13,1.24);flag(s*7,z+.84,9);torch(s*6,z+1)
 for(let j=0;j<3;j++)block(s*(8+j*1.55),6,z,1.1,8,.8,glass)
 }else{pillar(s*11.9,z,6+rand()*2);block(s*13,6.4,z,1,.93,2)}
 }
 if(s===1)for(let z of [-92,-100,-108])arch(0,z,6.9,10)
 for(let z of [-26,-36,-47]){
 let x=s*(7.12+rand())
 for(let y of [1.36,4.06])block(x,y,z,5.1,2.7,6.4,stone,y<2)
 for(let i of [-1,1]){
 block(x+i*1.44,6.37,z,3.92,.27,7,roof,false,-i*.68)
 for(let j of [-1,1]){
 block(x+i*2.54,2.7,z+j*3.2,.24,5.5,.23,wood)
 block(x+i*1.45,4,z+j*3.26,.74,1.25,.09,glass)
 block(x+i*1.45,4,z+j*3.35,.088,1.32,.1,wood)
 }
 block(x-s*2.6,4,z+i*1.7,.15,1.24,.8,glass)
 block(x-s*2.7,4,z+i*1.7,.15,1.27,.12,wood)
 block(x+i*1.26,4,z+3.25,.16,3.58,.18,wood,false,i*.76)
 }
 for(let i=0;i<11;i++)block(x,5.5+i*.2,z,5.1-i*.45,.2,6.3,wood)
 for(let y of [.25,2.8,5.35])block(x,y,z,5.36,.2,6.68,wood)
 block(x+1,6.6,z-1,1,3.5,1)
 block(x-s*2.56,1.23,z,.15,2.46,1.35,wood)
 torch(x-s*3.2,z+2)
 }
 for(let i=0;i<36;i++){
 let x=s*(15+rand()*12),z=8-rand()*120
 put(boulder,rock,x,1,z,5+rand()*9,4+rand()*14,9,rand(),rand())
 if(i%3===0)tower(x,z,9+3*Math.floor(rand()*7),2+rand()*4)
 }
 for(let i=0;i<88;i++){
 let x=s*(4.6+rand()*20),z=10-rand()*32,h=7+rand()*12,r=.22+rand()*.72
 put(cyl,wood,x,h/2,z,r,h,r,0,0,rand()*.1)
 if(Math.abs(x)<13)walls.push([x,z,r*.45,r*.45])
 for(let j=0;j<13;j++){
 let a=rand()*pi*2,l=1+rand()*2.6,y=h*(.27+rand()*.69)
 put(cone,wood,x+Math.cos(a)*l*.4,y,z-Math.sin(a)*l*.4,r*.31,l,r*.31,0,a,-1.13)
 for(let k of [-1,1])put(cone,wood,x+Math.cos(a)*l*.69,y+.58,z-Math.sin(a)*l*.69,.076,1.7,.076,0,a+k*.45,-.64)
 }
 }
 for(let i=0;i<19;i++){
 let x=s*(3.7+rand()*5),z=5-rand()*25
 block(x,.54,z,.22,1.37,.2,rock,false,rand()*.4-.2);block(x,.88,z,.83,.19,.22,rock)
 }
 for(let z of [-61,-72,-80]){
 pillar(s*6,z,2.05,1.6)
 torch(s*4.8,z)
 }
 }
 // The sealed west window and the remains of the king's vigil.
 block(0,6,-113,7,13,1,roof,true)
 for(let j=-3;j<=3;j++){
 let h=8-Math.abs(j)*.84
 block(j*.73,2+h/2,-112.39,.59,h,.13,glass)
 for(let i=0;i<6;i++)block(j*.73,2+i*h/6,-112.25,.65,.068,.18,roof)
 }
 for(let j=0;j<5;j++)block(0,j*.18,-110,8-j*.75,.32,4-j*.47,rock)
 block(0,1.35,-110,3.1,1,1.15,stone,true)
 block(0,1.94,-110,3.4,.21,1.32,rock)
 for(let j=0;j<42;j++){
 let x=(rand()-.5)*5,z=-109.2+rand()*1.28,y=.43+rand()*.44
 put(cyl,gold,x,y,z,.092,.65,.092);put(cone,fire,x,y+.41,z,.075,.21,.075)
 }
 glow(scene,0xffad54,0,4.7,-112,10)
 for(let side of [-1,1]){
 for(let z=-92;z>-110;z-=3.7){
 let x=side*4.88
 if(z<-101&&side===1)continue
 block(x,.48,z,2.16,.16,.69,wood,true)
 block(x,.83,z+.33,2.12,.69,.13,wood)
 for(let s of [-1,1])block(x+s*.94,.36,z,.13,.7,.71,wood)
 }
 }
 // Late autumn boughs and ferns, alpha cutouts batched with the scenery.
 const foliage=canvas(512,c=>{
 function branch(x,y,len,a,depth){
 const X=x+len*Math.sin(a),Y=y-len*Math.cos(a)
 c.strokeStyle='#584138';c.lineWidth=depth*1.36;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
 if(depth>0)for(let k of [-1,1])branch(X,Y,len*(.65+.15*rand()),a+k*(.21+rand()*.6),depth-1)
 else for(let i=0;i<13;i++){
 c.fillStyle=['#83602b','#c39440','#8a783e','#503724','#826e39'][Math.floor(rand()*5)]
 c.beginPath();c.ellipse(X+rand()*56-28,Y+rand()*37-19,4+rand()*9,3+rand()*3,a+rand()*3,0,pi*2);c.fill()
 }
 }
 for(let a of [-.48,0,.48])branch(256,513,89,a,5)
 })
 const leaves=new T.MeshStandardMaterial({map:foliage,alphaTest:.43,side:T.DoubleSide,roughness:.94})
 const plane=new T.PlaneGeometry()
 for(let s of [-1,1]){
 for(let i=0;i<132;i++){
 let z=6-rand()*28,x=s*(4.6+rand()*10),h=4.4+rand()*6
 put(plane,leaves,x,h,z,4+rand()*4,3+rand()*3,rand(),rand()*pi,s*1.1)
 }
 for(let i=0;i<220;i++){
 let z=5-rand()*88,x=s*(3.2+rand()*4),size=.28+rand()*.72
 put(plane,leaves,x,.32*size,z,size,size,.31,rand()*pi,rand()-.5)
 }
 for(let i=0;i<450;i++){
 let z=5-rand()*90,x=s*(rand()**.5*4)
 put(plane,leaves,x,.012,z,.32,.3,-pi/2,0,rand()*pi)
 }
 }
 let grass=material(null,0x777244);grass.side=T.DoubleSide
 const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.35,1,0],3));blade.computeVertexNormals()
 for(let i=0;i<1950;i++){
 let x=(rand()-.5)*28,z=6-rand()*118
 if(Math.abs(x)<2.76&&rand()>.033)continue
 let r=.03+rand()**4*(Math.abs(x)>4?.83:.19)
 put(boulder,rock,x,.015,z,r,r*.72,r*.87,rand(),rand(),rand())
 if(z>-87&&Math.abs(x)>2.85)for(let j=0;j<12;j++)put(blade,grass,x+rand()*.44,0,z+rand()*.44,.04+rand()*.05,.13+rand()*.45,.1,rand(),rand()*pi*2,rand()-.5)
 }
 for(let o of shrines){
 for(let i=0;i<3;i++)put(cyl,rock,o.x,.09+i*.19,o.z,1.6-i*.38,.22,1.6-i*.38)
 block(o.x,1.19,o.z,.07,1.85,.09,gold);block(o.x,1.62,o.z,.68,.085,.08,gold)
 flames.push(glow(scene,0xff8b23,o.x,1,o.z,4))
 put(cone,fire,o.x,.91,o.z,.39,1.22,.39)
 }
 for(let o of relics)treasure.push(glow(scene,0xffdc71,o.x,.62,o.z,2))
 for(let {g,m,list} of batches.values()){
 let inst=new T.InstancedMesh(g,m,list.length)
 list.forEach((v,i)=>inst.setMatrixAt(i,v))
 inst.receiveShadow=true;inst.castShadow=g!==blade&&m!==glass&&m!==fire;scene.add(inst)
 }
 for(let i=0;i<44;i++){
 let s=glow(scene,0xacbdc6,(rand()-.5)*25,rand()*2,5-rand()*119,16,false)
 s.scale.y=2+rand()*3;s.material.opacity=.145;mist.push(s)
 }
 const sky=canvas(512,c=>{
 const g=c.createLinearGradient(0,0,0,512)
 for(let [y,color] of [[0,'#20334e'],[.32,'#869fbb'],[.48,'#edddbf'],[.53,'#423c39'],[1,'#161416']])g.addColorStop(y,color)
 c.fillStyle=g;c.fillRect(0,0,512,512)
 for(let i=0;i<68;i++){
 const x=i*8,h=rand()*75
 c.fillStyle='#17212b';c.fillRect(x,263-h,5+rand()*7,h+22)
 if(i%8===0){c.fillStyle='#ffbf78';c.fillRect(x+3,269-h,3,h)}
 }
 })
 sky.mapping=T.EquirectangularReflectionMapping;scene.environment=sky;scene.environmentIntensity=.46
 scene.background=new T.Color(0x899fb3);scene.fog=new T.FogExp2(0x718398,.043)
 road.roughness=.48;road.metalness=.11
 let sun=new T.DirectionalLight(0xffdcaa,3.35);scene.add(sun,sun.target)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-15,right:15,bottom:-15,top:15,near:.5,far:65})
 sun.shadow.normalBias=.033;sun.shadow.bias=-.00045
 scene.add(new T.HemisphereLight(0xb9d3ff,0x79604d,1.09))
 const rim=new T.DirectionalLight(0xaacfff,1.6)
 rim.position.set(-7,4,5);scene.add(rim)
 const vigil=new T.PointLight(0xff9933,74,9)
 vigil.position.set(0,2.35,-108);scene.add(vigil)
 const lights=[0,1,2].map(()=>{let l=new T.PointLight(0xff822c,13,6);scene.add(l);return l})
 let dust=new Float32Array(1500).map(()=>rand()*26-13)
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(dust,3))
 let motes=new T.Points(geo,new T.PointsMaterial({size:.047,color:0xffce84,transparent:true,opacity:.78}));scene.add(motes)
 return (b,t)=>{
 let p=b.p
 sun.position.set(p.x+11,22,p.z-14);sun.target.position.set(p.x,0,p.z-3)
 scene.fog.density=p.z<-85?.029:p.z<-22?.038:.052
 sun.intensity=p.z<-87?1.35:3.35
 rim.intensity=p.z<-87?2.2:1.25
 vigil.color.set(b.king.phase?0xc264ff:0xff9933)
 motes.position.set(Math.sin(t*.27)*2,Math.sin(t*.31)*3,p.z)
 flames.forEach((f,i)=>{f.visible=dist(f.position,p)<35;f.material.opacity=.75+.16*Math.sin(t*12+i)})
 let near=flames.filter(f=>f.visible).sort((a,c)=>dist(a.position,p)-dist(c.position,p))
 lights.forEach((l,i)=>{let f=near[i];l.visible=!!f;if(f){l.position.copy(f.position);l.intensity=18*f.material.opacity}})
 treasure.forEach((s,i)=>{s.visible=!(b.loot&(1<<i));s.position.y=.7+.15*Math.sin(t*2)})
 mist.forEach((s,i)=>s.position.x+=.006*Math.sin(t*.43+i))
 }
}
