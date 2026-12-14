import * as T from 'three'

// A depth field in the knight's moving back plane. Each capsule is projected
// into the field, so the cloth clears both bent legs and rotating pauldrons.
export function drape(mesh){
 const points=mesh.geometry.attributes.position
 const size=45,step=.04,depth=new Float32Array(size*size)
 const side=new T.Vector3(),down=new T.Vector3(),normal=new T.Vector3(),origin=new T.Vector3()
 const point=new T.Vector3(),relative=new T.Vector3(),local=new T.Vector3()
 const previous=new Float32Array(points.count)
 let folded=0,speed=0
 function sphere(center,radius){
 relative.copy(center).sub(origin)
 const u=relative.dot(side)/step+22,v=relative.dot(down)/step+6,w=relative.dot(normal)
 const r=radius/step
 for(let y=Math.max(0,Math.ceil(v-r));y<=Math.min(size-1,v+r);y++){
 for(let x=Math.max(0,Math.ceil(u-r));x<=Math.min(size-1,u+r);x++){
 const z=r*r-(u-x)**2-(v-y)**2
 if(z<0)continue
 const i=y*size+x
 depth[i]=Math.max(depth[i],w+Math.sqrt(z)*step)
 }
 }
 }
 function limb(a,b,r){
 for(let j=0;j<=5;j++)sphere(local.lerpVectors(a,b,j/5),r)
 }
 return (a,t,dt,bone)=>{
 const left=bone('upperarm_l'),right=bone('upperarm_r'),hips=bone('pelvis')
 origin.lerpVectors(left,right,.5)
 side.subVectors(left,right).normalize()
 down.subVectors(hips,origin).normalize()
 normal.crossVectors(side,down).normalize()
 down.crossVectors(normal,side).normalize()
 const tucked=['roll','dead','rise'].includes(a.state)
 folded+=((tucked?1:0)-folded)*(1-Math.exp(-dt*20))
 speed+=(Math.min(1,(a.speed||0)/4)-speed)*(1-Math.exp(-dt*9))
 depth.fill(-1)
 limb(origin,hips,.224)
 limb(left,right,.161)
 for(const s of ['l','r']){
 const arm=bone('upperarm_'+s),elbow=bone('lowerarm_'+s)
 sphere(arm,.169);limb(arm,elbow,.124)
 const thigh=bone('thigh_'+s),knee=bone('calf_'+s),ankle=bone('foot_'+s)
 limb(thigh,knee,.154);limb(knee,ankle,.106)
 sphere(ankle,.142)
 }
 for(let i=0;i<points.count;i++){
 const v=Math.floor(i/19)/16,x=(i%19/18-.5),free=v*v
 const u=x*(.42+(.48-.24*folded)*v)+.069*free*Math.sin(t*2-3*v)
 const y=-.04+v*(1.26+.045*Math.sin(i%19*41)*v**6-.16*speed-.49*folded)
 const gx=22+u/step,gy=6+y/step
 let min=.208+.082*v+.021*Math.cos(x*31+v*3)+free*(.097+.31*speed+.071*Math.sin(8*v-t*4))
 for(let j=Math.floor(gy);j<=Math.ceil(gy);j++)for(let k=Math.floor(gx);k<=Math.ceil(gx);k++)
 min=Math.max(min,depth[j*size+k]+.027)
 const z=previous[i]=Math.max(min,previous[i]-dt*1.6)
 point.copy(origin).addScaledVector(side,u).addScaledVector(down,y).addScaledVector(normal,z)
 points.setXYZ(i,point.x,Math.max(.022,point.y),point.z)
 }
 points.needsUpdate=true;mesh.geometry.computeVertexNormals()
 }
}
