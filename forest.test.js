import test from 'node:test'
import assert from 'node:assert/strict'
import {forest,authorize,admins,modify,server,access,advance,probe,policy,capacity,stale,route} from './forest.js'
function scenario(title,fn){
 test(title,()=>{
 const s=forest(),as=(i=0)=>authorize(s,admins[i],'PAW-'+i,true)
 const run=(op,f={},i)=>modify(s,as(i),op,f)
 return fn(s,run,as)
 })
}
scenario('PAWs and MFA', (s,r,as)=>{
 assert.throws(()=>authorize(s,admins[0],'WS-001',true))
 assert.throws(()=>authorize(s,admins[1],'PAW-1',false))
 assert.equal(as().until,240)
 assert.match(probe(s,admins[1],s.ip,'auto','NTLM'),/restriction/)
 assert.match(probe(s,admins[1],s.ip,'auto','Kerberos',true),/restriction/)
 assert.throws(()=>r('toggle',{name:'maya'},1))
 r('toggle',{name:'SRV-APP'},1)
})
scenario('delegation checks every operation', (s,r)=>{
 r('unlock',{name:'maya'},2)
 assert.throws(()=>r('group',{name:'maya',group:'Protected Users',add:true},2))
 assert.throws(()=>r('unlock',{name:'alex'},2))
 r('delegate',{name:admins[2],ou:'Finance',password:true})
 assert.throws(()=>r('password',{name:'maya',unlock:true},2))
})
scenario('password lifecycle', (s,r)=>{
 const name='maya',password='Pretend123!'
 r('password',{name,password,confirm:password,change:true,unlock:true})
 assert(!JSON.stringify(s).includes(password))
 assert.throws(()=>r('login',{name,password}))
 r('login',{name,password,next:'Other456!',confirm:'Other456!'})
 for(let i=0;i<5;i++)r('login',{name,password})
 assert(s.users[0].locked)
})
scenario('replica reads and failover',(s,r)=>{
 r('unlock',{name:'maya'})
 r('group',{name:'maya',group:'GG-Finance-Users',add:true})
 assert(access(s,'maya','Finance'))
 r('node',{name:'DC01',action:'online'})
 assert(!access(s,'maya','Finance'))
 assert.equal(server(s).name,'DC02')
 r('node',{name:'DC01',action:'online'})
 r('sync')
 r('node',{name:'DC01',action:'online'})
 assert(access(s,'maya','Finance'))
 assert(!access(s,'maya','Finance',s.ip,'192.168.50.10'))
})
scenario('cost, subnet, interval and link outage',(s,r)=>{
 r('assign',{name:'DC02',site:'Branch'})
 assert.equal(server(s,'192.168.60.55').name,'DC02')
 r('unlock',{name:'maya'})
 advance(s,179);assert.equal(s.dc.nodes[1].version,1)
 advance(s,1);assert.equal(s.dc.nodes[1].version,2)
 r('route',{name:'HQ-Branch',interval:30,cost:2,enabled:true})
 assert.equal(route(s,'Headquarters','Branch').cost,2)
 r('route',{name:'HQ-Branch',interval:30,cost:2})
 assert(!route(s,'Headquarters','Branch'))
})
scenario('policy precedence filtering and inheritance',(s,r)=>{
 const name='GPO-Finance',ou='Finance',u=s.users[0]
 r('policy',{name,maxResults:'50',filter:'GG-Finance-Users'})
 r('bind',{name,ou})
 assert.equal(policy(s,u).maxResults,1500)
 r('group',{name:u.name,group:'GG-Finance-Users',add:true})
 assert.equal(policy(s,u).maxResults,50)
 r('bind',{name:'GPO-Baseline',ou:'corp.local',enforced:true})
 r('block',{ou})
 assert.equal(policy(s,u).maxResults,1500)
})
scenario('deletion protection, cycle, naming, recycle',(s,r)=>{
 assert.throws(()=>r('delete',{name:'Finance'}))
 assert.throws(()=>r('ou',{name:'Users',ou:'Finance'}))
 assert.throws(()=>r('create',{kind:'User',name:'bad',ou:'IT'}))
 r('create',{kind:'User',name:'USR-Joe',ou:'IT'})
 r('delete',{name:'USR-Joe'});r('restore',{index:0})
 assert.equal(s.users.at(-1).name,'USR-Joe')
 assert.throws(()=>r('nest',{name:'GG-Finance-Users',child:'DL-Finance-Share-RW',add:true}))
})
scenario('scheduled recovery and cleanup',(s,r)=>{
 const name=stale(s)[0].name
 r('schedule',{backup:1,cleanup:1,days:90});advance(s,60)
 assert(!s.users.find(u=>u.name===name).enabled)
 r('recoverState',{index:0})
 assert(s.users.find(u=>u.name===name).enabled)
 assert(!capacity({...s.dc.nodes[0],db:40}).disk)
})
scenario('effective protocol enforcement follows nested OU policy',async(s,r)=>{
 const {protocolTest}=await import('./forest.js')
 assert.equal(protocolTest(s,'WS-001','LLMNR'),'Blocked by Group Policy')
 r('policy',{name:'GPO-Exceptions',LLMNR:'Allow'})
 r('bind',{name:'GPO-Exceptions',ou:'Workstations'})
 assert.equal(protocolTest(s,'WS-001','LLMNR'),'Allowed')
})
scenario('renaming OU preserves delegates and links',(s,r)=>{
 r('rename',{name:'Finance',next:'Finance Team'})
 assert.equal(s.delegations[0].ou,'Finance Team')
 r('unlock',{name:'maya'},2)
})
scenario('delegation cannot modify privileged identities',(s,r)=>{
 r('appoint',{name:'alex',level:'1'})
 assert.throws(()=>authorize(s,'alex','PAW-2',true))
 assert.equal(authorize(s,'alex','PAW-1',true).until,240)
 assert.throws(()=>r('password',{name:'alex',password:'DemoOnly!',confirm:'DemoOnly!'},2))
 assert.throws(()=>r('group',{name:'alex',group:'Protected Users'}))
})
scenario('ACL and distribution group enforcement',(s,r)=>{
 const name='GG-Finance-Users'
 r('group',{name:'alex',group:name,add:true})
 assert(access(s,'alex','Finance'))
 r('metadata',{name,scope:'Global',type:'Distribution',ou:'Global Groups'})
 assert(!access(s,'alex','Finance'))
 assert.throws(()=>r('metadata',{name:'DL-Finance-Share-RW',scope:'Domain Local',type:'Distribution',ou:'Domain Local Groups'}))
})
scenario('invalid credentials never grant access after reload',(s,r)=>{
 r('password',{name:'alex',password:'Practice!1',confirm:'Practice!1',change:true})
 const next=JSON.parse(JSON.stringify(s))
 assert.throws(()=>modify(next,authorize(next,admins[0],'PAW-0',true),'login',{name:'alex',password:'Practice!1'}))
})
scenario('five OU levels and simulated recovery',(s,r)=>{
 let ou='corp.local'
 for(let i=0;i<5;i++){r('create',{kind:'OU',name:'Level'+i,ou});ou='Level'+i}
 assert.throws(()=>r('create',{kind:'OU',name:'Too deep',ou}))
 const name='WS-001'
 r('escrow',{name});r('lock',{name})
 const {id,key}=s.computers[0].recovery
 assert.throws(()=>r('recover',{name,keyid:id,key:'wrong'}))
 r('recover',{name,keyid:id,key})
 assert(!s.computers[0].recoveryLocked)
})
