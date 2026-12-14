import {Battle,area,angle,delta,clamp,dist,shrines} from './combat.js'
import {createView} from './view.js'
import {effect,score,sound} from './audio.js'
const $=id=>document.getElementById(id)
let view,mode='title',paused=false,keys={},yaw=0,pitch=.25,volume=+(localStorage.volume??.5),quality=+(localStorage.detail??1),index=0,entries=[],zone=-1,notice,damage=0,previous=performance.now()
let impactTime=0,victim,attacker,feedback='',damagedAt=0
const b=new Battle((k,a,source)=>{
 effect(k,a,b.p,yaw)
 if(['hit','clang','restore','fall','blast','parried'].includes(k))view?.impact(a,k==='fall'?85:k==='parried'?54:28,k,source)
 if(k==='hit'&&!a.id){damage=1;attacker=source;damagedAt=performance.now()}
 if(source&&(a.id||k!=='hit')){
 victim=a.id?a:source;impactTime=.49
 feedback=k==='parried'?'Parry':k==='clang'?'Guard':source.riposte?'Counter':''
 }
 if(k.includes(' ')){message(k);save()}
})
function save(){localStorage.oath=JSON.stringify([b.check,b.loot])}
function message(s){
 clearTimeout(notice);$('zone').textContent=s;$('zone').style.opacity=1
 notice=setTimeout(()=>$('zone').style.opacity=0,3400)
}
function audioIcon(){
 $('sound').innerHTML='<svg viewBox="0 0 28 26" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 10H7L14 4V22L7 16H2Z M'+(volume?'17 8Q22 13 17 18M21 5Q29 13 21 21':'18 10L25 17M25 10L18 17')+'"/></svg>'
}
function setVolume(v){localStorage.volume=volume=v;sound(v);audioIcon()}
$('sound').onclick=()=>{setVolume(volume?0:.5);if(mode==='settings')menu(mode,index)}
audioIcon()
for(let i=0;i<58;i++){
 let e=document.createElement('i');e.style.cssText='left:'+Math.random()*94+'%;top:'+Math.random()*130+'%;animation-delay:-'+Math.random()*9+'s'
 $('embers').append(e)
}
function select(i){
 index=(i+entries.length)%entries.length
 document.querySelectorAll('nav button').forEach((el,j)=>el.classList.toggle('active',index===j))
}
const back=()=>menu(paused?'pause':'title')
function menu(name,i=0){
 mode=name;keys={};document.exitPointerLock?.()
 $('hud').hidden=true;$('menu').hidden=false
 $('menu').className=name==='title'?'':'overlay'
 document.querySelector('main').className=name==='title'?'':'small'
 document.querySelector('h1').textContent=({title:'Ashen Oath',settings:'Settings',pause:'Paused',controls:'Controls',death:'Oath Broken',victory:'Oath Fulfilled',loading:'Entering the Ash'})[name]
 entries=[]
 const add=(s,f)=>entries.push([s,f])
 if(name==='title'){
 paused=false
 if(localStorage.oath)add('Continue',()=>start(true))
 add('New Game',()=>start(false))
 }
 if(name==='pause')add('Resume',play)
 if(name==='pause'||name==='title'){
 add('Controls',()=>menu('controls'));add('Settings',()=>menu('settings'))
 }
 if(name==='settings'){
 add('Detail · '+['Low','Medium','High'][quality],()=>{localStorage.detail=quality=(quality+1)%3;view?.quality(quality);menu(name,0)})
 add('Audio · '+Math.round(volume*100)+'%',()=>{setVolume((Math.round(volume*10)+1)%11/10);menu(name,1)})
 }
 if(name==='settings'||name==='controls')add('Back',back)
 if(name==='death')add('Rise Again',()=>{b.reset();yaw=0;zone=-1;play()})
 if(name==='victory')add('New Game',()=>start(false))
 if(['pause','death','victory'].includes(name))add('Main Menu',()=>menu('title'))
 $('choices').innerHTML=name==='controls'?'<dl>'+['W A S D|Move','Shift / Alt|Sprint / Walk','Mouse / Arrows|Look','Left click / J|Light attack','K|Heavy attack','Right click / L|Block','R → J|Parry and counter','Space|Dodge roll','Q|Lock on','F|Heal','E|Rest or collect','Esc / P|Pause'].map(s=>'<dt>'+s.replace('|','</dt><dd>')+'</dd>').join('')+'</dl>':''
 entries.forEach(([s,f],j)=>{
 let el=document.createElement('button');el.textContent=s;el.onmousemove=e=>{if(e.movementX||e.movementY)select(j)};el.onfocus=()=>select(j);el.onclick=()=>{sound(volume);f()};$('choices').append(el)
 })
 select(i)
}
async function start(resume){
 menu('loading')
 if(resume)[b.check,b.loot]=JSON.parse(localStorage.oath)
 else{b.check=0;b.loot=0}
 b.reset();yaw=0;pitch=.25;zone=-1
 await new Promise(r=>setTimeout(r,30))
 view??=createView($('game'),b);view.quality(quality);await view.ready
 view.render(.04,yaw,pitch);save();play()
}
function play(){
 mode='play';paused=false;$('menu').hidden=true;$('hud').hidden=false;previous=performance.now()
 $('game').requestPointerLock?.()?.catch(()=>{})
}
function pause(){paused=true;menu('pause')}
onresize=()=>view?.quality(quality)
onkeydown=e=>{
 let k=e.key.toLowerCase()
 if(mode!=='play'){
 if(!entries.length||e.repeat)return
 if(['arrowup','w','arrowdown','s','enter',' '].includes(k))e.preventDefault()
 if(k==='arrowup'||k==='w')select(index-1)
 if(k==='arrowdown'||k==='s')select(index+1)
 if(k==='enter'||k===' '){sound(volume);entries[index][1]()}
 if(k==='escape'){if(mode==='pause')play();else back()}
 return
 }
 e.preventDefault()
 if(e.repeat)return
 if(k==='escape'||k==='p'){pause();return}
 keys[k==='l'?'guard':k]=true
 if(['j','k','r',' ','e','q','f'].includes(k))b.input(({j:'light',k:'heavy'})[k]||k,yaw)
}
onkeyup=e=>{let k=e.key.toLowerCase();keys[k==='l'?'guard':k]=false}
onblur=()=>{if(mode==='play')pause()}
document.onpointerlockchange=()=>{if(!document.pointerLockElement&&mode==='play')pause()}
oncontextmenu=e=>e.preventDefault()
$('game').onmousedown=e=>{
 if(mode!=='play')return
 if(!document.pointerLockElement)$('game').requestPointerLock?.()?.catch(()=>{})
 if(e.button===2)keys.guard=true
 else b.input(e.button===1?'q':'light',yaw)
}
onmouseup=()=>keys.guard=false
onmousemove=e=>{
 if(mode!=='play'||b.target||!document.pointerLockElement)return
 yaw-=e.movementX*.0028;pitch=clamp(pitch+e.movementY*.003,-.25,.86)
}
function hud(dt){
 let p=b.p,k=b.king
 $('hp').style.width=p.hp/p.max*100+'%';$('sp').style.width=p.sp+'%';$('flask').textContent=b.flasks
 if(zone!==area(p.z)){zone=area(p.z);message(['The Gravewood','Vesper Hamlet','Court of Cinders','The Sunless Nave'][zone])}
 let o=b.nearby()
 $('prompt').textContent=b.movie?'':o?(b.nearest(5)?'Enemies nearby':shrines.includes(o)?'E   ·   Rest at oathfire':'E   ·   Claim relic'):p.counter>0?'Counter   ·   J':''
 $('boss').hidden=!b.intro||!!b.movie;$('bh').style.width=k.hp/k.max*100+'%'
 $('cinema').hidden=!b.movie;$('cinema').textContent=!k.hp?'The crown falls':k.phase?'The eclipse awakens':'The Hollow King'
 damage=Math.max(0,damage-dt*1.85)
 const pulse=p.hp/p.max<.31?.18+.12*Math.sin(performance.now()*.007):0
 $('hurt').style.opacity=Math.max(damage,pulse)
 if(attacker)$('bearing').style.transform='rotate('+(-delta(angle(p,attacker)-yaw))+'rad)'
 $('bearing').style.opacity=damage
 impactTime=Math.max(0,impactTime-dt)
 let contact=impactTime&&view.marker(victim,victim.boss?1.8:1.22)
 $('contact').hidden=!contact
 if(contact){
 const el=$('contact')
 el.style.left=contact[0]+'%';el.style.top=contact[1]+'%'
 el.style.opacity=clamp(impactTime*4,0,1)
 el.className=feedback?'response':''
 el.textContent=feedback
 }
 $('markers').innerHTML=b.foes.map(e=>{
 if(e.boss||!e.hp||dist(e,p)>11||b.movie)return ''
 let loc=view.marker(e)
 return loc?'<div class="'+(b.target===e?'locked':'')+'" style="left:'+loc[0]+'%;top:'+loc[1]+'%"><b style="width:'+e.hp/e.max*100+'%"></b></div>':''
 }).join('')
}
function frame(now){
 requestAnimationFrame(frame)
 let dt=clamp((now-previous)/1000,0,.1);previous=now
 if(mode!=='play')return
 if(b.target)yaw+=delta(angle(b.p,b.target)-yaw)*(1-Math.exp(-dt*9))
 else yaw+=((+!!keys.arrowleft)-(+!!keys.arrowright))*dt*2.3
 for(let left=dt;left>0;left-=1/100)b.tick(Math.min(left,.01),keys,yaw)
 view.render(dt,yaw,pitch);hud(dt);score(b)
 if(b.done){if(b.done==='victory')delete localStorage.oath;menu(b.done)}
}
menu('title');requestAnimationFrame(frame)
if(location.search==='?qa')window.qa={b,get view(){return view},get mode(){return mode},get yaw(){return yaw}}


