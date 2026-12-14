import {readFileSync,writeFileSync} from 'node:fs'
const read=file=>readFileSync(file,'utf8')
const url=(file,type)=>'data:'+type+';base64,'+readFileSync(file).toString('base64')
const moduleURL=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64')
const imports={
 three:moduleURL(read('node_modules/three/build/three.module.min.js').replaceAll('./three.core.min.js','three-core')),
 'three-core':url('node_modules/three/build/three.core.min.js','text/javascript')
}
const assets={}
const addon='node_modules/three/examples/jsm/'
for(const file of ['loaders/GLTFLoader.js','utils/BufferGeometryUtils.js','utils/SkeletonUtils.js']){
 imports['three/addons/'+file]=moduleURL(read(addon+file).replace('../utils/BufferGeometryUtils.js','three/addons/utils/BufferGeometryUtils.js'))
}
for(const name of ['bark_brown_01','castle_brick_01','cobblestone_floor_01','rock_face_03','rusty_metal_02']){
 for(const kind of ['diff','nor_gl']){
 const file='assets/'+name+'_'+kind+'_1k.jpg'
 assets[file]=url(file,'image/jpeg')
 }
}
for(const name of ['combat','cloth','knight','audio','world','view','main']){
 let src=read(name+'.js').replaceAll(/from '\.\/(\w+)\.js'/g,"from 'oath-$1'")
 if(name==='world')src=src.replace('const tex=', 'const maps='+JSON.stringify(assets)+';loading.setURLModifier(key=>maps[key]||key);const tex=')
 if(name==='knight')src=src.replace('assets/order.glb',url('assets/order.glb','model/gltf-binary'))
 imports['oath-'+name]=moduleURL(src)
}
const styles=read('style.css').replaceAll(/url\(([^)]+)\)/g,(_,path)=>'url('+url(path,path.endsWith('png')?'image/png':'font/woff2')+')')
const licenses=['three','@fontsource/cinzel','@fontsource/eb-garamond'].map(dep=>read('node_modules/'+dep+'/LICENSE')).join('\n')
let page=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+styles+'</style>')
 .replace(/<script type="importmap">.*?<\/script>/,()=>'<script type="importmap">'+JSON.stringify({imports})+'</script>')
 .replace('<script type="module" src="main.js"></script>',()=>'<script type="module">import "oath-main"</script><template id="credits">'+read('README.md')+'\n'+licenses+'</template>')
writeFileSync('Ashen-Oath.html',page)
