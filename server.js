import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
const port=Number(process.argv[2]||4174)
const types={'.glb':'model/gltf-binary','.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png'}
http.createServer(async(req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
 try{
 if(!/^[\w@./-]+$/.test(name)||name.includes('..')||!types[extname(name)])throw Error()
 const data=await readFile(name)
 res.writeHead(200,{'Content-Type':types[extname(name)]}).end(data)
 }catch{res.writeHead(404).end()}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))


