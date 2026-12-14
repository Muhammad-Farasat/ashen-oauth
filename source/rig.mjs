// Fit Mint's armour to the Quaternius bind pose and write a reusable GLB.
import fs from 'node:fs'
function load(id){
 const file=fs.readFileSync('source/'+id+'.glb'),n=file.readUInt32LE(12)
 const json=JSON.parse(file.subarray(20,20+n)),bin=file.subarray(n+28)
 function data(i){
 let a=json.accessors[i],v=json.bufferViews[a.bufferView],array=a.componentType===5126?Float32Array:Uint32Array
 return new array(bin.buffer,bin.byteOffset+v.byteOffset+(a.byteOffset||0),v.byteLength/4)
 }
 return {json,bin,data}
}
let {json:g,bin}=load('ual'),buffers=[bin],offset=bin.length
g.animations=g.animations.filter(a=>/^(Sword_|Idle_Loop|Jog_Fwd|Walk_Loop|Roll|Hit_|Sprint|Death|Interact|Spell_Simple)/.test(a.name))
g.images=[];g.textures=[];g.materials=[]
g.meshes[0].primitives=[]
function append(data){
 const b=Buffer.from(data.buffer,data.byteOffset,data.byteLength)
 let view=g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length})-1
 let padding=Buffer.alloc((4-b.length%4)%4)
 buffers.push(b,padding);offset+=b.length+padding.length
 return view
}
function accessor(data,type,count,extra={}){
 return g.accessors.push({type,count,componentType:data instanceof Float32Array?5126:data instanceof Uint16Array?5123:5125,bufferView:append(data),...extra})-1
}
const joint=n=>g.skins[0].joints.findIndex(i=>g.nodes[i].name===n)
const clamp=v=>Math.max(0,Math.min(1,v))
for(let [part,id] of ['medieval-knight-armor','armored-fantasy-knight','armored-skeleton-knight','black-armored-knight'].entries()){
 let {json,bin,data}=load(id),p=data(0),normal=data(1),uv=data(2),indices=data(3),count=p.length/3
 let joints=new Uint16Array(4*count),weights=new Float32Array(4*count),keep=[],region=[]
 for(let i=0;i<count;i++){
 let [x,y,z]=p.slice(3*i,3*i+3),s=Math.sign(x)||1,u=Math.abs(x),side=s<0?'_r':'_l'
 function skin(primary,secondary=primary,k=0){
 joints.set([joint(primary),joint(secondary)],4*i);weights.set([1-k,k],4*i)
 }
 if(part){
 const bottom=[0,.684,.653,.616][part],scale=[0,1.16,1.13,1.22][part]
 keep[i]=y>bottom&&Math.abs(x)<(part===3?.205:.151)
 p.set([(x-(part===2?.028:0))*scale,1.508+(y-bottom)*scale,(z-(part===1?.065:part===2?.013:.017))*scale+.025],3*i)
 skin('Head');continue
 }
 keep[i]=true
 let Y=(y+.958)*.862
 let gap=y<.2?.286:y<.4?.287-(y-.2)*.415:y<.62?.204+.04*(y-.4):.213-.28*(y-.62)
 const arm=y>-.14&&y<.88&&u>gap
 region[i]=arm?1:0
 if(arm){
 // Rotate the lowered sleeves into the rig's outstretched bind pose.
 let c=.17,d=.985,h=.727-y,l=u-.229
 let along=(c*l+d*h)*.957
 let transverse=d*l-c*h
 p.set([s*(.192+along),1.441+transverse*.91,z*.89-.067],i*3)
 let nx=normal[i*3],ny=normal[i*3+1]
 normal[i*3]=nx*c-s*ny*d;normal[i*3+1]=s*nx*d+c*ny
 if(along<.15)skin('upperarm'+side,'clavicle'+side,clamp((.104-along)*5))
 else if(along<.43)skin('upperarm'+side,'lowerarm'+side,clamp((along-.222)/.106))
 else skin('lowerarm'+side,'hand'+side,clamp((along-.50)/.09))
 }else if(Y<1.01){
 const shift=clamp((.99-Y)/.45)
 p.set([x*.89-s*shift*.05,Y,z*.9-.012],3*i)
 if(Y<.29)skin('foot'+side,'calf'+side,clamp((Y-.058)/.116))
 else if(Y<.74)skin('calf'+side,'thigh'+side,clamp((Y-.461)/.136))
 else skin('thigh'+side,'pelvis',clamp((Y-.818)/.165))
 }else{
 p.set([x*.94,Y,z*.94-.018],3*i)
 if(Y<1.15)skin('pelvis','spine_01',clamp((Y-1.01)/.13))
 else if(Y<1.32)skin('spine_01','spine_02',clamp((Y-1.15)/.14))
 else skin('spine_02','spine_03',clamp((Y-1.32)/.12))
 }
 }
 let faces=[]
 for(let i=0;i<indices.length;i+=3){
 let tri=Array.from(indices.slice(i,i+3))
 if(!tri.every(j=>keep[j]))continue
 if(!part&&tri.some(j=>region[j]!==region[tri[0]])&&tri.some(j=>p[j*3+1]<1.36))continue
 faces.push(...tri)
 }
 let material=json.materials[0];material.name=['Plate','Helm','Warden','Crown'][part];material.doubleSided=true
 let m=material.pbrMetallicRoughness
 for(let attr of [m.baseColorTexture,m.metallicRoughnessTexture,material.normalTexture]){
 let img=json.images[attr.index],v=json.bufferViews[img.bufferView]
 attr.index=g.textures.push({source:g.images.push({mimeType:img.mimeType,bufferView:append(bin.subarray(v.byteOffset,v.byteOffset+v.byteLength))})-1})-1
 }
 g.materials.push(material)
 g.meshes[0].primitives.push({material:part,mode:4,indices:accessor(new Uint32Array(faces),'SCALAR',faces.length),attributes:{
 POSITION:accessor(p,'VEC3',count,{min:[-1,-1,-1],max:[1,2.1,1]}),NORMAL:accessor(normal,'VEC3',count),TEXCOORD_0:accessor(uv,'VEC2',count),JOINTS_0:accessor(joints,'VEC4',count),WEIGHTS_0:accessor(weights,'VEC4',count)}})
 console.log(id,faces.length/3)
}
g.buffers[0].byteLength=offset
let str=Buffer.from(JSON.stringify(g)),json=Buffer.concat([str,Buffer.alloc((4-str.length%4)%4,32)])
const header=(...n)=>Buffer.from(new Uint32Array(n).buffer)
fs.writeFileSync('assets/order.glb',Buffer.concat([header(0x46546c67,2,28+offset+json.length,json.length,0x4e4f534a),json,header(offset,0x004e4942),...buffers]))
