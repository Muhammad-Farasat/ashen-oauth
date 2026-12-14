export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const angle=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z), delta=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const shrines=[{x:-2,z:0},{x:2,z:-40},{x:-2,z:-81}], relics=[{x:-11,z:-34},{x:10,z:-67}]
export const area=z=>z<-88?3:z<-53?2:z<-22?1:0
export const walls=[]
export function obstructed(a,b){
 // Clip the open segment against solid scenery, independent of camera direction.
 for(const [x,z,w,h] of walls){
 if(Math.min(a.x,b.x)>x+w||Math.max(a.x,b.x)<x-w||Math.min(a.z,b.z)>z+h||Math.max(a.z,b.z)<z-h)continue
 const dx=b.x-a.x||1e-9,dz=b.z-a.z||1e-9
 let u=(x-w-a.x)/dx,v=(x+w-a.x)/dx,s=(z-h-a.z)/dz,t=(z+h-a.z)/dz
 if(Math.max(0,Math.min(u,v),Math.min(s,t))<Math.min(1,Math.max(u,v),Math.max(s,t)))return true
 }
 return false
}
export function constrain(a,r=.41){
 a.x=clamp(a.x,-13+r,13-r);a.z=clamp(a.z,-113+r,6-r)
 for(let [x,z,w,l] of walls){
 let u=a.x-x,v=a.z-z,X=w+r-Math.abs(u),Z=l+r-Math.abs(v)
 if(X>0&&Z>0){if(X<Z)a.x+=Math.sign(u||1)*X;else a.z+=Math.sign(v||1)*Z}
 }
 return a
}
function actor(x,z,id,boss=false){
 let max=boss?1440:id?136+area(z)*34:150
 return {x,z,id,boss,max,hp:max,sp:100,regen:0,home:{x,z},yaw:id?Math.PI:0,state:'idle',time:0,len:0,vx:0,vz:0,step:0,delay:0,chain:0,stun:0,alert:false,ai:'patrol',counter:0}
}
function act(a,state,len=0){
 Object.assign(a,{state,len,time:0,landed:false})
}
function move(a,dir,d){a.x-=Math.sin(dir)*d;a.z-=Math.cos(dir)*d}
function turn(a,dir,s){a.yaw+=clamp(delta(dir-a.yaw),-s,s)}
function attack(a,kind){
 const heavy=kind==='heavy',charge=kind==='charge'
 a.kind=kind;a.chain++;a.side=kind==='light'&&a.chain%2===0?1:-1
 a.wind=(a.boss?(charge?.82:heavy?1.04:.55):a.id?(heavy?.84:.49):heavy?.48:.237)*(a.phase?.82:1)
 a.riposte=!a.id&&a.counter>0
 a.power=a.boss?(heavy?64:42):a.id?(heavy?45:29)+area(a.home.z)*3:a.riposte?(a.perfect?110:66):heavy?64:31
 a.counter=0
 a.reach=a.boss?3.48:heavy?2.42:2.13
 act(a,'swing',a.wind+.21+(heavy?.56:a.boss?.32:.29))
}
export class Battle{
 constructor(fx=()=>{}){this.fx=fx;this.check=0;this.loot=0;this.reset()}
 reset(){
 const p=this.p=actor(0,shrines[this.check].z,0)
 this.flasks=3+(this.loot&1)
 this.foes=[[1,-13],[-3,-28],[1,-37],[3,-48],[-3,-60],[4,-69],[0,-77],[0,-105]].map(([x,z],i)=>actor(x,z,i+1,i===7))
 for(let e of this.foes)if(this.check&&e.home.z>=p.z){e.hp=0;e.state="dead";e.time=10}
 this.king=this.foes.at(-1);this.target=null;this.t=0;this.stop=0;this.queue=null;this.wave=null;this.movie=0;this.done='';this.intro=false;this.nextStrike=0
 act(p,'rise',.82)
 }
 nearest(range){
 return this.foes.filter(e=>e.hp&&dist(e,this.p)<range).sort((a,b)=>dist(this.p,a)-dist(this.p,b))[0]
 }
 nearby(){return [...shrines,...relics].find(o=>dist(o,this.p)<2.8&&!(this.loot&(1<<relics.indexOf(o))))}
 input(k,yaw){
 let p=this.p
 if(this.movie||this.done||!p.hp)return
 if(k==='q'){this.target=this.target?null:this.nearest(16);return}
 if(k==='e'){
 let o=this.nearby()
 if(!o||this.nearest(5))return
 if(shrines.includes(o)){this.check=shrines.indexOf(o);this.reset();this.fx('Oath restored',this.p)}
 else{this.loot|=1<<relics.indexOf(o);this.flasks+=o===relics[0]?1:0;this.fx(o===relics[0]?'Flask recovered':'Blade rekindled',p)}
 return
 }
 this.queue={k,yaw,until:this.t+.3}
 }
 control(dt,keys,yaw){
 const p=this.p,q=this.queue
 let x=+!!keys.d-!!keys.a,z=+!!keys.w-!!keys.s,dir=yaw+Math.atan2(-x,z),walking=x||z
 if(this.target&&(!this.target.hp||dist(this.target,p)>19))this.target=null
 if(p.state==='guard'&&!keys.guard)act(p,'idle')
 if(q&&q.until>this.t&&(['idle','guard'].includes(p.state)||(p.state==='swing'&&p.time>p.wind+(p.kind==='heavy'?.52:.34)&&q.k!=='f'))){
 let cost={light:21,heavy:36,' ':25,r:14,f:0}[q.k]
 if(p.sp>=cost&&(q.k!=='f'||this.flasks&&p.hp<p.max)){
 this.queue=null;p.sp-=cost;p.regen=q.k==='r'?.46:.62
 if(q.k===' '){act(p,'roll',.63);p.yaw=walking?dir:yaw;this.fx('swish',p)}
 else if(q.k==='f')act(p,'heal',1.12)
 else if(q.k==='r')act(p,'parry',.61)
 else{
 let aim=this.target||this.nearest(3.3)
 turn(p,aim&&Math.abs(delta(angle(p,aim)-yaw))<1.25?angle(p,aim):walking?dir:yaw,Math.PI)
 attack(p,q.k)
 }
 }
 }
 if(p.state==='idle'&&keys.guard&&p.sp>3)act(p,'guard',Infinity)
 let free=['idle','guard'].includes(p.state),fast=keys.shift&&walking&&p.sp>1&&p.state==='idle'
 let speed=free&&walking?(p.state==='guard'?1.65:fast?6.3:keys.alt?1.55:3.65):0
 if(free&&(walking||this.target||keys.guard))turn(p,this.target?angle(p,this.target):keys.guard?yaw:dir,dt*11)
 if(fast){p.sp-=dt*13;p.regen=.36}
 p.vx+=(-Math.sin(dir)*speed-p.vx)*dt*14;p.vz+=(-Math.cos(dir)*speed-p.vz)*dt*14
 p.x+=p.vx*dt;p.z+=p.vz*dt
 if(this.intro)p.z=Math.min(p.z,-89)
 }
 hurt(a,b,dmg,magic=false){
 let facing=Math.abs(delta(angle(b,a)-b.yaw))<1.42
 if(b.state==='roll'&&b.time>.045&&b.time<.47||b.state==='rise'||!b.hp)return
 if(!magic&&facing&&b.state==='parry'&&b.time>=.05&&b.time<=.265){
 act(a,'stagger',a.boss?1.22:1.32);b.counter=1.1;b.perfect=true;act(b,'idle');this.fx('parried',b,a);this.stop=.112;return
 }
 if(!magic&&facing&&b.state==='guard'){
 b.sp-=dmg*(a.kind==='heavy'?1.52:1.08);b.regen=.87;this.fx('clang',b,a)
 if(b.sp>0){b.counter=.4;b.perfect=false;move(b,a.yaw,.25);return}
 b.sp=0
 }
 b.counter=0;b.hp=Math.max(0,b.hp-dmg);b.stun+=dmg
 if(!b.id)this.queue=null
 this.fx('hit',b,a);this.stop=a.riposte?.115:a.kind==='heavy'?.09:.067
 if(!b.hp){act(b,'dead',Infinity);if(b.boss){this.movie=3.6;this.fx('fall',b)}return}
 const committed=b.id&&b.state==='swing'&&b.time>b.wind*.42
 if(!b.id||b.boss&&b.stun>=216||!b.boss&&(!committed||b.stun>=76)){
 act(b,'stagger',b.boss?.73:b.id?.31:b.sp===0?.83:.38);b.stun=0
 }
 move(b,a.yaw,b.boss?.05:.27)
 }
 think(e,dt){
 const p=this.p,d=dist(e,p),a=angle(e,p)
 if(e.state!=='idle'||!p.hp)return
 if(e.boss&&!this.intro)return
 if(!e.boss){
 if(d<9&&dist(p,e.home)<16&&!obstructed(e,p))e.alert=true
 if(d>15||dist(p,e.home)>18)e.alert=false
 if(!e.alert){
 let goal={x:e.home.x+2.4*Math.sin(this.t*.44+e.id),z:e.home.z}
 e.ai=dist(e,e.home)>3?'return':'patrol'
 if(dist(e,goal)>.22){turn(e,angle(e,goal),dt*3);move(e,e.yaw,dt*1.14)}return
 }
 }
 turn(e,a,dt*6)
 let reach=e.boss?3.05:1.97
 if(p.state==='swing'&&p.time>(e.boss?.155:.195)&&p.time<p.wind&&d<2.8&&e.delay<.32&&e.read!==p.chain){
 e.read=p.chain
 if(Math.random()<(e.boss?.68:.51)){
 e.ai='defend';act(e,Math.random()<.62?'guard':'evade',.59);e.delay=.6;return
 }
 }
 const ready=e.boss||this.t>=this.nextStrike
 if(ready&&e.delay<=0&&(d<reach||e.boss&&d<8)&&Math.abs(delta(a-e.yaw))<.36&&!obstructed(e,p)){
 e.ai='attack'
 if(e.phase&&e.chain%4===2){e.chain++;act(e,'nova',1.9);this.fx('roar',e)}
 else{attack(e,d>reach?'charge':e.chain%3===2?'heavy':'light');this.fx('growl',e)}
 if(!e.boss)this.nextStrike=this.t+e.wind+.53
 e.delay=e.len+(e.chain%3===1||p.state==='heal'?.09:e.phase?.25:.58);return
 }
 e.ai=d>reach?'chase':'circle'
 move(e,e.yaw+(d>reach?0:e.id%2?1.81:-1.81),dt*(d>reach?(p.state==='heal'?4.8:e.phase?4:2.65):1.1))
 }
 update(a,dt){
 a.time+=dt;a.delay-=dt;a.counter-=dt;a.regen-=dt;a.stun=Math.max(0,a.stun-dt*11)
 if(a.time>=a.len&&a.state!=='idle')act(a,'idle')
 if(a.regen<0)a.sp=Math.min(100,a.sp+dt*(a.state==='guard'?5:26))
 if(a.state==='roll'||a.state==='evade')move(a,a.yaw,dt*(a.id?-3.8:5.8)*Math.sin(Math.PI*a.time/a.len))
 if(a.state==='heal'&&a.time>.69&&!a.landed){
 this.flasks--;a.landed=true;a.hp=Math.min(a.max,a.hp+76);this.fx('restore',a)
 }
 if(a.state==='nova'&&a.time>1.08&&!a.landed){
 a.landed=true;this.wave={x:a.x,z:a.z,r:0};this.fx('blast',a)
 }
 if(a.state!=='swing')return
 let u=(a.time-a.wind)/.21
 if(a.id&&a.time<a.wind-(a.kind==='charge'?.32:.2))turn(a,angle(a,this.p),dt*2.7)
 if(a.kind==='charge'&&u>-1.45&&u<0&&dist(a,this.p)>2)move(a,a.yaw,dt*17)
 if(u<0||u>1)return
 if(!a.sound){this.fx('swish',a);a.sound=true}
 move(a,a.yaw,dt*2.25)
 // Swept blade versus upright body capsules in the ground plane.
 for(let b of a.id?[this.p]:this.foes){
 if(!b.hp||a.landed)continue
 let d=dist(a,b),theta=delta(angle(a,b)-a.yaw+a.side*(u-.5)*2.65)
 if(d<=a.reach&&Math.abs(theta)<.19+Math.asin(Math.min(1,(b.boss?.7:.45)/d))&&!obstructed(a,b)){
 a.landed=true;this.hurt(a,b,a.power*(!a.id&&this.loot&2?1.3:1))
 }
 }
 }
 tick(dt,keys={},yaw=0){
 let p=this.p,k=this.king
 if(this.done)return
 if(this.stop>0){this.stop-=dt;return}
 if(this.movie>0){this.movie=Math.max(0,this.movie-dt);if(!k.hp){k.time+=dt;if(!this.movie)this.done='victory'}return}
 if(!p.hp){p.time+=dt;if(p.time>2)this.done='death';return}
 this.t+=dt
 if(!this.intro&&p.z<-89){this.intro=true;this.movie=3;this.target=k;this.fx('roar',k);return}
 if(k.hp<=k.max/2&&!k.phase){k.phase=true;this.movie=2.45;act(k,'nova',1.9);this.fx('roar',k);return}
 for(let a of [p,...this.foes]){
 if(!a.hp){a.time+=dt;continue}
 const x=a.x,z=a.z
 if(a.id)this.think(a,dt);else this.control(dt,keys,yaw)
 if(a.state!=='swing'||a.time<.1)a.sound=false
 this.update(a,dt)
 for(let b of [p,...this.foes]){
 if(a===b||!b.hp)continue
 let d=dist(a,b),min=a.boss||b.boss?1.23:.84
 if(d<min)move(a,angle(b,a),(min-d)*.55)
 }
 constrain(a,a.boss?.79:.4)
 a.speed=Math.hypot(a.x-x,a.z-z)/dt
 let last=a.step;a.step+=Math.min(6,a.speed)*dt*3.2
 if(Math.floor(a.step/Math.PI)!==Math.floor(last/Math.PI)&&a.state==='idle')this.fx('step',a)
 }
 if(this.wave){
 let w=this.wave;w.r+=dt*7
 if(!w.hit&&Math.abs(dist(w,p)-w.r)<.48){this.hurt(k,p,44,true);w.hit=true}
 if(w.r>14)this.wave=null
 }
 }
}

