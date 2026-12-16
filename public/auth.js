// This is Supabase's public client identifier. RLS protects all workspace reads and writes.
const base='https://whozyvmdpdcepkfliysd.supabase.co'
const apikey='sb_publishable_h8-LplFrHsRL_v6uO68aSQ_2nNvVFsW'
const channel=new BroadcastChannel('rv-login-v1')
const params=new URLSearchParams(location.search)
const status=document.querySelector('#login-status')
const encode=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','')
let verifier, token, pending=Promise.resolve()
async function request(path,method='GET',body){
  const headers={apikey,'Content-Type':'application/json'}
  if(token)headers.Authorization='Bearer '+token
  if(method==='POST'&&path.startsWith('/rest'))headers.Prefer='resolution=merge-duplicates,return=minimal'
  const res=await fetch(base+path,{method,headers,body:JSON.stringify(body),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(18000)})
  if(!res.ok)throw Error('Request failed: '+res.status)
  const text=await res.text()
  return text?JSON.parse(text):null
}
export function save(preferences){
  if(!token)return Promise.resolve()
  const row={preferences:JSON.parse(JSON.stringify(preferences))}
  pending=pending.then(()=>request('/rest/v1/workspaces','POST',row)).catch(()=>{
    document.querySelector('#sync').textContent='Sync failed. Sign in again to retry.'
  })
  return pending
}
async function start(provider){
  const child=window.open('about:blank','_blank')
  if(!child){status.textContent='Allow pop-ups for sign-in and try again.';return}
  child.opener=null

  verifier=encode(crypto.getRandomValues(new Uint8Array(48)))
  const challenge=encode(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))
  const query=new URLSearchParams({provider,redirect_to:location.origin+'/',code_challenge:challenge,code_challenge_method:'s256'})
  child.location.replace(base+'/auth/v1/authorize?'+query)
  status.textContent='Complete sign-in in the new tab.'
}
async function finish({data}){
  if(verifier&&data?.cancelled){status.textContent='Sign-in was cancelled or rejected. Try again.';return}
  if(!verifier||typeof data?.code!=='string'||!data.code||token)return
  const proof=verifier
  verifier=null
  try{
    const session=await request('/auth/v1/token?grant_type=pkce','POST',{auth_code:data.code,code_verifier:proof})
    verifier=null
    token=session.access_token
    const [row]=await request('/rest/v1/workspaces?select=preferences&limit=1')
    const account=session.user.user_metadata?.user_name
    const prefs=row?.preferences||{user:typeof account==='string'&&/^[a-z0-9-]{1,39}$/i.test(account)?account:'Bumblebee-byte'}
    if(!row)await save(prefs)
    channel.close()
    const {boot}=await import('./app.js')
    boot(prefs)
    document.body.classList.remove('locked')
    setTimeout(()=>location.replace('/'),session.expires_in*1000)
  }catch{
    token=null
    status.textContent='Could not sign in or load your workspace. Please retry.'
  }
}
if(params.has('code')||params.has('error')){
  history.replaceState(null,'','/')
  channel.postMessage({code:params.get('code'),cancelled:params.has('error')})
  status.textContent=params.has('code')?'Return to the original tab.':'Authorization was cancelled. Please retry.'
  window.close()
}else{
  channel.onmessage=finish
  for(const button of document.querySelectorAll('[data-login]'))button.onclick=()=>start(button.dataset.login)
}
document.querySelector('#logout').onclick=async()=>{
  await pending
  try{await request('/auth/v1/logout?scope=local','POST')}finally{token=null;location.replace('/')}
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.replace('/')})




