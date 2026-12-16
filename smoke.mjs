import {spawn} from 'node:child_process'
import {mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createServer} from 'node:http'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const server=createServer((req,res)=>{
 const file={'/':'index.html','/style.css':'style.css','/auth.js':'auth.js','/app.js':'app.js','/library.js':'library.js','/light.css':'light.css'}[req.url]
 if(!file)return res.writeHead(404).end()
 res.setHeader('Content-Type',file.endsWith('js')?'text/javascript':file.endsWith('css')?'text/css':'text/html')
 res.end(readFileSync('public/'+file))
}).listen(0,'127.0.0.1')
const dir=mkdtempSync(join(tmpdir(),'repo-test-'))
const chrome=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore'})
try{
 let port
 for(let i=0;i<60&&!port;i++){await wait(200);try{port=parseInt(readFileSync(join(dir,'DevToolsActivePort'),'utf8'))}catch{}}
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json')).json()
 const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl)
 await new Promise(r=>ws.onopen=r)
 let id=0
 function call(method,params){return new Promise(resolve=>{
   ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id===id)resolve(m.result)}
   ws.send(JSON.stringify({id:++id,method,params}))
 })}
 const run=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true})).result.value
 await call('Page.navigate',{url:process.env.SITE||'http://127.0.0.1:'+server.address().port})
 await wait(1500)
 assert.ok(await run("document.querySelector('#login').offsetWidth>0 && !document.querySelector('main').offsetWidth"))
 assert.equal(await run("localStorage.length+sessionStorage.length"),0)
 assert.equal(await run("Array.from(document.querySelectorAll('[data-login]'),b=>b.dataset.login).join(',')"),'github,custom:vercel')
 if(process.env.SITE){
   console.log('Production sign-in screen passed')
   ws.close()
 }else{
 // Local-only fixture for exercising public GitHub browsing without a personal session.
 await run("import('/app.js').then(m=>{document.body.classList.remove('locked');m.boot({user:'Bumblebee-byte'})})")
 await wait(1200)
 for(let i=0;i<45;i++){if(await run("document.querySelector('h1') && !document.querySelector('#notice').innerText.includes('Syncing')"))break;await wait(400)}
 console.log(await run('document.body.innerText.slice(0,400)'))
 await run("location.hash='repos'");await wait(350)
 assert.ok(await run("document.querySelectorAll('[data-id]').length"))
await run("document.querySelector('#tiles').click();document.querySelector('#list').click();document.querySelector('[data-id]').click()")
for(let i=0;i<30;i++){if(await run("document.querySelector('.file')"))break;await wait(300)}
console.log(await run("document.querySelector('#files').innerText.slice(0,150)"))
assert.ok(await run("document.querySelector('.file')"))
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
 for(const page of ['today','repos','discover']){
   await run("location.hash='"+page+"'");await wait(500)
   console.log(page,await run('document.documentElement.scrollWidth'))
   assert.ok(await run('document.documentElement.scrollWidth<=390'))
 }
 for(let i=0;i<45;i++){if(await run("document.querySelector('.card')"))break;await wait(400)}
 console.log(await run('document.body.innerText.slice(0,380)'))
 assert.ok(await run("document.querySelector('[data-pin]')!=null"))
 await run("document.querySelector('[data-pin]').click();location.hash='saved'");await wait(350)
 assert.equal(await run("document.querySelectorAll('.card').length"),1)
 await run("document.querySelector('[data-pin]').click()")
 assert.equal(await run("document.querySelectorAll('.card').length"),0)
 console.log('Passed')
 ws.close()
}}finally{chrome.kill();server.close()}



