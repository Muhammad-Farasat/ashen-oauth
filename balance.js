import {Battle,angle} from './combat.js'
import {human} from './human.js'
for(const error of [.05,.2,.35]){
 let wins=0,phase=0,hp=0,attempts=0,parries=0,hits=0
 for(let i=1;i<=100;i++){
 let seed=i
 Math.random=()=>((seed=Math.imul(seed,1103515245)+12345>>>0)/4294967296)
 const b=new Battle(),pilot=human(i*77,error)
 b.p.z=-90
 for(let frame=0;frame<3500&&!b.done;frame++){
 const yaw=angle(b.p,b.king),{keys,press}=pilot(b,yaw)
 if(press)b.input(press,yaw)
 for(let j=0;j<4;j++)b.tick(.01,keys,yaw)
 }
 if(b.done==='victory')wins++
 if(b.king.phase)phase++
 hp+=b.king.hp;attempts+=pilot.stats.attempts;parries+=pilot.stats.parries;hits+=pilot.stats.damage
 }
 console.log({error,wins,phase,meanBossHp:hp/100,attempts,parries,hits})
}
