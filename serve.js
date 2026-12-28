import http from 'node:http'
import fs from 'node:fs'
import {execFile} from 'node:child_process'
const port=Number(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:process.env.PORT||8000)
const app=http.createServer((req,res)=>{
 const path=req.url.split('?')[0].slice(1)||'index.html'
 if(!/^[a-zA-Z0-9_.-]+\.(css|js|html)$/.test(path)||!fs.existsSync(path)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',{'css':'text/css','js':'text/javascript','html':'text/html'}[path.split('.').pop()]+'; charset=utf-8')
 res.setHeader('Cache-Control','no-store')
 fs.createReadStream(path).pipe(res)
})
app.on('error',err=>{if(err.code==='EADDRINUSE'&&!process.env.PORT)app.listen(0,'127.0.0.1');else throw err})
app.listen(port,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+app.address().port
 console.log('IT Support Academy '+url)
 if(process.argv.includes('--open')&&process.platform==='win32')execFile('cmd.exe',['/c','start','',url])
})
