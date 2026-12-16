import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {webcrypto} from 'node:crypto'

const source=readFileSync(new URL('../public/auth.js',import.meta.url),'utf8')
  .replace('export function save','function save')
  .replace("await import('./app.js')","{boot:accept}")
for(const provider of ['github','custom:vercel']){
  test(provider+' uses PKCE and only opens a workspace after authentication',async()=>{
    const button={dataset:{login:provider}}, status={}
    let receive, target, opened, accepted, proof
    const context={
      URLSearchParams,TextEncoder,btoa,crypto:webcrypto,AbortSignal,
      location:{origin:'https://repoviewfinder.vercel.app',search:''},
      window:{addEventListener(){},open:()=>({location:{replace:url=>target=new URL(url)}})},
      BroadcastChannel:class {set onmessage(fn){receive=fn}close(){}},
      document:{querySelector:()=>status,querySelectorAll:()=>[button],
        body:{classList:{remove:()=>opened=true}}},
      setTimeout(){},accept:p=>accepted=p,
      fetch:async(url,opts)=>{
        assert.equal(opts.cache,'no-store')
        assert.equal(opts.credentials,'omit')
        if(url.includes('/token?')){
          proof=JSON.parse(opts.body).code_verifier
          return Response.json({access_token:'fixture',user:{user_metadata:{}},expires_in:3600})
        }
        assert.equal(opts.headers.Authorization,'Bearer fixture')
        return Response.json([{preferences:{user:'example'}}])
      }
    }
    vm.runInNewContext(source,context)
    await button.onclick()
    assert.equal(target.searchParams.get('provider'),provider)
    assert.equal(target.searchParams.get('redirect_to'),context.location.origin+'/')
    await receive({data:{cancelled:true}})
    assert.ok(!opened)
    await receive({data:{code:'test-code'}})
    const hash=await webcrypto.subtle.digest('SHA-256',new TextEncoder().encode(proof))
    assert.equal(Buffer.from(hash).toString('base64url'),target.searchParams.get('code_challenge'))
    assert.equal(accepted.user,'example')
    assert.ok(opened)
  })
}
