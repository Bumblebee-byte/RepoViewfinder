import {save} from './auth.js'
import {library} from './library.js'
const $ = s => document.querySelector(s)
const view = $('#view'), notice = $('#notice')
let user = 'Bumblebee-byte'
const escape = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const date = d => new Date(d).toLocaleDateString('en-US',{month:'short',day:'numeric'})
const ago = n => {const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()-n); return d}
const days = Array.from({length:7},(_,i)=>ago(6-i))
const responses=new Map(), extras=[]; const saved = []
let repos=[], commits=[], ideas=[], topic='developer-tools', loading=true, failure='', discovering=false, discoveryError=''
const page = () => location.hash.slice(1)||'repos'
const github = (r,suffix='') => 'https://github.com/'+r.full_name.split('/').map(encodeURIComponent).join('/')+suffix
const link = (url,label) => '<a class="btn" rel="noopener" target="_blank" href="'+escape(url)+'">'+escape(label)+' ↗</a>'
const title = (name,subtitle,extra='') => '<div class="title"><div><h1>'+name+'</h1><p>'+escape(subtitle)+'</p></div>'+extra+'</div>'
async function api(path,ttl=900000,refresh=false){
  const key=path
  const cache=responses.get(key)
  if(!refresh && cache?.until>Date.now()) return cache.data
  const res=await fetch('https://api.github.com/'+path,{cache:'no-store',signal:AbortSignal.timeout(16000)})
  if(!res.ok) throw Error(res.status===404?'Account or repository unavailable':res.status===403||res.status===429?'GitHub rate limit reached. Try again later.':'GitHub returned '+res.status)
  const data=res.status===204?[]:await res.json()
  responses.set(key,{until:Date.now()+ttl,data})
  return data
}
async function load(refresh=false){
  loading=true; failure=''; render()
  try{
    repos=await api('users/'+encodeURIComponent(user)+'/repos?sort=pushed&per_page=100',900000,refresh)
    const since=days[0].toISOString().slice(0,19)+'Z'
    const results=await Promise.allSettled(repos.slice(0,10).filter(r=>r.size).map(async r=>{
      const list=await api('repos/'+r.full_name+'/commits?since='+since+'&per_page=100',900000,refresh)
      return list.map(c=>({repo:r.name,url:github(r,'/commit/'+c.sha),time:new Date(c.commit.committer.date),message:c.commit.message.split('\n')[0]}))
    }))
    commits=results.flatMap(r=>r.value||[]).sort((a,b)=>b.time-a.time)
    if(results.some(r=>r.status==='rejected')) failure='Some commit histories could not be loaded.'
  }catch(e){failure=e.message}
  loading=false; render()
}
function chart(){
  const names=[...new Set(commits.map(c=>c.repo))].slice(0,2)
  if(!names.length) names.push('No commits this week')
  if(commits.some(c=>!names.includes(c.repo))) names.push('Others')
  const colors=['#d4bcff','#9971fb','#7478de']
  const rows=days.map((d,i)=>names.map((name,j)=>commits.filter(c=>c.time>=d && c.time<(days[i+1]||ago(-1)) && (j===2?!names.slice(0,2).includes(c.repo):c.repo===name)).length))
  const max=Math.max(1,...rows.flat())
  return '<div class="legend">'+names.map((n,i)=>'<span class="dot" style="--c:'+colors[i]+'"></span>'+escape(n)).join('')+'</div><div class="chart">'+rows.map((row,i)=>'<div class="day">'+row.map((v,j)=>'<div class="bar" title="'+escape(names[j])+': '+v+'" style="--c:'+colors[j]+';height:'+100*v/max+'%"></div>').join('')+'<small>'+days[i].toLocaleDateString('en',{weekday:'short'})+' · '+row.reduce((a,b)=>a+b,0)+'</small></div>').join('')+'</div>'
}
function daily(){
  const tasks=repos.filter(r=>!r.archived&&(r.open_issues_count||new Date(r.pushed_at)<ago(30)))
  return title('Today','@'+user+' · '+repos.length+' public repositories','<div class="actions">'+date(new Date())+' <button id="refresh">↻ Refresh</button></div>')+
  '<section><div class="row"><h2>7-day activity</h2><small>Default branches · up to 100 commits each across 10 recently pushed repos</small></div>'+chart()+'</section>'+
  '<div class="grid"><section><h2>Needs attention</h2>'+ (tasks.slice(0,6).map(r=>'<div class="item"><span class="icon">&lt;/&gt;</span><div class="grow"><b>'+escape(r.name)+'</b><p>'+(r.open_issues_count?r.open_issues_count+' open issues or pull requests':'Last push · '+date(r.pushed_at)+', '+new Date(r.pushed_at).getFullYear())+'</p></div>'+link(github(r,r.open_issues_count?'/issues?q=is%3Aopen':''),'Review')+'</div>').join('')||'<p class="empty">No open items or inactive projects found.</p>')+'</section>'+
  '<section><h2>Recent commits</h2>'+(commits.slice(0,6).map(c=>'<a class="item" target="_blank" rel="noopener" href="'+escape(c.url)+'"><span class="dot"></span><div class="grow"><b class="accent">'+escape(c.repo)+'</b> '+escape(c.message)+'</div><time>'+date(c.time)+'</time></a>').join('')||'<p class="empty">No recent commits to show.</p>')+'</section></div>'+
  '<section class="row"><h2>Repositories</h2><div class="actions">'+repos.slice(0,5).map(r=>link(github(r),r.name)).join('')+'</div><a class="accent" href="#repos">View all →</a></section>'
}
const topics=['developer-tools','android','productivity','automation','web-development','fitness']
async function discover(refresh=false){
  if(discovering)return
  discovering=true; discoveryError=''; if(page()==='discover')render()
  const query='topic:'+topic+' archived:false stars:>5 pushed:>'+ago(30).toISOString().slice(0,10)
  const issues='is:issue is:open no:assignee label:"good first issue" archived:false updated:>'+ago(14).toISOString().slice(0,10)+' '+topic
  const hits=await Promise.allSettled([query,issues].map((q,i)=>api('search/'+(i?'issues':'repositories')+'?per_page=12&sort=updated&q='+encodeURIComponent(q),3600000,refresh)))
  const projects=(hits[0].value?.items||[]).filter(r=>r.owner.login.toLowerCase()!==user.toLowerCase()).map(r=>({kind:'Try',name:r.full_name,desc:r.description,info:r.stargazers_count+' stars · '+(r.language||topic),url:github(r)}))
  const builds=(hits[1].value?.items||[]).map(i=>({kind:'Build',name:i.title,desc:i.repository_url.split('/').slice(-2).join('/')+' · #'+i.number,info:'Good first issue',url:i.html_url}))
  ideas=Array.from({length:12},(_,i)=>[projects[i],builds[i]]).flat().filter(Boolean)
  discoveryError=hits.find(r=>r.reason)?.reason.message||''
  discovering=false; if(page()==='discover')render()
}
function cards(items){
  return '<div class="grid">'+items.map(i=>'<section class="card"><div class="row"><b class="accent">'+escape(i.kind)+'</b><small>'+escape(i.info)+'</small></div><h2>'+escape(i.name)+'</h2><p>'+escape(i.desc)+'</p><div class="actions">'+link(i.url,i.kind==='Build'?'Read issue':'Open repository')+'<button data-pin="'+escape(i.url)+'">'+(saved.some(s=>s.url===i.url)?'Remove':'Save')+'</button></div></section>').join('')+'</div>'
}
function render(){
  const p=page()
  document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+p))
  notice.textContent=p==='discover'?discoveryError:p==='saved'?'':loading?'Syncing public GitHub data…':failure
  if(p==='saved') view.innerHTML=title('Saved','Your saved projects and issues')+(saved.length?cards(saved):'<p class="empty">Save projects and issues from Discover to see them here.</p>')
  else if(p==='discover') view.innerHTML=title('Discover','Active projects to try and unassigned issues to build. Updated hourly while open.','<div class="actions"><select aria-label="Topic" '+(discovering?'disabled':'')+'>'+topics.map(t=>'<option '+(topic===t?'selected':'')+'>'+t+'</option>').join('')+'</select><button id="more">↻ Refresh</button></div>')+(discovering?'<p class="empty">Searching GitHub…</p>':ideas.length?cards(ideas):'<p class="empty">No matches. Try another topic.</p>')
  else if(p==='repos') library({sync,extras,api,escape,github,link,title,view,user,repos,render})
  else if(p==='activity') view.innerHTML=title('Activity','Latest seven days')+'<section>'+chart()+'</section><section>'+(commits.map(c=>'<a class="item" href="'+escape(c.url)+'">'+escape(c.repo+' · '+c.message)+'</a>').join('')||'No recent commits')+'</section>'
  else view.innerHTML=daily()
}
view.onclick=e=>{
  if(e.target.id==='refresh'&&!loading)load(true)
  if(e.target.id==='more')discover(true)
  const url=e.target.dataset.pin
  if(!url)return
  const i=saved.findIndex(s=>s.url===url)
  if(i>=0)saved.splice(i,1)
  else saved.push(ideas.find(s=>s.url===url)||{url,name:url.split('/').pop(),kind:'Repository'})
  sync();render()
}
view.onchange=e=>{if(page()==='discover'&&e.target.matches('select')){topic=e.target.value;sync();discover()}}
view.oninput=e=>{if(e.target.id==='search')document.querySelectorAll('.card').forEach(c=>c.style.display=c.textContent.toLowerCase().includes(e.target.value.toLowerCase())?'':'none')}
$('#settings').onclick=()=>{$('dialog input').value=user;$('dialog').showModal()}
$('#cancel').onclick=()=>$('dialog').close()
$('form').onsubmit=e=>{e.preventDefault();user=$('dialog input').value; saved.length=0; extras.length=0; sync(); repos=[]; commits=[]; $('dialog').close();load()}
window.onhashchange=()=>{render();if(page()==='discover'&&!ideas.length)discover()}
function sync(){
 const fields=['id','name','full_name','language','default_branch','pushed_at','archived','open_issues_count','size']
 return save({user,topic,saved,extras:extras.map(r=>Object.fromEntries(fields.map(k=>[k,r[k]])))})
}
export function boot(prefs){
 if(typeof prefs.user==='string'&&/^[a-z0-9-]{1,39}$/i.test(prefs.user))user=prefs.user
 if(topics.includes(prefs.topic))topic=prefs.topic
 if(Array.isArray(prefs.saved))saved.push(...prefs.saved.filter(i=>typeof i?.url==='string'&&/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+(\/issues\/\d+)?$/.test(i?.url)))
 if(Array.isArray(prefs.extras))extras.push(...prefs.extras.filter(r=>Number.isSafeInteger(r?.id)&&typeof r.full_name==="string"&&/^[\w.-]+\/[\w.-]+$/.test(r.full_name)&&typeof r.name==='string'))
 load()
 discover()
 setInterval(()=>discover(true),3600000)
}

