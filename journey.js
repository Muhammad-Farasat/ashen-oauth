import {chromium} from 'playwright'
import {human} from './human.js'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
mkdirSync('qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
try{
const page=await browser.newPage({viewport:{width:960,height:540}})
const rough=process.argv.includes('--rough')
const seed=Number(process.env.OATH_SEED||(rough?73:41)),error=rough?.32:.20
const errors=[]
page.on('pageerror',e=>{errors.push(e.message);console.log('Error',e.message.slice(0,200))})
page.on('console',m=>{if(m.type()==='warning'||m.type()==='error')console.log(m.text().slice(0,150))})
await page.addInitScript(({fn,seed,error})=>{
 const policy=eval('('+fn+')')(seed,error),frame=requestAnimationFrame.bind(window)
 const held=new Set()
 function key(key,down){window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key}))}
 let count=0,player,history=[],lastHealth=0
 const report=window.report={kills:[],hits:0,taken:0,parries:0,steps:0,startedParries:0}
 function play(){
 const {b,yaw}=qa,p=b.p
 const check=b.check
 if(player!==p){
 for(const k of held)key(k==='guard'?'l':k,false)
 player=p;history=b.foes.map(e=>e.hp);held.clear()
 }
 let {keys,press}=policy(b,yaw)
 if(p.state==='parry'&&report.action!=='parry')report.startedParries++
 report.timing=policy.stats
 if(p.hp<lastHealth)report.taken++
 lastHealth=p.hp
 if(p.counter>.72&&!report.counter)report.parries++
 report.counter=p.counter>.72
 b.foes.forEach((e,i)=>{
 if(history[i]>e.hp){report.hits++;if(!e.hp)report.kills.push(i+1)}
 history[i]=e.hp
 })
 for(let k of held)if(!keys[k]){key(k==='guard'?'l':k,false);held.delete(k)}
 for(let k of Object.keys(keys))if(!held.has(k)){
 key(k==='guard'?'l':k,true);held.add(k)
 }
 if(press){let k=({light:'j',heavy:'k'})[press]||press;key(k,true);key(k,false)}
 Object.assign(report,{steps:++count,x:+p.x.toFixed(1),z:+p.z.toFixed(1),hp:p.hp,sp:Math.round(p.sp),check,loot:b.loot,phase:!!b.king.phase,king:b.king.hp,target:b.target?.id,enemy:b.nearest(10)?.id,action:p.state})
 }
 // Observe state and dispatch keyboard events before the game's ordinary frame.
 window.samples={}
 window.requestAnimationFrame=cb=>frame(t=>{
 if(cb.name==='frame'&&window.qa?.mode==='play')play()
 cb(t)
 if(cb.name==='frame'&&window.qa?.mode==='play'){
 const {p,stop}=qa.b
 let name=p.state==='stagger'&&report.taken?'received':p.state==='swing'&&p.landed&&stop>0?'struck':p.state==='roll'?'dodge':null
 if(name&&!samples[name])samples[name]=document.getElementById('game').toDataURL('image/jpeg',.91)
 }
 })
},{fn:human.toString(),seed,error})
await page.goto(process.argv.includes('--portable')?pathToFileURL('Ashen-Oath.html').href+'?qa':'http://127.0.0.1:4174/?qa',{timeout:90000})
await page.getByText('New Game',{exact:true}).click()
await page.waitForFunction(()=>qa.mode==='play',null,{timeout:90000})
const shots=new Set()
let last,stuck=0,deaths=0
for(let i=0;i<520;i++){
 await page.waitForTimeout(1400)
 const status=await page.evaluate(()=>({...report,mode:qa.mode}))
 if(i%6===0||status.mode!=='play')console.log(JSON.stringify({...status,timing:undefined}))
 let label=status.mode!=='play'?status.mode:status.phase?'eclipse':status.z<-89?'nave':status.z<-53?'court':status.z<-22?'hamlet':status.target?'duel':'woods'
 if(!shots.has(label)){shots.add(label);await page.screenshot({path:'qa/run-'+label+'.jpg',quality:90,timeout:60000})}
 if(status.mode==='death'&&deaths++<6){
 await page.getByText('Rise Again',{exact:true}).click()
 continue
 }
 if(status.mode!=='play'){
 for(let [n,data] of Object.entries(await page.evaluate(()=>samples)))writeFileSync('qa/'+n+'.jpg',Buffer.from(data.split(',')[1],'base64'))
 console.log('end',status.timing,'deaths',deaths)
 writeFileSync(rough?'qa/journey-rough.json':'qa/journey.json',JSON.stringify({seed,error,deaths,...status},null,2))
 assert.equal(status.mode,'victory');assert.equal(new Set(status.kills).size,8)
 assert.ok(status.timing.parries<status.timing.attempts&&status.taken>0)
 assert.ok(status.phase);assert.deepEqual(errors,[]);break
 }
 let id=[status.kills.length,status.check,status.hp,status.king,status.z,status.x].join()
 stuck=id===last?stuck+1:0;last=id
 if(stuck>11||i===519)throw Error('Route stalled '+JSON.stringify(await page.evaluate(()=>[report,qa.b.nearest(10)])))
}
}finally{await browser.close()}
