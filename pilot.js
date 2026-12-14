// Input-only playtest policy. Uses the same limited moves and timings as the keyboard.
export function decide(b,yaw){
 const {p,king:k,wave}=b
 const d=o=>Math.hypot(o.x-p.x,o.z-p.z)
 const bearing=o=>Math.atan2(p.x-o.x,p.z-o.z)
 let press='',keys={}
 function walk(dest){
 const a=bearing(dest)-yaw
 if(Math.cos(a)>.4)keys.w=true
 if(Math.cos(a)<-.4)keys.s=true
 if(Math.sin(a)>.4)keys.a=true
 if(Math.sin(a)<-.4)keys.d=true
 }
 if(b.movie||b.done||!p.hp)return {keys,press}
 let enemy=b.nearest(10)
 if(!b.intro&&enemy?.boss)enemy=null
 if(b.intro)enemy=k
 if(enemy){
 let e=b.target?.hp?b.target:enemy
 if(!b.target)press='q'
 const r=d(e)
 if(r>1.9)walk(e)
 if(['idle','guard'].includes(p.state)){
 if(wave&&!wave.hit&&d(wave)-wave.r<1.78&&d(wave)-wave.r>0&&p.sp>=25)press=' '
 else if(e.state==='swing'&&e.wind-e.time<.078&&e.wind-e.time>-.038&&r<e.reach+.22&&p.sp>=14)press='r'
 else if(p.counter>0&&r<2.42&&p.sp>=21)press='light'
 else if(e.state==='stagger'&&e.len-e.time>.45&&p.hp<74&&b.flasks)press='f'
 else if(e.state==='nova'&&e.time<.5&&r<2.12&&p.sp>=58)press='light'
 else if(e.state==='idle'&&e.delay>.4&&r<2.17&&p.sp>=62)press='light'
 }
 if(e.state==='swing'&&e.time>e.wind-.17&&press!=='r'&&p.sp>50)keys.guard=true
 }else{
 if(b.target)press='q'
 const z=[-40,-81,-96][b.check]
 let dest={x:0,z}
 if(b.check<2&&Math.abs(p.z-z)<2.4){
 dest.x=b.check===0?2:-2
 if(d(dest)<2.4&&!b.nearest(5))press='e'
 }
 if(b.check===1&&p.z< -61&&!(b.loot&2)){
 dest={x:10,z:-67}
 if(d(dest)<2.5&&!b.nearest(5))press='e'
 }
 if(p.hp<83&&b.flasks&&p.state==='idle')press='f'
 walk(dest)
 if(Math.abs(Math.sin(yaw/2))>.04)keys[Math.sin(yaw)>0?'arrowright':'arrowleft']=true
 }
 return {keys,press}
}
