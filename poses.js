import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
mkdirSync('qa',{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage()
page.on('pageerror',e=>console.log(e.message))
await page.goto('http://127.0.0.1:4174')
const data=await page.evaluate(async()=>{
 const T=await import('three'),{knight,loadKnights}=await import('./knight.js')
 await loadKnights()
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(41,1,.01,50)
 const render=new T.WebGLRenderer({antialias:true})
 render.setSize(300,300)
 const grid=document.createElement('canvas');grid.width=1500;grid.height=1200
 const ctx=grid.getContext('2d')
 scene.background=new T.Color(0x526370)
 const sun=new T.DirectionalLight(0xffefca,3.6);sun.position.set(4,5,2)
 const edge=new T.DirectionalLight(0xaacfff,3.1);edge.position.set(-2,4,-3)
 scene.add(sun,edge,new T.HemisphereLight(0xffffff,0xb1aaa0,2))
 const a={id:0,x:0,z:0,yaw:0,state:'idle',speed:0,chain:0},m=knight(scene,a)
 const tests=[['idle',.46],['run',.21],['run',.46],['guard',.31],['stagger',.21],['light',.13],['light',.31],['light',.45],['return',.2],['return',.32],['heavy',.34],['heavy',.56],['heavy',.73],['roll',.28],['roll',.44],['guard',.33,-1],['idle',.45,-1],['light',.2,-1],['heavy',.36,-1],['return',.34,-1]]
 for(let [i,[name,sample,sign=1]] of tests.entries()){
 const swing=['light','heavy','return'].includes(name)
 Object.assign(a,{speed:name==='run'?4:0,state:swing?'swing':name==='run'?'idle':name,wind:name==='heavy'?.48:.237,kind:name==='heavy'?'heavy':'light',side:name==='return'?1:-1,chain:i,len:swing?(name==='heavy'?1.25:.737):name==='stagger'?.38:.63})
 for(let t=0;t<=sample;t+=.016){a.time=t;m.pose(i+t,.016,a)}
 cam.position.set(i%5===0?.85:-.35,1.4,3.47*sign);cam.lookAt(0,1,0)
 render.render(scene,cam)
 const x=(i%5)*300,y=Math.floor(i/5)*300
 ctx.drawImage(render.domElement,x,y);ctx.fillStyle='white';ctx.font='15px Arial';ctx.fillText(name+' '+sample,x+9,y+20)
 }
 return grid.toDataURL('image/jpeg',.9)
})
writeFileSync('qa/poses.jpg',Buffer.from(data.split(',')[1],'base64'))
}finally{await browser.close()}
