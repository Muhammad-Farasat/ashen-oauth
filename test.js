import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
mkdirSync('qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
try{
const page=await browser.newPage({viewport:{width:960,height:540}})
// Let the software renderer yield between frames on integrated graphics.
await page.addInitScript(()=>{
 const request=window.requestAnimationFrame.bind(window)
 window.requestAnimationFrame=callback=>setTimeout(()=>request(callback),50)
})
page.on('pageerror',e=>console.error(e.message.slice(0,180),e.stack.slice(0,250)));page.on('console',m=>console.log(m.text().slice(0,220)))
page.on('response',r=>{if(!r.ok())console.log(r.status(),r.url())})
page.setDefaultTimeout(60000)
const shot=async n=>{await page.waitForTimeout(800);await page.screenshot({path:'qa/'+n+'.jpg',quality:90,timeout:60000})}
const portable=process.argv.includes('--portable')
await page.goto((portable?pathToFileURL('Ashen-Oath.html').href:'http://127.0.0.1:4174/')+'?qa')
if(!portable)await page.evaluate(()=>{
 // Freeze the simulation at screenshot boundaries when the host is slow.
 const b=qa.b,step=b.tick.bind(b)
 b.tick=(dt,...rest)=>{
 if(b.capture?.())return
 step(dt,...rest)
 }
 b.capture=()=>b.t>1.5
})
await shot('menu')
await page.getByText('Controls',{exact:true}).click()
await shot('controls')
await page.keyboard.press('Escape')
await page.getByText('Settings',{exact:true}).click()
await page.getByText(/Audio/).click()
assert.equal(await page.evaluate(()=>localStorage.volume),'0.6')
await page.keyboard.press('Escape')
await page.locator('nav button').first().click()
await page.waitForFunction(()=>qa.mode==='play')
await page.waitForFunction(()=>qa.b.t>1);await shot('forest')
if(portable){
 assert.ok(await page.evaluate(()=>qa.view.renderer.info.render.triangles>10000))
 console.log('Standalone rendering passed')
}else{
await page.keyboard.press('p')
await page.waitForFunction(()=>qa.mode==='pause');console.log('paused',await page.locator('.active').textContent())
await page.locator('nav button').first().click()
await page.waitForFunction(()=>qa.mode==='play')
console.log(await page.evaluate(()=>[qa.view.renderer.info.render,qa.b.t]))
await page.evaluate(()=>{const b=qa.b;b.capture=()=>b.p.z<-6})
await page.keyboard.down('w')
await page.waitForFunction(()=>qa.b.p.z<-6)
await page.keyboard.up('w')
await page.keyboard.press('q')
await page.evaluate(()=>{const b=qa.b;b.capture=()=>b.nearest(2.1)})
await page.waitForFunction(()=>qa.b.nearest(2.1))
await page.keyboard.press('j')
await page.evaluate(()=>{const b=qa.b;b.capture=()=>b.t>5.7})
await shot('fight')
await page.waitForFunction(()=>qa.b.t>5.6)
console.log(await page.evaluate(()=>[qa.b.p.hp,qa.b.foes[0].hp,qa.b.target?.id]))
if(await page.evaluate(()=>!qa.b.p.hp)){
 await page.waitForFunction(()=>qa.mode==='death')
 await page.getByText('Rise Again',{exact:true}).click()
}
for(let [z,n] of [[-25,'village'],[-55,'court'],[-91,'king'],[-100,'boss']]){
 await page.evaluate(z=>{const b=qa.b;b.reset();b.p.z=z;b.capture=()=>z===-91?b.movie>0:b.t>1.15;if(z===-100){b.intro=true;b.target=b.king}},z)
 await page.waitForFunction(()=>qa.b.capture())
 await shot(n)
}
await page.evaluate(()=>{const b=qa.b;b.king.hp=515;b.p.hp=b.p.max;b.capture=()=>b.king.phase&&b.movie<1.9})
await page.waitForFunction(()=>qa.b.king.phase)
await shot('phase')
console.log('phase',await page.evaluate(()=>qa.b.king.state))
await page.evaluate(()=>{const b=qa.b;b.capture=()=>b.wave?.r>2})
await page.waitForFunction(()=>!qa.b.movie)
await page.waitForFunction(()=>qa.b.wave!==null)
await shot('wave')
await page.evaluate(()=>{
 const {b}=qa
 b.reset();b.p.z=-103.2;b.king.hp=10;b.king.phase=true;b.intro=true;b.target=b.king;b.king.delay=6
 b.king.state='stagger';b.king.len=6
 b.capture=()=>b.p.state==='idle'&&!b.queue&&b.king.hp>0
})
await page.waitForFunction(()=>qa.b.p.state==='idle')
await page.keyboard.press('j')
await page.waitForFunction(()=>qa.b.king.hp===0)
console.log('Final blow landed')
await page.waitForFunction(()=>qa.mode==='victory')
await shot('win')
await page.locator('nav button').first().click()
await page.waitForFunction(()=>qa.mode==='play')
await page.evaluate(()=>{qa.b.capture=null;qa.b.p.z=-11;qa.b.p.hp=1})
await page.waitForFunction(()=>qa.mode==='death')
await shot('death')
await page.locator('nav button').first().click()
await page.waitForFunction(()=>qa.mode==='play'&&qa.b.p.hp===qa.b.p.max)
console.log('Victory, death, resurrection passed')
}
}finally{await browser.close()}




