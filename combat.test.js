import assert from 'node:assert/strict'
import {Battle,dist,angle} from './combat.js'
let seed=9
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const b=new Battle()
function run(seconds,keys={}){
 for(let i=0;i<Math.round(seconds*100);i++)b.tick(.01,keys,0)
}
run(1);b.input('e',0);assert.equal(b.check,0);run(1)
b.foes[2].hp=0;b.p.z=-40;b.input('e',0);assert.equal(b.check,1)
b.p.z=-34;b.p.x=-11;b.input('e',0);assert.equal(b.flasks,4)
b.reset();run(1);b.p.hp=40;b.input('f',0);run(.8);assert.equal(b.flasks,3)
b.check=0;b.reset();run(1);b.p.z=-11
const foe=b.foes[0];foe.x=0;foe.z=-12.5;foe.yaw=Math.PI
run(.436);b.input('r',0);run(.3)
assert.equal(foe.state,'stagger');b.input('light',0);run(.6);assert.equal(foe.hp,26);b.reset();run(1)
b.input(' ',0);run(.16);let hp=b.p.hp
b.hurt(b.foes[1],b.p,20);assert.equal(b.p.hp,hp)
run(.7,{guard:true});b.hurt(b.foes[1],b.p,20);assert.equal(b.p.hp,hp)
b.reset();run(1);b.p.z=-11;run(30);assert.equal(b.done,'death')
b.reset();run(1);b.p.z=-90;run(.1);assert.ok(b.movie)
const k=b.king,p=b.p

import {decide} from './pilot.js'
let nova=false
for(let i=0;i<5000&&!b.done;i++){
 const yaw=angle(p,k)
 const {keys,press}=decide(b,yaw)
 if(k.state==='nova')nova=true
 if(press)b.input(press,yaw)
 for(let j=0;j<5;j++)b.tick(.01,keys,yaw)
}
console.log({result:b.done,boss:k.hp,health:p.hp,phase:k.phase,nova,time:b.t})
assert.ok(k.phase&&nova);assert.equal(b.done,'victory')

import {walls,obstructed} from './combat.js'
for(const [timing,success] of [[.04,false],[.05,true],[.16,true],[.265,true],[.28,false]]){
 const duel=new Battle()
 const {p,foes:[e]}=duel
 p.state='parry';p.time=timing
 duel.hurt(e,p,29)
 assert.equal(e.state==='stagger',success)
 assert.equal(p.hp,success?150:121)
}
const lane=new Battle()
const [first,second]=lane.foes
Object.assign(lane.p,{state:'idle',len:0})
for(const [i,e] of [first,second].entries()){
 e.x=i-.5;e.z=-1.55;e.home={x:e.x,z:e.z};e.yaw=Math.PI
}
lane.tick(.01)
assert.equal(first.state,'swing')
assert.notEqual(second.state,'swing')
walls.push([0,-.8,.9,.1])
assert.ok(obstructed(first,lane.p))
assert.ok(!obstructed({x:3,z:-2},{x:3,z:0}))
for(let i=0;i<80;i++)lane.tick(.01)
assert.equal(lane.p.hp,150)
walls.pop()
console.log('Parry boundaries, coordinated attacks and cover passed')
