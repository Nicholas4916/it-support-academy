import {seedShift} from './shift.js'
import {initial} from './sandbox.js'
import {initDomain,renameOU} from './domain.js'
import {initEnterprise,depth} from './enterprise.js'
import {initAccess,effectiveGroups,groupMeta,resourceAccess,nest,scopeAllows} from './advanced.js'
import {initPrivileged} from './privileged.js'
import {initSites,clientSite,addSubnet,addLink} from './sites.js'
import {dcAction} from './controllers.js'
import {grant} from './delegation.js'
import {resetPassword} from './account-dialog.js'
import {escrowRecovery,recoverComputer} from './computer.js'
export const root='corp.local', admins=['USR-Identity','USR-Server','USR-Desk']
export const defaults={minLength:8,lockout:5,maxResults:1500,SMBv1:'Allow',LLMNR:'Allow',NetBIOS:'Allow',MFA:'Require'}
const fields='users computers directoryGroups groupInfo nested resourceACL ous ouParents ouProtection privileged delegations policies links blocks records bin recycle'.split(' ')
const snapshot=s=>structuredClone(Object.fromEntries(fields.map(k=>[k,s[k]])))
export function forest(){
 const s=initial()
 initDomain(s);initEnterprise(s);initPrivileged(s);initAccess(s);initSites(s)
 Object.assign(s,{time:0,blocks:[],links:[{name:'GPO-Baseline',ou:root,enforced:false}],policies:[{name:'GPO-Baseline',filter:'',settings:{...defaults,SMBv1:'Block',LLMNR:'Block',NetBIOS:'Block'}}],records:{'files.corp.local':'192.168.50.20','corp.local':'192.168.50.10'},bin:[],recycle:true,backups:[],jobs:{backup:1440,cleanup:0,days:90},queries:[],delegations:[],log:[],devices:{},cases:[]})
 s.ous.push('PKI');s.ouParents.PKI='Tier 0 – Identity';s.ouProtection.PKI=true
 admins.forEach((name,i)=>{
 s.users.push({name,enabled:true,groups:['Domain Users','Protected Users'],ou:['Identity Administrators','Server Administrators','Helpdesk Administrators'][i]})
 s.privileged[name]=i
 s.computers.push({name:'PAW-'+i,ou:'Tier '+i+' PAWs',enabled:true})
 })
 for(const [name,ou] of [['SRV-FILES','File Servers'],['SRV-CA','PKI'],['SRV-APP','Application Servers']])s.computers.push({name,ou,enabled:true})
 grant(s,admins[2],'Finance',['password','unlock'])
 for(const [i,u] of [...s.users,...s.computers].entries()){u.last=-(i%13===7?120:i%25)*1440;u.protect=Object.hasOwn(s.privileged,u.name)||/^(PAW|SRV)-/.test(u.name)}
 for(const c of s.computers)c.joined=true
 for(const n of s.dc.nodes){Object.assign(n,{ram:16,free:40,db:8,cpu:4,speed:1000,load:200});s.records[n.name.toLowerCase()+'.corp.local']=n.ip}
 seedShift(s);s.replicas={1:snapshot(s)}
 return s
}
export function check(ok,msg='Invalid selection'){if(!ok)throw Error(msg)}
const remove=(list,k)=>list.filter(x=>x!==k)
export function path(s,ou){let a=[];while(ou&&ou!==root){check(!a.includes(ou),'OU cycle');a.unshift(ou);ou=s.ouParents[ou]}return [root,...a]}
const groups=(s,u)=>effectiveGroups(s,u||{groups:[]})
export function policy(s,u){
 const set={...defaults},chain=path(s,u?.ou),member=groups(s,u),applied=[]
 let normal=[],priority=[]
 for(const ou of chain){
 if(s.blocks.includes(ou))normal=[]
 const links=s.links.filter(l=>l.ou===ou&&!l.disabled)
 normal.push(...links.filter(l=>!l.enforced));priority.unshift(...links.filter(l=>l.enforced))
 }
 for(const l of [...normal,...priority]){
 const p=s.policies.find(p=>p.name===l.name)
 if(!p||p.filter&&!member.includes(p.filter))continue
 for(const [k,v] of Object.entries(p.settings))if(l.ou===root||!['minLength','lockout'].includes(k))set[k]=v
 applied.push(p.name)
 }
 return {...set,applied}
}
export function route(s,a,b){
 const q=[[0,a,0]],seen=new Set()
 while(q.length){
 q.sort((x,y)=>x[0]-y[0]);let [cost,at,interval]=q.shift()
 if(at===b)return {cost,interval}
 if(seen.has(at))continue
 seen.add(at)
 for(const l of s.sites.links)if(l.enabled&&[l.a,l.b].includes(at))q.push([cost+l.cost,l.a===at?l.b:l.a,Math.max(interval,l.interval)])
 }
}
export function server(s,ip=s.ip,dns='auto'){
 const site=clientSite(s,ip)
 const available=s.dc.nodes.filter(n=>n.online&&n.dns&&(!site||route(s,site,n.site)))
 if(dns!=='auto'&&!available.some(n=>n.ip===dns))return
 return available.filter(n=>n.gc).sort((a,b)=>(route(s,site,a.site)?.cost||0)-(route(s,site,b.site)?.cost||0))[0]
}
export function audit(s,actor,event){s.log.unshift({time:s.time,actor,event});s.log.length=Math.min(300,s.log.length)}
export function publish(s){
 const n=s.dc.nodes.find(n=>n.online&&n.version===s.dc.version)
 check(n,'Current writable replica offline. Bring it online before editing.')
 n.version=++s.dc.version;s.replicas[n.version]=snapshot(s)
 for(const k in s.replicas)if(!s.dc.nodes.some(x=>x.version===+k))delete s.replicas[k]
}
export function replicate(s,force=false){
 const a=s.dc.nodes.find(n=>n.online&&n.version===s.dc.version)
 check(a,'Current source unavailable')
 let count=0
 for(const n of s.dc.nodes)if(n!==a&&n.online){
 let r=route(s,a.site,n.site)
 if(r&&(force||s.time-(n.sync||0)>=r.interval)){n.version=a.version;n.sync=s.time;count++}
 }
 return count
}
export function capacity(n){
 return {cache:n.ram>=n.db+4,disk:n.free>=n.db*1.1,CPU:Math.ceil(n.load/n.cpu),network:Math.ceil(n.load*0.25/n.speed*100)}
}
export function stale(s,days=s.jobs.days){return [...s.users,...s.computers].filter(u=>u.enabled&&!u.protect&&!Object.hasOwn(s.privileged,u.name)&&s.time-u.last>=days*1440)}
export function unused(s){return s.directoryGroups.filter(g=>!['Protected Users','Domain Users'].includes(g)&&(!s.users.some(u=>u.groups.includes(g))&&!s.nested[g]?.length||![...Object.values(s.resourceACL),...Object.values(s.nested)].some(x=>x.includes(g))&&!s.policies.some(p=>p.filter===g)))}
function backup(s){s.backups.unshift({time:s.time,data:snapshot(s),roles:{...s.dc.roles},sites:structuredClone(s.sites)});s.backups.length=Math.min(4,s.backups.length)}
export function advance(s,minutes){
 check(Number.isInteger(minutes)&&minutes>0&&minutes<=43200)
 const end=s.time+minutes
 while(s.time<end){
 const j=s.jobs
 s.time=Math.min(end,...['backup','cleanup'].filter(k=>j[k]).map(k=>j[k]*(1+Math.floor(s.time/j[k]))))
 if(!s.dc.nodes.some(n=>n.online&&n.version===s.dc.version)){audit(s,'SYSTEM','Source offline · scheduled work skipped');continue}
 if(j.backup&&!(s.time%j.backup)){backup(s);audit(s,'SYSTEM','System State saved')}
 if(j.cleanup&&!(s.time%j.cleanup)){const list=stale(s);list.forEach(u=>u.enabled=false);if(list.length)publish(s);audit(s,'SYSTEM','Disabled '+list.map(u=>u.name).join(', '))}
 replicate(s)
 }
}
export function authorize(s,id,host,mfa){
 const u=s.users.find(x=>x.name===id),tier=s.privileged[id]
 check(u?.enabled&&!u.locked&&(!u.expires||u.expires>today(s)),'Account unavailable')
 check(host==='PAW-'+(tier??2)&&s.computers.some(c=>c.name===host&&c.enabled&&c.joined&&!c.recoveryLocked),'Use the matching tier PAW via RSAT')
 check(mfa,'Approve the simulated second factor')
 return {id,host,until:s.time+(groups(s,u).includes('Protected Users')?240:600)}
}
const today=s=>new Date(Date.UTC(2026,0,1)+s.time*60000).toISOString().slice(0,10)
export function probe(s,name,ip,dns,protocol='Kerberos',offline=false,host='WS-001'){
 const n=server(s,ip,dns)
 if(!n)return 'DNS or controller unavailable'
 const v=s.replicas[n.version],u=v.users.find(x=>x.name===name)
 if(!u?.enabled||u.locked||u.expires&&u.expires<=today(s))return 'Account unavailable'
 if(groups(v,u).includes('Protected Users')&&(protocol!=='Kerberos'||offline))return 'Protected Users restriction'
 if(Object.hasOwn(v.privileged,name))return 'Use the privileged RSAT sign-in on a matching PAW'
 const c=v.computers.find(x=>x.name===host)
 if(!c?.joined||!c.enabled||c.recoveryLocked)return 'Computer unavailable'
 if(u.mustChange)return 'Password change required'
 return 'Ready via '+n.name
}
export function access(s,name,share,ip,dns,host){
 const n=server(s,ip,dns),v=s.replicas[n?.version]
 return probe(s,name,ip,dns,'Kerberos',false,host).startsWith('Ready')&&v.records['files.corp.local']==='192.168.50.20'&&v.computers.some(c=>c.name==='SRV-FILES'&&c.enabled&&c.joined)&&resourceAccess(v,v.users.find(u=>u.name===name),share)==='Allowed'
}
const valid=x=>/^[a-z0-9][a-z0-9 ._-]{0,47}$/i.test(x)&&!(x in Object.prototype)
export function modify(s,session,op,f={}){
 const {id,host,until}=session
 authorize(s,id,host,true);check(s.time<until,'Session expired. Sign in again.')
 const name=f.name?.trim(),u=s.users.find(x=>x.name===name),c=s.computers.find(x=>x.name===name),obj=u||c
 const tier=s.privileged[id],isAdmin=tier===0
 const g=s.directoryGroups,ou=f.ou,has=x=>g.includes(x),exists=x=>[...g,...s.users.map(u=>u.name),...s.computers.map(c=>c.name),...s.dc.nodes.map(n=>n.name),...s.ous,root].some(v=>v.toLowerCase()===x.toLowerCase())
 const delegated=u&&!groups(s,u).includes('Protected Users')&&!Object.hasOwn(s.privileged,name)&&path(s,u.ou)[1]==='Users'&&s.delegations.some(d=>d.principal===id&&path(s,u.ou).includes(d.ou)&&d.actions.includes(op))
 const serverAdmin=tier===1&&c&&path(s,c.ou)[1]==='Tier 1 – Servers'&&name.startsWith('SRV-')&&['computer','toggle','escrow','recover'].includes(op)
 check(isAdmin||delegated||serverAdmin,'Access denied · check tier, OU and delegation')
 const infra=['clock','node','sync','backup','schedule','size','site','subnet','link','route','assign','query'].includes(op)
 if(!infra)check(s.dc.nodes.some(n=>n.online&&n.version===s.dc.version),'Writable source offline')
 let result='Saved'
 const num=(v,min=1,max=100000)=>{check(Number.isInteger(+v)&&+v>=min&&+v<=max,'Number out of range');return +v}
 const parent=()=>check(ou===root||s.ous.includes(ou),'Unknown OU')
 switch(op){
 case 'create':{
 check(valid(name)&&!exists(name),'Invalid or duplicate name');parent()
 if(f.kind==='OU'){check(depth(s,ou===root?'':ou)<5,'Maximum five levels');s.ous.push(name);if(ou!==root)s.ouParents[name]=ou;s.ouProtection[name]=true;break}
 check(ou!==root)
 if(f.kind==='Group'){
 check(/^(GRP|GG|DL)-.+/.test(name)&&(!name.startsWith('GG-')||f.scope==='Global')&&(!name.startsWith('DL-')||f.scope==='Domain Local'),'Use GG-, DL- or GRP- with matching scope')
 g.push(name);s.groupInfo[name]={scope:f.scope,type:f.type,ou};break}
 if(f.kind==='User'){
 check(/^USR-.+/.test(name),'Use USR-')
 const src=s.users.find(x=>x.name===f.copy)
 s.users.push({name,ou,enabled:true,last:s.time,groups:src?src.groups.filter(k=>k!=='Protected Users'):['Domain Users'],department:src?.department||'',mustChange:true})
 }else{check(/^(SRV|WS)-.+/.test(name),'Use SRV- or WS-');s.computers.push({name,ou,enabled:true,joined:false,last:s.time})}
 break}
 case 'properties':parent();check(ou!==root&&!Object.hasOwn(s.privileged,name))
 for(const k of ['displayName','email','description','department','manager','office','telephone','jobTitle','profilePath','homeDirectory','logonScript','street','city','country','expires'])if(k in f)u[k]=f[k]
 u.ou=ou;u.protect=!!f.protect;break
 case 'unlock':u.locked=false;u.failures=0;break
 case 'toggle':check(!admins.includes(name)&&!name.startsWith('PAW-'),'Core identity protected');obj.enabled=!obj.enabled;break
 case 'password':{
 check(!Object.hasOwn(s.privileged,name),'Use an employee account for credential drills')
 check(!f.unlock||isAdmin||s.delegations.some(d=>d.principal===id&&path(s,u.ou).includes(d.ou)&&d.actions.includes('unlock')),'Unlock right required')
 const err=resetPassword({admin:{policies:policy(s,u)},events:[]},u,f.password,f.confirm,!!f.change,!!f.unlock)
 check(!err,err);u.resets=(u.resets||0)+1;break}
 case 'login':{
 check(!Object.hasOwn(s.privileged,name),'Use RSAT for administrators')
 check(u.enabled&&!u.locked&&(!u.expires||u.expires>today(s)),'Account unavailable')
 check(u.labPassword,'Set a fictional lab password this session first')
 if(u.labPassword!==f.password){u.failures=(u.failures||0)+1;u.locked=u.failures>=policy(s,u).lockout;result=u.locked?'Locked':'Incorrect password';break}
 if(u.mustChange){check(f.next&&f.next!==f.password,'New password required');const err=resetPassword({admin:{policies:policy(s,u)},events:[]},u,f.next,f.confirm,false);check(!err,err);u.changedAfterReset=u.resets}
 u.last=s.time;u.failures=0;result='Sign-in successful';break}
 case 'group':check(has(f.group)&&f.group!=='Domain Users'&&(isAdmin||/^GG-/.test(f.group)),'Restricted group')
 check(!Object.hasOwn(s.privileged,name)||f.group!=='Protected Users','Built-in administrators must stay protected')
 check(!f.add||groupMeta(s,f.group).scope!=='Domain Local','Use a global group for accounts')
 u.groups=f.add?[...new Set([...u.groups,f.group])]:remove(u.groups,f.group);break
 case 'metadata':{
 check(has(name)&&!['Protected Users','Domain Users'].includes(name),'Built-in group')
 parent();check(ou!==root)
 check(!name.startsWith('GG-')||f.scope==='Global','GG- requires global scope')
 check(!name.startsWith('DL-')||f.scope==='Domain Local','DL- requires domain local scope')
 const next={...s.groupInfo,[name]:{scope:f.scope,type:f.type,ou,description:f.description}}
 const preview={...s,groupInfo:next}
 check(Object.entries(s.nested).every(([p,children])=>children.every(c=>scopeAllows(preview,p,c))),'Remove incompatible nesting first')
 check(!Object.values(s.resourceACL).some(a=>a.includes(name))||f.scope==='Domain Local'&&f.type==='Security','Remove ACL first')
 check(f.scope!=='Domain Local'||!s.users.some(u=>u.groups.includes(name)),'Use global group membership')
 s.groupInfo=next;break}
 case 'members':{
 const list=f.members.split(';').map(x=>s.users.find(u=>u.name.toLowerCase()===x.trim().toLowerCase()))
 check(list.every(Boolean)&&has(name)&&groupMeta(s,name).scope!=='Domain Local','Check names and group scope')
 list.forEach(x=>x.groups=[...new Set([...x.groups,name])]);break}
 case 'nest':check(!['Domain Users','Protected Users'].includes(name)&&f.child!=='Protected Users')
 if(f.add)check(nest(s,name,f.child),'Scope conflict or circular nesting')
 else s.nested[name]=remove(s.nested[name]||[],f.child);break
 case 'acl':check(valid(name)&&has(f.group)&&groupMeta(s,f.group).scope==='Domain Local'&&groupMeta(s,f.group).type==='Security','Use a domain local security group')
 s.resourceACL[name]=f.add?[...new Set([...(s.resourceACL[name]||[]),f.group])]:remove(s.resourceACL[name]||[],f.group);break
 case 'computer':parent();check(ou!==root&&!name.startsWith('PAW-')&&(isAdmin||ou===c.ou));Object.assign(c,{ou,joined:!!f.joined,protect:!!f.protect,description:f.description});break
 case 'escrow':check(!name.startsWith('PAW-'));escrowRecovery(s,c);break
 case 'lock':check(c.recovery&&!name.startsWith('PAW-'));c.recoveryLocked=true;break
 case 'recover':check(recoverComputer(s,c,f.keyid,f.key),'Recovery failed');break
 case 'delegate':if(f.revoke)s.delegations=s.delegations.filter(d=>d.principal!==name||d.ou!==ou)
 else check(grant(s,name,ou,['password','unlock','toggle','group'].filter(k=>f[k])),'Select a right');break
 case 'rename':{
 const next=f.next.trim()
 check(s.ous.includes(name)&&valid(next)&&!exists(next)&&!['Users','Groups','Tier 0 – Identity','Tier 1 – Servers','Tier 2 – Endpoints','Global Groups','Domain Local Groups'].includes(name),'Invalid name or reserved container')
 check(renameOU(s,name,next))
 for(const x of [...Object.values(s.groupInfo),...s.delegations,...s.links,...s.queries])if(x.ou===name)x.ou=next
 s.blocks=s.blocks.map(x=>x===name?next:x)
 break}
 case 'ou':{
 parent();check(s.ous.includes(name)&&!path(s,ou).includes(name))
 let delta=path(s,ou).length+1-path(s,name).length
 check(s.ous.every(x=>!path(s,x).includes(name)||depth(s,x)+delta<=5),'Maximum five levels')
 check(!['Users','Groups','Tier 0 – Identity','Tier 1 – Servers','Tier 2 – Endpoints'].includes(name)||ou===root,'Keep tier roots at domain level');if(ou===root)delete s.ouParents[name];else s.ouParents[name]=ou
 check(!['Users','Groups','Tier 0 – Identity','Tier 1 – Servers','Tier 2 – Endpoints'].includes(name)||f.protect,'Core container protected');s.ouProtection[name]=!!f.protect;break}
 case 'appoint':{
 check(u&&!admins.includes(name)&&!u.mustChange,'Choose a non-built-in account with no pending password change')
 const next=num(f.level,0,2)
 if(f.revoke){delete s.privileged[name];u.ou=s.ous.includes('IT')?'IT':'Users'}
 else{
 s.privileged[name]=next;u.ou=['Identity Administrators','Server Administrators','Helpdesk Administrators'][next]
 u.groups=[...new Set([...u.groups,'Protected Users'])];u.protect=true
 }
 break}
 case 'delete':{
 const kind=u?'users':c?'computers':has(name)?'directoryGroups':'ous'
 check(!Object.hasOwn(s.privileged,name)&&s[kind].includes(obj||name)&&!obj?.protect&&!s.ouProtection[name]&&!['Domain Users','Protected Users'].includes(name),'Protected object')
 if(kind==='ous')check(![...s.users,...s.computers,...Object.values(s.groupInfo)].some(x=>x.ou===name)&&!Object.values(s.ouParents).includes(name)&&!s.links.some(l=>l.ou===name)&&!s.delegations.some(d=>d.ou===name),'OU in use')
 if(has(name))check(!s.users.some(x=>x.groups.includes(name))&&![...Object.values(s.nested),...Object.values(s.resourceACL)].some(a=>a.includes(name))&&!s.nested[name]?.length&&!s.policies.some(p=>p.filter===name),'Remove memberships and assignments first')
 if(s.recycle)s.bin.unshift({name,kind,item:structuredClone(obj||name),meta:s.groupInfo[name],parent:s.ouParents[name],rights:s.delegations.filter(d=>d.principal===name)})
 s.delegations=s.delegations.filter(d=>d.principal!==name);s[kind]=remove(s[kind],obj||name);delete s.groupInfo[name];delete s.ouParents[name];break}
 case 'restore':{
 const x=s.bin[f.index];check(x&&!exists(x.name)&&(!x.parent||s.ous.includes(x.parent))&&(!x.item.ou||s.ous.includes(x.item.ou)),'Restore parent or resolve name conflict')
 s[x.kind].push(x.item);if(x.meta)s.groupInfo[x.name]=x.meta;if(x.parent)s.ouParents[x.name]=x.parent
 s.delegations.push(...x.rights);s.bin.splice(f.index,1);break}
 case 'recycle':s.recycle=true;break
 case 'policy':{
 check(/^GPO-.+/.test(name)&&valid(name),'Use GPO-')
 const settings={}
 for(const k in defaults)if(f[k]&&f[k]!=='Inherit')settings[k]=typeof defaults[k]==='number'?num(f[k],1,k==='minLength'?128:10000):f[k]
 s.policies=s.policies.filter(p=>p.name!==name);s.policies.push({name,settings,filter:f.filter||''});break}
 case 'drop':check(!s.links.some(l=>l.name===name),'Unlink the policy first');s.policies=s.policies.filter(p=>p.name!==name);break
 case 'bind':parent();check(s.policies.some(p=>p.name===name))
 s.links=s.links.filter(l=>l.name!==name||l.ou!==ou)
 if(!f.unlink)s.links.push({name,ou,enforced:!!f.enforced,disabled:!!f.disabled});break
 case 'block':parent();s.blocks=s.blocks.includes(ou)?remove(s.blocks,ou):[...s.blocks,ou];break
 case 'dns':check(valid(name)&&/^(?:\d{1,3}\.){3}\d{1,3}$/.test(f.ip)&&f.ip.split('.').every(v=>+v<=255));s.records[name]=f.ip;break
 case 'node':check(dcAction(s,name,f.action,f.role),'Both FSMO partners must be online');break
 case 'sync':check(replicate(s,true),'No reachable partner');break
 case 'size':{
 const values={};for(const k of ['ram','free','db','cpu','speed','load'])values[k]=num(f[k]);Object.assign(s.dc.nodes.find(n=>n.name===name),values);break}
 case 'site':check(valid(name)&&!s.sites.names.includes(name));s.sites.names.push(name);break
 case 'assign':check(s.sites.names.includes(f.site));s.dc.nodes.find(n=>n.name===name).site=f.site;break
 case 'subnet':check(addSubnet(s,f.cidr,f.site),'Invalid or overlapping subnet');break
 case 'link':check(valid(name)&&addLink(s,name,f.a,f.b,+f.cost,+f.interval),'Check sites and interval (15–10080)');break
 case 'route':{const l=s.sites.links.find(x=>x.name===name);Object.assign(l,{cost:num(f.cost),interval:num(f.interval,15,10080),enabled:!!f.enabled});break}
 case 'clock':advance(s,num(f.minutes,1,43200));break
 case 'schedule':s.jobs={backup:num(f.backup,0,720)*60,cleanup:num(f.cleanup,0,720)*60,days:num(f.days)};break
 case 'backup':check(s.dc.nodes.some(n=>n.online&&n.version===s.dc.version));backup(s);break
 case 'recoverState':{const b=s.backups[f.index];check(b);Object.assign(s,structuredClone(b.data));s.dc.roles={...b.roles};s.sites=structuredClone(b.sites);break}
 case 'cleanup':{
 const list=stale(s,num(f.days));for(const x of list)x.enabled=false;result='Disabled '+list.map(x=>x.name).join(', ');break}
 case 'query':check(valid(name));s.queries=s.queries.filter(q=>q.name!==name);s.queries.push({name,term:f.term,ou,kind:f.kind});break
 default:throw Error('Unknown operation')
 }
 if(!infra)publish(s)
 audit(s,id,[op,name,ou,f.group,f.action,result].filter(Boolean).join(' · '))
 return result
}

export function protocolTest(s,device,protocol,ip,dns){
 const n=server(s,ip,dns)
 if(!n)return 'Unavailable'
 const view=s.replicas[n.version],computer=view.computers.find(c=>c.name===device)
 if(!computer?.joined||!computer.enabled)return 'Unmanaged'
 return policy(view,computer)[protocol]==='Block'?'Blocked by Group Policy':'Allowed'
}
