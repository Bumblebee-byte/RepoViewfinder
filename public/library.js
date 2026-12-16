export function library({api,escape:e,github,link,title,view,user,repos,render}){
 const extras=JSON.parse(localStorage['extra:'+user]||'[]')
 const all=[...new Map([...repos,...extras].map(r=>[r.full_name,r])).values()]
 const options=(key,label)=>'<select aria-label="'+label+'"><option value="">All '+label+'</option>'+[...new Set(all.map(r=>r[key]).filter(Boolean))].map(x=>'<option>'+e(x)+'</option>').join('')+'</select>'
 view.innerHTML=title('Repositories','Public GitHub repositories in your workspace','<button class="primary" id="add">＋ Add Repository ﹀</button>')+
 '<div class="tools"><input type="search" placeholder="Search repositories..." aria-label="Search repositories">'+options('language','Languages')+options('default_branch','Branches')+'<select aria-label="Status"><option value="">All Status</option><option>Active</option><option>Inactive</option><option>Archived</option></select><div><button id="list" class="on" aria-label="List">☰</button><button id="tiles" aria-label="Grid">⊞</button></div></div><div id="rows"></div><div id="detail"></div>'
 const q=s=>view.querySelector(s),rows=q('#rows'),detail=q('#detail')
 let selected,grid=false,ascending=true,seq=0
 const status=r=>r.archived?'Archived':Date.now()-Date.parse(r.pushed_at)>2592000000?'Inactive':'Active'
 const folder='<svg width="27" height="24" viewBox="0 0 28 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 5Q2 2 5 2H11L15 6H24Q26 6 26 9V19Q26 22 23 22H5Q2 22 2 19Z"/></svg>'
 async function show(r){
  const id=++seq
  selected=r
  for(const b of rows.querySelectorAll('[data-id]'))b.classList.toggle('selected',b.dataset.id===String(r.id))
  detail.innerHTML='<section><div class="row"><h2>⌄　'+e(r.name)+'　—　Latest commit</h2><div class="actions">'+link(github(r),'GitHub')+link('https://github.dev/'+r.full_name,'Open in Editor')+'</div></div><div id="files">Loading changes…</div></section>'
  const files=q('#files')
  try{
   const c=await api('repos/'+r.full_name+'/commits/'+encodeURIComponent(r.default_branch))
   if(id!==seq)return
   const list=c.files||[]
   files.innerHTML='<p>'+e(c.commit.message.split('\n')[0])+' · '+new Date(c.commit.committer.date).toLocaleDateString()+' · '+e(c.sha.slice(0,7))+'</p><details open><summary>Changed files ('+list.length+')</summary><div class="file head"><b>File</b><b>Status</b><b>Changes</b></div>'+list.map(f=>'<div class="file"><a href="'+github(r,'/commit/'+c.sha)+'" target="_blank" rel="noopener">&lt;/&gt;　'+e(f.filename)+'</a><span><em>'+e(f.status)+'</em></span><b class="green">+'+f.additions+'　<span class="red">−'+f.deletions+'</span></b></div>').join('')+'</details>'+link(github(r,'/commits'),'Full history')
  }catch(err){files.textContent=r.size?err.message:'No commits yet.'}
 }
 function draw(){
  const [lang,branch,state]=Array.from(view.querySelectorAll('select'),s=>s.value)
  const filtered=all.filter(r=>(!lang||lang===r.language)&&(!branch||branch===r.default_branch)&&(!state||status(r)===state)&&r.full_name.toLowerCase().includes(q('input').value.toLowerCase())).sort((a,b)=>a.name.localeCompare(b.name)*(ascending?1:-1))
  rows.className=grid?'tiles':''
  rows.innerHTML=(grid?'':'<div class="record head"><button id="sort">Name '+(ascending?'↑':'↓')+'</button><b>Branch</b><b>Status</b><b>Open items</b><b>Last push</b></div>')+filtered.map(r=>'<button class="record" data-id="'+r.id+'"><span class="project">'+folder+'<span><b>'+e(r.name)+'</b><small><i style="background:'+({JavaScript:'#e9bb19',TypeScript:'#1563cf',HTML:'#e45037',Python:'#3572a5'}[r.language]||'#8742cd')+'"></i>'+e(r.language||'Other')+'</small></span></span><span><span class="branch">⑂　'+e(r.default_branch)+'</span></span><span><em class="'+status(r)+'">'+status(r)+'</em></span><span class="issues">'+(r.open_issues_count||'—')+'</span><span>'+new Date(r.pushed_at).toLocaleDateString('en',{month:'short',day:'numeric',year:'numeric'})+'　⋯</span></button>').join('')
  if(!filtered.length){rows.innerHTML='<p class="empty">No matching repositories.</p>';detail.innerHTML='';return}
  show(filtered.includes(selected)?selected:filtered[0])
 }
 rows.onclick=ev=>{
  if(ev.target.id==='sort'){ascending=!ascending;draw();return}
  const b=ev.target.closest('[data-id]')
  if(b){show(all.find(r=>String(r.id)===b.dataset.id));detail.scrollIntoView({behavior:'smooth',block:'nearest'})}
 }
 q('.tools').oninput=draw
 for(const key of ['list','tiles'])q('#'+key).onclick=()=>{grid=key==='tiles';q('#list').classList.toggle('on',!grid);q('#tiles').classList.toggle('on',grid);draw()}
 q('#add').onclick=async()=>{
  const name=prompt('Add a public GitHub repository (owner/name or GitHub URL)')?.trim().replace(/^https:\/\/github.com\//,'').replace(/\/$/,'')
  if(!name)return
  if(!/^[\w-]+\/[\w.-]+$/.test(name))return alert('Enter a GitHub owner and repository name.')
  try{
   const r=await api('repos/'+name)
   if(!all.some(x=>x.id===r.id))localStorage['extra:'+user]=JSON.stringify([...extras,r])
   render()
  }catch(err){alert(err.message)}
 }
 draw()
}
