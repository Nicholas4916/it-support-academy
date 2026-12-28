import {remote} from './remote.js'
import {forest,admins,root,path,authorize,policy,modify,server,probe,access,stale,unused,capacity,defaults,protocolTest} from './forest.js'
import {effectiveGroups,groupMeta} from './advanced.js'
import {roles} from './controllers.js'
import {clientSite} from './sites.js'
export const e=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const list=a=>a.map(e).join(', ')||'—'
export function enterprise(main,key,complete,start='Directory'){
 const s=JSON.parse(localStorage.getItem(key)||'null')||forest()
 let version=s.rev||0
 const save=()=>{
 const current=JSON.parse(localStorage.getItem(key)||'{}')
 if((current.rev||0)!==version)throw Error('A different tab saved changes. Reopen the lab before continuing.')
 s.rev=version+1;localStorage.setItem(key,JSON.stringify(s));version=s.rev
 }
 let page=start,session=null,notice='',term='',folder=root,kind='',target='maya',gpo='GPO-Baseline',output='',handlers=[]
 const action=fn=>{handlers.push(fn);return handlers.length-1}
 const btn=(label,fn,on=false)=>`<button type="button" class="${on?'chosen':''}" data-run="${action(fn)}">${e(label)}</button>`
 const field=(label,k,v='',t='text')=>`<label>${e(label)}<input name="${k}" type="${t}" value="${e(v)}" autocomplete="off"></label>`
 const box=(label,k,v=false)=>`<label><input name="${k}" type="checkbox" ${v?'checked':''}> ${e(label)}</label>`
 const pick=(label,k,a,v)=>`<label>${e(label)}<select name="${k}">${a.map(x=>`<option value="${e(x)}" ${x===v?'selected':''}>${e(x||'—')}</option>`).join('')}</select></label>`
 const form=(submit,html,fn)=>`<form data-run="${action(fn)}" autocomplete="off">${html}<button class="chosen">${e(submit)}</button></form>`
 const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.split('|').map(h=>'<th>'+e(h)+'</th>').join('')}</tr></thead><tbody>${rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`
 const run=(op,f={})=>{checkSession();notice=modify(s,session,op,f);if(!s.ous.includes(folder))folder=root;save();draw()}
 const checkSession=()=>{if(!session)throw Error('Open RSAT first')}
 const edit=(op,label,html='',data={})=>form(label,html,f=>run(op,{...data,...f}))
 const command=(op,label,data={},confirmMsg)=>btn(label,()=>{if(!confirmMsg||confirm(confirmMsg))run(op,data)})
 const ous=(ou,all=false)=>pick('Container','ou',all?[root,...s.ous]:s.ous,ou)
 const names=()=>s.users.map(u=>u.name)
 const go=p=>{page=p;notice='';draw()}
 const pop=(title,html)=>{
 const d=document.createElement('dialog');d.className='ops';d.innerHTML=`<div class="bar"><strong>${e(title)}</strong>${btn('Close',()=>d.close())}</div><div class="pad"><output></output>${html}</div>`
 main.querySelector('.ops').append(d);d.onclose=()=>d.remove();d.showModal()
 }
 function sign(){
 let code=String(Math.floor(Math.random()*9000)+1000)
 pop('Remote Server Administration Tools',form('Sign in',pick('Training identity','id',[...new Set([...admins,...Object.keys(s.privileged),...s.delegations.map(d=>d.principal)])])+pick('Source','host',['PAW-0','PAW-1','PAW-2','WS-001','DC01'])+field('Simulated authenticator · '+code,'code'),f=>{session=authorize(s,f.id,f.host,f.code===code);notice='Kerberos · '+session.id;draw()}))
 }
 function create(copy=''){
 pop('New directory object',edit('create','Create',pick('Class','kind',['User','Group','Computer','OU'])+field('Name','name')+ous(folder===root?'Users':folder,true)+pick('Copy user memberships','copy',['',...names()],copy)+pick('Group scope','scope',['Global','Domain Local','Universal'])+pick('Group type','type',['Security','Distribution'])+'<small>USR- · GG- / DL- / GRP- · WS- / SRV- · select an OU for accounts.</small>'))
 }
 function properties(name){
 const u=s.users.find(x=>x.name===name),c=s.computers.find(x=>x.name===name),data={name}
 let h=''
 if(u){
 h=`<p>${e(path(s,u.ou).join(' / '))} · ${u.enabled?'Enabled':'Disabled'} · ${u.locked?'Locked':'Unlocked'} · ${u.failures||0} failed attempts ${u.mustChange?'· Change required':''}</p>`
 h+=command('unlock','Unlock account',data)+command('toggle',u.enabled?'Disable':'Enable',data)+btn('Copy…',()=>create(name))+btn('Reset Password…',()=>pop('Reset Password · '+name,edit('password','Reset password','<small>Fictional only. Passwords expire on reload.</small>'+field('New password','password','','password')+field('Confirm','confirm','','password')+box('Must change at next sign-in','change',true)+box('Unlock account','unlock'),data)))
 h+='<h3>Member Of</h3>'+list(u.groups)+'<p>Effective groups · '+list(effectiveGroups(s,u))+'</p>'+edit('group','Apply membership',pick('Group','group',s.directoryGroups,'GG-Finance-Users')+box('Add (clear to remove)','add',true),data)
 h+='<details><summary>General, address, organization and profile</summary>'+edit('properties','Apply',ous(u.ou)+['displayName','email','description','department','manager','office','telephone','jobTitle','profilePath','homeDirectory','logonScript','street','city','country'].map(k=>field(k,k,u[k])).join('')+field('Expires','expires',u.expires,'date')+box('Protect from deletion','protect',u.protect),data)+'</details>'
 h+='<details><summary>Test user sign-in / change password</summary>'+edit('login','Sign in',field('Current lab password','password','','password')+field('New if required','next','','password')+field('Confirm','confirm','','password'),data)+'</details>'
 }else if(c){
 h=command('toggle',c.enabled?'Disable':'Enable',data)+edit('computer','Apply',ous(c.ou)+field('Description','description',c.description)+box('Joined to corp.local','joined',c.joined)+box('Protect from deletion','protect',c.protect),data)
 h+='<h3>BitLocker recovery · simulated</h3>'+command('escrow','Escrow new key',data)
 if(c.recovery&&(session.id===admins[0]||session.id===admins[1]&&name.startsWith('SRV-')))h+=`<p>${e(c.recovery.id)} · ${e(c.recovery.key)}</p>`+(c.recoveryLocked?edit('recover','Recover drive',field('ID','keyid')+field('Recovery key','key'),data):command('lock','Lock drive',data))
 }else if(s.ous.includes(name)){
 h=edit('rename','Rename',field('New OU name','next'),data)+edit('ou','Apply',ous(s.ouParents[name]||root,true)+box('Protect from accidental deletion','protect',s.ouProtection[name]),data)+btn('Delegate Control…',()=>delegate(name))
 }else{
 const m=groupMeta(s,name)
 h=`<p>${e(m.scope)} · ${e(m.type)}</p>Members · ${list([...s.users.filter(x=>x.groups.includes(name)).map(x=>x.name),...s.nested[name]||[]])}`
 if(!['Domain Users','Protected Users'].includes(name))h+=edit('metadata','Update group',ous(m.ou||(m.scope==='Domain Local'?'Domain Local Groups':'Global Groups'))+pick('Scope','scope',['Global','Universal','Domain Local'],m.scope)+pick('Type','type',['Security','Distribution'],m.type)+field('Description','description',m.description),data)
 h+=edit('members','Check names & add',field('Users separated by ;','members'),data)+edit('nest','Apply nesting',pick('Child group','child',s.directoryGroups)+box('Add (clear to remove)','add',true),data)
 }
 pop(name+' Properties',h+'<hr>'+command('delete','Delete object',data,'Delete '+name+'?'))
 }
 function delegate(ou){
 pop('Delegation of Control · '+ou,form('Review permissions',pick('Principal','name',names(),admins[2])+['unlock','password','toggle','group'].map(k=>box(k,k)).join(''),f=>pop('Confirm delegation',edit('delegate','Finish',e(f.name)+' → '+e(ou)+' · '+list(Object.keys(f).slice(1)),{...f,ou}))))
 }
 function directory(){
 const tree=ou=>`<div>${btn(ou,()=>{folder=ou;term='';kind='';draw()},folder===ou)}${s.ous.filter(x=>(s.ouParents[x]||root)===ou).map(tree).join('')}</div>`
 const rows=[...s.ous.map(x=>({name:x,ou:s.ouParents[x]||root,kind:'OU'})),...s.users.map(u=>({...u,kind:'User'})),...s.computers.map(c=>({...c,kind:'Computer'})),...s.directoryGroups.map(name=>({name,kind:'Group',ou:groupMeta(s,name).ou||(groupMeta(s,name).scope==='Domain Local'?'Domain Local Groups':'Global Groups')}))]
 const cap=policy(s,s.users.find(u=>u.name===session?.id)).maxResults
 const filtered=rows.filter(x=>(!kind||x.kind===kind)&&path(s,x.ou).includes(folder)&&[x.name,x.email,x.displayName,x.description].join(' ').toLowerCase().includes(term.toLowerCase()))
 return '<h2>Active Directory Users and Computers</h2>'+btn('New…',()=>create())+btn('Delegate Control…',()=>delegate(folder===root?'Finance':folder))+btn('Save query',()=>pop('Saved query',edit('query','Save',field('Query name','name'),{term,kind,ou:folder})))+s.queries.map(q=>btn(q.name,()=>{term=q.term;kind=q.kind;folder=q.ou;draw()})).join('')+
 form('Find',field('Name or attribute','term',term)+pick('Class','kind',['','User','Group','Computer','OU'],kind),f=>{term=f.term;kind=f.kind;draw()})+
 `<small>${Math.min(cap,filtered.length)} of ${filtered.length} objects · Search limit ${cap} · Select a name for properties</small><div class="split"><div class="tree">${tree(root)}</div>${table('Name|Class|Container|State',filtered.slice(0,cap).map(x=>[btn(x.name,()=>properties(x.name)),x.kind,e(x.ou),x.locked?'Locked':x.enabled===false?'Disabled':x.joined===false?'Workgroup':x.protect||s.ouProtection[x.name]?'Protected':'']))}</div>`
 }
 function permissions(){
 return '<h2>Share permissions</h2>'+table('Resource|Allowed groups',Object.entries(s.resourceACL).map(([r,a])=>[e(r),list(a)]))+edit('acl','Apply ACL',field('Share','name','Finance')+pick('Permission group','group',s.directoryGroups.filter(x=>groupMeta(s,x).scope==='Domain Local'))+box('Grant (clear to revoke)','add',true))+
 '<h3>Privileged identities</h3>'+table('Administrator|Tier',Object.entries(s.privileged).map(([name,t])=>[e(name),t]))+edit('appoint','Update role',pick('Account','name',names().filter(n=>!admins.includes(n)))+pick('Tier','level',['2','1','0'])+box('Remove role','revoke'))+'<h3>Delegation</h3>'+btn('Delegate Control…',()=>delegate(folder===root?'Finance':folder))+table('Account|Scope|Permissions|',s.delegations.map(d=>[e(d.principal),e(d.ou),list(d.actions),command('delegate','Revoke',{name:d.principal,ou:d.ou,revoke:true})]))+
 '<h3>Group review · empty or unassigned</h3>'+unused(s).map(x=>btn(x,()=>properties(x))).join('')+'<details><summary>Legacy naming exceptions</summary>'+list([...names().filter(x=>!x.startsWith('USR-')),...s.directoryGroups.filter(x=>! /^(GG-|DL-|GRP-|Domain Users|Protected Users)/.test(x))])+'</details>'
 }
 function policies(){
 const p=s.policies.find(p=>p.name===gpo),v=p?.settings||{}
 return '<h2>Group Policy Management</h2>'+btn('New GPO',()=>{gpo='';draw()})+s.policies.map(x=>btn(x.name,()=>{gpo=x.name;draw()},x===p)).join('')+
 form('Save policy',field('Name','name',gpo)+pick('Security filter','filter',['',...s.directoryGroups.filter(g=>groupMeta(s,g).type==='Security')],p?.filter)+Object.keys(defaults).map(k=>typeof defaults[k]==='number'?field(k==='maxResults'?'Maximum AD search results':k,k,v[k],'number'):pick(k,k,k==='MFA'?['Require']:['Inherit','Allow','Block'],v[k]||'Inherit')).join(''),f=>{modify(s,session,'policy',f);gpo=f.name.trim();save();draw()})+
 (p?command('drop','Delete unlinked policy',{name:gpo},'Delete this policy?'):'')+'<small>Blank numbers inherit. Password and lockout settings apply at the domain. New links win within a scope. MFA stays required.</small>'+
 edit('bind','Apply link',pick('Policy','name',s.policies.map(x=>x.name),gpo)+ous(root,true)+box('Enforced','enforced')+box('Disabled','disabled'))+
 table('Policy|Linked to|Status|',s.links.map(l=>[e(l.name),e(l.ou),l.disabled?'Disabled':l.enforced?'Enforced':'Enabled',command('bind','Unlink',{...l,unlink:true})]))+
 edit('block','Toggle block inheritance',ous('Finance'))+'Blocked · '+list(s.blocks)+
 form('Resultant policy',pick('Target','target',[...names(),...s.computers.map(c=>c.name)],target),f=>{target=f.target;draw()})+'<pre>'+e(JSON.stringify(policy(s,[...s.users,...s.computers].find(x=>x.name===target)),null,2))+'</pre>'
 }
 function servers(){
 return '<h2>Server Manager · AD DS</h2>'+table('Controller|Site|Roles & services|Replica|Controls',s.dc.nodes.map(n=>[n.name+'<br>'+n.ip,e(n.site),[n.online?'Online':'Offline',n.gc?'GC':'—',n.dns?'Integrated DNS':'—'].join(' · '),n.version===s.dc.version?'Current v'+n.version:'Behind v'+n.version,['online','gc','dns'].map(action=>command('node','Toggle '+action,{name:n.name,action})).join('')]))+command('sync','Replicate now')+
 table('Operations master|Owner',Object.entries(s.dc.roles))+
 edit('node','Transfer role',pick('Role','role',roles)+pick('Destination','name',s.dc.nodes.map(n=>n.name)),{action:'transfer'})+
 '<h3>Capacity planning</h3><p>Exercise thresholds · database plus 4 GB memory, 110% free disk for offline maintenance. Load and utilization are illustrative.</p>'+
 s.dc.nodes.map(n=>{const m=capacity(n);return `<b>${n.name} · ${m.cache?'Cached':'RAM pressure'} · ${m.disk?'Disk ready':'Low disk'} · CPU ${m.CPU}% · LAN ${m.network}%</b>`+edit('size','Provision',Object.entries({db:'NTDS.dit GB',ram:'RAM GB',free:'Free GB',cpu:'vCPUs',speed:'Mbps',load:'Load units'}).map(([k,l])=>field(l,k,n[k],'number')).join(''),{name:n.name})}).join('')+
 '<h3>DNS Manager</h3>'+table('A record|Address',Object.entries(s.records).map(a=>a.map(e)))+edit('dns','Set record',field('Host','name','files.corp.local')+field('IPv4','ip'))
 }
 function sites(){
 const site=()=>pick('Site','site',s.sites.names)
 return '<h2>Active Directory Sites and Services</h2>'+edit('site','New site',field('Site name','name'))+table('Network|Site',s.sites.subnets.map(x=>[e(x.cidr),e(x.site)]))+edit('subnet','Register subnet',field('CIDR','cidr')+site())+edit('assign','Move controller',pick('Controller','name',s.dc.nodes.map(n=>n.name))+site())+
 edit('link','Add link',field('Name','name')+pick('From','a',s.sites.names)+pick('To','b',s.sites.names,'Branch')+field('Cost','cost',100)+field('Minutes','interval',180))+
 s.sites.links.map(l=>edit('route','Update link',e(l.name+' · '+l.a+' ↔ '+l.b)+field('Cost','cost',l.cost)+field('Minutes','interval',l.interval)+box('Enabled','enabled',l.enabled),{name:l.name})).join('')+
 form('Locate DC',field('Client IP','ip',s.ip),f=>{notice=(clientSite(s,f.ip)||'Unmapped')+' · '+(server(s,f.ip)?.name||'Unavailable');draw()})
 }
 function maintenance(){
 return '<h2>Windows Server Backup</h2>'+command('backup','Back up System State')+table('Day / minute|Accounts|',s.backups.map((b,index)=>[stamp(b.time),b.data.users.length,command('recoverState','Restore System State',{index},'Replace directory, DNS, roles and sites with this snapshot?')]))+
 '<h3>Scheduled tasks</h3>Zero hours disables a task. Jobs run when the lab clock advances.'+edit('schedule','Save schedule',field('Backup hours','backup',s.jobs.backup/60)+field('Disable inactive every (hours)','cleanup',s.jobs.cleanup/60)+field('Inactive days','days',s.jobs.days))+
 '<h3>PowerShell · inactive accounts</h3>'+form('Run',field('Simulated pipeline','line','Search-ADAccount -AccountInactive -TimeSpan '+s.jobs.days+'.00:00:00'),f=>{
 let m=f.line.trim().match(/^Search-ADAccount\s+-AccountInactive\s+-TimeSpan\s+(\d+)\.00:00:00(?:\s*\|\s*Disable-ADAccount(\s+-WhatIf)?)?$/i)
 if(!m||!+m[1])throw Error('Use the displayed syntax')
 const rows=stale(s,+m[1]).map(x=>x.name)
 output=rows.join(', ')||'No eligible objects'
 if(f.line.includes('|')&&!m[2]&&confirm('Disable '+rows.length+' accounts?'))run('cleanup',{days:m[1]});else draw()
 })+'<small>Append | Disable-ADAccount -WhatIf to preview or | Disable-ADAccount to execute.</small><p>'+e(output)+'</p>'+
 '<h3>Administrative Center · Recycle Bin</h3>'+(s.recycle?'Enabled':command('recycle','Enable Recycle Bin'))+table('Object|Class|',s.bin.map((x,index)=>[e(x.name),x.kind,command('restore','Restore',{index})]))
 }
 const stamp=t=>'Day '+(1+Math.floor(t/1440))+' · '+Math.floor(t%1440/60)+':'+String(t%60).padStart(2,'0')
 function diagnostics(){
 return '<h2>Client access test</h2>'+form('Probe protocol',pick('Computer','device',s.computers.map(x=>x.name))+pick('Protocol','protocol',['SMBv1','NetBIOS','LLMNR']),f=>{notice=protocolTest(s,f.device,f.protocol);draw()})+form('Test access',pick('Account','name',names())+field('IP','ip',s.ip)+field('DNS or auto','dns','auto')+pick('Method','protocol',['Kerberos','NTLM'])+box('Cached credentials','offline')+pick('Share','share',Object.keys(s.resourceACL)),f=>{
 const answer=probe(s,f.name,f.ip,f.dns,f.protocol,f.offline)
 notice=answer+(answer.startsWith('Ready')?' · '+f.share+' '+(access(s,f.name,f.share,f.ip,f.dns)?'allowed':'denied'):'');draw()
 })+table('Time|Operator|Audit event',s.log.map(x=>[stamp(x.time),e(x.actor),e(x.event)]))
 }
 const desk=remote(s,{e,btn,field,pick,box,form,save,draw,complete,go,table})
 const tabs={Workplace:desk.screen,Directory:directory,Permissions:permissions,'Group Policy':policies,Servers:servers,Sites:sites,Maintenance:maintenance,Diagnostics:diagnostics}
 function draw(){
 handlers=[]
 if(session&&s.time>=session.until)session=null
 main.innerHTML=`<section class="ops"><div class="bar"><strong>Enterprise lab　 /　 corp.local</strong>${btn(session?session.id+' · '+session.host+' / Switch':'Open RSAT',sign)}${btn(stamp(s.time),()=>pop('Lab clock',edit('clock','Advance',field('Minutes','minutes',60,'number'))))}</div><div class="strip">${Object.keys(tabs).map(t=>btn(t,()=>go(t),page===t)).join('')}</div><output aria-live="polite">${e(notice)}</output><div class="pad">${(session||page==='Workplace')?tabs[page]():`<h2>Connect to the management workstation</h2><p>Choose an identity and matching PAW. Tier 0 administers the forest, Tier 1 manages member servers and Tier 2 uses delegated rights. This training environment saves locally.</p>${btn('Open RSAT',sign)}`}</div></section>`
 const parent=main.querySelector('.ops')
 desk.wire(parent)
 function invoke(el,f){
 try{handlers[+el.dataset.run](f)}catch(err){(el.closest('dialog')||parent).querySelector('output').textContent=err.message}
 }
 parent.onclick=ev=>{const b=ev.target.closest('button[data-run]');if(b)invoke(b)}
 parent.onsubmit=ev=>{ev.preventDefault();invoke(ev.target,Object.fromEntries(new FormData(ev.target)))}
 parent.oncontextmenu=ev=>{const b=ev.target.closest('.split td button');if(b){ev.preventDefault();invoke(b)}}
 }
 draw()
}
