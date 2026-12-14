import * as T from 'three'
import {world,glow,loading} from './world.js'
import {knight,loadKnights,statues} from './knight.js'
import {dist,angle,delta,clamp,constrain} from './combat.js'
export function createView(canvas,b){
 let renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.06,95)
 let update=world(scene),actors=[],sparks=[],t=0,kick=0,near=4.5
 let ready=Promise.all([loadKnights(),new Promise(resolve=>loading.onLoad=resolve)]).then(()=>statues(scene))
 let wave=new T.Mesh(new T.TorusGeometry(1,.045,7,80),new T.MeshBasicMaterial({color:0xc16cff}))
 wave.rotation.x=Math.PI/2;scene.add(wave)
 const aura=glow(scene,0xab38ff,0,0,0,5)
 let flash=new T.PointLight(0xff8328,0,5);scene.add(flash)
 let ember=new T.MeshBasicMaterial({color:0xffbe56}),shard=new T.OctahedronGeometry(.033)
 let recoil=0,lean=0,age=0
 function impact(a,n,kind,source){
 const cut=kind==='hit',received=cut&&!a.id,heavy=source?.kind==='heavy'||source?.riposte
 age=0;recoil=received?1:cut?-.74:.28
 lean=(source?.side||1)*(received?1:-.48)
 kick=(heavy?1.38:1)*(received?.17:cut?.087:.065)
 flash.color.set(received?0xff381a:kind==='parried'?0xe2f5ff:kind==='restore'?0xffc34f:0xff992e)
 flash.position.set(a.x,a.boss?1.79:1.19,a.z)
 if(source){
 const dir=angle(a,source)
 flash.position.x-=Math.sin(dir)*.38;flash.position.z-=Math.cos(dir)*.38
 }
 flash.intensity=heavy?56:35
 for(let i=0;i<n;i++){
 let s=new T.Mesh(shard,ember);s.position.copy(flash.position)
 s.v=new T.Vector3(Math.random()*9-4.5,Math.random()*6-1,Math.random()*9-4.5)
 s.scale.set(.45,2.9,.45);s.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),s.v.clone().normalize());scene.add(s);sparks.push(s)
 }
 }
 function quality(level){
 let r=Math.min(devicePixelRatio,[950,1350,1920][level]/innerWidth)
 renderer.setSize(innerWidth*r,innerHeight*r,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.shadowMap.enabled=level>0
 }
 function render(dt,yaw,pitch){
 let p=b.p,k=b.king
 t+=dt;update(b,t)
 let all=[p,...b.foes]
 if(!actors.length)actors=all.map(a=>knight(scene,a))
 all.forEach((a,i)=>{
 let m=actors[i];m.root.visible=dist(a,p)<26&&(a.hp>0||a.time<5)
 if(m.root.visible)m.pose(t,dt,a)
 })
 for(let i=sparks.length-1;i>=0;i--){
 let s=sparks[i];s.position.addScaledVector(s.v,dt);s.v.y-=dt*18;s.scale.multiplyScalar(Math.exp(-dt*4))
 if(s.scale.x<.1){scene.remove(s);sparks.splice(i,1)}
 }
 age+=dt;kick*=Math.exp(-dt*10);flash.intensity*=Math.exp(-dt*12)
 wave.visible=!!b.wave
 if(b.wave){wave.position.set(b.wave.x,.28,b.wave.z);wave.scale.setScalar(b.wave.r)}
 aura.visible=!!k.phase&&k.hp>0;aura.position.set(k.x,1.86,k.z);aura.scale.setScalar(k.state==='nova'?6+k.time*4:4)
 let len=4.7,dx=Math.sin(yaw),dz=Math.cos(yaw)
 const offset=b.target?.19:0
 for(let i=.25;i<len;i+=.13){
 let point={x:p.x+(dx+dz*offset)*i,z:p.z+(dz-dx*offset)*i},orig={...point}
 if(dist(orig,constrain(point,.39))>.001){len=i-.18;break}
 }
 near=Math.min(len,near+dt*6)
 let target=new T.Vector3(p.x,1.35,p.z)
 camera.position.set(p.x+dx*near,1.62+near*Math.sin(pitch)+kick*Math.random(),p.z+dz*near)
 camera.position.y=Math.max(.36,camera.position.y)
 target.x-=dx*2.4;target.z-=dz*2.4
 target.y=1.48-Math.sin(pitch)*1.18
 if(b.target){
 target.y=b.target.boss?1.35:.97
 camera.position.y+=.8
 camera.position.x+=dz*offset*near;camera.position.z-=dx*offset*near
 }
 actors[0].root.visible=near>1
 if(b.movie){
 camera.position.set(k.x+Math.sin(b.movie*.71)*3,1.17,k.z+4.65+b.movie*.66)
 target.set(k.x,k.hp?1.86:1.2,k.z)
 }
 const punch=recoil*Math.exp(-age*7)*Math.sin(Math.min(Math.PI/2,age*33))
 camera.position.x+=dx*punch*.55+dz*kick*Math.sin(age*90)
 camera.position.z+=dz*punch*.55-dx*kick*Math.sin(age*90)
 const arc=p.state==='swing'?Math.sin(Math.PI*clamp((p.time-p.wind+.13)/.55,0,1))*p.side:0
 camera.lookAt(target)
 camera.rotateZ(lean*punch*.059+arc*.014)
 camera.fov=56+punch*5-Math.abs(arc)*1.45
 camera.updateProjectionMatrix()
 renderer.render(scene,camera)
 }
 function marker(a,h=2.37){
 let v=new T.Vector3(a.x,h,a.z).project(camera)
 return v.z>1||v.z<0?null:[(v.x+1)*50,(1-v.y)*50]
 }
 return {render,quality,ready,impact,marker,renderer}
}


