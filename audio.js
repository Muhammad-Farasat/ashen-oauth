import {area,dist,angle} from './combat.js'
let ctx,master,noise,beat=0,next=0,volume=.55
export function sound(v=volume){
 volume=v
 if(!ctx){
 ctx=new AudioContext();master=ctx.createGain();master.connect(ctx.destination)
 noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
 let data=noise.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 master.gain.setTargetAtTime(v,ctx.currentTime,.05);ctx.resume()
}
function note(freq,end,len,gain,pan=0,type='sine'){
 if(!ctx)return
 let now=ctx.currentTime,env=ctx.createGain(),pos=ctx.createStereoPanner(),node,src
 if(type==='noise'){
 src=ctx.createBufferSource();src.buffer=noise;src.loop=true
 node=ctx.createBiquadFilter();node.type='lowpass';src.connect(node)
 }else{src=node=ctx.createOscillator();node.type=type}
 node.frequency.setValueAtTime(freq,now);node.frequency.exponentialRampToValueAtTime(end,now+len)
 env.gain.setValueAtTime(.0001,now);env.gain.exponentialRampToValueAtTime(gain,now+len*.075);env.gain.exponentialRampToValueAtTime(.0001,now+len)
 pos.pan.value=pan;node.connect(env).connect(pos).connect(master);src.start();src.stop(now+len)
}
export function effect(k,a,p,yaw){
 let d=dist(p,a),pan=-Math.sin(angle(p,a)-yaw)*Math.min(1,d/3)
 let play=(f,e,l,g,type)=>note(f,e,l,g/(1+d*.36),pan,type)
 if(k==='step'){play(area(a.z)?1600:650,87,.19,.43,'noise');play(2670,2240,.09,.027)}
 if(k==='swish'){play(2980,112,.29,.62,'noise');play(430,80,.27,.21,'triangle')}
 if(k==='parried'){play(6300,380,.19,.9,'noise');for(let f of [710,1420,2124])play(f,f*.985,1.3,.17)}
 if(k==='hit'&&!a.id){play(94,29,.47,.95);play(590,52,.45,.94,'noise')}
 if(k==='hit'&&a.id)play(270,83,.18,.43,'triangle')
 if(k==='hit'||k==='clang'){play(6100,400,.2,.75,'noise');play(134,34,.36,.85);for(let f of [937,1555,3300])play(f,f*.96,k==='clang'?1.4:.4,.14)}
 if(k==='growl'||k==='roar'||k==='fall'||k==='blast'){
 play(124,29,k==='growl'?.53:3,.56,'sawtooth');play(490,58,2,1,'noise')
 }
 if(k==='restore'||k.length>8)for(let f of [392,587,784])play(f,f,2,.14)
}
export function score(b){
 if(!ctx||ctx.currentTime<next)return
 const fight=b.intro&&b.king.hp,div=fight?(b.king.phase?.27:.41):.8
 next=ctx.currentTime+div
 let f=[73.42,55,65.41,49][Math.floor(beat/8)%4]
 if(beat%4===0){note(550,90,4,.21,0,'noise');note(f,f*.99,4,.13);note(f*1.5,f*1.501,3,.06,0,'triangle')}
 if(fight){note(f*[2,3,4,3,2,3,4,6][beat%8],f*2,.6,.09,0,'triangle');if(!(beat%2))note(115,31,.7,.43)}
 else if(beat%11===0)note(494,489,4,.05,.65)
 beat++
}
