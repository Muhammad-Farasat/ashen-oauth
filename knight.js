import * as T from 'three'
import {clamp} from './combat.js'
import {drape} from './cloth.js'
const pi=Math.PI
const mat=(color,metalness=.6,roughness=.38)=>new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide})
const gilt=mat(0xd5a15b),steel=mat(0x89919a),iron=mat(0x40414a),black=mat(0x19161a,.25),edge=mat(0xe1e2de),eye=new T.MeshBasicMaterial({color:0xff671e})
function textile(base,crest){
 const c=document.createElement('canvas');c.width=384;c.height=640
 const ctx=c.getContext('2d')
 ctx.fillStyle=base;ctx.fillRect(0,0,384,640)
 if(crest){
 ctx.strokeStyle='#c99a53';ctx.lineWidth=4
 ctx.strokeRect(12,0,360,600);ctx.strokeRect(20,0,344,590)
 ctx.beginPath();ctx.arc(192,223,90,0,2*pi);ctx.stroke()
 ctx.beginPath();ctx.arc(192,223,78,0,2*pi);ctx.stroke()
 ctx.fillStyle='#e4bd72'
 ctx.fill(new Path2D('M192 52L205 83 197 107 197 156 308 119 207 191 192 434 177 191 76 119 187 156 187 107 179 83Z'))
 ctx.stroke(new Path2D('M192 63L68 222 192 403 316 222Z'))
 }
 const pixels=ctx.getImageData(0,0,c.width,c.height)
 for(let i=0;i<pixels.data.length;i+=4){
 let y=i/1536,x=i/4%384
 let fade=(.81+Math.random()*.32+.053*Math.cos(x*3.14))*(1-.7*(y/640)**3)
 for(let j=0;j<3;j++)pixels.data[i+j]*=fade
 }
 ctx.putImageData(pixels,0,0)
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map
}
const mantle=mat(0xffffff,0,.87)
mantle.map=textile('#741620',true)
const patina=textile('#d5d0c9',false)
for(let m of [steel,iron,gilt]){m.map=patina;m.bumpMap=patina;m.bumpScale=.003}
const groups=(g,x=0,y=0,z=0)=>{let m=new T.Group();m.position.set(x,y,z);g.add(m);return m}
function mesh(g,geo,m,x,y,z){
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);o.castShadow=true;return o
}
function plate(g,m,y,profile,aspect=1,z=0){
 let o=mesh(g,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),12),m,0,y,z)
 o.scale.z=aspect;return o
}
function strip(g,m,x,y,z,w,h,d){return mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)}
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
let order
export async function loadKnights(){
 order=await new GLTFLoader().loadAsync('assets/order.glb')
}
function weapon(hand,boss){
 const sword=groups(hand,-.034,.098,.004)
 sword.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-.012,.23,.974).normalize())
 const blade=plate(sword,edge,0,[[.047,.15],[.063,.26],[.041,1.13],[0,1.32]],.28)
 blade.scale.x=boss?1.75:1
 strip(sword,iron,0,.62,.015,.014,.9,.005)
 strip(sword,iron,0,.62,-.015,.014,.9,.005)
 strip(sword,gilt,0,.143,0,.43,.036,.05)
 for(let s of [-1,1])strip(sword,gilt,s*.191,.172,0,.119,.028,.046).rotation.z=s*.55
 plate(sword,black,0,[[.026,-.19],[.023,.15]])
 mesh(sword,new T.OctahedronGeometry(.061),gilt,0,-.205,0)
 return sword
}
function trail(scene,sword,boss){
 const geometry=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(54),3)
 geometry.setAttribute('position',pos)
 const faces=[]
 for(let j=0;j<16;j+=2)faces.push(j,j+1,j+2,j+2,j+1,j+3)
 geometry.setIndex(faces)
 const ribbon=new T.Mesh(geometry,new T.MeshBasicMaterial({color:boss?0xd5a8ff:0xffe7ba,side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 ribbon.frustumCulled=false;scene.add(ribbon)
 let trace=[]
 return (a,t)=>{
 const active=a.state==='swing'&&a.time>a.wind-.025&&a.time<a.wind+.24
 if(active){
 trace.unshift([t,sword.localToWorld(new T.Vector3(0,.56,0)),sword.localToWorld(new T.Vector3(0,1.31,0))])
 }
 trace=trace.filter(v=>t-v[0]<.105).slice(0,9)
 ribbon.visible=trace.length>1
 if(!ribbon.visible)return
 trace.forEach(([,a,b],j)=>{
 const inner=a.clone().lerp(b,j/trace.length)
 pos.setXYZ(2*j,inner.x,inner.y,inner.z);pos.setXYZ(2*j+1,b.x,b.y,b.z)
 })
 geometry.setDrawRange(0,(trace.length-1)*6);pos.needsUpdate=true
 ribbon.material.opacity=.25
 }
}
export function knight(scene,initial){
 const root=groups(scene),model=clone(order.scene),boss=initial.boss,hero=!initial.id
 root.add(model);model.rotation.y=pi
 root.scale.setScalar(boss?1.68:hero?1.065:1.09)
 const bone=n=>model.getObjectByName(n)
 const helm=hero?'Helm':boss?'Crown':'Warden'
 model.traverse(m=>{
 if(!m.isSkinnedMesh)return
 m.visible=m.material.name==='Plate'||m.material.name===helm
 if(!m.visible)return
 m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true
 m.material=m.material.clone()
 m.material.color.set(hero?0xf8ede1:boss?0xb0a2ad:0xaeb3bc)
 m.material.metalness=.69;m.material.roughness=.75
 m.material.envMapIntensity=2.35
 })
 const sword=weapon(bone('hand_r'),boss),draw=trail(scene,sword,boss)
 // A dark flexible underlayer closes the hip seam as the tassets separate.
 mesh(bone('pelvis'),new T.SphereGeometry(.16,14,10),black,0,0,0).scale.set(1.05,.76,.79)
 const shield=groups(model)
 plate(shield,iron,0,[[0,-.023],[.31,-.016],[.317,.015],[.19,.047],[0,.09]])
 const shieldAxis=new T.Vector3(0,1,0),outward=new T.Vector3(),forearm=new T.Vector3()
 plate(shield,hero||boss?gilt:steel,0,[[.298,.025],[.321,.019],[.321,-.018]])
 plate(shield,gilt,0,[[.103,.062],[.076,.109],[0,.132]])
 for(let i=0;i<12;i++)mesh(shield,new T.IcosahedronGeometry(.014),gilt,.27*Math.sin(i*pi/6),.032,.27*Math.cos(i*pi/6))
 // Overlap the upper sleeve seams with fitted, articulated shoulder caps.
 for(let s of ['l','r']){
 const joint=bone('upperarm_'+s)
 const cap=groups(joint)
 const shell=mesh(cap,new T.SphereGeometry(.139,16,9,0,2*pi,0,1.72),hero?steel:iron,0,0,0)
 shell.scale.set(1,.91,1.03)
 const trim=mesh(cap,new T.TorusGeometry(.138,.006,5,20),hero||boss?gilt:steel,0,-.018,0)
 trim.rotation.x=pi/2
 cap.rotation.x=pi
 }
 const capeGeo=new T.PlaneGeometry(1,1,18,16)
 const cape=mesh(model,capeGeo,hero?mantle:mat(boss?0x3c142e:0x262228,0,.97),0,0,0)
 cape.frustumCulled=false
 const updateCape=drape(cape)
 const mixer=new T.AnimationMixer(model),clips={}
 for(let clip of order.animations){
 let action=mixer.clipAction(clip)
 action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.paused=true;clips[clip.name]=action
 }
 let current,prev,elapsed=0,fade=0,last=initial,guard=0,stroke=-1
 const joints=[],blendFrom=[]
 model.traverse(j=>{if(j.isBone){joints.push(j);blendFrom.push(j.quaternion.clone())}})
 const grip=sword.quaternion.clone(),up=new T.Vector3(0,1,0)
 const hand=bone('hand_r')
 const localBones=new Map()
 function local(name){
 if(!localBones.has(name))localBones.set(name,{joint:bone(name),v:new T.Vector3()})
 const {joint,v}=localBones.get(name)
 return model.worldToLocal(joint.getWorldPosition(v))
 }
 const shoulder=bone('upperarm_l'),elbow=bone('lowerarm_l')
 const animatedArm=[shoulder,elbow].map(j=>j.quaternion.clone())
 function aimJoint(joint,child,dir,amount){
 const q=joint.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(model.getWorldQuaternion(new T.Quaternion()))
 const from=child.position.clone().normalize().applyQuaternion(joint.quaternion)
 const aim=new T.Quaternion().setFromUnitVectors(from,dir.normalize().applyQuaternion(q))
 joint.quaternion.premultiply(new T.Quaternion().slerp(aim,amount))
 }
 function pose(t,dt,a){
 root.position.set(a.x,0,a.z);root.rotation.y=a.yaw
 let st=a.state,moving=(a.speed||0)>.36,clip='Sword_Idle',time,loop=false
 if(st==='swing'){
 clip='Sword_Attack'
 let u=(a.time-a.wind)/.21
 // Frames 12 through 14 cross the target. Keep those frames on combat time.
 const wind=a.time/a.wind,recovery=(a.time-a.wind-.21)/(a.len-a.wind-.21)
 const heavy=a.kind==='heavy'
 // A slow high hold makes the heavy commitment legible. For the return
 // cut use the forward-moving recovery lift instead of playing time backwards.
 const lift=heavy?wind<.61?9.3*Math.sin(wind/.61*pi/2):9.3+2.7*((wind-.61)/.39)**3:12*wind
 let frame=u<0?lift:u<=1?12+3*u:15+30.95*recovery
 if(a.side>0)frame=u<0?17+6.7*wind:u<=1?23.7+3.7*u:27.4+18.55*recovery
 time=frame/30
 }else if(st==='dead'||st==='rise'){
 clip='Death01';time=st==='dead'?a.time*1.5:(1-a.time/a.len)*2.38
 }else if(st==='stagger'){clip='Hit_Chest';time=a.time/a.len*clips[clip].getClip().duration}
 else if(st==='roll'){clip='Roll';time=a.time/a.len*1.46}
 else if(st==='nova'||st==='heal'){clip='Spell_Simple_Enter';time=a.time}
 else if(st==='guard'||st==='parry'){clip='Sword_Idle';time=.46}
 else if(moving||st==='evade'){clip=a.speed>5?'Sprint_Loop':a.speed>2?'Jog_Fwd_Loop':'Walk_Loop';loop=true}
 else loop=true
 const next=clips[clip],duration=next.getClip().duration
 if(last!==a){mixer.stopAllAction();current=prev=null;last=a}
 const chained=st==='swing'&&a.chain!==stroke&&current===next
 if(st==='swing')stroke=a.chain
 if(chained)joints.forEach((j,i)=>blendFrom[i].copy(j.quaternion))
 if(current!==next||chained){
 if(prev)prev.stop()
 prev=current!==next?current:null;fade=0;elapsed=0;current=next
 current.reset().play();current.paused=true
 }
 fade=Math.min(1,fade+dt/(st==='swing'?.115:st==='stagger'?.075:.15))
 if(prev){prev.setEffectiveWeight(1-fade);if(fade===1){prev.stop();prev=null}}
 elapsed+=dt*(moving?clamp(a.speed/(clip==='Walk_Loop'?1.4:clip==='Sprint_Loop'?6:3.6),.72,1.45):1)
 current.time=loop?elapsed%duration:clamp(time,0,duration-.001)
 current.setEffectiveWeight(prev?fade:1)
 // Restore the last sampled pose before adding the guard overlay. An action
 // paused during hit-stop can otherwise accumulate a rotation every frame.
 shoulder.quaternion.copy(animatedArm[0]);elbow.quaternion.copy(animatedArm[1])
 mixer.update(0)
 if(!prev&&fade<1&&st==='swing')joints.forEach((j,i)=>j.quaternion.slerp(blendFrom[i],1-fade))
 animatedArm[0].copy(shoulder.quaternion);animatedArm[1].copy(elbow.quaternion)
 guard+=((st==='guard'||st==='parry'?1:0)-guard)*(1-Math.exp(-dt*24))
 if(guard>.005){
 aimJoint(shoulder,elbow,new T.Vector3(.24,-.68,.72),guard)
 aimJoint(elbow,bone('hand_l'),new T.Vector3(-.71,.19,.71),guard)
 }
 model.updateMatrixWorld(true)
 // Correct the sampled grip in model space through the active arc. The guard
 // and pommel follow the same rotation as the blade.
 const handRotation=model.getWorldQuaternion(new T.Quaternion()).invert().multiply(hand.getWorldQuaternion(new T.Quaternion()))
 const natural=up.clone().applyQuaternion(grip).applyQuaternion(handRotation)
 const tip=natural.clone(),wrist=local('hand_r')
 if(st==='swing'){
 const u=(a.time-a.wind)/.21
 const theta=-a.side*(clamp(u,0,1)-.34)*2.42
 const high=a.kind==='heavy'
 const target=new T.Vector3(Math.sin(theta)*(high?.62:1),a.side*(u-.38)*(high?2.1:.86)+.08,Math.cos(theta)).normalize()
 const weight=clamp(Math.min((u+.34)/.42,(1.36-u)/.48),0,1)
 tip.lerp(target,weight*.84).normalize()
 }else if(moving&&st==='idle'){
 tip.lerp(new T.Vector3(-.74,-.43,.52),.86).normalize()
 }
 const limit=clamp((.09-wrist.y)/1.32,-1,.95)
 if(tip.y<limit){
 tip.y=0;tip.normalize().multiplyScalar(Math.sqrt(1-limit*limit));tip.y=limit
 }
 sword.quaternion.setFromUnitVectors(natural.applyQuaternion(handRotation.invert()),tip.applyQuaternion(handRotation)).multiply(grip)
 outward.set(.91-.81*guard,.08,.44+.56*guard).normalize()
 const fist=local('hand_l')
 forearm.subVectors(fist,local('lowerarm_l')).normalize()
 // Keep the elbow behind the shield plane even on the backswing.
 const crossing=outward.dot(forearm)
 if(crossing<0){
 outward.addScaledVector(forearm,-crossing+.18).normalize()
 }
 shield.position.copy(fist).addScaledVector(outward,.135)
 shield.quaternion.setFromUnitVectors(shieldAxis,outward)
 updateCape(a,t,dt,local)
 draw(a,t)
 }
 return {root,pose}
}
export function statues(scene){
 const effigy=clone(order.scene),mixer=new T.AnimationMixer(effigy)
 mixer.clipAction(order.animations.find(a=>a.name==='Idle_Loop')).play()
 mixer.update(.13);effigy.updateMatrixWorld(true)
 effigy.traverse(mesh=>{
 if(!mesh.isSkinnedMesh||!['Plate','Helm'].includes(mesh.material.name))return
 const geo=mesh.geometry.clone(),pos=geo.attributes.position,v=new T.Vector3()
 for(let i=0;i<pos.count;i++){
 mesh.applyBoneTransform(i,v.fromBufferAttribute(pos,i))
 pos.setXYZ(i,v.x,v.y,v.z)
 }
 geo.computeVertexNormals()
 const stone=new T.MeshStandardMaterial({color:0x77716b,roughness:1,bumpMap:mesh.material.map,bumpScale:.008})
 const row=new T.InstancedMesh(geo,stone,6)
 let i=0
 for(let z of [-61,-72,-80])for(let side of [-1,1]){
 const matrix=new T.Matrix4().makeRotationY(-side*1.12)
 matrix.scale(new T.Vector3(1.82,1.82,1.82));matrix.setPosition(side*6,2.05,z)
 row.setMatrixAt(i++,matrix)
 }
 row.castShadow=true;row.receiveShadow=true;scene.add(row)
 })
}
