import {test} from 'node:test'
import assert from 'node:assert/strict'
import {forest,modify,admins,authorize} from './forest.js'
import {catalog,chat,closeCase,status,shell,reboot} from './shift.js'
for(const [i,entry] of catalog.entries())test('Enterprise shift · '+entry[0],()=>{
 const s=forest(),t=s.cases[i],m=s.devices[t.host],name=t.user
 const r=(op,f)=>modify(s,authorize(s,admins[0],'PAW-0',true),op,f)
 assert(!status(s,t));assert.throws(()=>closeCase(s,t,'Not repaired'))
 assert.throws(()=>chat(s,t,'consent','Remote?'))
 for(const x of ['identity','scope','consent','retest'])chat(s,t,x,x)
 assert(!t.retested);t.remote=true;t.start=0
 switch(t.type){
 case 'share':r('group',{name,group:'GG-Finance-Users',add:true});break
 case 'lock':r('unlock',{name});break
 case 'dns':assert.match(shell(s,m,'nslookup files.corp.local'),/No response/);m.dns='auto';assert.equal(shell(s,m,'nslookup files.corp.local'),'192.168.50.20');break
 case 'ip':m.dhcp=true;shell(s,m,'ipconfig /renew');break
 case 'print':shell(s,m,'Start-Service Spooler');m.printed=true;break
 case 'camera':m.camera=m.tested=true;break
 case 'update':shell(s,m,'Start-Service wuauserv');m.pending=true;reboot(m);break
 case 'cpu':m.startup=false;reboot(m);break
 case 'firewall':m.rule='Allow';m.portal=true;break
 case 'password':{
 const password='DemoOnly123!'
 r('password',{name,password,confirm:password,change:true})
 assert(!status(s,t))
 r('login',{name,password,next:'TestOnly456!',confirm:'TestOnly456!'});break}
 case 'join':r('computer',{name:m.host,joined:true,ou:'Workstations'});break
 case 'policy':r('bind',{name:'GPO-Legacy',ou:'Legacy Clients',unlink:true});break
 }
 assert(status(s,t))
 chat(s,t,'retest','test')
 assert.equal(closeCase(s,t,'Documented issue, resolution and validated outcome').score,95)
 assert.throws(()=>closeCase(s,t,'Already closed'))
 assert(JSON.parse(JSON.stringify(s)).cases[i].closed)
})
