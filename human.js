// A cue-driven controller for testing. All times are seconds of playable simulation.
export function human(seed=41, error=.20){
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const response=()=>.205+.155*random()
 const stats={attempts:0,parries:0,damage:0,flasks:0,rolls:0,delays:[]}
 let plan,player,lastHp,potions,cue='',defense='',lastParry=false,move={},nextMove=0,lastPress=-1
 function decide(b,yaw){
 const p=b.p,t=b.t
 if(player!==p){
 player=p;lastHp=p.hp;potions=b.flasks;plan=null;cue=defense='';nextMove=0;move={};lastPress=-1;lastParry=false
 }
 if(p.hp<lastHp)stats.damage++
 if(b.flasks<potions)stats.flasks++
 if(p.counter>.72&&!lastParry)stats.parries++
 lastParry=p.counter>.72;potions=b.flasks;lastHp=p.hp
 const none={keys:{},press:''}
 if(b.movie||b.done||!p.hp){plan=null;return none}
 const distance=o=>Math.hypot(o.x-p.x,o.z-p.z)
 const e=b.target?.hp?b.target:b.intro?b.king:b.nearest(9.8)
 // Prioritise an available rest over pursuing a new opponent past it.
 const shrine=b.check===0?{x:2,z:-40}:{x:-2,z:-81}
 const resting=b.check<2&&distance(shrine)<4&&(!e||distance(e)>5.8)
 const enemy=!resting&&e&&(!e.boss||b.intro)?e:null
 const r=enemy?distance(e):Infinity
 let keys={},press=''
 function walk(dest){
 const a=Math.atan2(p.x-dest.x,p.z-dest.z)-yaw
 if(Math.cos(a)>.4)keys.w=true
 if(Math.cos(a)<-.4)keys.s=true
 if(Math.sin(a)>.4)keys.a=true
 if(Math.sin(a)<-.4)keys.d=true
 }
 function schedule(tag,key,wait=response()){
 if(cue===tag)return
 cue=tag;plan={key,at:t+wait,seen:t}
 }
 if(enemy){
 if(r>1.78)walk(e)
 const id=e.id+'-'+e.chain
 if(!b.target)schedule('lock'+e.id,'q')
 else if(e.state==='swing'&&defense!==id){
 defense=id
 // Estimate rhythm by animation family, without reading contact timers.
 const extra=e.kind==='heavy'?.36:e.kind==='charge'?.26:0
 const rhythm=(e.boss?.475:.415)+extra-(e.phase?.113:0)
 const mistake=random()<error?(random()<.56?-.19:.20):0
 const wait=Math.max(response(),rhythm+(random()-.5)*.122+mistake)
 schedule('defend'+id,'r',wait)
 }else if(e.state==='nova'&&defense!==id){
 defense=id;schedule('wave'+id,' ',1.13+(random()-.5)*.16+Math.min(.6,(r-1.8)/7))
 }else if(!plan&&p.counter>0&&r<2.5){
 schedule('counter'+id,p.hp<78&&b.flasks&&p.counter>.4?'f':'light')
 }else if(!plan&&e.state==='idle'&&r<2&&p.sp>72&&p.state==='idle'){
 schedule('slash'+id,'light')
 }
 }else{
 let z=[-40,-81,-96][b.check],dest={x:0,z}
 if(b.check<2&&Math.abs(p.z-z)<2.5){
 dest.x=b.check? -2:2
 if(distance(dest)<2.5&&!b.nearest(5))schedule('rest'+b.check,'e')
 }
 if(b.check===1&&p.z< -61&&!(b.loot&2)){
 dest={x:10,z:-67}
 if(distance(dest)<2.55&&!b.nearest(5))schedule('loot','e')
 }
 if(!plan&&p.hp<82&&b.flasks&&p.state==='idle')schedule('heal'+b.flasks,'f')
 if(distance(dest)>.9)walk(dest)
 if(Math.abs(Math.sin(yaw/2))>.07)keys[Math.sin(yaw)>0?'arrowright':'arrowleft']=true
 }
 if(t>=nextMove){nextMove=t+.105+.045*random();move=keys}
 if(plan&&t>=plan.at&&t-lastPress>.15){
 press=plan.key;lastPress=t
 if(press==='r'){stats.attempts++;stats.delays.push(Math.round((t-plan.seen)*1000))}
 if(press===' ')stats.rolls++
 plan=null
 }
 return {keys:move,press}
 }
 return Object.assign(decide,{stats})
}
